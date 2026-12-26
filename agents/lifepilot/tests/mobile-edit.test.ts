// Neue Bearbeitungen vom iPhone: Termin verschieben, Reise, Projekt, Rezept, Bewerbung. Nur erfundene Angaben.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { amountNumber } from '../../../hub/runtime/amount-text.ts'
import { dueEventAlerts } from '../../../hub/runtime/appointments.ts'
import { applyPhoneOps, phoneOps, type SyncMemory } from '../../../hub/runtime/mobile-sync.ts'
import { phoneAppointments } from '../../../hub/runtime/mobile-snapshot.ts'
import { listProjects } from '../../../hub/runtime/projects.ts'
import { listRecipes } from '../../../hub/runtime/grocery.ts'
import { trips } from '../../../hub/runtime/trips.ts'

let n = 0
const setup = () => {
  const store = new Store(':memory:', 'private'), memory: SyncMemory = { done: [], ids: {} }
  return { store, memory, run: (...ops: object[]) => applyPhoneOps(store, phoneOps(ops.map(op => ({ op: 'edit-op-' + String(++n).padStart(4, '0'), ...op }))), memory) }
}

test('Beträge: Punkt und Komma so gelesen, wie sie getippt werden', () => {
  for (const [text, value] of [['12,50', 12.5], ['12.50', 12.5], ['12.5', 12.5], ['1.250', 1250], ['1.250,00', 1250], ['1.250.000', 1250000], ['12,50 €', 12.5], ['7', 7]] as const) assert.equal(amountNumber(text), value, text)
  for (const text of ['', 'viel', '12,5,0', '1.2.3', '-']) assert.ok(Number.isNaN(amountNumber(text)), text)
})

test('Termin vom iPhone sofort sichtbar, danach verschieben samt Hinweis; Serie nur am gezeigten Tag', () => {
  const { store, run } = setup()
  try {
    run({ type: 'event.create', id: 'new-a', title: 'Friseur', date: '2099-03-06', start: '15:00', end: '15:30', alert1: 60 })
    const made = phoneAppointments(store)[0]!
    assert.deepEqual([made.title, made.day, made.start, made.end], ['Friseur', '2099-03-06', '15:00', '15:30'])
    assert.equal(run({ type: 'event.edit', ref: 'new-a', rev: 0, title: 'Friseur neu', from: { day: '2099-03-06', start: '15:00' }, date: '2099-03-07', start: '09:00', end: '10:00' }).applied, 1)
    const moved = phoneAppointments(store)[0]!
    assert.deepEqual([moved.title, moved.day, moved.start, moved.end], ['Friseur neu', '2099-03-07', '09:00', '10:00'])
    assert.equal(dueEventAlerts(store, new Date('2099-03-06T13:30:00Z')).length, 0)
    assert.equal(dueEventAlerts(store, new Date('2099-03-07T07:00:00Z')).length, 1)
    const bad = run({ type: 'event.edit', ref: 'new-a', rev: 0, date: '2099-03-07', start: '12:00', end: '11:00' }, { type: 'gibt.esnicht' }, { type: 'event.create', title: 'Danach', date: '2099-03-08', allDay: true })
    assert.equal(bad.applied, 1); assert.equal(bad.rejected?.length, 2)
    run({ type: 'event.create', id: 'new-s', title: 'Training', date: '2099-04-01', start: '18:00', end: '19:00', repeat: 'weekly', until: '2099-04-15' })
    assert.equal(run({ type: 'event.edit', ref: 'new-s', rev: 0, from: { day: '2099-04-08', start: '18:00' }, date: '2099-04-09', start: '18:00', end: '19:00' }).applied, 1)
    assert.deepEqual(phoneAppointments(store).filter(e => e.title === 'Training').map(e => e.day).sort(), ['2099-04-01', '2099-04-09', '2099-04-15'])
    run({ type: 'event.edit', ref: 'new-a', rev: 0, status: 'archived' })
    assert.ok(!phoneAppointments(store).some(e => e.title === 'Friseur neu'))
  } finally { store.db.close() }
})

test('Reise, Projekt, Rezept und Bewerbung vom iPhone', () => {
  const { store, run } = setup()
  try {
    assert.equal(run({ type: 'trip.create', id: 'new-t', destination: 'Lissabon', start: '2099-05-01', end: '2099-05-04', people: 2, transport: 'flight', luggage: 'cabin' }).applied, 1)
    assert.equal(trips(store).length, 1)
    assert.equal(run({ type: 'trip.create', destination: 'Rom', start: '2099-05-04', end: '2099-05-01' }).applied, 0)
    assert.equal(run({ type: 'project.create', id: 'new-p', title: 'Balkon', area: 'privat', date: '2099-06-01', steps: ['Kästen kaufen', 'Erde holen'] }, { type: 'project.add', project: 'new-p', rev: 0, title: 'Gießplan' }).applied, 2)
    assert.deepEqual(listProjects(store)[0]!.steps.map(s => s.title).sort(), ['Erde holen', 'Gießplan', 'Kästen kaufen'])
    run({ type: 'recipe.add', id: 'new-r', title: 'Nudeln', servings: 2, ingredients: [{ name: 'Nudeln', quantity: '200 g' }], steps: ['Kochen'] })
    assert.equal(run({ type: 'recipe.check', id: 'new-r', part: 'steps', index: 0, checked: true }, { type: 'recipe.edit', id: 'new-r', title: 'Nudeln mit Tomate', servings: 3, ingredients: [{ name: 'Nudeln', quantity: '300 g' }, { name: 'Tomaten', quantity: '4 Stück' }], steps: ['Kochen', 'Anrichten'] }).applied, 2)
    const recipe = listRecipes(store)[0]!
    assert.equal(recipe.title, 'Nudeln mit Tomate'); assert.equal(recipe.ingredients.length, 2); assert.deepEqual(recipe.stepChecks, [true, false])
    run({ type: 'job.add', id: 'new-j', company: 'Muster GmbH', role: 'Werkstudium' })
    const row = store.db.prepare('SELECT revision FROM applications').get() as { revision: number }
    assert.equal(run({ type: 'job.remove', id: 'new-j', rev: row.revision }).applied, 1)
    assert.equal(store.db.prepare('SELECT count(*) AS n FROM applications').get()!.n, 0)
  } finally { store.db.close() }
})
