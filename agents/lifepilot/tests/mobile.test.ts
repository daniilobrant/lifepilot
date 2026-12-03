import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac, randomUUID, webcrypto } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:http'
import { areas, buildSnapshot, seal, unseal } from '../../../hub/runtime/mobile-snapshot.ts'
import { applyPhoneOps, phoneOps } from '../../../hub/runtime/mobile-sync.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { checkGrocery, groceryOverview, listRecipes, putGrocery } from '../../../hub/runtime/grocery.ts'
import { saveApplication } from '../../../hub/runtime/applications.ts'
import { taskBoard } from '../../../hub/runtime/tasks-board.ts'
import { dayPlan, weekReview } from '../../../hub/runtime/day-plan.ts'
import { defaultRoutine, type PlanningValues } from '../../../hub/runtime/planning-types.ts'
import { applyProjectChange, listProjects, prepareProjectEditor } from '../../../hub/runtime/projects.ts'
import { Mobile, phoneHost } from '../../../hub/runtime/mobile.ts'

function fixture() {
  const store = new Store(':memory:', 'private')
  store.workspace.add(null, { title: 'Matrikelnummer 1234567 nachreichen', detail: 'GEHEIM-DETAIL', date: '2026-12-05', kind: 'task', category: 'university' }, 'ui')
  saveApplication(store, { company: 'Beispiel GmbH', role: 'Werkstudium', location: 'Beispielstadt', status: 'applied', notes: 'GEHEIM-NOTIZ', salary: 'GEHEIM-GEHALT', description: 'GEHEIM-STELLE', applied_on: '2026-11-01' })
  store.db.prepare('INSERT INTO inbox_proposals (id,source_key,subject,category,evidence,created_at) VALUES (?,?,?,?,?,?)')
    .run(randomUUID(), 'm1', 'Frage von max@example.com', 'deadlines', 'GEHEIM-MAILTEXT', '2026-12-01T10:00:00Z')
  store.db.prepare('INSERT INTO news_briefing (id,data,created_at) VALUES (1,?,?)').run(JSON.stringify({ categories: { technik: [{ headline: 'A', url: 'javascript:alert(1)' }] } }), '2026-12-01T10:00:00Z')
  return store
}

