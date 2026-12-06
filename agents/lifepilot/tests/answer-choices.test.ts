// Antwortknöpfe zu Rückfragen in allen Bereichen (Mac und iPhone), mit erfundenen Daten von Max Mustermann.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { contextChoices, lastQuestion, ruleChoices, suggestChoices } from '../../../hub/runtime/answer-choices.ts'
import { phoneRun } from '../../../hub/runtime/phone-chat.ts'
import { seededStore, seedDay } from '../evals/wissen-seed.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { saveFinance } from '../../../hub/runtime/finance.ts'
import { saveApplication } from '../../../hub/runtime/applications.ts'
import { putGrocery } from '../../../hub/runtime/grocery.ts'

const metrics = { wallMs: 1, model: null, cost: null, usage: null }

test('Regeln: Ja/Nein auch nach einem Vorsatz, Listen, Priorität, Kategorie, Wiederholung, Uhrzeit, Dauer', () => {
  assert.equal(lastQuestion('Ich habe drei Artikel gefunden. Soll ich sie auf die Liste setzen?'), 'Soll ich sie auf die Liste setzen?')
  assert.deepEqual(ruleChoices('Ich habe den Termin gefunden. Soll ich ihn verschieben?'), ['Ja', 'Nein'])
  assert.deepEqual(ruleChoices('Passt dir Samstagvormittag?'), ['Ja', 'Nein'])
  assert.deepEqual(ruleChoices('Welche Variante: Zug, Auto oder Flug?'), ['Zug', 'Auto', 'Flug'])
  assert.deepEqual(ruleChoices('Welche Priorität soll die Aufgabe haben?'), ['Hoch', 'Mittel', 'Niedrig'])
  assert.deepEqual(ruleChoices('In welche Kategorie gehört der Termin?'), ['Arbeit', 'Uni', 'Freizeit'])
  assert.deepEqual(ruleChoices('Wie oft soll sich das wiederholen?'), ['Einmalig', 'Jede Woche', 'Alle zwei Wochen', 'Jeden Monat'])
  assert.deepEqual(ruleChoices('Um wie viel Uhr beginnt der Termin?'), ['Um 09:00 Uhr', 'Um 14:00 Uhr', 'Um 17:00 Uhr'])
  assert.deepEqual(ruleChoices('Wie lange soll der Lernblock dauern?'), ['30 Minuten', '60 Minuten', '90 Minuten'])
  assert.deepEqual(ruleChoices('Meinst du Hafermilch oder Kuhmilch?'), ['Hafermilch', 'Kuhmilch', 'Keins von beiden'])
  // Offene Fragen bekommen keine Knöpfe.
  for (const open of ['Wie soll der Termin heißen?', 'Was möchtest du ändern?', 'Wie viel hat es gekostet?', 'Von wann bis wann bist du im Urlaub?']) assert.equal(ruleChoices(open), undefined, open)
})

test('Eigene Daten: Abos, Termine, Aufgaben, Bewerbungen und Artikel als echte Namen', () => {
  const store = seededStore()
  try {
    const ws = store.workspace
    ws.add(null, { title: 'Zahnarzt Kontrolle', detail: '', date: '2026-12-01', kind: 'appointment' }, 'test')
    ws.add(null, { title: 'Team-Meeting', detail: '', date: '2026-12-03', kind: 'appointment' }, 'test')
    ws.add(null, { title: 'Hausarbeit abgeben', detail: '', date: '2026-12-02', kind: 'task' }, 'test')
    ws.add(null, { title: 'Steuer erledigen', detail: '', date: '2026-12-05', kind: 'task' }, 'test')
    saveApplication(store, { company: 'Beispiel GmbH', role: 'Werkstudent Einkauf', status: 'applied' })
    saveApplication(store, { company: 'Muster AG', role: 'Praktikum Logistik', status: 'interview' })
    putGrocery(store, 'shopping', { name: 'Hafermilch' }); putGrocery(store, 'shopping', { name: 'Knoblauch' })
    assert.deepEqual(contextChoices(store, 'Welches Abo möchtest du kündigen?', seedDay)?.sort(), ['Fitnessstudio', 'Spotify Premium'])
    assert.deepEqual(contextChoices(store, 'Welchen Termin meinst du?', seedDay), ['Zahnarzt Kontrolle', 'Team-Meeting'])
    assert.deepEqual(contextChoices(store, 'Welche Aufgabe soll ich verschieben?', seedDay), ['Hausarbeit abgeben', 'Steuer erledigen'])
    assert.deepEqual(contextChoices(store, 'Für welche Bewerbung ist das Gespräch?', seedDay)?.sort(), ['Beispiel GmbH · Werkstudent Einkauf', 'Muster AG · Praktikum Logistik'])
    assert.deepEqual(contextChoices(store, 'Welchen Artikel soll ich entfernen?', seedDay)?.sort(), ['Hafermilch', 'Knoblauch'])
    assert.equal(contextChoices(store, 'Wie soll der Termin heißen?', seedDay), undefined)
  } finally { store.db.close() }
})

test('Fertiger Auftrag: Knöpfe landen im Ergebnis und erscheinen am iPhone; eigene Modellvorschläge bleiben', () => {
  const store = new Store(':memory:', 'private')
  try {
    for (const title of ['Spotify Premium', 'Fitnessstudio']) saveFinance(store, { kind: 'subscription', title, cents: 999, cycle: 'monthly', category: 'Abos' }, '2026-01')
    const run = store.create('Kündige mein Abo', 'lifepilot', randomUUID(), 'ui')
    store.next()
    store.finish(run.id, { tasks: [], questions: ['Welches Abo meinst du?'], skill: null, summary: null } as never, null, metrics)
    const view = store.present(store.run(run.id))
    assert.deepEqual([...(view.result?.choices ?? [])].sort(), ['Fitnessstudio', 'Spotify Premium'])
    assert.deepEqual([...phoneRun(view as never, 'Codex', false).choices].sort(), ['Fitnessstudio', 'Spotify Premium'])
    assert.equal(suggestChoices(store, { tasks: [], questions: ['Soll ich das eintragen?'], choices: ['Ja, gern', 'Lieber nicht'] } as never), undefined)
    // Zeitraum: am iPhone zwei Datumsfelder statt Knöpfe.
    const range = store.create('Trag meine Ferien ein', 'lifepilot', randomUUID(), 'ui'); store.next()
    store.finish(range.id, { tasks: [], questions: ['Von welchem Datum bis zu welchem Datum dauern die Weihnachtsferien?'], skill: null, summary: null } as never, null, metrics)
    const phone = phoneRun(store.present(store.run(range.id)) as never, 'Codex', false)
    assert.equal(phone.range, true); assert.deepEqual(phone.choices, [])
  } finally { store.db.close() }
})
