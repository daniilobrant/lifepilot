import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { berlinInstant } from '../tools/validate.ts'
import { dayPlan } from '../../../hub/runtime/day-plan.ts'
import { lookup, lookupIntent, type LookupTools } from '../../../hub/runtime/chat-lookup.ts'
import { grocerySettings } from '../../../hub/runtime/grocery-settings.ts'
import { modelDialogue } from '../../../hub/runtime/model-payload.ts'
import { timeIn } from '../../../hub/runtime/chat-local.ts'
import { phoneRun } from '../../../hub/runtime/phone-chat.ts'
import { planningSettings } from '../../../hub/runtime/planning-settings.ts'
import { saveFinance } from '../../../hub/runtime/finance.ts'
import { addReminder, listReminders, reminderDialog } from '../../../hub/runtime/reminders.ts'
import { severalRequests } from '../../../hub/runtime/message-analysis.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { loadUni, saveUni } from '../../../hub/runtime/uni.ts'
import { dateInBerlin, shiftDay } from '../../../hub/runtime/values.ts'
import { cityOf, weatherFromChat } from '../../../hub/runtime/weather-chat.ts'

const today = dateInBerlin(), tomorrow = shiftDay(today, 1), german = (day: string) => day.split('-').reverse().join('.')
const open = () => new Store(':memory:', 'private')
const say = (store: Store, text: string, previous?: string) => store.create(text, 'lifepilot', randomUUID(), 'ui', false, undefined, false, previous ?? null)
const reply = (store: Store, run: { id: string, followups?: unknown[] }, text: string) => store.followup(run.id, text, randomUUID(), run.followups?.length ?? 0, 'ui', false)
const accept = (store: Store, run: ReturnType<typeof say>) => { const approval = run.approvals.find(item => item.action === 'adopt' && item.state === 'pending'); assert.ok(approval, 'Es fehlt die Bestätigung'); store.decide(run.id, String(approval.id), 'approve', 'ui') }
const task = (store: Store, title: string, due: string | null = tomorrow) => store.workspace.add(null, { title, detail: '', date: due, kind: 'task' }, 'ui')
const find = (store: Store, title: string) => store.workspace.list().find(item => item.title === title)!
function appointment(store: Store, title: string, day: string, start: string, end: string) {
  const id = randomUUID(), at = new Date().toISOString()
  store.db.prepare("INSERT INTO tasks (id,title,detail,due_date,kind,priority,status,steps,revision,updated_at,category) VALUES (?,?,'',?,'appointment','normal','open','[]',1,?,'leisure')").run(id, title, day, at)
  store.workspace.addSchedule(id, 'slot', berlinInstant(day + 'T' + start), berlinInstant(day + 'T' + end), 'ui')
  return id
}

test('Pilot changes tasks from everyday sentences without a model and only after the OK', () => {
  const store = open()
  try {
    task(store, 'Hausarbeit Marketing abgeben'); task(store, 'Inspektion vom Fahrrad'); task(store, 'Regal aufbauen')
    const done = say(store, 'Die Hausarbeit Marketing hab ich gestern abgegeben')
    assert.equal(done.state, 'review'); assert.equal(done.local?.yes, 'Abhaken'); assert.equal(store.next(), undefined)
    assert.equal(find(store, 'Hausarbeit Marketing abgeben').status, 'open')
    accept(store, done)
    assert.equal(find(store, 'Hausarbeit Marketing abgeben').status, 'done')
    accept(store, say(store, 'mach das mit der inspektion vom farad fertig'))
    assert.equal(find(store, 'Inspektion vom Fahrrad').status, 'done')
    const which = say(store, 'Kannst du das morgen machen?')
    assert.deepEqual(which.result?.choices, ['Regal aufbauen'])
    const moved = reply(store, which, 'Regal aufbauen')
    assert.equal(moved.local?.title, 'Frist verschieben?')
    // Die Oberfläche bekommt Text, aber keine internen Schritte.
    assert.ok(!('ops' in (moved.local as object)))
  } finally { store.db.close() }
})

