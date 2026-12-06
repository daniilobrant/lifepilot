import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createECDH, createHmac, randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import { buildSnapshot, unseal } from '../../../hub/runtime/mobile-snapshot.ts'
import { applyPhoneOps, resolveConflict, type SyncMemory } from '../../../hub/runtime/mobile-sync.ts'
import { Mobile } from '../../../hub/runtime/mobile.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { taskBoard } from '../../../hub/runtime/tasks-board.ts'
import { groceryOverview, putGrocery } from '../../../hub/runtime/grocery.ts'
import { financeOverview } from '../../../hub/runtime/finance.ts'
import { changeTrip, previewTrip, saveTrip, trip } from '../../../hub/runtime/trips.ts'
import { simpleQuestion } from '../../../hub/adapters/codex.ts'

const draft = { destination: 'Beispielstadt, Deutschland', departure: 'Musterstadt', start: '2027-05-06', end: '2027-05-09', people: 2, interests: 'Wandern', transport: 'rail' }
const memory = (): SyncMemory => ({ done: [], ids: {} })
let n = 0
const op = (value: Record<string, unknown>) => ({ op: 'opopop' + String(++n).padStart(4, '0'), ...value })

test('Aufgaben vom iPhone: anlegen, ändern, abhaken und entfernen, auch mit vorläufiger Kennung', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  const result = applyPhoneOps(store, [
    op({ type: 'task.add', id: 'new-a1', title: 'Hausarbeit abgeben', area: 'uni', due: '2026-12-10' }),
    op({ type: 'task.edit', ref: 'new-a1', rev: 0, title: 'Hausarbeit hochladen', due: '2026-12-11' }),
    op({ type: 'task.edit', ref: 'new-a1', rev: 0, area: 'arbeit' }),
  ], mem)
  assert.equal(result.applied, 3)
  assert.equal(result.conflicts, undefined)
  const item = taskBoard(store, '2026-12-01').find(entry => entry.title === 'Hausarbeit hochladen')!
  assert.equal(item.due_date, '2026-12-11')
  assert.equal(item.area, 'arbeit')
  applyPhoneOps(store, [op({ type: 'task.check', ref: 'new-a1', done: true }), op({ type: 'task.remove', ref: 'new-a1', rev: 0 })], mem)
  assert.equal(taskBoard(store, '2026-12-01').some(entry => entry.source_ref === item.source_ref), false)
  assert.deepEqual(applyPhoneOps(store, [op({ type: 'task.add', title: 'Ohne Bereich' })], mem, ['shop']).skipped, ['Dieser Bereich ist nicht für das iPhone freigegeben.'])
})

test('Konflikt: am Mac geänderte Aufgabe wird nicht überschrieben, sondern wartet auf die Entscheidung', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  const made = store.workspace.add(null, { title: 'Bericht', detail: '', date: '2026-12-05', kind: 'task', category: 'work' }, 'ui')
  const seen = buildSnapshot(store, ['tasks'], new Date('2026-12-01T10:00:00Z')).tasks[0]
  assert.equal(seen.editable, true)
  store.workspace.update(made.id, made.revision, { title: 'Bericht (Mac)' }, 'ui')
  const result = applyPhoneOps(store, [op({ type: 'task.edit', ref: seen.id, rev: seen.rev, title: 'Bericht (iPhone)' })], mem)
  assert.equal(result.conflicts, 1)
  assert.equal(store.workspace.get(made.id).title, 'Bericht (Mac)')
  assert.match(mem.conflicts![0].phone, /iPhone/u)
  assert.match(mem.conflicts![0].mac, /Mac/u)
  resolveConflict(store, mem, mem.conflicts![0].id, 'phone')
  assert.equal(store.workspace.get(made.id).title, 'Bericht (iPhone)')
  assert.equal(mem.conflicts!.length, 0)
  assert.throws(() => resolveConflict(store, mem, 'gibt-es-nicht', 'mac'), { status: 404 })
})

