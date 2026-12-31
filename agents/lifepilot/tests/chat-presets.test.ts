import { fileURLToPath } from 'node:url'
import { phoneScript } from '../../../hub/runtime/mobile.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Store } from '../../../hub/runtime/store.ts'
import { localReply } from '../../../hub/runtime/chat-local.ts'
import { forModel, lookup, lookupIntent, type LookupTools } from '../../../hub/runtime/chat-lookup.ts'
import { presetOf, presets } from '../../../hub/runtime/chat-presets.ts'
import { openDeadlines } from '../../../hub/runtime/chat-overview.ts'
import { planningSettings } from '../../../hub/runtime/planning-settings.ts'
import { saveHolding } from '../../../hub/runtime/depot.ts'
import { newsWish } from '../../../hub/runtime/chat-news.ts'
import { recipeRequest } from '../../../hub/runtime/recipe-preferences.ts'
import { followUpSuggestions, pageQuestions, starterSuggestions } from '../../../hub/ui/chat-suggestions.ts'

const worker = new Set(['news', 'newsTech', 'today', 'free', 'mails', 'weather', 'recipes'])
const open = (work: (store: Store) => void | Promise<void>) => async () => { const store = new Store(':memory:', 'private'); try { await work(store) } finally { store.db.close() } }

test('Every question to tap has a fixed answer without a model', open(store => {
  const phone = [...phoneScript(fileURLToPath(new URL('../../../mobile/app', import.meta.url))).toString('utf8').matchAll(/<div class="chips">\$\{\[([^\]]+)\]/gu)].flatMap(m => [...m[1]!.matchAll(/'([^']+)'/gu)].map(item => item[1]!))
  assert.ok(phone.length >= 4)
  const asked = new Set([...starterSuggestions, ...Object.values(pageQuestions).flat() as string[], ...Object.keys(presets), ...Object.keys(presets).flatMap(text => followUpSuggestions(text)), ...phone])
  for (const text of asked) {
    const key = presetOf(text), local = localReply({ store, text })
    assert.ok(local || key && worker.has(key) || lookupIntent(text), `„${text}“ ginge an das Modell`)
    for (const more of local?.local.more ?? []) assert.ok(presetOf(more) || localReply({ store, text: more }) || lookupIntent(more) || newsWish(more), `Vorschlag „${more}“ ginge an das Modell`)
  }
  assert.ok(recipeRequest('Was koche ich mit meinem Vorrat?')); assert.ok(recipeRequest('Was kann ich heute aus meinem Vorrat kochen?'))
}))

test('What is on today is never read as a clothing question', open(store => {
  assert.equal(localReply({ store, text: 'Was steht heute an?' }), null)
  assert.equal(lookupIntent('Was steht heute an?'), 'agenda'); assert.equal(forModel('Was steht heute an?'), false)
  for (const text of ['Was steht morgen an?', 'Was liegt am Freitag an?', 'Was steht heute alles an']) { assert.equal(localReply({ store, text }), null); assert.ok(forModel(text), text) }
  assert.equal(localReply({ store, text: 'Was ziehe ich heute an?' })?.result.skill, 'outfit')
  assert.equal(localReply({ store, text: 'Was soll ich morgen in der Uni anziehen?' }), null, 'Getippte Fragen versteht das Modell')
  assert.equal(localReply({ store, text: 'Was soll ich morgen in der Uni anziehen?', direct: true })?.result.skill, 'outfit')
}))

test('Deadlines leave out past appointments and sort what is due', open(store => {
  const today = '2026-12-28', add = (title: string, kind: 'task' | 'appointment', date: string) => store.db.prepare("INSERT INTO tasks (id,title,detail,due_date,kind,priority,status,steps,revision,updated_at,category) VALUES (?,?,'',?,?,'normal','open','[]',1,?,'university')").run(randomUUID(), title, date, kind, new Date().toISOString())
  add('Training', 'appointment', '2026-10-07'); add('Vorlesung', 'appointment', '2026-10-08'); add('Hausarbeit', 'task', '2027-01-08'); add('Formular', 'task', '2026-12-20'); add('Statistik Abgabe', 'appointment', '2027-01-29')
  assert.deepEqual(openDeadlines(store, today).map(item => [item.title, item.late]), [['Formular', true], ['Hausarbeit', false], ['Statistik Abgabe', false]])
  const answer = localReply({ store, text: 'Welche Fristen kommen?', today })!
  assert.equal(answer.local.title, '2 Fristen kommen, 1 überfällig'); assert.match(answer.local.lines![0]!, /Formular .*überfällig/u); assert.equal(answer.local.private, true)
}))

test('Free time looks at the calendar of the next seven days', open(async store => {
  const now = new Date('2026-12-28T08:00:00Z')
  const tools = { store, now, ways: { planning: planningSettings(store), context: [], known: [], search: null, transit: null }, mails: async () => [], plan: async () => { throw Error() },
    entries: async () => ({ entries: [{ title: 'Seminar', start: '2026-12-28T09:00:00Z', end: '2026-12-28T17:00:00Z' }], incomplete: false }) } as unknown as LookupTools
  const answer = (await lookup('Wann habe ich 2 Stunden frei?', tools, '2026-12-28'))!
  assert.equal(answer.local.title, 'Da hast du 2 Stunden frei'); assert.match(answer.local.lines![0]!, /^Heute · 18:00–20:00$/u)
}))

test('Depot and budget questions are calculated on the Mac', open(store => {
  saveHolding(store, { name: 'Musterfonds', isin: '', category: 'ETF', sector: 'Technologie', quantity: '10', buyPrice: '100', price: 120, symbol: '' })
  saveHolding(store, { name: 'Beispiel AG', isin: '', category: 'Aktie', sector: 'Technologie', quantity: '4', buyPrice: '100', price: 100, symbol: '' })
  const say = (text: string) => { const answer = localReply({ store, text })!; assert.equal(answer.local.private, true); return [answer.local.title, ...(answer.local.lines ?? []), answer.result.summary].join(' | ').replace(/\u00a0/gu, ' ') }
  assert.match(say('Wie steht mein Depot?'), /^1\.600,00 € im Depot \| Gewinn\/Verlust · \+200,00 € \(\+14,3 %\) \| Musterfonds · 1\.200,00 €/u)
  assert.match(say('Wie ist mein Depot verteilt?'), /ETF · 75 % · 1\.200,00 € \| Aktie · 25 % · 400,00 €/u)
  assert.match(say('Wie hat sich mein Depot in 30 Tagen entwickelt?'), /noch nicht genug Aufzeichnungen/u)
  assert.match(say('Was bleibt mir übrig?'), /noch kein Einkommen/u)
}))