test('Undo restores exactly the accepted change and refuses when something newer happened', () => {
  const store = open()
  try {
    task(store, 'Steuer sortieren', tomorrow)
    accept(store, say(store, `Verschieb Steuer sortieren auf ${german(shiftDay(today, 5))}`))
    assert.equal(find(store, 'Steuer sortieren').due_date, shiftDay(today, 5))
    const back = say(store, 'Mach das rückgängig'); assert.equal(back.local?.yes, 'Zurücknehmen'); accept(store, back)
    assert.equal(find(store, 'Steuer sortieren').due_date, tomorrow)
    accept(store, say(store, 'Lösch die Aufgabe Steuer sortieren'))
    const status = () => store.db.prepare("SELECT status FROM tasks WHERE title='Steuer sortieren'").get()!.status
    assert.equal(status(), 'archived')
    store.db.prepare("UPDATE tasks SET detail='neuer Stand',revision=revision+1 WHERE title='Steuer sortieren'").run()
    assert.throws(() => accept(store, say(store, 'Mach das rückgängig')), /Seitdem/u)
    assert.equal(status(), 'archived')
  } finally { store.db.close() }
})

test('Appointments move with their length; bulk changes list every entry first', () => {
  const store = open()
  try {
    const id = appointment(store, 'Zahnarzt', shiftDay(today, 3), '10:00', '10:45')
    const moved = say(store, `Verschieb den Zahnarzt auf ${german(shiftDay(today, 4))} um 14 Uhr`)
    assert.match(moved.local!.lines!.join(' '), /14:00–14:45/u); accept(store, moved)
    const slot = store.db.prepare("SELECT at FROM schedule WHERE task_id=? AND state<>'dismissed'").get(id) as { at: string }
    assert.equal(slot.at, berlinInstant(shiftDay(today, 4) + 'T14:00'))
    task(store, 'Alt eins', shiftDay(today, -2)); task(store, 'Alt zwei', shiftDay(today, -1)); task(store, 'Später', shiftDay(today, 9))
    const all = say(store, 'Verschieb alle überfälligen Aufgaben auf morgen')
    assert.equal(all.local?.lines?.length, 2); accept(store, all)
    assert.equal(find(store, 'Alt eins').due_date, tomorrow); assert.equal(find(store, 'Später').due_date, shiftDay(today, 9))
  } finally { store.db.close() }
})

test('Reminders are answered on the Mac and never become part of the model history', () => {
  const store = open()
  try {
    addReminder(store, { title: 'Vitamine nehmen', due_date: tomorrow, time: '08:00', repeat: 'daily', kind: 'health' } as never)
    const shown = say(store, 'Welche Erinnerungen habe ich diese Woche?')
    assert.ok(shown.local?.lines?.some(line => line.includes('Vitamine nehmen')) || shown.result?.summary?.includes('Vitamine'))
    assert.equal(store.next(), undefined)
    const later = say(store, 'Schreib mir einen Plan für einen ruhigen Abend', shown.id)
    if (later.state === 'permission') store.decide(later.id, String(later.approvals.find(item => item.action === 'model')!.id), 'approve', 'ui')
    const next = store.next(); assert.ok(next)
    assert.doesNotMatch(JSON.stringify(modelDialogue(next.payload)), /Vitamine|Erinnerungen habe/u)
    accept(store, say(store, 'Lösch die Erinnerung Vitamine'))
    assert.equal(listReminders(store).length, 0)
  } finally { store.db.close() }
})

test('Grades, briefing, diet and appearance work from the chat', () => {
  const store = open()
  try {
    const { data, revision } = loadUni(store)
    saveUni(store, { ...data, targetEcts: 30, modules: [{ id: 'm1', name: 'Statistik', ects: 10, group: 'g1', semester: 1, grade: null, graded: true, elective: false, planned: null, replaced: false, average: false, passed: false },
      { id: 'm2', name: 'Mathematik', ects: 10, group: 'g1', semester: 1, grade: 2, graded: true, elective: false, planned: null, replaced: false, average: false, passed: false }] }, revision)
    assert.match(say(store, 'Wie ist mein aktueller Notenschnitt?').result!.summary!, /2,0/u)
    assert.match(say(store, 'Welche Noten brauche ich für einen Schnitt von 1,8?').result!.summary!, /1,/u)
    accept(store, say(store, 'Ich hab in Statistik eine 1,7 bekommen'))
    assert.equal(loadUni(store).data.modules.find(item => item.id === 'm1')?.grade, 1.7)
    accept(store, say(store, 'Stell das Morgenbriefing auf 7:15'))
    assert.equal(planningSettings(store).routine.morning, '07:15')
    accept(store, say(store, 'Merk dir, dass ich vegetarisch esse'))
    assert.equal(grocerySettings(store).diet, 'vegetarisch')
    assert.equal(say(store, 'Mach die App dunkel').local?.theme, 'dark')
    assert.equal(say(store, 'Öffne den Kalender').local?.open?.page, 'Kalender')
    assert.match(say(store, 'Merk dir meine PIN 1234').result!.summary!, /speichere ich nicht/u)
  } finally { store.db.close() }
})