test('Menge: hat der Mac sie selbst geändert, gewinnt keiner stillschweigend', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  const milk = putGrocery(store, 'shopping', { name: 'Milch', quantity: '1 l' })
  putGrocery(store, 'shopping', { ...groceryOverview(store).shopping[0], quantity: '2 l' }, milk.id)
  const result = applyPhoneOps(store, [op({ type: 'shop.edit', id: milk.id, quantity: '3 l', was: '1 l' })], mem)
  assert.equal(result.conflicts, 1)
  assert.equal(groceryOverview(store).shopping[0].quantity, '2 l')
  resolveConflict(store, mem, mem.conflicts![0].id, 'mac')
  assert.equal(groceryOverview(store).shopping[0].quantity, '2 l')
})

test('Reise vom iPhone: Tagespunkte verschieben, entfernen und Tagestitel ändern, nacheinander ohne Fehlkonflikt', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  const saved = saveTrip(store, previewTrip(draft).id)
  const withItems = changeTrip(store, saved.id, saved.revision, { kind: 'activity', date: draft.start, period: 'Vormittag', text: 'Fiktives Museum' })
  const snapshot = buildSnapshot(store, ['travel'])
  const seen = snapshot.travel[0], museum = seen.days[0].activities.find((a: { text: string }) => a.text === 'Fiktives Museum')
  assert.equal(seen.rev, withItems.revision)
  assert.ok(museum.id)
  const result = applyPhoneOps(store, [
    op({ type: 'trip.move', trip: seen.id, rev: seen.rev, items: [museum.id], date: '2027-05-08', period: 'Nachmittag' }),
    op({ type: 'trip.title', trip: seen.id, rev: seen.rev, date: '2027-05-08', title: 'Museumstag' }),
  ], mem)
  assert.equal(result.applied, 2)
  const after = trip(store, saved.id)
  assert.equal(after.days[2].title, 'Museumstag')
  assert.equal(after.days[2].activities.find(a => a.id === museum.id)?.period, 'Nachmittag')
  // Ändert der Mac die Reise dazwischen, wartet die nächste iPhone-Änderung auf eine Entscheidung.
  changeTrip(store, saved.id, after.revision, { kind: 'stay', text: 'Fiktives Hotel', address: 'Musterweg' })
  assert.equal(applyPhoneOps(store, [op({ type: 'trip.remove', trip: seen.id, rev: seen.rev, items: [museum.id] })], mem).conflicts, 1)
  assert.ok(trip(store, saved.id).days[2].activities.some(a => a.id === museum.id))
})

test('Ausgaben, Terminwünsche und Aufträge an Pilot vom iPhone', () => {
  const store = new Store(':memory:', 'private'), mem = memory(), asked: string[] = []
  const result = applyPhoneOps(store, [
    op({ type: 'money.add', title: 'Mittagessen', cents: 1250, date: '2026-12-03', category: 'Essen & Trinken' }),
    op({ type: 'event.add', title: 'Zahnarzt', day: '2026-12-09', start: '09:30', end: '10:00' }),
    op({ type: 'pilot.ask', text: 'Was steht morgen an?' }),
    op({ type: 'money.add', title: 'Unsinn', cents: -5 }),
  ], mem, undefined, { ask: text => { asked.push(text); return randomUUID() } })
  assert.equal(result.applied, 3)
  assert.deepEqual(result.skipped, ['Ungültiger Betrag.'])
  assert.equal(financeOverview(store, '2026-12', '2026-12-03').entries.find(entry => entry.title === 'Mittagessen')?.cents, 1250)
  assert.deepEqual(asked, ['Trag bitte einen Termin ein: „Zahnarzt“ am 09.12.2026 von 09:30 bis 10:00.', 'Was steht morgen an?'])
  assert.equal(mem.asks!.length, 2)
  // Ohne Pilot am Mac kommt nichts durch.
  assert.deepEqual(applyPhoneOps(store, [op({ type: 'pilot.ask', text: 'Hallo?' })], mem).skipped, ['Pilot ist am Mac gerade nicht verfügbar.'])
  const data = buildSnapshot(store, ['pilot'], new Date(), { asks: [{ text: 'Was steht morgen an?', at: '2026-12-03T10:00:00Z', state: 'Erledigt', answer: 'Morgen um 9 Uhr Vorlesung.' }] })
  assert.equal(data.pilot[0].answer, 'Morgen um 9 Uhr Vorlesung.')
})

