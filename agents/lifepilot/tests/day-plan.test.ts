import assert from 'node:assert/strict'
import test from 'node:test'
import { briefingMessage, dayPlan, destination, upcoming, weekReview, withTransit } from '../../../hub/runtime/day-plan.ts'
import { defaultRoutine, type PlanningValues } from '../../../hub/runtime/planning-types.ts'
import { Store } from '../../../hub/runtime/store.ts'

const planning = (): PlanningValues => ({
  blocks: [{ title: 'Schicht', days: [3], start: '08:00', end: '12:00', category: 'work', travel: true }],
  home: { label: 'Musterstraße 1, Beispielstadt', lat: 48.1, lon: 9.1 },
  places: {
    university: { label: 'Hochschule Beispielstadt, Campusweg 2', lat: 48.2, lon: 9.2, mode: 'transit', travel: 35 },
    work: { label: 'Firma Muster GmbH', lat: 48.15, lon: 9.15, mode: 'car', travel: 20 },
    leisure: { label: '', lat: null, lon: null, mode: 'car', travel: 0 },
  },
  routine: { ...defaultRoutine(), ready: 50 },
})
const at = (day: string, clock: string) => new Date(`${day}T${clock}:00+01:00`).toISOString()
const berlin = (iso: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))

test('Ziel eines Termins: Ort vor Bereich vor Titel, unbekannte Orte ohne Fahrzeit', () => {
  const values = planning()
  assert.equal(destination(values, { title: 'Treffen', start: at('2026-12-07', '10:00'), location: 'Hochschule Beispielstadt, Raum 3' }), 'university')
  assert.equal(destination(values, { title: 'Statistik Vorlesung', start: at('2026-12-07', '10:00') }), 'university')
  assert.equal(destination(values, { title: 'Abstimmung', start: at('2026-12-07', '10:00'), category: 'work' }), 'work')
  assert.equal(destination(values, { title: 'Kino', start: at('2026-12-07', '20:00'), location: 'Kinocenter' }), null)
})

test('Online-Termine und Freizeit ohne Sport brauchen keinen Weg', () => {
  const values = planning()
  values.places.leisure = { label: 'Sporthalle Beispiel', lat: 48.3, lon: 9.3, mode: 'car', travel: 20 }
  const at18 = at('2026-12-03', '18:00')
  assert.equal(destination(values, { title: 'Kennenlerngespräch · Teams', start: at18, category: 'leisure' }), null)
  assert.equal(destination(values, { title: 'Vorstellungsgespräch', start: at18, category: 'work', location: 'Microsoft Teams-Besprechung' }), null)
  assert.equal(destination(values, { title: 'Abstimmung', start: at18, category: 'university', location: 'https://zoom.us/j/123' }), null)
  assert.equal(destination(values, { title: 'Geburtstagsfeier', start: at18, category: 'leisure' }), null)
  assert.equal(destination(values, { title: 'Yoga Training', start: at18, category: 'leisure' }), 'leisure')
  assert.equal(destination(values, { title: 'Schicht im Büro', start: at18, category: 'work' }), 'work')
})

test('Los- und Aufstehzeit: Fahrzeit plus fünf Minuten, Morgenroutine davor, kein zweites Losgehen am selben Ort', () => {
  const day = '2026-12-07', values = planning()
  const plan = dayPlan(values, values.routine, [
    { title: 'Statistik Vorlesung', start: at(day, '09:00'), end: at(day, '10:30') },
    { title: 'Tutorium Statistik', start: at(day, '11:00'), end: at(day, '12:00'), location: 'Hochschule Beispielstadt' },
    { title: 'Arzt', start: at('2026-12-08', '08:00') },
  ], day)
  assert.equal(plan.departures.length, 2)
  assert.equal(plan.departures[1].later, true)
  // Ist der erste Weg vorbei, gilt der zweite Termin an der Uni als eigener Weg.
  assert.deepEqual(upcoming(plan, new Date(at(day, '08:00'))).map(d => d.title), ['Statistik Vorlesung'])
  assert.deepEqual(upcoming(plan, new Date(at(day, '09:40'))).map(d => berlin(d.leave)), ['10:20'])
  assert.match(briefingMessage('morning', { plan, events: 2, deadlines: [] }, new Date(at(day, '09:40'))).subtitle, /Los um 10:20 zur Uni \(falls du noch zu Hause bist\)/u)
  assert.equal(berlin(plan.departures[0].leave), '08:20')
  assert.equal(plan.departures[0].to, 'zur Uni')
  assert.equal(berlin(plan.wake!), '07:30')
  assert.equal(dayPlan(values, values.routine, [{ title: 'Abendessen', start: at(day, '19:00') }], day).wake, null)
})