test('Sentences with a second request or an uncertain meaning still go to the model', () => {
  const store = open()
  try {
    task(store, 'Hausarbeit Marketing abgeben')
    for (const text of ['Ich hab 12,50 Euro für Kino ausgegeben', 'Trag Freitag um 18 Uhr Volleyball in der Halle ein', 'Die Hausarbeit ist noch nicht fertig', 'Was koche ich heute?', 'Hausarbeit ist abgegeben und trag morgen Sport ein'])
      assert.equal(say(store, text).local, undefined, text)
  } finally { store.db.close() }
})

const tools = (store: Store, extra: Partial<LookupTools> = {}): LookupTools => {
  const planning = { ...planningSettings(store), home: { label: 'Zuhause', lat: 48.02, lon: 7.86 } }
  return { store, now: new Date(), ways: { planning, context: [], known: [], search: async () => [{ label: 'Filmhaus, 79098 Freiburg im Breisgau', detail: '', lat: 47.996, lon: 7.849 }], transit: null },
    entries: async () => ({ entries: [{ title: 'Vorlesung', start: berlinInstant(tomorrow + 'T10:00'), end: berlinInstant(tomorrow + 'T11:30'), place: { label: 'Campus', minutes: 30 } }], incomplete: false }),
    plan: async (entries, day) => dayPlan(planning, planning.routine, entries, day), mails: async () => [{ from: 'Prüfungsamt', subject: 'Raumänderung', at: new Date().toISOString() }], ...extra }
}

test('Lookups answer departure, route, agenda, day plan and mail questions locally', async () => {
  const store = open()
  try {
    for (const [text, intent] of [['Wann muss ich morgen los?', 'leave'], ['Wie komme ich morgen um 9 mit der Bahn zum Filmhaus?', 'route'], ['Was steht morgen an?', 'agenda'], ['Plan mir morgen den Tag', 'plan'], ['Hat sich das Prüfungsamt gemeldet?', 'mail'],
      ['Prüf meine Mails', 'check'], ['Was gibt es Neues in meinem Depot?', undefined], ['Plan mir eine Reise nach Lissabon', undefined], ['Trag morgen um 9 Sport ein', undefined], ['Wann habe ich morgen Zeit?', undefined]] as const) assert.equal(lookupIntent(text), intent, text)
    assert.match((await lookup('Wann muss ich morgen los?', tools(store)))!.local.title!, /Morgen um 09:25 Uhr los/u)
    const way = await lookup('Wie komme ich morgen um 9 mit dem Auto zum Filmhaus?', tools(store))
    assert.match(way!.local.lines!.join(' '), /Filmhaus.*mit dem Auto/u); assert.ok(way!.local.private)
    assert.match((await lookup('Was steht morgen an?', tools(store)))!.local.lines!.join(' '), /10:00–11:30 · Vorlesung/u)
    assert.match((await lookup('Hat sich das Prüfungsamt gemeldet?', tools(store)))!.local.lines!.join(' '), /Raumänderung/u)
    task(store, 'Referat vorbereiten')
    const plan = await lookup('Plan mir morgen den Tag', tools(store))
    assert.equal(plan!.local.ops?.length, 1)
    const run = say(store, 'Plan mir morgen den Tag'); store.next(); store.finishLookup(run.id, plan!)
    accept(store, store.list().find(item => item.id === run.id)!)
    assert.equal(store.db.prepare("SELECT count(*) n FROM schedule WHERE state<>'dismissed'").get()!.n, 1)
  } finally { store.db.close() }
})

test('Only the city of an address is used for the weather', () => {
  assert.equal(cityOf('Musterstraße 12, 79098 Freiburg im Breisgau'), 'Freiburg im Breisgau')
  assert.equal(cityOf('Zuhause'), '')
})

