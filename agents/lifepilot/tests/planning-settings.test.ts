import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { planningSettings, savePlanningSettings } from '../../../hub/runtime/planning-settings.ts'
import { suggestBlocks, type CalendarSample } from '../../../hub/runtime/planning-suggestions.ts'
import { estimateTravel } from '../../../hub/runtime/planning-types.ts'
import { availability } from '../../../hub/runtime/availability.ts'
import { readMapsLink, searchPlanningPlaces } from '../../../hub/connectors/place-search.ts'

const nowhere = { label: '', lat: null, lon: null, mode: 'car', travel: 0 }
const values = () => ({ blocks: [{ title: 'Training', days: [2], start: '18:00', end: '20:00', category: 'leisure', travel: true }],
  home: { label: 'Musterweg', lat: 48.0001234, lon: 8.45 },
  places: { university: nowhere, work: nowhere, leisure: { label: 'Sporthalle', lat: 48.05, lon: 8.5, mode: 'bike', travel: 30 } } })

test('Planungseinstellungen werden geprüft und mit Revision gespeichert', () => {
  const store = new Store(':memory:')
  try {
    assert.equal(planningSettings(store).revision, 0)
    const saved = savePlanningSettings(store, values(), 0)
    assert.equal(saved.revision, 1)
    assert.equal(saved.home.lat, 48.0001)
    assert.throws(() => savePlanningSettings(store, values(), 0), { status: 409 })
    const block = values().blocks[0]
    for (const bad of [{ ...values(), extra: 1 }, { ...values(), sleepFrom: '23:00' }, { ...values(), home: { label: 'x', lat: 95, lon: 1 } },
      { ...values(), home: { label: 'x', lat: 48, lon: null } }, { ...values(), blocks: [{ ...block, days: [8] }] },
      { ...values(), blocks: [{ ...block, start: '21:00' }] }, { ...values(), blocks: [{ ...block, category: 'finance' }] }]) {
      assert.throws(() => savePlanningSettings(store, bad, 1), { status: 400 })
    }
  } finally { store.db.close() }
})

test('Freie Zeit spart feste Zeiten mit Hin- und Rückweg aus', () => {
  const store = new Store(':memory:')
  try {
    const settings = savePlanningSettings(store, values(), 0)
    const request = { date: '2090-06-06', days: 1, start: '15:00', end: '23:30', minutes: 60 }
    const local = (value: string) => new Date(value).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })
    // 2090-06-06 ist ein Dienstag.
    const plan = availability(store.workspace, request, Date.parse('2090-06-01T00:00:00Z'), [], settings)
    assert.deepEqual(plan.windows.map(item => local(item.at)), ['15:00', '20:30'])
    assert.equal(availability(store.workspace, request, Date.parse('2090-06-01T00:00:00Z'), []).windows.length, 1)
  } finally { store.db.close() }
})

test('Fahrzeit wird aus der Luftlinie geschätzt', () => {
  const home = { label: 'a', lat: 48, lon: 8.45 }, target = { label: 'b', lat: 48.05, lon: 8.5 }
  const bike = estimateTravel(home, target, 'bike')!
  assert.ok(bike.km > 7 && bike.km < 10 && bike.minutes >= 30 && bike.minutes <= 45)
  assert.ok(estimateTravel(home, target, 'car')!.minutes < bike.minutes)
  assert.equal(estimateTravel(home, { label: '', lat: null, lon: null }, 'car'), null)
})

test('Vorschläge entstehen nur aus regelmäßigen, aktuellen Terminen', () => {
  const at = (day: string, start: string, end: string, title: string): CalendarSample => ({ title, category: null, start: day + 'T' + start + ':00+01:00', end: day + 'T' + end + ':00+01:00' })
  const mondays = ['2090-01-02', '2090-01-09', '2090-01-16', '2090-01-23']
  const samples = [
    ...mondays.map(day => at(day, '20:00', '22:00', 'Training')),
    ...['2090-01-04', '2090-01-11', '2090-01-18'].map(day => at(day, '18:00', '20:00', 'Training')),
    ...mondays.map(day => at(day, '08:15', '09:45', 'Marketing Vorlesung')),
    at('2090-01-05', '10:00', '11:00', 'Zahnarzt'), at('2090-01-12', '10:00', '11:00', 'Zahnarzt'),
    ...['2089-09-05', '2089-09-12', '2089-09-19'].map(day => at(day, '10:00', '11:00', 'Alter Kurs'))]
  const found = suggestBlocks(samples, [], '2090-01-25')
  assert.deepEqual(found.map(item => [item.title, item.days.join(), item.start, item.category]).sort(), [
    ['Marketing Vorlesung', '1', '08:15', 'university'], ['Training', '1', '20:00', 'leisure'], ['Training', '3', '18:00', 'leisure']])
  assert.equal(suggestBlocks(samples, found.map(({ reason: _, ...block }) => block), '2090-01-25').length, 0)
})

test('Google-Maps-Links werden gelesen, fremde Adressen nie abgerufen', async () => {
  const long = new URL('https://www.google.com/maps/place/Sporthalle+Nord/@48.01,8.40,17z/data=!3d48.0512!4d8.5012')
  assert.deepEqual(readMapsLink(long).hit, { label: 'Sporthalle Nord', detail: 'Aus deinem Google-Maps-Link', lat: 48.0512, lon: 8.5012 })
  const asked: string[] = []
  const request = (async (url: URL, init: RequestInit) => {
    asked.push(url.hostname)
    assert.equal(init.redirect, 'manual')
    return new Response(null, { status: 302, headers: { location: url.pathname === '/gut' ? long.href : 'http://127.0.0.1/geheim' } })
  }) as unknown as typeof fetch
  assert.equal((await searchPlanningPlaces('https://maps.app.goo.gl/gut', request))[0].lat, 48.0512)
  await assert.rejects(searchPlanningPlaces('https://maps.app.goo.gl/boese', request), { status: 400 })
  assert.deepEqual(asked, ['maps.app.goo.gl', 'maps.app.goo.gl'])
  for (const bad of ['http://maps.google.com/?q=1', 'https://example.com/maps', 'https://google.com.example.com/', 'https://user@www.google.com/maps', 'ab']) {
    await assert.rejects(searchPlanningPlaces(bad, request), { status: 400 })
  }
  const hits = await searchPlanningPlaces('Hochschule', request, async url => {
    assert.equal(url.hostname, 'photon.komoot.io')
    assert.deepEqual([...url.searchParams.keys()], ['q', 'lang', 'limit'])
    return { features: [{ geometry: { coordinates: [8.45, 48.05] }, properties: { name: 'Hochschule', city: 'Musterstadt', country: 'Deutschland' } }] }
  })
  assert.deepEqual(hits, [{ label: 'Hochschule, Musterstadt', detail: 'Deutschland', lat: 48.05, lon: 8.45 }])
})
