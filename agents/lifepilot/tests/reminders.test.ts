// Erinnerungen: Arten, Wiederholung, Mitteilungen und „Erinner mich …“ aus dem Chat.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { addReminder, completeReminder, dueReminderPushes, editReminder, listReminders, markReminderPushed, reminderDialog, reminderFromText, reminderKind, remindersBetween, syncLinkedReminders } from '../../../hub/runtime/reminders.ts'

test('Arten am Titel erkennen', () => {
  assert.equal(reminderKind('Vitamine nehmen'), 'health'); assert.equal(reminderKind('Prüfungsanmeldung Statistik'), 'uni')
  assert.equal(reminderKind('Netflix kündigen'), 'contract'); assert.equal(reminderKind('Retoure Zalando abgeben'), 'errand')
})

test('Wiederkehrend springt weiter, einmalig wird abgehakt, Zeitraum schreibt Wiederholungen fort', () => {
  const store = new Store(':memory:', 'private')
  try {
    const pill = addReminder(store, { title: 'Vitamine nehmen', due_date: '2099-03-01', time: '21:30', repeat: 'daily' }, '2099-03-01')
    assert.equal(completeReminder(store, pill.id, true, '2099-03-01').due_date, '2099-03-02')
    const monthly = addReminder(store, { title: 'Miete prüfen', due_date: '2099-01-31', repeat: 'monthly' }, '2099-01-31')
    assert.equal(completeReminder(store, monthly.id, true, '2099-01-31').due_date, '2099-02-28')
    const once = addReminder(store, { title: 'Prüfungsanmeldung', due_date: '2099-03-10', deadline: true }, '2099-03-01')
    completeReminder(store, once.id, true, '2099-03-01')
    assert.ok(!listReminders(store).some(item => item.id === once.id))
    assert.equal(remindersBetween(store, '2099-03-02', '2099-03-05').filter(row => row.item.id === pill.id).length, 4)
    assert.throws(() => editReminder(store, pill.id, 1, { title: 'x' }), /inzwischen geändert/u)
  } finally { store.db.close() }
})

test('Mitteilungen: zur Uhrzeit, Fristen 3 und 1 Tag vorher, einmal Nachfassen, jede nur einmal', () => {
  const store = new Store(':memory:', 'private')
  try {
    const at = (day: string, clock: string) => new Date(`${day}T${clock}:00+01:00`)
    const pill = addReminder(store, { title: 'Vitamine nehmen', due_date: '2099-03-01', time: '21:30' }, '2099-03-01')
    const exam = addReminder(store, { title: 'Prüfungsanmeldung', due_date: '2099-03-10', deadline: true }, '2099-03-01')
    assert.deepEqual(dueReminderPushes(store, at('2099-03-01', '21:00')), [])
    const due = dueReminderPushes(store, at('2099-03-01', '21:31'))
    assert.deepEqual(due.map(item => item.key), ['due:2099-03-01'])
    markReminderPushed(store, pill.id, due[0]!.key)
    assert.deepEqual(dueReminderPushes(store, at('2099-03-01', '22:00')), [])
    assert.deepEqual(dueReminderPushes(store, at('2099-03-01', '23:31')).map(item => item.key), ['nag:2099-03-01'])
    const pre = dueReminderPushes(store, at('2099-03-07', '09:05')).filter(item => item.id === exam.id)
    assert.deepEqual(pre.map(item => item.key), ['pre4320:2099-03-10']); assert.match(pre[0]!.body, /bis 10\.03\./u)
    // Hinweis 1 Tag vorher (gemeinsam mit 3 Tagen voreingestellt) kommt erst am Vortag.
    assert.deepEqual(dueReminderPushes(store, at('2099-03-09', '09:01')).filter(item => item.id === exam.id).map(item => item.key), ['pre4320:2099-03-10', 'pre1440:2099-03-10'])
    // Eigene Hinweise wie im Apple Kalender: 15 Minuten vorher.
    const call = addReminder(store, { title: 'Arzt anrufen', due_date: '2099-03-02', time: '10:00', alert1: 15 }, '2099-03-01')
    assert.deepEqual(dueReminderPushes(store, at('2099-03-02', '09:46')).filter(item => item.id === call.id).map(item => item.key), ['pre15:2099-03-02'])
    assert.throws(() => addReminder(store, { title: 'x', alert1: 7 }), /gültigen Hinweis/u)
  } finally { store.db.close() }
})

test('„Erinner mich …“ wird lokal zur Erinnerung', () => {
  assert.deepEqual(reminderFromText('Erinner mich morgen um 9 Uhr an die Prüfungsanmeldung', '2099-03-01'),
    { title: 'Prüfungsanmeldung', due_date: '2099-03-02', time: '09:00', repeat: 'none', deadline: true })
  assert.equal(reminderFromText('Erinnere mich jeden Tag um 20:00 Tablette zu nehmen', '2099-03-01')?.repeat, 'daily')
  assert.equal(reminderFromText('Erinnere mich am 15.4. Netflix zu kündigen', '2099-03-01')?.due_date, '2099-04-15')
  assert.equal(reminderFromText('Was steht heute an?'), null)
})