test('iPhone-Server: unveränderter Stand kommt als 304, Siri nur eingeschaltet und mit eigenem Schlüssel, Automatik nach Ruhepause', async t => {
  const store = new Store(':memory:', 'private')
  store.workspace.add(null, { title: 'Abgabe', detail: '', date: '2026-12-05', kind: 'task', category: 'university' }, 'ui')
  const folder = mkdtempSync(join(tmpdir(), 'lp-two-way-')), port = 45393
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  mobile.connect({ speak: async () => 'Los um 10:17 zur Uni, für Vorlesung um 11:10.' })
  mobile.setup('mac.beispiel.ts.net')
  assert.equal(mobile.status().areas.includes('pilot'), false)
  await mobile.update(['tasks'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const get = (path: string, headers: Record<string, string> = {}) => new Promise<{ status: number, etag: string, body: string }>((resolve, reject) =>
    request({ host: '127.0.0.1', port, path, headers: { host: 'mac.beispiel.ts.net', ...headers } }, res => {
      let body = ''; res.setEncoding('utf8'); res.on('data', chunk => body += chunk); res.on('end', () => resolve({ status: res.statusCode ?? 0, etag: String(res.headers.etag ?? ''), body }))
    }).on('error', reject).end())
  const first = await get('/data.bin')
  assert.equal(first.status, 200)
  assert.ok(first.etag)
  assert.equal((await get('/data.bin', { 'if-none-match': first.etag })).status, 304)
  // Siri: aus, falscher Schlüssel, richtig.
  const token = createHmac('sha256', Buffer.from(mobile.pairing(), 'base64url')).update('lifepilot-phone-shortcut').digest('base64url').slice(0, 32)
  assert.equal((await get('/siri?t=' + token)).status, 403)
  assert.throws(() => mobile.shortcutUrl(), { status: 409 })
  mobile.setOptions({ shortcut: true })
  assert.equal((await get('/siri?t=falsch')).status, 403)
  const spoken = await get('/siri?t=' + token)
  assert.equal(spoken.status, 200)
  assert.equal(spoken.body, 'Los um 10:17 zur Uni, für Vorlesung um 11:10.')
  assert.equal(mobile.shortcutUrl(), 'https://mac.beispiel.ts.net/siri?t=' + token)
  mobile.setOptions({ shortcut: false })
  assert.equal((await get('/siri?t=' + token)).status, 403)
  // Automatik: nach einer Änderung erst nach 20 Sekunden Ruhe, dann neuer Stand.
  const key = new Uint8Array(Buffer.from(mobile.pairing(), 'base64url'))
  store.workspace.add(null, { title: 'Neu am Mac', detail: '', date: '2026-12-06', kind: 'task', category: 'work' }, 'ui')
  const now = Date.now()
  assert.equal(await mobile.auto(async () => ({}), now), false)
  assert.equal(await mobile.auto(async () => ({}), now + 21_000), true)
  assert.ok((await unseal(readFileSync(join(folder, 'mobile/data.bin')), key)).tasks.some((task: { title: string }) => task.title === 'Neu am Mac'))
  assert.notEqual((await get('/data.bin', { 'if-none-match': first.etag })).status, 304)
  mobile.setOptions({ auto: false })
  assert.equal(mobile.status().auto, false)
  store.workspace.add(null, { title: 'Noch eine', detail: '', date: '2026-12-07', kind: 'task', category: 'work' }, 'ui')
  assert.equal(await mobile.auto(async () => ({}), now + 60 * 60_000), false)
})

test('Schnelles Nachdenken nur bei reinen Fragen ohne Änderungswunsch', () => {
  for (const text of ['Was steht heute an?', 'Welche Fristen kommen?', 'Wie wird das Wetter morgen?']) assert.equal(simpleQuestion(text), true, text)
  for (const text of ['Trag mir morgen Zahnarzt ein', 'Kannst du den Termin verschieben?', 'Plan mir eine Reise nach Rom', 'Wann habe ich 2 Stunden frei?', 'Erinnere mich an die Abgabe?', 'x'.repeat(200) + '?'])
    assert.equal(simpleQuestion(text), false, text)
})

test('Kassenbon vom iPhone: einmal buchen, Artikel nur mit freigegebenem Einkauf in den Vorrat', () => {
  const store = new Store(':memory:', 'private'), mem = memory(), operation = 'a1b2c3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6'
  const receipt = { type: 'money.receipt', operation, title: 'Einkauf', cents: 2345, date: '2026-12-04', rows: ['Haferflocken', 'Milch'] }
  assert.equal(applyPhoneOps(store, [op(receipt)], mem, undefined, { stock: true }).applied, 1)
  assert.equal(financeOverview(store, '2026-12', '2026-12-04').entries.find(entry => entry.cents === 2345)?.category, 'Lebensmittel & Einkauf')
  assert.deepEqual(groceryOverview(store).stock.map(item => item.name).sort(), ['Haferflocken', 'Milch'])
  assert.deepEqual(applyPhoneOps(store, [op(receipt)], mem, undefined, { stock: true }).skipped, ['Dieser Kassenbon ist schon gebucht.'])
  const other = new Store(':memory:', 'private')
  applyPhoneOps(other, [op({ ...receipt })], memory(), undefined, { stock: false })
  assert.equal(groceryOverview(other).stock.length, 0)
  assert.deepEqual(applyPhoneOps(other, [op({ ...receipt, operation: 'kein-format', cents: 5 })], memory()).skipped, ['Ungültiger Kassenbon.'])
})

test('iPhone-Server: Kassenbon-Foto nur als JPEG mit Schreibnachweis und Finanzen; Mitteilungs-Abo nur eingeschaltet und nur Apple', async t => {
  const store = new Store(':memory:', 'private')
  const folder = mkdtempSync(join(tmpdir(), 'lp-two-way-')), port = 45396
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  const scanned: number[] = []
  mobile.connect({ receipt: async photo => { scanned.push(photo.length); return { cents: 1999, date: '2026-12-04', rows: ['Brot'] } } })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['money', 'shop'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const key = new Uint8Array(Buffer.from(mobile.pairing(), 'base64url'))
  const write = createHmac('sha256', Buffer.from(mobile.pairing(), 'base64url')).update('lifepilot-phone-write').digest('base64url')
  const post = (path: string, type: string, body: Buffer | string, token = write) => new Promise<{ status: number, body: string }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method: 'POST', headers: { host: 'mac.beispiel.ts.net', 'content-type': type, 'x-lifepilot-write': token } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk); res.on('end', () => resolve({ status: res.statusCode ?? 0, body: text }))
    })
    req.on('error', reject); req.end(body)
  })
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2000, 1)])
  assert.equal((await post('/receipt', 'image/jpeg', jpeg, 'falsch')).status, 403)
  assert.equal((await post('/receipt', 'image/jpeg', Buffer.alloc(2000, 1))).status, 400)
  const answer = await post('/receipt', 'image/jpeg', jpeg)
  assert.equal(answer.status, 200)
  const scan = JSON.parse(answer.body)
  assert.equal(scan.cents, 1999)
  assert.match(scan.operation, /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u)
  assert.deepEqual(scanned, [jpeg.length])
  // Mitteilungen: erst nach dem Einschalten am Mac, nur Apples Push-Dienst.
  const phoneKey = createECDH('prime256v1'); phoneKey.generateKeys()
  const subscription = { endpoint: 'https://web.push.apple.com/QGuQyavXut', p256dh: phoneKey.getPublicKey().toString('base64url'), auth: Buffer.alloc(16, 3).toString('base64url') }
  assert.equal((await post('/push', 'application/json', JSON.stringify(subscription))).status, 409)
  mobile.setOptions({ push: true })
  assert.equal(mobile.status().push.enabled, true)
  await mobile.update(['money', 'shop'], async () => ({}))
  assert.ok((await unseal(readFileSync(join(folder, 'mobile/data.bin')), key)).push.key)
  assert.equal((await post('/push', 'application/json', JSON.stringify({ ...subscription, endpoint: 'https://evil.example.com/x' }))).status, 400)
  assert.equal((await post('/push', 'application/json', JSON.stringify({ ...subscription, p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 2)]).toString('base64url') }))).status, 400)
  assert.equal((await post('/push', 'application/json', JSON.stringify(subscription))).status, 200)
  assert.equal(mobile.status().push.connected, true)
  // Pilot fertig: nur für eigene Aufträge des iPhones, nur mit freigegebenem Chat, ohne Antworttext, nicht während das iPhone zuschaut.
  const told: string[] = []
  const tell = (async (_url: string, init: { body: Buffer }) => { told.push(String(init.body.length)); return new Response(null, { status: 201 }) }) as unknown as typeof fetch
  const runId = randomUUID()
  assert.equal(await mobile.notifyChat(runId, 'answer', Date.now(), tell), false)
  await mobile.update(['money', 'shop', 'pilot'], async () => ({}))
  assert.equal(await mobile.notifyChat(runId, 'answer', Date.now(), tell), false)
  writeFileSync(join(folder, 'mobile/sync.json'), JSON.stringify({ done: [], ids: {}, chats: [runId] }))
  assert.equal(await mobile.notifyChat(runId, 'approval', Date.now(), tell), true)
  assert.equal(told.length, 1)
  // Senden geht an genau diese Adresse; ein abgelaufenes Abo wird verworfen.
  const sent: string[] = []
  const fake = (async (url: string) => { sent.push(url); return new Response(null, { status: sent.length === 1 ? 201 : 410 }) }) as unknown as typeof fetch
  assert.equal(await mobile.push({ title: 'Abendbriefing', body: 'Morgen fällig: Hausarbeit' }, fake), true)
  assert.equal(await mobile.push({ title: 'Abendbriefing', body: 'Morgen fällig: Hausarbeit' }, fake), false)
  assert.deepEqual(sent, [subscription.endpoint, subscription.endpoint])
  assert.equal(mobile.status().push.connected, false)
  mobile.setOptions({ push: false })
  assert.equal(mobile.status().push.enabled, false)
})

