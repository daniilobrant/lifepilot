// An Feiertagen wird nie gearbeitet: Wiederkehrende Arbeits- und Unitermine fallen überall aus.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { importCalendar, importedKeys, type ExternalItem } from '../../../hub/runtime/calendar-import.ts'
import { holidayCheck, holidayName } from '../../../hub/runtime/holiday-rule.ts'
import { createAppointment } from '../../../hub/runtime/appointments.ts'
import { personalProfile, savePersonalProfile } from '../../../hub/runtime/personal-profile.ts'
import { planningSettings, routineBusy } from '../../../hub/runtime/planning-settings.ts'

const withStore = (run: (store: Store) => void, location = 'Freiburg') => {
  const store = new Store(':memory:', 'private')
  try { if (location) savePersonalProfile(store, { ...personalProfile(store).fields, location }, 0); run(store) } finally { store.db.close() }
}
const from = '2026-12-20T00:00:00.000Z', through = '2027-02-01T00:00:00.000Z', now = new Date('2026-12-31T10:00:00Z')
const shift = (day: string, id = 'mac:job', title = 'Arbeit'): ExternalItem =>
  ({ source: 'mac', id: `${id}@${day}T07:00:00.000Z`, title, start: `${day}T07:00:00.000Z`, end: `${day}T14:00:00.000Z`, allDay: false })
const open = (store: Store) => store.workspace.list().filter(task => task.status === 'open').map(task => task.due_date + ' ' + task.title).sort()

test('Übernehmen: Arbeit fehlt an Neujahr, Training am Dreikönigstag bleibt', () => withStore(store => {
  const items = [shift('2026-12-28'), shift('2027-01-01'), shift('2027-01-04'), shift('2027-01-06', 'mac:sport', 'Volleyball'), shift('2027-01-13', 'mac:sport', 'Volleyball')]
  importCalendar(store, items, from, through, now)
  assert.deepEqual(open(store), ['2026-12-28 Arbeit', '2027-01-04 Arbeit', '2027-01-06 Volleyball', '2027-01-13 Volleyball'])
  assert.ok(importedKeys(store).has('m:' + items[1]!.id), 'taucht auch nicht als fremder Termin auf')
  assert.equal(importCalendar(store, items, from, through, now).created, 0)
}))
test('Schon übernommene Arbeit am Feiertag verschwindet, selbst bearbeitete bleibt', () => withStore(store => {
  const items = [shift('2026-12-25'), shift('2026-12-28'), shift('2027-01-01'), shift('2027-01-04')]
  // Stand vor der Regel: jeder Termin einzeln übernommen, also ohne erkennbare Wiederholung.
  for (const item of items) {
    const task = store.workspace.add(null, { title: item.title, detail: '', kind: 'appointment', date: item.start.slice(0, 10), category: 'work' }, 'kalender-import')
    store.db.prepare("INSERT INTO calendar_imports VALUES (?,?,?,?,NULL,NULL,'active',NULL,'2026-12-30')").run('m:' + item.id, task.id, [item.title, item.start, item.end].join('|'), task.revision)
  }
  const kept = store.workspace.list().find(task => task.due_date === '2027-01-01')!
  store.workspace.update(kept.id, kept.revision, { title: 'Arbeit Inventur' }, 'ui')
  importCalendar(store, items, from, through, now, false)
  assert.deepEqual(open(store), ['2026-12-28 Arbeit', '2027-01-01 Arbeit Inventur', '2027-01-04 Arbeit'])
}))
test('Bundesland gewechselt: Dreikönigstag ist in Hamburg ein Arbeitstag und kommt zurück', () => withStore(store => {
  const items = [shift('2027-01-06'), shift('2027-01-13')]
  importCalendar(store, items, from, through, now); assert.deepEqual(open(store), ['2027-01-13 Arbeit'])
  const profile = personalProfile(store); savePersonalProfile(store, { ...profile.fields, location: 'Hamburg' }, profile.revision)
  importCalendar(store, items, from, through, now); assert.deepEqual(open(store), ['2027-01-06 Arbeit', '2027-01-13 Arbeit'])
}))
test('Google: Wiederholung fällt aus, einzelner Termin und Dienstreise bleiben', () => withStore(store => {
  const off = holidayCheck(store, [])
  assert.equal(off({ id: 'abc_20270101T070000Z', title: 'Arbeit', start: '2027-01-01T08:00:00+01:00' }), true)
  assert.equal(off({ id: 'abc_20270106', title: 'Vorlesung Marketing', start: '2027-01-06', end: '2027-01-07', allDay: true }), true)
  assert.equal(off({ id: 'abc', title: 'Arbeit', start: '2027-01-01T08:00:00+01:00' }), false)
  assert.equal(off({ id: 'abc_20270101', title: 'Dienstreise Arbeit', start: '2027-01-01', end: '2027-01-05', allDay: true }), false)
  assert.equal(off({ id: 'abc_20270104T070000Z', title: 'Arbeit', start: '2027-01-04T08:00:00+01:00' }), false)
}))
test('Eigene Serien: Arbeit lässt Feiertage aus, Freizeit nicht, auch ganztägig', () => withStore(store => {
  const make = (title: string, category: string, allDay = false) => createAppointment(store, { title, category, date: '2030-12-30', repeat: 'weekdays', until: '2031-01-07', allDay, start: '09:00', end: '10:00' } as never, 'ui', '2030-12-29')
  const days = (title: string) => store.db.prepare("SELECT DISTINCT substr(s.at,1,10) AS d FROM schedule s JOIN tasks t ON t.id=s.task_id WHERE t.title=? ORDER BY d").all(title).map(row => row.d)
  make('Schicht', 'work'); make('Lesen', 'leisure'); const whole = make('Block', 'work', true)
  assert.deepEqual(days('Schicht'), ['2030-12-30', '2030-12-31', '2031-01-02', '2031-01-03', '2031-01-07'])
  assert.equal(days('Lesen').length, 7); assert.equal(whole.count, 5)
}))
test('Ohne Wohnort zählen nur bundesweite Feiertage; der Wochenrhythmus sperrt Feiertage nicht', () => withStore(store => {
  assert.equal(holidayName('2027-01-01', null) && true, true); assert.ok(!holidayName('2027-01-06', null)); assert.ok(!holidayName('2027-10-31', null)); assert.ok(!holidayName('2027-05-27', null))
  createAppointment(store, { title: 'Schicht', category: 'work', date: '2030-12-31', repeat: 'daily', until: '2031-01-02', start: '09:00', end: '10:00' } as never, 'ui', '2030-12-29')
  assert.equal(store.db.prepare('SELECT count(*) AS n FROM schedule').get()!.n, 2)
  const settings = { ...planningSettings(store), blocks: [{ title: 'Arbeit', days: [5], start: '08:00', end: '16:00', category: 'work' as const, travel: false }] }
  assert.equal(routineBusy(settings, '2027-01-01', 1).length, 0); assert.equal(routineBusy(settings, '2027-01-08', 1).length, 1)
}, ''))
