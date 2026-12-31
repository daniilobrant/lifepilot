import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import { phoneChatRequest, phoneRun, resultLines } from '../../../hub/runtime/phone-chat.ts'
import { Mobile } from '../../../hub/runtime/mobile.ts'
import { Store } from '../../../hub/runtime/store.ts'

const metrics = { wallMs: 1, model: null, cost: null, usage: null }

test('Chat-Auftrag fürs iPhone: Verlauf, Antwort, Rückfragen und Bestätigung, ohne Kontext und Erinnerungen', () => {
  const store = new Store(':memory:', 'private')
  const made = store.create('Trag morgen um 9 Zahnarzt ein, Passwort: geheim123', 'lifepilot', randomUUID(), 'ui')
  store.next()
  store.finish(made.id, { skill: 'appointment', tasks: [{ title: 'Zahnarzt', doneWhen: 'Termin steht', evidence: 'Zahnarzt', kind: 'appointment', date: '2026-12-06T09:00' } as never],
    questions: ['Soll ich 30 Minuten einplanen?'], choices: ['Ja', 'Nein, 60'], summary: 'Ich trage den Zahnarzttermin ein.' }, null, metrics)
  const view = store.present(store.run(made.id))
  const phone = phoneRun(view as never, 'Codex', true)
  assert.equal(phone.messages[0].who, 'du')
  assert.doesNotMatch(JSON.stringify(phone), /geheim123|memory|context|evidence/u)
  assert.deepEqual(phone.messages.at(-1), { who: 'pilot', lines: ['Ich trage den Zahnarzttermin ein.', '• Zahnarzt · So., 6. Dezember · 09:00 Uhr'] })
  assert.deepEqual(phone.questions, ['Soll ich 30 Minuten einplanen?'])
  assert.deepEqual(phone.choices, ['Ja', 'Nein, 60'])
  assert.equal(phone.approval?.kind, 'adopt')
  assert.equal(phone.approval?.google, true)
  assert.equal(phoneRun(view as never, 'Codex', false).approval?.google, false)
  assert.deepEqual(resultLines(null), [])
})

test('Chat-Anfragen vom iPhone werden streng geprüft', () => {
  const id = randomUUID()
  assert.deepEqual(phoneChatRequest({ op: 'send', text: ' Hallo ' }), { op: 'send', text: 'Hallo' })
  assert.deepEqual(phoneChatRequest({ op: 'send', text: 'Ja', run: id, turn: 1 }), { op: 'send', text: 'Ja', run: id, turn: 1 })
  assert.deepEqual(phoneChatRequest({ op: 'decide', run: id, approval: id, decision: 'approve', google: true, overlapToken: id }),
    { op: 'decide', run: id, approval: id, decision: 'approve', google: true, overlapToken: id })
  for (const bad of [{ op: 'send', text: '' }, { op: 'send', text: 'x'.repeat(4001) }, { op: 'send', text: 'a', run: 'kaputt', turn: 0 }, { op: 'decide', run: id, approval: id, decision: 'maybe' },
    { op: 'view', runs: [] }, { op: 'view', runs: ['../x'] }, { op: 'delete', run: id }, null, 'text'])
    assert.throws(() => phoneChatRequest(bad), /Ungültige Chat-Anfrage/u, JSON.stringify(bad))
})

test('iPhone-Server: Chat nur mit Schreibnachweis und Bereich „Pilot“, nur eigene Aufträge', async t => {
  const store = new Store(':memory:', 'private')
  const folder = mkdtempSync(join(tmpdir(), 'lp-chat-')), port = 45397
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  const seen: { op: string, own: string[] }[] = []
  const foreign = randomUUID(), mine = randomUUID()
  mobile.connect({ chat: async (req, own) => { seen.push({ op: req.op, own: [...own] }); return req.op === 'send' ? { started: mine, run: { id: mine } } : { runs: own } } })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['tasks'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const write = createHmac('sha256', Buffer.from(mobile.pairing(), 'base64url')).update('lifepilot-phone-write').digest('base64url')
  const post = (body: unknown, token = write) => new Promise<{ status: number, body: string }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: '/chat', method: 'POST', headers: { host: 'mac.beispiel.ts.net', 'content-type': 'application/json', 'x-lifepilot-write': token } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk); res.on('end', () => resolve({ status: res.statusCode ?? 0, body: text }))
    })
    req.on('error', reject); req.end(JSON.stringify(body))
  })
  assert.equal((await post({ op: 'list' })).status, 403)
  await mobile.update(['tasks', 'pilot'], async () => ({}))
  assert.equal((await post({ op: 'list' }, 'falsch')).status, 403)
  assert.equal((await post({ op: 'send', text: '' })).status, 400)
  const sent = await post({ op: 'send', text: 'Was steht morgen an?' })
  assert.equal(sent.status, 200)
  assert.equal(JSON.parse(sent.body).started, undefined)
  const listed = JSON.parse((await post({ op: 'view', runs: [foreign, mine] })).body)
  assert.deepEqual(listed.runs, [mine])
  assert.deepEqual(seen.map(entry => entry.op), ['send', 'view'])
  assert.deepEqual(seen[1].own, [mine])
})