test('Bewerbungen, Projekte und Finanzen vom iPhone, mit Konfliktschutz', async () => {
  const { saveApplication, applicationOverview } = await import('../../../hub/runtime/applications.ts')
  const { applyProjectChange, listProjects, manualProjectPlan, prepareProjectChange } = await import('../../../hub/runtime/projects.ts')
  const { saveFinance } = await import('../../../hub/runtime/finance.ts')
  const store = new Store(':memory:', 'private'), mem = memory()
  // Bewerbung: Status und Nachfassen ändern, neue anlegen.
  const job = saveApplication(store, { company: 'Beispiel GmbH', role: 'Werkstudium', location: 'Musterstadt', status: 'applied', notes: 'Notiz bleibt' })
  assert.equal(applyPhoneOps(store, [op({ type: 'job.edit', id: job.id, rev: job.revision, status: 'interview', followUp: '2026-12-12' }),
    op({ type: 'job.edit', id: job.id, rev: job.revision, status: 'offer' }), op({ type: 'job.add', id: 'new-j1', company: 'Muster AG', role: 'Praktikum' })], mem).applied, 3)
  const jobs = applicationOverview(store).items
  const edited = jobs.find(item => item.id === job.id)!
  assert.equal(edited.status, 'offer')
  assert.equal(edited.follow_up, '2026-12-12')
  assert.ok(jobs.some(item => item.company === 'Muster AG'))
  assert.equal((store.db.prepare('SELECT notes FROM applications WHERE id=?').get(job.id) as { notes: string }).notes, 'Notiz bleibt')
  // Projekt: Schritt abhaken und neuen Schritt anlegen, nacheinander auf demselben gesehenen Stand.
  applyProjectChange(store, prepareProjectChange(store, manualProjectPlan({ projectIntent: 'create', title: 'Hausarbeit', area: 'uni', steps: [{ title: 'Recherche' }] })))
  const project = listProjects(store)[0]
  const projectResult = applyPhoneOps(store, [op({ type: 'project.step', project: project.id, rev: project.revision, step: project.steps[0].id, done: true }),
    op({ type: 'project.add', project: project.id, rev: project.revision, title: 'Gliederung', date: '2026-12-20' })], mem)
  assert.equal(projectResult.applied, 2, JSON.stringify(projectResult))
  const after = listProjects(store)[0]
  assert.equal(after.steps[0].completed, true)
  assert.ok(after.steps.some(step => step.title === 'Gliederung'))
  // Finanzen: ändern, Konflikt nach Mac-Änderung, löschen.
  const entry = saveFinance(store, { kind: 'expense', title: 'Kino', cents: 1200, date: '2026-12-03', category: 'Sonstiges' }, '2026-12')
  assert.equal(applyPhoneOps(store, [op({ type: 'money.edit', id: entry.id, rev: entry.revision, month: '2026-12', title: 'Kino mit Freunden', cents: 1500 })], mem).applied, 1)
  const changed = financeOverview(store, '2026-12', '2026-12-03').entries.find(item => item.id === entry.id)!
  assert.equal(changed.cents, 1500)
  saveFinance(store, { kind: 'expense', title: 'Kino (Mac)', cents: 1600, date: '2026-12-03', category: 'Sonstiges' }, '2026-12', { id: entry.id, revision: changed.revision })
  assert.equal(applyPhoneOps(store, [op({ type: 'money.remove', id: entry.id, rev: entry.revision, month: '2026-12' })], mem).conflicts, 1)
  assert.ok(financeOverview(store, '2026-12', '2026-12-03').entries.some(item => item.id === entry.id))
  resolveConflict(store, mem, mem.conflicts!.at(-1)!.id, 'phone')
  assert.equal(financeOverview(store, '2026-12', '2026-12-03').entries.some(item => item.id === entry.id), false)
  // Ohne Freigabe des Bereichs nichts.
  assert.deepEqual(applyPhoneOps(store, [op({ type: 'job.add', company: 'X', role: 'Y' })], mem, ['shop']).skipped, ['Dieser Bereich ist nicht für das iPhone freigegeben.'])
})

