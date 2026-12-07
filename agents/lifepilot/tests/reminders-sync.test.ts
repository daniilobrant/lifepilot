// Erinnerungen, Mitteilungsarten, Profil und Termin-Orte über den iPhone-Abgleich; Kalenderimport als Erinnerung.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { applyPhoneOps, type SyncMemory } from '../../../hub/runtime/mobile-sync.ts'
import { listReminders } from '../../../hub/runtime/reminders.ts'
import { personalProfile, savePersonalProfile } from '../../../hub/runtime/personal-profile.ts'
import { planningSettings } from '../../../hub/runtime/planning-settings.ts'
import { mergeNotify, notifyOn, inQuiet, waitsInQuiet } from '../../../hub/runtime/notify-prefs.ts'
import { eventPlace, saveEventPlace } from '../../../hub/runtime/event-places.ts'
import { importCalendar } from '../../../hub/runtime/calendar-import.ts'
import { buildSnapshot } from '../../../hub/runtime/mobile-snapshot.ts'

const memory = (): SyncMemory => ({ done: [], ids: {} })
const op = (type: string, values: Record<string, unknown>) => ({ op: 'op-' + Math.random().toString(36).slice(2, 12), type, ...values })

test('Erinnerungen vom iPhone: anlegen, ändern, abhaken (auch Serien), löschen', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  try {
    applyPhoneOps(store, [op('reminder.add', { id: 'new-aaaaaaaa', title: 'Tablette nehmen', due: '2099-03-01', time: '21:30', repeat: 'daily', alert1: 15 })], mem)
    let item = listReminders(store)[0]!
    assert.deepEqual([item.kind, item.time, item.repeat, item.alert1], ['health', '21:30', 'daily', 15])
    applyPhoneOps(store, [op('reminder.edit', { id: 'new-aaaaaaaa', rev: 0, title: 'Vitamin D', alert2: 1440 })], mem)
    item = listReminders(store)[0]!; assert.equal(item.title, 'Vitamin D'); assert.equal(item.alert2, 1440)
    applyPhoneOps(store, [op('reminder.done', { id: item.id })], mem)
    assert.ok(listReminders(store)[0]!.due_date > '2099-03-01')
    applyPhoneOps(store, [op('reminder.remove', { id: item.id })], mem)
    assert.equal(listReminders(store).length, 0)
    // Bereich nicht freigegeben: abgewiesen.
    const result = applyPhoneOps(store, [op('reminder.add', { id: 'new-bbbbbbbb', title: 'x' })], mem, ['tasks'])
    assert.equal(result.applied, 0)
  } finally { store.db.close() }
})

test('Profil vom iPhone feldweise; gleiches Feld am Mac anders geändert = Konflikt statt Überschreiben', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  try {
    savePersonalProfile(store, { name: 'Max', location: 'Esslingen' }, 0)
    applyPhoneOps(store, [op('profile.set', { fields: { location: { value: 'Stuttgart', was: 'Esslingen' }, interests: { value: 'Volleyball, Kochen', was: '' } } })], mem)
    assert.equal(personalProfile(store).fields.location, 'Stuttgart'); assert.equal(personalProfile(store).fields.interests, 'Volleyball, Kochen'); assert.equal(personalProfile(store).fields.name, 'Max')
    // Offline am iPhone geändert, inzwischen am Mac anders: wartet auf Entscheidung.
    savePersonalProfile(store, { ...personalProfile(store).fields, name: 'Maximilian' }, personalProfile(store).revision)
    const result = applyPhoneOps(store, [op('profile.set', { fields: { name: { value: 'Maxi', was: 'Max' } } })], mem)
    assert.equal(result.conflicts, 1); assert.equal(personalProfile(store).fields.name, 'Maximilian')
    assert.equal(applyPhoneOps(store, [op('profile.set', { fields: { secret: { value: 'x', was: '' } } })], mem).skipped.length, 1)
  } finally { store.db.close() }
})

test('Planung vom iPhone: Briefingzeiten und feste Zeiten', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  try {
    applyPhoneOps(store, [op('planning.set', { routine: { morning: '06:45' }, was: { morning: '07:30' } })], mem)
    assert.equal(planningSettings(store).routine.morning, '06:45')
    const rev = planningSettings(store).revision
    applyPhoneOps(store, [op('planning.set', { rev, blocksWas: [], blocks: [{ title: 'Training', days: [2, 4], start: '18:00', end: '20:00', category: 'leisure', travel: true }] })], mem)
    assert.equal(planningSettings(store).blocks[0]!.title, 'Training')
  } finally { store.db.close() }
})