test('Im Chat: ganze Einkaufsliste oder ganzen Vorrat leeren, erst nach Bestätigung, Neues bleibt', async () => {
  const { putGrocery, groceryOverview } = await import('../../../hub/runtime/grocery.ts')
  const store = new Store(':memory:', 'private')
  for (const name of ['Milch', 'Brot']) putGrocery(store, 'shopping', { name })
  for (const name of ['Reis', 'Nudeln', 'Salz']) putGrocery(store, 'stock', { name })
  const ask = (intent: 'shop_clear' | 'stock_clear') => {
    const made = store.create(intent === 'shop_clear' ? 'Leere meine Einkaufsliste' : 'Entferne meinen ganzen Vorrat', 'lifepilot', randomUUID(), 'ui')
    store.next()
    store.finish(made.id, { skill: 'grocery', skillData: { groceryIntent: intent, title: null, items: [], steps: [], totalCents: null }, tasks: [], questions: [] } as never, null, metrics)
    return store.present(store.run(made.id))
  }
  const stock = ask('stock_clear')
  assert.equal(stock.groceryChange?.write, 'remove_stock')
  const phone = phoneRun(stock as never, 'Codex', false)
  assert.equal(phone.approval?.yes, 'Vorrat leeren')
  assert.ok(phone.messages.at(-1)!.lines.includes('Vorrat leeren (3)'))
  assert.equal(groceryOverview(store).stock.length, 3)
  putGrocery(store, 'stock', { name: 'Zucker' })
  store.decide(stock.id, stock.approvals.find(item => item.state === 'pending')!.id as string, 'approve', 'ui')
  assert.deepEqual(groceryOverview(store).stock.map(item => item.name), ['Zucker'])
  const list = ask('shop_clear')
  assert.equal(list.groceryChange?.write, 'remove')
  store.decide(list.id, list.approvals.find(item => item.state === 'pending')!.id as string, 'deny', 'ui')
  assert.equal(groceryOverview(store).shopping.length, 2)
  const again = ask('shop_clear')
  store.decide(again.id, again.approvals.find(item => item.state === 'pending')!.id as string, 'approve', 'ui')
  assert.equal(groceryOverview(store).shopping.length, 0)
  assert.equal(ask('shop_clear').groceryChange?.write, null)
})

test('Terminserie, Reise, Outfit und E-Mail-Durchlauf erscheinen am iPhone wie am Mac, der Kleiderschrank bleibt am Mac', () => {
  const base = { id: '11111111-2222-4333-8444-555555555555', state: 'review', turn: 0, input: 'x', created_at: '2026-12-06T10:00:00Z', followups: [],
    approvals: [{ id: 'a', action: 'adopt', state: 'pending' }] }
  const series = phoneRun({ ...base, result: { skill: 'calendar_series', tasks: [], questions: [], summary: 'Ich lege die Serie an.' },
    seriesChange: { operation: 'create', definition: { title: 'Fußballtraining', weekdays: [2, 4], startDate: '2026-12-08', endDate: '2027-01-31', startTime: '19:00', endTime: '20:30' },
      blocks: [{ date: '2026-12-08' }, { date: '2026-12-10' }], skipped: [{ date: '2026-12-24', name: 'Heiligabend' }], conflicts: [] } } as never, 'Codex', false)
  const text = series.messages.at(-1)!.lines.join('\n')
  assert.match(text, /Neue Serie: Fußballtraining/u); assert.match(text, /Di, Do · 19:00–20:30 · ab 08\.12\.2026 bis 31\.01\.2027/u)
  assert.match(text, /2 Termine/u); assert.match(text, /Ausgelassen: 24\.12\.2026 Heiligabend/u)
  assert.equal(series.approval?.yes, 'Serie anlegen'); assert.equal(series.mac, '')
  const travel = phoneRun({ ...base, approvals: [], state: 'accepted', result: { skill: 'travel', tasks: [], questions: [],
    skillData: { intent: 'draft', destination: 'Lissabon', departure: 'Stuttgart', start: '2027-03-01', end: '2027-03-05', people: 2, maxLeave: null, detail: null, transport: null, luggage: null } } } as never, 'Codex', false)
  assert.match(travel.messages.at(-1)!.lines[0], /Reise: Lissabon · 01\.03\.2027–05\.03\.2027 · 2 Personen · ab Stuttgart/u)
  assert.match(travel.mac, /Urlaubsplaner/u)
  const outfit = phoneRun({ ...base, approvals: [], state: 'accepted', result: { skill: 'outfit', tasks: [], questions: [],
    skillData: { place: 'Stuttgart', date: '2026-12-12', occasion: 'Weihnachtsfeier' } } } as never, 'Codex', false)
  assert.match(outfit.messages.at(-1)!.lines[0], /Outfit: Weihnachtsfeier · 12\.12\.2026 · Stuttgart/u)
  assert.match(outfit.mac, /Kleiderschrank bleibt auf dem Mac/u)
  const inbox = phoneRun({ ...base, approvals: [], result: { skill: 'inbox_refresh', tasks: [], questions: [] } } as never, 'Codex', false)
  assert.equal(inbox.action, 'inbox')
  assert.deepEqual(phoneChatRequest({ op: 'inbox', run: base.id }), { op: 'inbox', run: base.id })
  assert.throws(() => phoneChatRequest({ op: 'inbox', run: 'x' }))
})