test('Feste Zeiten aus dem Wochenrhythmus zählen mit Weg', () => {
  const values = planning(), plan = dayPlan(values, values.routine, [], '2026-12-09')
  assert.equal(plan.departures[0].title, 'Schicht')
  assert.equal(berlin(plan.departures[0].leave), '07:35')
  assert.equal(berlin(plan.wake!), '06:45')
})

test('Wochenrückblick und Ausblick und kurze Mitteilungstexte', () => {
  const store = new Store(':memory:', 'private'), values = planning()
  const review = weekReview(store, values, values.routine, [
    { title: 'Vorlesung', start: at('2026-12-01', '09:00') },
    { title: 'Klausur Statistik', start: at('2026-12-08', '10:00') },
    { title: 'Seminar', start: at('2026-12-08', '14:00') },
  ], '2026-12-06', new Date(at('2026-12-06', '18:00')))
  assert.equal(review.events, 1)
  assert.equal(review.next.events, 2)
  assert.deepEqual(review.next.busiest, { day: '2026-12-08', count: 2 })
  assert.equal(review.next.highlights[0].time, '10:00')
  const plan = dayPlan(values, values.routine, [{ title: 'Statistik Vorlesung', start: at('2026-12-07', '09:00') }], '2026-12-07')
  const evening = briefingMessage('evening', { plan, events: 1, deadlines: ['Exposé'], week: review }, new Date(at('2026-12-06', '20:00')))
  assert.equal(evening.subtitle, 'Morgen aufstehen um 07:30')
  assert.match(evening.message, /Los um 08:20 zur Uni .*Fällig: Exposé.*Nächste Woche: 2 Termine/u)
  const morning = briefingMessage('morning', { plan, events: 1, deadlines: [], weather: { min: 2.4, max: 7.6, rain: 40 } }, new Date(at('2026-12-07', '07:30')))
  assert.equal(morning.subtitle, 'Los um 08:20 zur Uni')
  assert.match(morning.message, /2 bis 8 °C, Regen 40 %/u)
})

test('Bus und Bahn: Antwort streng gelesen, Koordinaten gerundet, echte Verbindung ersetzt die Schätzung', async () => {
  const { parseTransit, roughly } = await import('../../../hub/connectors/transit.ts')
  const { withTransit, routeSteps } = await import('../../../hub/runtime/day-plan.ts')
  assert.equal(roughly(47.66061), 47.66)
  assert.equal(roughly(9.18311), 9.184)
  const leg = (mode: string, from: string, to: string, start: string, end: string, line = '') => ({ mode, routeShortName: line, from: { name: from }, to: { name: to }, startTime: start, endTime: end })
  const answer = { itineraries: [
    { startTime: '2026-12-04T07:20:00Z', endTime: '2026-12-04T08:01:00Z', legs: [leg('WALK', 'START', 'Bahnhof', '2026-12-04T07:20:00Z', '2026-12-04T07:26:00Z')] },
    { startTime: '2026-12-04T07:26:00Z', endTime: '2026-12-04T08:10:00Z', legs: [
      leg('WALK', 'START', 'Bahnhof', '2026-12-04T07:26:00Z', '2026-12-04T07:32:00Z'),
      leg('REGIONAL_RAIL', 'Bahnhof', 'Campus <b>', '2026-12-04T07:33:00Z', '2026-12-04T08:03:00Z', 'MEX12'),
      leg('WALK', 'Campus <b>', 'END', '2026-12-04T08:03:00Z', '2026-12-04T08:10:00Z')] },
    { startTime: '2026-12-04T07:40:00Z', endTime: '2026-12-04T08:20:00Z', legs: [leg('BUS', 'A', 'B', '2026-12-04T07:40:00Z', '2026-12-04T08:20:00Z', '5')] },
  ] }
  const route = parseTransit(answer, '2026-12-04T08:10:00Z')!
  assert.equal(route.leave, '2026-12-04T07:26:00.000Z')
  assert.deepEqual(routeSteps(route), ['6 Min. zu Fuß zu Bahnhof', '08:33 MEX12 ab Bahnhof bis Campus <b>', '7 Min. zu Fuß zum Ziel', 'an 09:10'])
  assert.equal(parseTransit({ itineraries: 'kaputt' }, '2026-12-04T08:10:00Z'), null)

  const values = planning()
  values.places.university.mode = 'transit'
  const plan = dayPlan(values, values.routine, [{ title: 'Statistik Vorlesung', start: at('2026-12-04', '09:15') }], '2026-12-04')
  const asked: unknown[] = []
  const better = await withTransit(plan, values, values.routine, async (from, to, arrive) => { asked.push([from, to, arrive]); return route }, new Date(at('2026-12-03', '20:00')))
  assert.deepEqual(asked, [[{ lat: 48.1, lon: 9.1 }, { lat: 48.2, lon: 9.2 }, '2026-12-04T08:10:00.000Z']])
  assert.equal(berlin(better.departures[0].leave), '08:26')
  assert.equal(better.departures[0].minutes, 44)
  assert.equal(berlin(better.wake!), '07:36')
  // Ohne Antwort bleibt die Schätzung; Auto und Fahrrad fragen nie.
  assert.deepEqual(await withTransit(plan, values, values.routine, async () => null, new Date(at('2026-12-03', '20:00'))), plan)
  values.places.university.mode = 'car'
  let calls = 0
  await withTransit(plan, values, values.routine, async () => { calls++; return route }, new Date(at('2026-12-03', '20:00')))
  assert.equal(calls, 0)
})