test('Handy-Stand lässt private Felder weg und maskiert Kennungen', () => {
  const data = buildSnapshot(fixture(), areas, new Date('2026-12-02T10:00:00Z'))
  const out = JSON.stringify(data)
  assert.equal(data.tasks[0].area, 'uni')
  assert.doesNotMatch(out, /GEHEIM|1234567|max@example\.com|javascript:/u)
  assert.equal(data.tasks.length, 1)
  assert.equal(data.jobs[0].company, 'Beispiel GmbH')
})
test('Abgewählte Bereiche fehlen vollständig', () => {
  const data = buildSnapshot(fixture(), ['tasks'], new Date('2026-12-02T10:00:00Z'))
  assert.deepEqual(data.areas, ['tasks'])
  for (const key of ['inbox', 'jobs', 'money', 'orders', 'shop', 'write']) assert.equal(key in data, false)
})
test('Verschlüsselter Stand ist nur mit dem Schlüssel lesbar', async () => {
  const key = webcrypto.getRandomValues(new Uint8Array(32))
  const sealed = await seal({ note: 'Klartext' }, key)
  assert.doesNotMatch(Buffer.from(sealed).toString('latin1'), /Klartext/u)
  const open = async (raw: Uint8Array<ArrayBuffer>) => webcrypto.subtle.decrypt({ name: 'AES-GCM', iv: sealed.slice(0, 12) },
    await webcrypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']), sealed.slice(12))
  assert.equal(JSON.parse(Buffer.from(await open(key)).toString()).note, 'Klartext')
  await assert.rejects(open(webcrypto.getRandomValues(new Uint8Array(32))))
})

test('Google-Termine kommen nur mit Titel und Zeit mit', () => {
  const data = buildSnapshot(fixture(), ['calendar'], new Date('2026-12-02T10:00:00Z'), { events: [
    { title: 'Messe', start: '2026-12-04', end: '2026-12-06', allDay: true },
    { title: 'Anruf +49 170 1234567', start: '2026-12-03T09:00:00+01:00', end: '2026-12-03T09:30:00+01:00', allDay: false }] })
  assert.deepEqual(data.calendar.map((e: { day: string }) => e.day), ['2026-12-03', '2026-12-04', '2026-12-05'])
  assert.doesNotMatch(JSON.stringify(data), /1234567/u)
})

test('Tagesplan aufs iPhone: Uhrzeiten und Ziel, nie Orte; Aufgabentitel nur mit Freigabe', () => {
  const values: PlanningValues = { blocks: [], home: { label: 'Musterweg 1', lat: 48, lon: 9 }, routine: defaultRoutine(),
    places: { university: { label: 'Campus Beispiel', lat: 48.1, lon: 9.1, mode: 'car', travel: 20 }, work: { label: '', lat: null, lon: null, mode: 'car', travel: 0 }, leisure: { label: '', lat: null, lon: null, mode: 'car', travel: 0 } } }
  const store = fixture(), entries = [{ title: 'Seminar', start: '2026-12-03T08:00:00Z', location: 'Campus Beispiel, Geheimgasse 7' }]
  const plans = { today: dayPlan(values, values.routine, entries, '2026-12-03'), tomorrow: dayPlan(values, values.routine, entries, '2026-12-04'),
    week: { ...weekReview(store, values, values.routine, entries, '2026-12-03'), done: { count: 1, titles: ['Privates Thema'] } } }
  const data = buildSnapshot(store, ['calendar'], new Date('2026-12-02T10:00:00Z'), { plans,
    events: [{ title: 'Seminar', start: '2026-12-03T08:00:00Z', end: '2026-12-03T09:00:00Z', allDay: false, location: 'Campus Beispiel, Geheimgasse 7' }] })
  assert.equal(data.day.today.departures[0].leave, '08:35')
  assert.equal(data.day.today.departures[0].to, 'zur Uni')
  assert.doesNotMatch(JSON.stringify(data), /Geheimgasse|Campus|Musterweg|Privates Thema/u)
  assert.deepEqual(buildSnapshot(store, ['calendar', 'tasks'], new Date('2026-12-02T10:00:00Z'), { plans }).week.done.titles, ['Privates Thema'])
})

test('Der iPhone-Server liefert nur App und Chiffrat und weist fremde Hosts ab', async t => {
  const store = fixture()
  const folder = mkdtempSync(join(tmpdir(), 'lp-mobile-')), mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, 45391, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  assert.equal(mobile.status().enabled, false)
  mobile.setup('mac.beispiel.ts.net')
  assert.equal(statSync(join(folder, 'mobile/config.json')).mode & 0o777, 0o600)
  await mobile.update(['tasks', 'jobs'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const get = (path: string, host: string, method = 'GET') => new Promise<number>((resolve, reject) =>
    request({ host: '127.0.0.1', port: 45391, path, method, headers: { host } }, res => { res.resume(); resolve(res.statusCode ?? 0) }).on('error', reject).end())
  assert.equal(await get('/', 'mac.beispiel.ts.net'), 200)
  assert.equal(await get('/data.bin', 'mac.beispiel.ts.net'), 200)
  assert.equal(await get('/', 'evil.example.com'), 403)
  assert.equal(await get('/data.bin', 'mac.beispiel.ts.net', 'POST'), 405)
  for (const path of ['/config.json', '/../config.json', '/api/state', '/constructor']) assert.equal(await get(path, 'mac.beispiel.ts.net'), 404)
})

test('Die Adresse wird streng geprüft', () => {
  assert.equal(phoneHost('https://Mac.beispiel.ts.net/'), 'mac.beispiel.ts.net')
  for (const bad of ['example.com', 'mac.ts.net.evil.com', 'a b.ts.net', '']) assert.throws(() => phoneHost(bad))
})

test('Änderungen vom Handy: Einkauf beenden, Vorrat bearbeiten, keine Wiederholung', () => {
  const store = fixture(), memory = { done: [] as string[], ids: {} as Record<string, string> }
  const mac = putGrocery(store, 'shopping', { name: 'Brot' }).id
  checkGrocery(store, mac, true)
  const ops = phoneOps([
    { op: 'aaaaaaa1', type: 'shop.add', id: 'new-1', name: 'Milch', quantity: '1 l' },
    { op: 'aaaaaaa2', type: 'shop.check', id: 'new-1', checked: true },
    { op: 'aaaaaaa3', type: 'shop.checkout', ids: ['new-1'] },
    { op: 'aaaaaaa4', type: 'stock.add', id: 'new-2', name: 'Reis', quantity: '500 g' },
    { op: 'aaaaaaa5', type: 'stock.edit', id: 'new-2', status: 'low', quantity: '100 g' },
    { op: 'aaaaaaa6', type: 'recipe.add', id: 'new-3', title: 'Reispfanne', servings: 2, ingredients: [{ name: 'Reis', quantity: '200 g' }], steps: ['Kochen.'] },
    { op: 'aaaaaaa7', type: 'recipe.check', id: 'new-3', part: 'steps', index: 0, checked: true },
    { op: 'aaaaaaa8', type: 'stock.remove', id: 'gibt-es-nicht' },
  ])
  const result = applyPhoneOps(store, ops, memory)
  assert.equal(result.applied, 7)
  assert.equal(result.skipped.length, 1)
  const view = groceryOverview(store)
  // Das am Mac abgehakte Brot bleibt auf der Liste, die Milch ist im Vorrat.
  assert.deepEqual(view.shopping.map(i => [i.name, i.checked]), [['Brot', true]])
  assert.deepEqual(view.stock.map(i => [i.name, i.status]).sort(), [['Milch', 'stocked'], ['Reis', 'low']])
  assert.equal(listRecipes(store)[0].stepChecks[0], true)
  assert.equal(applyPhoneOps(store, ops, memory).applied, 0)
  assert.throws(() => phoneOps([{ op: 'aaaaaaa9', type: 'finance.add' }]))
  assert.throws(() => phoneOps('x'))
})

test('Zurückschreiben nur mit Schreibnachweis, richtiger Herkunft und freigegebenem Einkauf', async t => {
  const store = fixture(), folder = mkdtempSync(join(tmpdir(), 'lp-mobile-')), mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, 45392, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['shop'], async () => ({}))
  await new Promise(resolve => setTimeout(resolve, 100))
  const key = mobile.pairing(), raw = new Uint8Array(Buffer.from(key, 'base64url'))
  const read = () => unseal(readFileSync(join(folder, 'mobile/data.bin')), raw)
  const token = (await read()).write
  assert.equal(token, createHmac('sha256', Buffer.from(key, 'base64url')).update('lifepilot-phone-write').digest('base64url'))
  const post = (headers: Record<string, string>, body: unknown) => new Promise<number>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: 45392, path: '/sync', method: 'POST', headers: { host: 'mac.beispiel.ts.net', 'content-type': 'application/json', ...headers } }, res => { res.resume(); resolve(res.statusCode ?? 0) })
    req.on('error', reject); req.end(JSON.stringify(body))
  })
  const change = { ops: [{ op: 'bbbbbbb1', type: 'shop.add', id: 'new-9', name: 'Eier' }] }
  assert.equal(await post({}, change), 403)
  assert.equal(await post({ 'x-lifepilot-write': 'falsch' }, change), 403)
  assert.equal(await post({ 'x-lifepilot-write': token, origin: 'https://evil.example.com' }, change), 403)
  assert.equal(await post({ 'x-lifepilot-write': token, 'content-type': 'text/plain' }, change), 415)
  assert.equal(groceryOverview(store).shopping.length, 0)
  assert.equal(await post({ 'x-lifepilot-write': token, origin: 'https://mac.beispiel.ts.net' }, change), 200)
  assert.equal((await read()).shop.list[0].name, 'Eier')
  await mobile.update(['news'], async () => ({}))
  assert.equal(await post({ 'x-lifepilot-write': token }, change), 403)
})