test('Bestellungen vom iPhone: angekommen, behalten, zurückschicken, abgegeben', async () => {
  const { clothingOrders, scanClothingOrders } = await import('../../../hub/runtime/clothing-orders.ts')
  const store = new Store(':memory:', 'private'), mem = memory()
  scanClothingOrders(store, [{ id: 'o1', subject: 'Deine Bestellbestätigung', text: 'Bestellnummer LP-77001\nArtikel: Baumwoll-T-Shirt\nGröße: M\nArtikel: Schwarze Hose\nGröße: 42',
    from: 'Beispielmode <shop@beispielmode.example>', dates: [], truncated: false, at: new Date().toISOString() }], 'konto')
  const order = clothingOrders(store)[0]
  const [shirt, trousers] = order.items
  const seen = buildSnapshot(store, ['orders']).orders[0]
  assert.equal(seen.items[0].id, shirt.id)
  assert.equal(applyPhoneOps(store, [op({ type: 'order.decide', order: order.id, action: 'received' }), op({ type: 'order.decide', order: order.id, item: shirt.id, action: 'kept' }),
    op({ type: 'order.decide', order: order.id, item: trousers.id, action: 'return' }), op({ type: 'order.decide', order: order.id, item: trousers.id, action: 'returned' })], mem).applied, 4)
  const after = clothingOrders(store)[0]
  assert.deepEqual(after.items.map(item => item.decision), ['kept', 'returned'])
  assert.deepEqual(applyPhoneOps(store, [op({ type: 'order.decide', order: order.id, item: shirt.id, action: 'weg' })], mem).skipped, ['Ungültige Bestellaktion.'])
})