test('The phone shows every part of a message, but nothing from areas that are not shared', () => {
  const store = open()
  try {
    const run = say(store, 'Trag morgen um 18 Uhr Volleyball ein und setz Milch auf die Einkaufsliste'); store.next()
    const part = (title: string) => ({ skill: null, skillData: null, tasks: [{ title, doneWhen: 'fertig', evidence: 'Volleyball', kind: 'task' as const, date: tomorrow, category: 'leisure' as const, steps: [], blocks: [] }], questions: [], actions: [], advice: [], summary: null, correctedInput: null })
    store.finish(run.id, { tasks: [], questions: [], parts: [part('Volleyball'), part('Milch besorgen')] } as never, null, { wallMs: 0, model: null, usage: null, cost: null })
    const phone = phoneRun(store.present(store.run(run.id)) as never, 'Claude', false, store.parts(run.id) as never)
    assert.deepEqual(phone.parts?.map(item => item.title), ['Volleyball', 'Milch besorgen'])
    assert.ok(phone.parts?.every(item => item.approval?.yes === 'Übernehmen'))
    addReminder(store, { title: 'Vitamine nehmen', due_date: tomorrow, time: '08:00', repeat: 'daily', kind: 'health' } as never)
    const list = store.run(say(store, 'Welche Erinnerungen habe ich morgen?').id)
    assert.match(JSON.stringify(phoneRun(store.present(list) as never, 'Claude', false, [], ['reminders'])), /Vitamine/u)
    assert.doesNotMatch(JSON.stringify(phoneRun(store.present(list) as never, 'Claude', false, [], ['tasks'])), /Vitamine/u)
  } finally { store.db.close() }
})

test('An alert and a weekly rhythm join the open proposal instead of failing', () => {
  const store = open()
  try {
    const run = say(store, 'Trag mir morgen um 18 Uhr das Volleyball in der Halle ein'); store.next()
    const block = { start: tomorrow + 'T18:00', minutes: 90, weeks: 1 }
    store.finish(run.id, { skill: 'appointment', skillData: null, tasks: [{ title: 'Volleyball', doneWhen: 'gespielt', evidence: 'Volleyball', kind: 'appointment', date: tomorrow, category: 'leisure', steps: [], blocks: [block] }], questions: [], actions: [], advice: [], summary: null, correctedInput: null } as never, null, { wallMs: 0, model: null, usage: null, cost: null })
    const later = say(store, 'doch lieber 19 Uhr', run.id)
    assert.equal(later.result!.tasks[0]!.blocks![0]!.start, tomorrow + 'T19:00')
    const alert = say(store, 'und erinner mich eine Stunde vorher', later.id)
    assert.match(alert.local!.lines!.join(' '), /eine Stunde vorher/u); assert.equal(store.run(run.id).state, 'cancelled')
    const asked = say(store, 'und trag das jede Woche ein', alert.id)
    assert.match(asked.result!.questions[0]!, /Bis wann/u); assert.equal(asked.result!.choices!.length, 3)
    assert.equal(store.run(alert.id).state, 'cancelled')
    const series = reply(store, asked, asked.result!.choices![0]!)
    assert.equal(series.result?.skill, 'calendar_series'); accept(store, series)
    assert.ok(Number(store.db.prepare('SELECT count(*) n FROM event_alerts WHERE minutes=60').get()!.n) > 5)
  } finally { store.db.close() }
})

test('Shopping, subscriptions and goals answer honestly without a model', () => {
  const store = open()
  try {
    const list = say(store, 'Setz 2 Liter Milch, 6 Eier und Butter auf die Liste')
    assert.deepEqual(list.result!.skillData && 'items' in list.result!.skillData && list.result!.skillData.items.map(item => [item.name, item.quantity]), [['Milch', '2 l'], ['Eier', '6 Stück'], ['Butter', null]])
    accept(store, list)
    assert.match(say(store, 'Kündige mein Streaming Abo').result!.summary!, /beim Anbieter selbst/u)
    const { data, revision } = loadUni(store), module = (id: string, grade: number | null) => ({ id, name: 'Modul ' + id, ects: 30, group: 'g1', semester: 1, grade, graded: true, elective: false, planned: null, replaced: false, average: false, passed: false })
    saveUni(store, { ...data, targetEcts: 60, modules: [module('a', 1.5), module('b', null)] }, revision)
    // Ein besserer Zwischenstand ist noch keine Garantie.
    assert.match(say(store, 'Welche Noten brauche ich noch für einen Schnitt von 2,0?').result!.summary!, /Damit das so bleibt/u)
    assert.equal(lookupIntent('Plan mir morgen 2 Stunden für die Literaturrecherche ein'), undefined)
  } finally { store.db.close() }
})