test('Häkchen vom Handy erledigen Aufgaben, Projektschritte und Fristen wie am Mac', () => {
  const store = fixture(), memory = { done: [] as string[], ids: {} as Record<string, string> }
  applyProjectChange(store, prepareProjectEditor(store, { projectIntent: 'create', title: 'Arbeit', area: 'uni' }, [{ title: 'Exposé', scheduleMode: 'deadline', date: '2099-01-10' }]))
  saveApplication(store, { company: 'Firma', role: 'Stelle', location: 'Ort', status: 'applied', follow_up: '2099-01-05' })
  const open = taskBoard(store).filter(item => !item.completed)
  assert.equal(open.length, 3)
  const ops = phoneOps(open.map((item, n) => ({ op: 'cccccccc' + n, type: 'task.check', ref: item.source_ref, done: true })))
  assert.deepEqual(applyPhoneOps(store, ops, memory), { applied: 3, skipped: [] })
  assert.equal(taskBoard(store).filter(item => !item.completed).length, 0)
  assert.equal(listProjects(store)[0].steps[0].completed, true)
  const blocked = applyPhoneOps(store, phoneOps([{ op: 'dddddddd1', type: 'task.check', ref: open[0].source_ref, done: false }]), memory, ['shop'])
  assert.equal(blocked.applied, 0)
  assert.equal(applyPhoneOps(store, phoneOps([{ op: 'dddddddd2', type: 'trip.check', trip: 'gibt-es-nicht', item: 'x', done: true }]), memory).applied, 0)
})