test('Termine vom iPhone: eigene abschließen, umbenennen und entfernen; Konflikt bei Änderung am Mac', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  const a = store.workspace.add(null, { kind: 'appointment', title: 'Zahnarzt', detail: '', date: '2026-12-10' }, 'ui')
  const b = store.workspace.add(null, { kind: 'appointment', title: 'Lerngruppe', detail: '', date: '2026-12-11' }, 'ui')
  assert.equal(applyPhoneOps(store, [op({ type: 'event.edit', ref: a.id, rev: a.revision, title: 'Zahnarzt Kontrolle' }), op({ type: 'event.edit', ref: a.id, rev: a.revision, status: 'done' })], mem).applied, 2)
  assert.equal(store.workspace.get(a.id).title, 'Zahnarzt Kontrolle')
  assert.equal(store.workspace.get(a.id).status, 'done')
  store.workspace.update(b.id, b.revision, { title: 'Lerngruppe Statistik' }, 'ui')
  const result = applyPhoneOps(store, [op({ type: 'event.edit', ref: b.id, rev: b.revision, status: 'archived' })], mem)
  assert.equal(result.conflicts, 1)
  assert.equal(store.workspace.get(b.id).status, 'open')
  const task = store.workspace.add(null, { kind: 'task', title: 'Keine Termin-Aufgabe', detail: '', date: null }, 'ui')
  assert.deepEqual(applyPhoneOps(store, [op({ type: 'event.edit', ref: task.id, rev: task.revision, status: 'done' })], mem).skipped, ['Der Termin ist am Mac nicht mehr vorhanden.'])
  assert.deepEqual(applyPhoneOps(store, [op({ type: 'event.edit', ref: a.id, rev: 0, status: 'done' })], mem, ['shop']).skipped, ['Dieser Bereich ist nicht für das iPhone freigegeben.'])
})