test('Fresh phrasings: later start, renaming, half hours, weekend weather, twins', async () => {
  const store = open()
  try {
    assert.equal(timeIn('Stell die Morgenübersicht auf halb acht'), '07:30'); assert.equal(timeIn('abends um halb acht'), '19:30')
    const show = appointment(store, 'Kino: Sternenfahrt', tomorrow, '20:00', '22:00')
    assert.match(say(store, 'Das Kino mit der Sternenfahrt beginnt erst um 20:30').local!.lines!.join(' '), /20:30–22:30/u)
    accept(store, say(store, 'Benenn das Kino Sternenfahrt in Filmabend um'))
    assert.equal(store.workspace.get(show).title, 'Filmabend')
    assert.match(say(store, 'Stell die Morgenübersicht auf halb sieben').local!.lines![0]!, /06:30/u)
    assert.equal(say(store, 'Mach wieder hell').local!.theme, 'light')
    const forecast = async (place: string, date: string) => ({ place, date, min: 1, max: 5, rain: date.endsWith('02') ? 70 : 10 })
    const today = dateInBerlin(), monday = shiftDay(today, (8 - new Date(today + 'T12:00:00Z').getUTCDay()) % 7)
    const both = await weatherFromChat('Regnet es am Wochenende?', 'Freiburg', monday <= shiftDay(today, 6) ? today : monday, forecast as never)
    assert.match(both!.summary!, /Sonntag:/u)
    // Übersetzter Satz vom Modell: gleiche Prüfung, Änderung wartet auf OK.
    const run = store.create('ey der filmabend muss weg', 'lifepilot', randomUUID(), 'ui')
    const known = store.translated(run.id, 'Lösch „Filmabend“')
    assert.equal(known?.local.yes, 'Entfernen'); assert.equal(store.workspace.get(show).status, 'open')
  } finally { store.db.close() }
})

test('More fresh phrasings: evening half hours, longer events, monthly reminders, spending, settings', () => {
  const store = open()
  try {
    const show = appointment(store, 'Kino: Sternenfahrt', tomorrow, '20:00', '22:00')
    assert.match(say(store, 'Sternenfahrt ist jetzt schon um halb acht').local!.lines![1]!, /19:30–21:30/u)
    assert.match(say(store, 'Das Kino geht erst um neun los').local!.lines![1]!, /21:00–23:00/u)
    assert.match(say(store, 'Verlänger das Kino um eine Stunde').local!.lines![1]!, /20:00–23:00/u)
    store.workspace.addSchedule(show, 'slot', berlinInstant(shiftDay(tomorrow, 7) + 'T20:00'), berlinInstant(shiftDay(tomorrow, 7) + 'T22:00'), 'ui')
    const one = say(store, `Verschieb das Kino am ${german(tomorrow)} auf 21 Uhr`)
    assert.match(one.local!.lines![1]!, /21:00–23:00/u); accept(store, one)
    assert.equal(store.workspace.list().find(item => item.id === show)!.status, 'open')
    const monthly = reminderDialog(['Erinner mich jeden ersten im Monat um 9 Uhr an die Miete'], '2099-03-10')
    assert.deepEqual(monthly && 'draft' in monthly && [monthly.draft.title, monthly.draft.due_date, monthly.draft.repeat], ['Miete', '2099-04-01', 'monthly'])
    addReminder(store, { title: 'Vitamine nehmen', due_date: today, time: '21:30', repeat: 'daily' })
    assert.equal(say(store, 'Die Vitamine nehm ich ab jetzt um 22 Uhr').local?.title, 'Erinnerung verschieben?')
    assert.equal(say(store, 'Wo stelle ich meine Adresse ein?').local!.open!.tab, 'Planung')
    saveFinance(store, { kind: 'expense', title: 'Tanken', cents: 4200, cycle: 'monthly', category: 'Transport & Mobilität', date: today }, today.slice(0, 7))
    assert.match(say(store, 'Was hab ich dieses Jahr für Tanken ausgegeben?').local!.title!, /^42,00.€ für Tanken dieses Jahr/u)
    assert.equal(say(store, 'Merk dir, dass ich kein Fleisch esse').local!.lines![0], 'Ich esse kein Fleisch')
  } finally { store.db.close() }
})