test('Feste Einstiegshaltestelle: Verbindung startet immer dort, Fußweg davor, Zuhause geht nicht hinaus', async () => {
  const { withTransit, routeSteps } = await import('../../../hub/runtime/day-plan.ts')
  const { savePlanningSettings, planningSettings } = await import('../../../hub/runtime/planning-settings.ts')
  const values = planning()
  values.places.university = { ...values.places.university, mode: 'transit', stop: { label: 'Bahnhof Beispiel', id: 'de-TEST:1:2', lat: 48.11, lon: 9.11, walk: 9 } }
  const plan = dayPlan(values, values.routine, [{ title: 'Statistik Vorlesung', start: at('2026-12-04', '09:15') }], '2026-12-04')
  const asked: unknown[] = []
  const route = { leave: '2026-12-04T07:33:00.000Z', arrive: '2026-12-04T08:05:00.000Z', legs: [
    { mode: 'train' as const, line: 'S1', from: 'Bahnhof Beispiel', to: 'Campus', start: '2026-12-04T07:33:00.000Z', end: '2026-12-04T08:05:00.000Z' }] }
  const better = await withTransit(plan, values, values.routine, async (from, ...rest) => { asked.push([from, ...rest]); return route }, new Date(at('2026-12-03', '20:00')))
  assert.deepEqual(asked[0], [{ id: 'de-TEST:1:2' }, { lat: 48.2, lon: 9.2 }, '2026-12-04T08:10:00.000Z'])
  assert.equal(berlin(better.departures[0].leave), '08:24')
  assert.deepEqual(routeSteps(better.departures[0].route!), ['9 Min. zu Fuß zu Bahnhof Beispiel', '08:33 S1 ab Bahnhof Beispiel bis Campus', 'an 09:05'])
  // Gespeichert und geprüft wie alle Planungsangaben
  const store = new Store(':memory:', 'private')
  const saved = savePlanningSettings(store, values, planningSettings(store).revision)
  assert.equal(saved.places.university.stop?.id, 'de-TEST:1:2')
  assert.throws(() => savePlanningSettings(store, { ...values, places: { ...values.places, university: { ...values.places.university, stop: { label: 'x', id: 'bad id;', lat: 1, lon: 1, walk: 5 } } } }, saved.revision))
})

test('Feiertag: Arbeit aus dem Wochenrhythmus weckt niemanden, eingetragene Termine schon', () => {
  const values = planning(); values.blocks[0]!.days = [3, 5]
  for (const day of ['2026-12-25', '2027-01-01']) {
    const plan = dayPlan(values, values.routine, [], day)
    assert.deepEqual([plan.wake, plan.leave, plan.first, plan.departures.length], [null, null, null, 0])
  }
  assert.ok(dayPlan(values, values.routine, [], '2027-01-08').wake)
  assert.equal(dayPlan(values, values.routine, [], '2027-01-06', 'BW').wake, null, 'Dreikönigstag nur im passenden Bundesland')
  assert.ok(dayPlan(values, values.routine, [], '2027-01-06', 'HH').wake)
  assert.ok(dayPlan(values, values.routine, [{ title: 'Brunch', start: at('2027-01-01', '10:00') }], '2027-01-01').wake)
})

test('Unsinnig frühe Verbindung (Nachtbus) wird verworfen, die Schätzung gilt', async () => {
  const values = planning(), day = '2027-01-08', now = new Date(at(day, '00:30'))
  const plan = dayPlan(values, values.routine, [{ title: 'Statistik Vorlesung', start: at(day, '08:00') }], day)
  const ride = (leave: string) => async () => ({ leave: at(day, leave), arrive: at(day, '07:50'), transfers: 1, legs: [] }) as never
  const night = await withTransit(plan, values, values.routine, ride('03:53'), now)
  assert.equal(night.leave, plan.leave); assert.equal(night.wake, plan.wake)
  const usual = await withTransit(plan, values, values.routine, ride('07:05'), now)
  assert.equal(berlin(usual.leave!), '07:05')
})