test('Anhang im iPhone-Chat: geprüfte Textquelle, nur für einen neuen Auftrag', () => {
  const note = { name: 'Rechnung.pdf', text: 'Rechnung 42 €' }
  assert.deepEqual(phoneChatRequest({ op: 'send', text: 'Erfasse das', note }), { op: 'send', text: 'Erfasse das', note })
  assert.throws(() => phoneChatRequest({ op: 'send', text: 'x', note: { name: 'a.exe', text: 'y' } }))
  assert.throws(() => phoneChatRequest({ op: 'send', text: 'x', note, run: '11111111-2222-4333-8444-555555555555', turn: 0 }))
  assert.throws(() => phoneChatRequest({ op: 'send', text: 'x', note: { name: 'a.txt', text: 'y'.repeat(9000) } }))
})

test('Reiseänderung am iPhone: Ja/Nein statt „am Mac“, nur gültige Anfragen', () => {
  const base = { id: '11111111-2222-4333-8444-555555555555', state: 'accepted', turn: 3, input: 'x', created_at: '2026-12-06T10:00:00Z', followups: [], approvals: [] }
  const change = phoneRun({ ...base, result: { skill: 'travel', tasks: [], questions: [], summary: 'Am 15.12. La Sóller ersetzen.',
    skillData: { intent: 'change', destination: 'Mallorca', start: '2026-12-15', detail: 'Ändern: Sóller | Valldemossa einplanen' } } } as never, 'Codex', false)
  assert.equal(change.action, 'trip'); assert.equal(change.mac, '')
  const offer = '22222222-3333-4444-8555-666666666666'
  assert.deepEqual(phoneChatRequest({ op: 'tripDecide', run: base.id, offer, approved: true }), { op: 'tripDecide', run: base.id, offer, approved: true })
  assert.throws(() => phoneChatRequest({ op: 'tripDecide', run: base.id, offer, approved: 'ja' }))
  assert.deepEqual(phoneChatRequest({ op: 'trip', run: base.id }), { op: 'trip', run: base.id })
  assert.throws(() => phoneChatRequest({ op: 'trip', run: base.id, trip: 'x' }))
})

test('Part headlines on the phone never show an area that is not shared', () => {
  const run = { id: 'a', turn: 0, input: 'Lösch das Kino und sag mir meinen Schnitt', state: 'accepted', error: null, approvals: [], followups: [], result: { tasks: [], questions: [], summary: null } }
  const child = { ...run, id: 'b', local: { area: 'uni', open: { page: 'Unirechner', label: 'Unirechner öffnen' } }, result: { tasks: [], questions: [], summary: 'Dein aktueller Schnitt ist 1,8.' } }
  const closed = JSON.stringify(phoneRun(run as never, 'Claude', false, [child] as never, ['calendar']))
  assert.doesNotMatch(closed, /1,8/u); assert.match(closed, /Antwort am Mac/u)
  const shared = phoneRun(run as never, 'Claude', false, [child] as never, ['calendar', 'uni'])
  assert.equal(shared.parts![0]!.title, 'Unirechner'); assert.match(JSON.stringify(shared), /1,8/u)
})
