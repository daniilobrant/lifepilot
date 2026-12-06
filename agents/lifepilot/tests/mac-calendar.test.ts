import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { MacCalendar } from '../../../hub/connectors/mac-calendar.ts'
import { availability } from '../../../hub/runtime/availability.ts'
import { dateInBerlin, shiftDay } from '../../../hub/runtime/values.ts'
import { berlinInstant } from '../tools/validate.ts'

test('Calendar preview binds the event and writes just once after confirmation', async () => {
  const store = new Store(':memory:')
  const target = { id: 'target', name: 'Kalender-Test', account: 'Testkonto' }
  const writes: object[] = []
  const calendar = new MacCalendar(async request => {
    if ('operation' in request && request.operation === 'list') return { ok: true, calendars: [target] }
    writes.push(request)
    return { ok: true, eventId: 'event-1' }
  })
  try {
    const day = shiftDay(dateInBerlin(), 5)
    const task = store.workspace.add(null, { title: 'LifePilot Testtermin', kind: 'appointment', date: day, detail: '' }, 'cli')
    const start = berlinInstant(day + 'T09:00')
    const end = berlinInstant(day + 'T09:30')
    const slot = store.workspace.addSchedule(task.id, 'slot', start, end, 'ui')
    assert.throws(() => calendar.preview(store, slot.id, target.id), { status: 409 })
    assert.deepEqual(await calendar.calendars(), [target])
    const proposal = calendar.preview(store, slot.id, target.id)
    assert.deepEqual(proposal.target, target)
    assert.equal(writes.length, 0)
    assert.equal((await calendar.approve(store, proposal.approval))?.state, 'saved')
    assert.deepEqual(writes, [{ operation: 'create', calendarId: target.id, calendarName: target.name,
      account: target.account, start, end, title: task.title }])
    await assert.rejects(() => calendar.approve(store, proposal.approval), { status: 409 })
    assert.throws(() => calendar.preview(store, slot.id), { status: 409 })
    assert.deepEqual({ ...calendar.preferred(store) }, target)
    assert.equal(writes.length, 1)
  } finally { store.db.close() }
})

test('Calendar occupancy excludes conflicts and fails closed on revoked access', async () => {
  const store = new Store(':memory:')
  const date = shiftDay(dateInBerlin(), 5)
  const at = (time: string) => berlinInstant(date + 'T' + time)
  let access = true
  const connector = new MacCalendar(async () => access ?
    { ok: true, busy: [{ at: at('10:00'), endsAt: at('11:00') }] } : { error: 'permission' })
  try {
    const busy = await connector.occupied(at('09:00'), at('13:00'))
    const result = availability(store.workspace, { date, days: 1, start: '09:00', end: '13:00', minutes: 60 }, 0, busy)
    assert.deepEqual(result.windows.map(window => window.at), [at('09:00'), at('11:00')])
    access = false
    await assert.rejects(() => connector.occupied(at('09:00'), at('13:00')), { status: 403 })
  } finally { store.db.close() }
})

test('Mac-Kalender lesen: nur Titel und Zeiten, ungültige Einträge fallen weg, ohne Freigabe ein klarer Fehler', async () => {
  const calendar = new MacCalendar(async request => {
    assert.equal((request as { operation: string }).operation, 'events')
    return { ok: true, events: [
      { id: '1', title: 'Mit Anto Weihnachtsmarkt', start: '2026-12-06T19:00:00.000Z', end: '2026-12-06T20:00:00.000Z', allDay: false, location: 'geheim' },
      { id: '2', title: 'Nikolaus', start: '2026-12-05T23:00:00.000Z', end: '2026-12-06T22:59:59.000Z', allDay: true, calendar: 'Feiertage in Deutschland' },
      { id: '3', title: '', start: 'kaputt', end: 'x' },
    ] }
  })
  const events = await calendar.events('2026-12-06T00:00:00.000Z', '2026-12-07T00:00:00.000Z')
  assert.deepEqual(events.map(event => event.title), ['Mit Anto Weihnachtsmarkt', 'Nikolaus'])
  // Der Ort bleibt für die lokale Losgehzeit erhalten; Feiertagskalender werden markiert.
  assert.equal(events[0].location, 'geheim')
  assert.equal(events[1].allDay, true); assert.equal(events[1].holiday, true); assert.equal(events[0].holiday, undefined)
  const repeated = await new MacCalendar(async () => ({ ok: true, events: [{ id: '7', title: 'Tablette', start: '2026-12-06T20:30:00.000Z', end: '2026-12-06T20:35:00.000Z' }, { id: '7', title: 'Tablette', start: '2026-12-07T20:30:00.000Z', end: '2026-12-07T20:35:00.000Z' }] })).events('2026-12-06T00:00:00.000Z', '2026-12-08T00:00:00.000Z')
  assert.notEqual(repeated[0].id, repeated[1].id)
  const denied = new MacCalendar(async () => ({ ok: false, error: 'permission' }))
  await assert.rejects(denied.events('2026-12-06T00:00:00.000Z', '2026-12-07T00:00:00.000Z'), /noch nicht lesen/u)
})
