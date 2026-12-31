// Übernahme von Google- und Mac-Terminen: einmal je Termin, bearbeitbar, Änderungen bleiben lokal.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { importCalendar, importedKeys, sameAppointment, guessCategory, type ExternalItem } from '../../../hub/runtime/calendar-import.ts'

const from = '2099-03-01T00:00:00.000Z', through = '2099-04-01T00:00:00.000Z', now = new Date('2099-02-28T10:00:00Z')
const at = (day: string, h: number, m = 0) => `2099-03-${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00.000Z`

test('Gleiche Termine erkennen: gleicher Beginn und gleiches Ende oder gemeinsames Wort', () => {
  assert.ok(sameAppointment({ title: 'Arbeit', start: at('02', 7), end: at('02', 15) }, { title: 'Werkstudent · Arbeit', start: at('02', 7), end: at('02', 15) }))
  assert.ok(sameAppointment({ title: 'Vorlesung: Game Design und VR (4 SWS)', start: at('02', 8, 45), end: at('02', 12) }, { title: 'VR & Game Design Vorlesung', start: at('02', 8, 45), end: at('02', 11) }))
  assert.equal(sameAppointment({ title: 'Zahnarzt', start: at('02', 9), end: at('02', 10) }, { title: 'Training', start: at('02', 9), end: at('02', 11) }), false)
  assert.equal(guessCategory('Yoga Training'), 'leisure'); assert.equal(guessCategory('Arbeit'), 'work'); assert.equal(guessCategory('Vorlesung Marketing'), 'university')
})

test('Übernahme: Mac und Google nur einmal, eigener Termin nicht doppelt, Bearbeitung bleibt, Entfernen bleibt, Quelle weg = weg', () => {
  const store = new Store(':memory:', 'private')
  try {
    // Eigener LifePilot-Termin „Werkstudent · Arbeit“.
    const own = store.workspace.add(null, { title: 'Werkstudent · Arbeit', detail: '', date: '2099-03-02', kind: 'appointment', category: 'work' }, 'test')
    store.workspace.addSchedule(own.id, 'slot', at('02', 7), at('02', 15), 'test')
    const items: ExternalItem[] = [
      { source: 'mac', id: 'mac:a@1', title: 'Arbeit', start: at('02', 7), end: at('02', 15), allDay: false },
      { source: 'google', id: 'g1', title: 'Yoga Training', start: at('03', 17), end: at('03', 18, 30), allDay: false, location: 'Sporthalle' },
      { source: 'mac', id: 'mac:b@2', title: 'Yoga Training', start: at('03', 17), end: at('03', 18, 30), allDay: false },
      { source: 'google', id: 'g2', title: 'Urlaub', start: '2099-03-10', end: '2099-03-12', allDay: true },
      { source: 'mac', id: 'mac:c@3', title: 'Urlaub', start: '2099-03-10', end: '2099-03-12', allDay: true },
    ]
    const first = importCalendar(store, items, from, through, now)
    assert.equal(first.created, 3) // Training einmal, Urlaub zwei Tage
    const tasks = () => store.workspace.list().filter(task => task.status === 'open' && task.kind === 'appointment')
    assert.equal(tasks().filter(task => /Arbeit/.test(task.title)).length, 1, 'kein zweites „Arbeit“')
    assert.equal(tasks().filter(task => task.title === 'Yoga Training').length, 1)
    assert.equal(tasks().filter(task => task.title === 'Urlaub').length, 2)
    const keys = importedKeys(store)
    for (const key of ['m:mac:a@1', 'g:g1', 'm:mac:b@2', 'g:g2#2099-03-10', 'm:mac:c@3#2099-03-11']) assert.ok(keys.has(key), key)
    // Erneut: nichts doppelt.
    assert.equal(importCalendar(store, items, from, through, now).created, 0)
    // In LifePilot umbenennen: bleibt so, auch wenn sich die Quelle ändert.
    const training = tasks().find(task => task.title === 'Yoga Training')!
    store.workspace.update(training.id, training.revision, { title: 'Training Halle' }, 'test')
    importCalendar(store, items.map(item => item.id === 'g1' ? { ...item, title: 'Yoga Training neu' } : item), from, through, now)
    assert.equal(store.workspace.get(training.id).title, 'Training Halle')
    // Ein Urlaubstag in LifePilot entfernt: kommt nicht wieder.
    const day = tasks().find(task => task.title === 'Urlaub')!
    store.workspace.update(day.id, day.revision, { status: 'archived' }, 'test')
    assert.equal(importCalendar(store, items, from, through, now).created, 0)
    // An der Quelle gelöscht und unbearbeitet: verschwindet; bearbeitet: bleibt.
    importCalendar(store, items.filter(item => !item.id.startsWith('mac:c') && item.id !== 'g2' && item.id !== 'g1' && item.id !== 'mac:b@2'), from, through, now)
    assert.equal(tasks().filter(task => task.title === 'Urlaub').length, 0)
    assert.equal(store.workspace.get(training.id).status, 'open')
    // Unvollständiger Abruf entfernt nichts.
    const again = importCalendar(store, items, from, through, now)
    importCalendar(store, [], from, through, now, false)
    assert.ok(again.created >= 1); assert.ok(tasks().some(task => task.title === 'Urlaub'))
  } finally { store.db.close() }
})