test('Einkauf vom iPhone: Menge mit Einheit, Kategorie, Lagerort und MHD wie am Mac', () => {
  const store = new Store(':memory:', 'private'), mem = memory()
  applyPhoneOps(store, [op({ type: 'shop.add', id: 'new-k1', name: 'Knoblauch', quantity: '2 Stück', category: 'produce' }),
    op({ type: 'stock.add', id: 'new-s1', name: 'Milch', quantity: '1 l' })], mem)
  const list = groceryOverview(store).shopping.find(item => item.name === 'Knoblauch')!
  assert.equal(list.quantity, '2 Stück'); assert.equal(list.category, 'produce')
  const milk = groceryOverview(store).stock.find(item => item.name === 'Milch')!
  applyPhoneOps(store, [op({ type: 'stock.edit', id: milk.id, quantity: '500 ml', status: 'low', location: 'fridge', category: 'dairy', expiry: '2026-12-20', was: milk.quantity })], mem)
  const after = groceryOverview(store).stock.find(item => item.id === milk.id)!
  assert.deepEqual([after.quantity, after.status, after.location, after.category, after.expiry], ['500 ml', 'low', 'fridge', 'dairy', '2026-12-20'])
})

test('iPhone-Server: Sprachnachricht nur als WAV, mit Schreibnachweis und freigegebenem Pilot-Chat', async t => {
  const store = new Store(':memory:', 'private')
  const folder = mkdtempSync(join(tmpdir(), 'lp-dictation-')), port = 45401
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  const heard: number[] = []
  mobile.connect({ dictate: async audio => { heard.push(audio.length); return { text: 'Setz Milch auf die Liste' } } })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['shop'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const write = createHmac('sha256', Buffer.from(mobile.pairing(), 'base64url')).update('lifepilot-phone-write').digest('base64url')
  const post = (body: Buffer, type = 'audio/wav', token = write) => new Promise<{ status: number, body: string }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: '/dictation', method: 'POST', headers: { host: 'mac.beispiel.ts.net', 'content-type': type, 'x-lifepilot-write': token } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk); res.on('end', () => resolve({ status: res.statusCode ?? 0, body: text }))
    })
    req.on('error', reject); req.end(body)
  })
  const mp4 = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVEfmt '), Buffer.alloc(800, 1)])
  assert.equal((await post(mp4)).status, 403, 'Pilot-Chat nicht freigegeben')
  await mobile.update(['shop', 'pilot'], async () => ({}))
  assert.equal((await post(mp4, 'audio/wav', 'falsch')).status, 403)
  assert.equal((await post(mp4, 'image/jpeg')).status, 415)
  assert.equal((await post(Buffer.alloc(800, 1))).status, 415)
  const answer = await post(mp4)
  assert.equal(answer.status, 200)
  assert.equal(JSON.parse(answer.body).text, 'Setz Milch auf die Liste')
  assert.deepEqual(heard, [mp4.length])
})

