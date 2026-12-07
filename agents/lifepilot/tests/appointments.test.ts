// Termin anlegen wie im Apple Kalender: einzeln, als Serie, ganztägig, mit Hinweisen und Ort; auch vom iPhone.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { createAppointment, dueEventAlerts, markEventAlert } from '../../../hub/runtime/appointments.ts'
import { eventPlace } from '../../../hub/runtime/event-places.ts'
import { planningSettings } from '../../../hub/runtime/planning-settings.ts'
import { applyPhoneOps } from '../../../hub/runtime/mobile-sync.ts'

const slots = (store: Store, id: string) => store.db.prepare("SELECT at,ends_at FROM schedule WHERE task_id=? AND kind='slot'").all(id).map(row => ({ at: String(row.at), ends_at: String(row.ends_at) }))

test('Einzeltermin mit Zeit, Hinweis 1 und 2 und Ort', () => {
  const store = new Store(':memory:', 'private')
  try {
    const made = createAppointment(store, { title: 'Zahnarzt', date: '2099-03-05', start: '10:00', end: '11:00', alert1: 15, alert2: 1440, category: 'leisure', note: 'Bonusheft',
      place: { label: 'Praxis Muster, Stuttgart', lat: 48.77, lon: 9.18 }, mode: 'car' }, 'ui', '2099-03-01')
    const task = store.workspace.get(made.id)
    assert.equal(task.kind, 'appointment'); assert.equal(task.detail, 'Bonusheft'); assert.equal(task.category, 'leisure')
    assert.deepEqual(slots(store, made.id), [{ at: '2099-03-05T09:00:00.000Z', ends_at: '2099-03-05T10:00:00.000Z' }])
    assert.equal(eventPlace(store, planningSettings(store), made.id).label, 'Praxis Muster, Stuttgart')
    assert.deepEqual(dueEventAlerts(store, new Date('2099-03-04T09:00:00Z')).map(item => item.minutes), [1440])
    markEventAlert(store, made.id, '2099-03-04T09:00:00.000Z')
    assert.deepEqual(dueEventAlerts(store, new Date('2099-03-05T08:50:00Z')).map(item => item.minutes), [15])
    assert.throws(() => createAppointment(store, { title: 'x', date: '2099-03-05', start: '11:00', end: '10:00' }), /Ende/u)
  } finally { store.db.close() }
})

test('Wiederholen: wöchentlich als Serie, ganztägig einzeln; Ende nötig', () => {
  const store = new Store(':memory:', 'private')
  try {
    const series = createAppointment(store, { title: 'Volleyball', date: '2099-03-03', start: '18:00', end: '20:00', repeat: 'weekly', until: '2099-03-31', category: 'leisure' }, 'ui', '2099-03-01')
    assert.equal(slots(store, series.id).length, 5)
    const days = createAppointment(store, { title: 'Messe', date: '2099-03-02', allDay: true, repeat: 'daily', until: '2099-03-04' }, 'ui', '2099-03-01')
    assert.equal(days.count, 3)
    assert.throws(() => createAppointment(store, { title: 'x', date: '2099-03-02', start: '10:00', end: '11:00', repeat: 'weekly' }), /wiederholt/u)
  } finally { store.db.close() }
})

test('Termin direkt vom iPhone (event.create), auch nachträglich nach Offline-Phase', () => {
  const store = new Store(':memory:', 'private')
  try {
    const result = applyPhoneOps(store, [{ op: 'op-appt-0001', type: 'event.create', id: 'new-appt0001', title: 'Friseur', date: '2099-03-06', start: '15:00', end: '15:30', alert1: 60 }], { done: [], ids: {} })
    assert.equal(result.applied, 1)
    const task = store.workspace.list().find(item => item.title === 'Friseur')!
    assert.equal(task.kind, 'appointment'); assert.equal(slots(store, task.id).length, 1)
    assert.equal(applyPhoneOps(store, [{ op: 'op-appt-0002', type: 'event.create', title: 'x', date: '2099-03-06' }], { done: [], ids: {} }, ['tasks']).applied, 0)
  } finally { store.db.close() }
})