test('Chat fragt gezielt nach: Tag, Uhrzeit, Serie – mit passenden Knöpfen', () => {
  const today = '2099-03-01'
  let step = reminderDialog(['Erinnere mich an die Tablette'], today)
  assert.ok(step && 'ask' in step); assert.match(step.ask, /Wann soll ich dich an „Tablette“/u); assert.deepEqual(step.choices.slice(0, 2), ['Heute', 'Morgen'])
  step = reminderDialog(['Erinnere mich an die Tablette', 'Morgen'], today)
  assert.ok(step && 'ask' in step); assert.deepEqual(step.choices, ['Um 08:00 Uhr', 'Um 09:00 Uhr', 'Um 18:00 Uhr', 'Ohne Uhrzeit'])
  step = reminderDialog(['Erinnere mich an die Tablette', 'Morgen', 'Um 21:30 Uhr'], today)
  assert.ok(step && 'ask' in step); assert.equal(step.ask, 'Einmalig oder als Serie?')
  step = reminderDialog(['Erinnere mich an die Tablette', 'Morgen', 'Um 21:30 Uhr', 'Täglich'], today)
  assert.ok(step && 'draft' in step); assert.deepEqual(step.draft, { title: 'Tablette', due_date: '2099-03-02', time: '21:30', repeat: 'daily', deadline: false })
  step = reminderDialog(['Erinner mich'], today)
  assert.ok(step && 'ask' in step); assert.equal(step.ask, 'Woran soll ich dich erinnern?')
  step = reminderDialog(['Erinner mich', 'Netflix kündigen', 'Am 15.4.', 'Ohne Uhrzeit'], today)
  assert.ok(step && 'draft' in step); assert.deepEqual(step.draft, { title: 'Netflix kündigen', due_date: '2099-04-15', time: null, repeat: 'none', deadline: true })
  // Serie über Wochentag: „jeden Montag um 7 Uhr Müll rausbringen“.
  step = reminderDialog(['Erinnere mich jeden Montag um 7 Uhr Müll rausbringen'], today)
  assert.ok(step && 'draft' in step); assert.equal(step.draft.repeat, 'weekly'); assert.equal(step.draft.due_date, '2099-03-02'); assert.equal(step.draft.time, '07:00')
  // Lange neue Frage beendet den Ablauf.
  assert.equal(reminderDialog(['Erinnere mich an die Tablette', 'Was steht nächste Woche im Kalender alles an?'], today), null)
})

test('Retouren und Abos erscheinen als verknüpfte Erinnerungen', () => {
  const store = new Store(':memory:', 'private')
  try {
    store.db.prepare(`INSERT INTO finance_entries (id,kind,month,data,revision) VALUES ('77','subscription','2099-01',?,1)`).run(JSON.stringify({ title: 'Streaming', renewal: '2099-06-30', noticeDays: 30 }))
    syncLinkedReminders(store, '2099-03-01')
    const abo = listReminders(store).find(item => item.source === 'abo:77')!
    assert.equal(abo.title, 'Abo kündigen? · Streaming'); assert.equal(abo.due_date, '2099-05-31'); assert.equal(abo.kind, 'contract'); assert.equal(abo.deadline, true)
    syncLinkedReminders(store, '2099-03-01')
    assert.equal(listReminders(store).filter(item => item.source === 'abo:77').length, 1)
  } finally { store.db.close() }
})

test('Freie Formulierungen werden als Erinnerung erkannt, Fragen nicht', () => {
  const today = '2099-03-01'
  const step = reminderDialog(['Ich bitte dich, eine Erinnerung zu erstellen für morgen, dass ich Tabletten bei Apotheke abholen soll.'], today)
  assert.ok(step && 'ask' in step); assert.equal(step.ask, 'Um wie viel Uhr soll die Erinnerung kommen?')
  const done = reminderDialog(['Ich bitte dich, eine Erinnerung zu erstellen für morgen, dass ich Tabletten bei Apotheke abholen soll.', 'Um 09:00 Uhr'], today)
  assert.ok(done && 'draft' in done); assert.equal(done.draft.title, 'Tabletten bei Apotheke abholen'); assert.equal(done.draft.due_date, '2099-03-02'); assert.equal(done.draft.time, '09:00')
  assert.equal(reminderDialog(['Kannst du mir eine Erinnerung setzen: übermorgen um 18 Uhr Paket abholen'], today) && 'draft' in reminderDialog(['Kannst du mir eine Erinnerung setzen: übermorgen um 18 Uhr Paket abholen'], today)!, true)
  assert.equal(reminderDialog(['Welche Erinnerungen habe ich morgen?'], today), null)
  assert.equal(reminderDialog(['Wie funktioniert eine Erinnerung?'], today), null)
})

test('Reminder titles drop quotes and a leading „ans“', () => {
  assert.equal(reminderFromText('Erinner mich morgen um 18 Uhr an „Kino: Dune“')!.title, 'Kino: Dune')
  assert.equal(reminderFromText('Erinner mich morgen um 9 ans Einkaufen')!.title, 'Einkaufen')
})