test('Anhang vom iPhone: nur mit Pilot-Chat, nur PDF, JPEG oder PNG, wird am Mac gelesen und nicht gespeichert', async t => {
  const store = new Store(':memory:', 'private')
  const folder = mkdtempSync(join(tmpdir(), 'lp-attach-')), port = 45402
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  const seen: string[] = []
  mobile.connect({ attach: async (file, kind) => { seen.push(kind + ':' + file.length); return { text: 'Rechnung 42 €' } } })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['shop'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const write = createHmac('sha256', Buffer.from(mobile.pairing(), 'base64url')).update('lifepilot-phone-write').digest('base64url')
  const post = (body: Buffer, kind = 'doc', token = write) => new Promise<{ status: number, body: string }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: '/attachment', method: 'POST', headers: { host: 'mac.beispiel.ts.net', 'content-type': 'application/octet-stream', 'x-lifepilot-kind': kind, 'x-lifepilot-write': token } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk); res.on('end', () => resolve({ status: res.statusCode ?? 0, body: text }))
    })
    req.on('error', reject); req.end(body)
  })
  const pdf = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(500, 32)]), jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(500, 1)])
  assert.equal((await post(pdf)).status, 403, 'Pilot-Chat nicht freigegeben')
  await mobile.update(['shop', 'pilot'], async () => ({}))
  assert.equal((await post(pdf, 'doc', 'falsch')).status, 403)
  assert.equal((await post(Buffer.alloc(500, 7))).status, 415)
  assert.equal((await post(pdf, 'photo')).status, 415, 'Vorratsfoto muss ein Bild sein')
  assert.equal(JSON.parse((await post(pdf)).body).text, 'Rechnung 42 €')
  assert.equal((await post(jpeg, 'photo')).status, 200)
  assert.deepEqual(seen, ['doc:' + pdf.length, 'photo:' + jpeg.length])
})

test('Widget-Adresse: nur eingeschaltet und mit eigenem Schlüssel, Skript ohne Schlüssel', async t => {
  const store = new Store(':memory:', 'private')
  const folder = mkdtempSync(join(tmpdir(), 'lp-widget-')), port = 45403
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  mobile.connect({ widget: async () => ({ v: 1, day: '2026-12-06', events: [{ start: '13:45', end: '16:00', title: 'Spiel' }] }) })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['calendar'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const get = (path: string) => new Promise<{ status: number, body: string, type: string }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method: 'GET', headers: { host: 'mac.beispiel.ts.net' } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk); res.on('end', () => resolve({ status: res.statusCode ?? 0, body: text, type: String(res.headers['content-type']) }))
    })
    req.on('error', reject); req.end()
  })
  assert.throws(() => mobile.widgetUrl())
  mobile.setOptions({ widget: true })
  const url = new URL(mobile.widgetUrl())
  assert.equal((await get('/widget?t=falsch')).status, 403)
  const ok = await get(url.pathname + url.search)
  assert.equal(ok.status, 200); assert.equal(JSON.parse(ok.body).events[0].title, 'Spiel')
  await mobile.update(['calendar'], async () => ({}))
  const key = new Uint8Array(Buffer.from(mobile.pairing(), 'base64url'))
  assert.equal((await unseal(readFileSync(join(folder, 'mobile/data.bin')), key)).widget, url.href)
  const script = await get('/lifepilot-widget.js')
  assert.equal(script.status, 200); assert.match(script.type, /text\/plain/u)
  assert.ok(!script.body.includes(url.searchParams.get('t')!)); assert.match(script.body, /Keychain/u)
  mobile.setOptions({ widget: false })
  assert.equal((await get(url.pathname + url.search)).status, 403)
})