test('Mitteilungsarten: Voreinstellung, Ausschalten, Ruhezeit über Mitternacht', () => {
  let prefs = mergeNotify(undefined, { kinds: { inbox: true, rem_health: false } })
  assert.equal(notifyOn(prefs, 'rem_health'), false); assert.equal(notifyOn(prefs, 'rem_uni'), true); assert.equal(notifyOn(prefs, 'events'), false); assert.equal(notifyOn(prefs, 'inbox'), true)
  prefs = mergeNotify(prefs, { quiet: { on: true, from: '22:00', to: '07:00' } })
  assert.equal(inQuiet(prefs, new Date('2099-03-01T22:30:00Z')), true)
  assert.equal(inQuiet(prefs, new Date('2099-03-01T10:00:00Z')), false)
  assert.equal(waitsInQuiet('orders'), true); assert.equal(waitsInQuiet('rem_health'), false)
  assert.throws(() => mergeNotify(prefs, { kinds: { unknown: true } }), /Unbekannte/u)
  // Vom iPhone über den Abgleich, auch wenn er erst später ankommt.
  const store = new Store(':memory:', 'private')
  try {
    let saved: unknown
    applyPhoneOps(store, [op('notify.set', { kinds: { orders: false } })], memory(), ['tasks'], { notify: value => { saved = value } })
    assert.deepEqual(saved, { kinds: { orders: false } })
  } finally { store.db.close() }
})

test('Ort & Weg je Termin: speichern, Startpunkt, Wegzeit, Maps-Route, iPhone', () => {
  const store = new Store(':memory:', 'private')
  try {
    store.db.prepare('INSERT INTO planning_settings (id,details) VALUES (1,?)').run(JSON.stringify({ blocks: [], home: { label: 'Zuhause', lat: 48.74, lon: 9.31 },
      places: { university: { label: '', lat: null, lon: null, mode: 'transit', travel: 0 }, work: { label: 'Büro', lat: 48.78, lon: 9.18, mode: 'car', travel: 20 }, leisure: { label: '', lat: null, lon: null, mode: 'transit', travel: 0 } },
      routine: { ready: 45, morning: '07:30', evening: '20:00', notify: true } }))
    const task = store.workspace.add(null, { title: 'Zahnarzt', detail: '', date: '2099-03-05', kind: 'appointment', category: null }, 'test')
    const planning = planningSettings(store)
    assert.equal(eventPlace(store, planning, task.id).label, '')
    let place = saveEventPlace(store, planning, task.id, { place: { label: 'Praxis Dr. Muster, Stuttgart', lat: 48.775, lon: 9.18 }, mode: 'car' })
    assert.ok(place.minutes && place.minutes >= 5); assert.equal(place.from, 'Zuhause'); assert.match(place.mapsUrl!, /travelmode=driving/u)
    place = saveEventPlace(store, planning, task.id, { origin: 'work' })
    assert.equal(place.from, 'Arbeit')
    assert.throws(() => saveEventPlace(store, planning, task.id, { origin: 'other' }), /Startort|losgehst/u)
    applyPhoneOps(store, [op('place.set', { ref: task.id, origin: 'other', originPlace: { label: 'Bahnhof', lat: 48.78, lon: 9.18 } })], memory())
    assert.equal(eventPlace(store, planning, task.id).from, 'Bahnhof')
    // Am iPhone: nur Ortsname, Startpunkt, Minuten – keine Koordinaten.
    const snap = buildSnapshot(store, ['calendar'], new Date('2099-03-01T10:00:00Z'))
    const entry = (snap.calendar as { id?: string, place?: Record<string, unknown> }[]).find(item => item.id === task.id)!
    assert.equal(entry.place!.label, 'Praxis Dr. Muster, Stuttgart'); assert.ok(!('lat' in entry.place!))
    applyPhoneOps(store, [op('place.set', { ref: task.id, place: null })], memory())
    assert.equal(eventPlace(store, planning, task.id).label, '')
  } finally { store.db.close() }
})

