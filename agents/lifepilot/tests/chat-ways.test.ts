import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { answerWay, matchingPlaces, modeFromAnswer, planWays, type WayTools } from '../../../hub/runtime/chat-ways.ts'
import { dayPlan, withTransit } from '../../../hub/runtime/day-plan.ts'
import { eventPlace } from '../../../hub/runtime/event-places.ts'
import { planningSettings } from '../../../hub/runtime/planning-settings.ts'
import { phoneRun } from '../../../hub/runtime/phone-chat.ts'
import { parseTransit } from '../../../hub/connectors/transit.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { modelDialogue } from '../../../hub/runtime/model-payload.ts'
import { berlinInstant, type Result } from '../tools/validate.ts'

const metrics = { wallMs: 0, model: null, usage: null, cost: null }
const hit = (label: string, lat: number, lon: number) => ({ label, detail: 'Musterstraße 1 · Deutschland', lat, lon })
const cinemas = [hit('Filmhaus, 79098 Freiburg im Breisgau', 47.996, 7.849), hit('Filmhaus, 77652 Offenburg', 48.473, 7.944)]
const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10)
const input = `Am ${day} um 20 Uhr Kino Dune im Filmhaus Freiburg`
const cinema = (extra: object = {}): Result => ({ skill: 'appointment', skillData: null, tasks: [{ title: 'Kino: Dune', doneWhen: 'Film gesehen', evidence: 'Kino Dune', kind: 'appointment', date: day, category: 'leisure', steps: [],
  blocks: [{ start: day + 'T20:00', minutes: 150, weeks: 1 }], place: 'Filmhaus Freiburg', travel: null, ...extra }], questions: [], actions: [], advice: [], summary: null, correctedInput: null })
const planning = (store: Store) => ({ ...planningSettings(store), home: { label: 'Zuhause', lat: 48.02, lon: 7.86 } })
const arrive = new Date(Date.parse(berlinInstant(day + 'T20:00')) - 5 * 60_000).toISOString(), leave = new Date(Date.parse(arrive) - 25 * 60_000).toISOString()
const route = { leave, arrive, legs: [{ mode: 'tram' as const, line: '4', from: 'Musterplatz', to: 'Stadttheater', start: leave, end: arrive }] }
const tools = (store: Store, extra: Partial<WayTools> = {}): WayTools => ({ planning: planning(store), context: [], known: [], search: async () => cinemas, transit: async () => route, ...extra })

test('A place fits only when every named word matches; several branches stay several', () => {
  assert.deepEqual(matchingPlaces('Kino Filmhaus Freiburg', cinemas).map(entry => entry.label), [cinemas[0]!.label])
  assert.equal(matchingPlaces('Filmhaus', cinemas).length, 2)
  assert.equal(matchingPlaces('Filmhaus Hamburg', cinemas).length, 0)
  for (const [text, mode] of [['Bus und Bahn', 'transit'], ['mit den Öffis', 'transit'], ['Auto', 'car'], ['Zu Fuß', 'foot'], ['mit dem Fahrrad', 'bike'], ['nicht mit dem Auto', null], ['verschieb es auf 21 Uhr', null], ['Bus oder Auto?', null]] as const) assert.equal(modeFromAnswer(text), mode, text)
})

test('Pilot asks how to get there, then shows the connection and saves the place with the appointment', async () => {
  const store = new Store(':memory:', 'private')
  try {
    const run = store.create(input, 'lifepilot', randomUUID(), 'ui'), next = store.next()!
    const first = await planWays(cinema(), tools(store))
    assert.match(first.result.questions[0]!, /^Wie kommst du hin\?/u)
    assert.deepEqual(first.result.choices, ['Bus und Bahn', 'Auto', 'Zu Fuß', 'Fahrrad'])
    store.finish(next.id, first.result, null, metrics, [], new Map([[first.result, first.state!]]))
    assert.equal(store.workspace.list().length, 0)
    store.followup(run.id, 'Bus und Bahn', randomUUID(), 0, 'ui', false)
    const again = store.next()!
    // Weder Koordinaten noch Verbindung gehen an das Modell.
    assert.doesNotMatch(JSON.stringify(modelDialogue(again.payload)), /47\.996|48\.02|Stadttheater/u)
    const done = (await answerWay(store.openWay(run.id), 'Bus und Bahn', tools(store)))!
    store.finish(again.id, done.result, null, metrics, [], new Map([[done.result, done.state]]))
    const view = store.present(store.run(run.id))
    assert.equal(view.ways[0]!.minutes, 25); assert.equal(view.ways[0]!.leave, leave)
    assert.doesNotMatch(JSON.stringify(view.ways), /"lat"|"lon"/u)
    const lines = phoneRun(view as never, 'Claude', false).messages.at(-1)!.lines.join('\n')
    assert.match(lines, /Los um .* 25 Min\. mit Bus und Bahn/u); assert.match(lines, /Tram 4 ab Musterplatz/u); assert.doesNotMatch(lines, /47\.99/u)
    store.decide(run.id, String(view.approvals.find(item => item.state === 'pending')!.id), 'approve', 'ui')
    const task = store.workspace.list()[0]!, saved = eventPlace(store, planning(store), task.id)
    assert.equal(saved.label, cinemas[0]!.label); assert.equal(saved.mode, 'transit'); assert.equal(saved.lat, 47.996)
  } finally { store.db.close() }
})