test('Simple appointments are read on the Mac; anything richer goes to the model', () => {
  const store = open()
  try {
    const short = say(store, 'Morgen 15 Uhr Friseur')
    assert.match(short.result!.questions[0]!, /Wie lange dauert „Friseur“/u)
    const full = reply(store, short, 'halbe Stunde')
    assert.deepEqual(full.result!.tasks[0]!.blocks, [{ start: tomorrow + 'T15:00', minutes: 30, weeks: 1 }])
    accept(store, full)
    const made = store.workspace.list().find(item => item.title === 'Friseur')!
    assert.equal(made.kind, 'appointment')
    const span = say(store, `Trag am ${german(shiftDay(tomorrow, 2))} 14 bis 16 Uhr Treffen mit Jonas ein`)
    assert.deepEqual([span.result!.tasks[0]!.title, span.result!.tasks[0]!.blocks![0]!.minutes], ['Treffen mit Jonas', 120])
    accept(store, span)
    const clash = say(store, `${german(shiftDay(tomorrow, 2))} 15 Uhr Friseur, 45 Minuten`)
    assert.match(clash.result!.summary!, /Zur selben Zeit steht schon „Treffen mit Jonas“ \(14:00–16:00 Uhr\)/u)
    const year = Number(tomorrow.slice(0, 4)) + 1
    assert.match(say(store, `03.10.${year} 10 Uhr Zahnarzt, 45 Minuten`).result!.summary!, /Feiertag: Tag der Deutschen Einheit/u)
    for (const text of ['Morgen 20 Uhr Kino Dune im Filmhaus Freiburg', 'Morgen 10 Uhr Klausur Statistik', 'Morgen 9 Uhr Zahnarzt und setz Milch auf die Liste', 'Morgen 12 Uhr Quartalsrunde'])
      assert.notEqual(say(store, text).state, 'review', text)
  } finally { store.db.close() }
})

test('A translated part of a combined message is carried out, and none is lost silently', () => {
  const store = open()
  try {
    accept(store, say(store, 'Morgen 18 Uhr Tennis für 1 Stunde'))
    const run = say(store, 'Sag das Tennis morgen ab, trag dafür 14 Uhr das Schwimmen ein und mach noch das mit dem Dings'); store.next()
    const part = (extra: object) => ({ tasks: [], questions: [], actions: [], advice: [], summary: null, correctedInput: null, skill: null, skillData: null, ...extra })
    store.finish(run.id, part({ parts: [part({ correctedInput: 'Lösch „Tennis“' }), part({ correctedInput: 'Mach das Dings' })] }) as never, null, { wallMs: 0, model: null, usage: null, cost: null })
    const parts = store.parts(run.id).map(item => store.present(store.run(item.id)))
    const cancel = parts.find(item => item.local?.title === 'Termin entfernen?')!
    assert.equal(cancel.state, 'review'); assert.match(cancel.local!.lines![0]!, /Tennis/u)
    assert.match(parts.find(item => item !== cancel)!.result!.summary!, /nicht vorbereitet/u)
  } finally { store.db.close() }
})

test('Monthly spending and what is left this week need no model', () => {
  const store = open()
  try {
    assert.match(say(store, 'Wie viel hab ich im Dezember ausgegeben?').result!.summary!, /Dezember \d{4}/u)
    assert.match(say(store, 'Wie viel Geld habe ich diesen Monat ausgegeben?').result!.summary!, /Ausgaben/u)
    assert.equal(lookupIntent('Was muss ich diese Woche noch schaffen?'), 'agenda')
  } finally { store.db.close() }
})

test('A fast answer never swallows the second request of a message', () => {
  const store = open()
  try {
    for (const text of ['Setz Brot auf die Liste, lösch den Kinotermin und sag mir meinen Notenschnitt', 'Erinner mich morgen um 10 an den Anruf bei der Bank und wie wird das Wetter morgen?',
      'Wie ist mein Notenschnitt? Und lösch das Kino', 'Hak die Steuer ab und verschieb das Kino auf Donnerstag']) {
      assert.ok(severalRequests(text), text); assert.notEqual(say(store, text).state, 'review', text); assert.equal(reminderDialog([text]), null, text)
    }
    for (const text of ['Setz Brot und Käse auf die Liste', 'Sag mir, wie mein Notenschnitt ist', 'Erinner mich morgen um 10 an Milch und Brot', 'und erinner mich eine Stunde vorher', 'Freitag 10 Uhr Zahnarzt, 45 Minuten', 'Wo stelle ich ein, wann das Briefing kommt?', 'Bitte setz Müsli auf die Liste.'])
      assert.ok(!severalRequests(text), text)
  } finally { store.db.close() }
})