test('Code-Sperre: gewählte Bereiche nur mit Code lesbar, Code wird nie gespeichert, Aufheben öffnet sie wieder', async t => {
  const { lockKey, lockRounds } = await import('../../../hub/runtime/mobile-snapshot.ts')
  const store = fixture()
  const folder = mkdtempSync(join(tmpdir(), 'lp-lock-')), mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, 45392, () => store)
  t.after(() => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['tasks', 'money', 'calendar'], async () => ({}))
  const key = new Uint8Array(Buffer.from(mobile.pairing(), 'base64url'))
  const read = async () => unseal(readFileSync(join(folder, 'mobile/data.bin')), key)
  assert.ok('money' in await read())
  await assert.rejects(mobile.setLock(['money'], '123'), /mindestens 6 Zeichen/u)
  await mobile.setLock(['money', 'calendar'], 'Geheim-2026')
  assert.deepEqual(mobile.status().locked, ['calendar', 'money'])
  const config = readFileSync(join(folder, 'mobile/config.json'), 'utf8')
  assert.doesNotMatch(config, /Geheim-2026/u)
  const open = await read()
  assert.ok(!('money' in open) && !('calendar' in open) && !('day' in open) && 'tasks' in open)
  assert.deepEqual(open.areas, ['calendar', 'tasks', 'money'])
  assert.equal(open.lock.rounds, lockRounds)
  // Wie die App: Schlüssel aus dem Code ableiten und den gesperrten Teil öffnen; ein falscher Code scheitert.
  const sealed = new Uint8Array(Buffer.from(open.lock.sealed, 'base64')), salt = new Uint8Array(Buffer.from(open.lock.salt, 'base64'))
  await assert.rejects(unseal(sealed, await lockKey('falsch-123', salt)))
  const hidden = await unseal(sealed, await lockKey('Geheim-2026', salt))
  assert.ok('money' in hidden && 'calendar' in hidden)
  // Nach dem nächsten Aktualisieren bleibt es gesperrt; Bereiche ändern ohne neuen Code behält den Code.
  await mobile.update(['tasks', 'money', 'calendar'], async () => ({}))
  assert.ok(!('money' in await read()))
  await mobile.setLock(['money'], '')
  const again = await read()
  assert.ok('calendar' in again && !('money' in again))
  assert.ok('money' in await unseal(new Uint8Array(Buffer.from(again.lock.sealed, 'base64')), await lockKey('Geheim-2026', new Uint8Array(Buffer.from(again.lock.salt, 'base64')))))
  await mobile.setLock([], undefined)
  const free = await read()
  assert.ok('money' in free && !('lock' in free))
  assert.deepEqual(mobile.status().locked, [])
})