test('Ambiguous places are asked first; an answer that is a new request goes to the model', async () => {
  const store = new Store(':memory:', 'private')
  try {
    const open = await planWays(cinema({ place: 'Filmhaus', travel: 'car' }), tools(store))
    assert.equal(open.result.tasks.length, 0); assert.deepEqual(open.result.choices, cinemas.map(entry => entry.label))
    assert.equal(await answerWay(open.state, 'Verschieb das lieber auf 21 Uhr', tools(store)), undefined)
    const picked = (await answerWay(open.state, 'Offenburg', tools(store)))!
    assert.equal(picked.result.tasks.length, 1); assert.equal(picked.state.ways[0]!.label, cinemas[1]!.label); assert.equal(picked.state.ways[0]!.mode, 'car'); assert.ok(picked.state.ways[0]!.leave)
    const none = (await answerWay(open.state, 'Ohne Ort eintragen', tools(store)))!
    assert.equal(none.result.tasks.length, 1); assert.equal(none.state.ways.length, 0)
    // Bekannte Orte brauchen kein Netz; ohne erreichbare Suche bleibt der Text erhalten.
    const known = await planWays(cinema({ travel: 'foot' }), tools(store, { known: cinemas, search: async () => { throw new Error('Netz') } }))
    assert.equal(known.state!.ways[0]!.lat, 47.996)
    const offline = await planWays(cinema(), tools(store, { search: async () => { throw new Error('Netz') } }))
    assert.equal(offline.result.tasks.length, 1); assert.equal(offline.state!.ways[0]!.label, 'Filmhaus Freiburg')
    const blocked = await planWays(cinema({ travel: 'transit' }), tools(store, { transit: async () => null }))
    assert.match(blocked.state!.ways[0]!.note!, /Geschätzt/u); assert.ok(blocked.state!.ways[0]!.minutes)
  } finally { store.db.close() }
})

test('A place can be added to an existing appointment; the answer about the way needs no second approval', async () => {
  const store = new Store(':memory:', 'private')
  try {
    const task = store.workspace.add(null, { title: 'Zahnarzt', detail: '', kind: 'appointment', date: day, category: 'leisure' }, 'ui')
    store.workspace.addSchedule(task.id, 'slot', berlinInstant(day + 'T10:00'), berlinInstant(day + 'T10:45'), 'ui', true)
    assert.equal(store.create('Wo ist der Zahnarzt?', 'lifepilot', randomUUID(), 'ui').state, 'queued')
    store.finish(store.next()!.id, { tasks: [], questions: [], summary: 'Kein Ort hinterlegt.' }, null, metrics)
    const run = store.create('Der Zahnarzt ist im Filmhaus Freiburg', 'lifepilot', randomUUID(), 'ui')
    assert.equal(run.state, 'permission')
    store.decide(run.id, String(run.approvals[0]!.id), 'approve', 'ui')
    const next = store.next()!
    const answer: Result = { skill: null, skillData: null, tasks: [], questions: [], advice: [], summary: null, correctedInput: null, actions: [{ kind: 'place', target: task.id, value: 'Filmhaus Freiburg', duration: null, reason: 'Ort genannt', tags: [], travel: null }] }
    const asked = await planWays(answer, tools(store, { context: next.payload.context }))
    store.finish(next.id, asked.result, null, metrics, [], new Map([[asked.result, asked.state!]]))
    assert.equal(store.followup(run.id, 'Auto', randomUUID(), 0, 'ui', false).state, 'queued')
    const again = store.next()!
    assert.deepEqual(again.payload.context, [])
    const done = (await answerWay(store.openWay(run.id), 'Auto', tools(store)))!
    assert.equal(done.state.ways[0]!.start, berlinInstant(day + 'T10:00'))
    store.finish(again.id, done.result, null, metrics, [], new Map([[done.result, done.state]]))
    const view = store.present(store.run(run.id))
    store.decide(run.id, String(view.approvals.find(item => item.state === 'pending')!.id), 'approve', 'ui')
    const saved = eventPlace(store, planning(store), task.id)
    assert.equal(saved.label, cinemas[0]!.label); assert.equal(saved.mode, 'car'); assert.equal(store.workspace.list().length, 1)
  } finally { store.db.close() }
})

test('The day plan replaces the estimate with the current connection for chosen places', async () => {
  const store = new Store(':memory:', 'private')
  try {
    const settings = planning(store), start = berlinInstant(day + 'T20:00')
    const entries = [{ title: 'Kino', start, place: { label: 'Filmhaus', minutes: 40, transit: { from: { lat: 48.02, lon: 7.86 }, to: { lat: 47.996, lon: 7.849 } } } }]
    const base = dayPlan(settings, settings.routine, entries, day)
    assert.equal(base.departures[0]!.minutes, 40)
    const live = await withTransit(base, settings, settings.routine, async () => route, new Date(), entries)
    assert.equal(live.departures[0]!.minutes, 25); assert.equal(live.departures[0]!.leave, leave)
    assert.doesNotMatch(JSON.stringify(live), /47\.996/u)
  } finally { store.db.close() }
})

test('A frequent line returns many options; the latest one that still fits wins', () => {
  const at = (minutes: number) => new Date(Date.UTC(2027, 0, 14, 17, minutes)).toISOString()
  const itineraries = Array.from({ length: 19 }, (_, index) => ({ startTime: at(index * 5), endTime: at(index * 5 + 20), legs: [{ mode: 'TRAM', routeShortName: '3', from: { name: 'Musterplatz' }, to: { name: 'Stadttheater' }, startTime: at(index * 5), endTime: at(index * 5 + 20) }] }))
  assert.equal(parseTransit({ itineraries }, at(110))!.leave, at(90))
})