test('Kalendereintrag „Tablette nehmen“ wird Erinnerung statt Termin', () => {
  const store = new Store(':memory:', 'private')
  try {
    const now = new Date('2099-03-01T08:00:00Z')
    importCalendar(store, [{ source: 'mac', id: 'mac:t@1', title: 'Tablette nehmen', start: '2099-03-02T20:30:00.000Z', end: '2099-03-02T20:45:00.000Z', allDay: false }],
      '2099-03-01T00:00:00.000Z', '2099-04-01T00:00:00.000Z', now)
    assert.ok(!store.workspace.list().some(task => task.title === 'Tablette nehmen'))
    const item = listReminders(store).find(entry => entry.title === 'Tablette nehmen')!
    assert.equal(item.kind, 'health'); assert.equal(item.due_date, '2099-03-02'); assert.equal(item.time, '21:30')
    importCalendar(store, [{ source: 'mac', id: 'mac:t@1', title: 'Tablette nehmen', start: '2099-03-02T20:30:00.000Z', end: '2099-03-02T20:45:00.000Z', allDay: false }],
      '2099-03-01T00:00:00.000Z', '2099-04-01T00:00:00.000Z', now)
    assert.equal(listReminders(store).filter(entry => entry.title === 'Tablette nehmen').length, 1)
  } finally { store.db.close() }
})

test('Kalenderserie „Tablette nehmen“ wird eine wöchentliche Erinnerung; Erinnerung aus der Mac-App ersetzt sie', async () => {
  const { syncMacReminders } = await import('../../../hub/runtime/reminders.ts')
  const store = new Store(':memory:', 'private')
  try {
    const now = new Date('2099-03-01T08:00:00Z')
    const week = (n: number) => ({ source: 'mac' as const, id: 'mac:123@' + n, title: 'Tablette nehmen', start: `2099-03-${String(1 + n * 7).padStart(2, '0')}T20:30:00.000Z`, end: `2099-03-${String(1 + n * 7).padStart(2, '0')}T20:45:00.000Z`, allDay: false })
    // Früher als Termine übernommen:
    importCalendar(store, [], '2099-03-01T00:00:00.000Z', '2099-04-01T00:00:00.000Z', now)
    importCalendar(store, [week(0), week(1), week(2)], '2099-03-01T00:00:00.000Z', '2099-04-01T00:00:00.000Z', now)
    assert.ok(!store.workspace.list().some(task => task.title === 'Tablette nehmen' && task.status === 'open'))
    let mine = listReminders(store).filter(item => item.title === 'Tablette nehmen')
    assert.equal(mine.length, 1); assert.equal(mine[0]!.repeat, 'weekly'); assert.equal(mine[0]!.time, '21:30')
    // In der App „Erinnerungen“ am Mac: Tabletten um 21 Uhr, täglich.
    syncMacReminders(store, [{ id: 'macrem:9', title: 'Tabletten', due: '2099-03-01T20:00:00.000Z', timed: true, repeat: 'daily' }], '2099-03-01')
    mine = listReminders(store).filter(item => /tablett/iu.test(item.title))
    assert.deepEqual(mine.map(item => [item.title, item.time, item.repeat]), [['Tabletten', '21:00', 'daily']])
    // Erneuter Kalenderabgleich legt die Serie nicht wieder an.
    importCalendar(store, [week(0), week(1), week(2)], '2099-03-01T00:00:00.000Z', '2099-04-01T00:00:00.000Z', now)
    assert.equal(listReminders(store).filter(item => /tablett/iu.test(item.title)).length, 1)
    // In der Mac-App erledigt: hier auch.
    syncMacReminders(store, [], '2099-03-01')
    assert.equal(listReminders(store).filter(item => item.source === 'macrem:9').length, 0)
  } finally { store.db.close() }
})

test('Gelöschte Kalenderserie mit Erinnerungs-Titel: übernommene Termine verschwinden auch bei unvollständigem Abruf', () => {
  const store = new Store(':memory:', 'private')
  try {
    const now = new Date('2099-03-01T08:00:00Z')
    const plain = { source: 'mac' as const, id: 'mac:7@1', title: 'Tablette nehmen', start: '2099-03-08T20:30:00.000Z', end: '2099-03-08T20:45:00.000Z', allDay: false }
    // Frühere Fassung hatte sie als Termin übernommen:
    const task = store.workspace.add(null, { title: 'Tablette nehmen', detail: '', date: '2099-03-08', kind: 'appointment', category: null }, 'kalender-import')
    store.db.prepare("INSERT INTO calendar_imports (key,task_id,fingerprint,revision,at,ends_at,state,location,seen_at) VALUES (?,?,?,?,?,?,'active',NULL,'2099-03-01')").run('m:' + plain.id, task.id, 'x', task.revision, plain.start, plain.end)
    importCalendar(store, [], '2099-03-01T00:00:00.000Z', '2099-04-01T00:00:00.000Z', now, false)
    assert.equal(store.workspace.get(task.id).status, 'archived')
  } finally { store.db.close() }
})
