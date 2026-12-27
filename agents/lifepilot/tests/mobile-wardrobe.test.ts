// Kleiderschrank am iPhone: enge Feldliste, eigene Bilddatei, Code-Sperre, Fotoweg und Änderungen. Nur erfundene Teile.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Mobile, type MobileHooks } from '../../../hub/runtime/mobile.ts'
import { buildSnapshot, openSnapshot, unseal } from '../../../hub/runtime/mobile-snapshot.ts'
import { applyPhoneOps, phoneOps, type SyncMemory } from '../../../hub/runtime/mobile-sync.ts'
import { outfitOverview, outfitPhoto, saveWardrobe } from '../../../hub/runtime/outfits.ts'
import { garmentSvg } from '../../../hub/runtime/garment-shapes.ts'
import { phoneOutfitRequest } from '../../../hub/runtime/mobile-outfit.ts'
import { saveFragrance } from '../../../hub/runtime/wardrobe-extras.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { previewTrip, saveTrip, trip } from '../../../hub/runtime/trips.ts'
import { loadTripMedia, tripMedia } from '../../../hub/runtime/trip-media.ts'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const fixture = () => {
  const store = new Store(':memory:', 'private')
  const item = saveWardrobe(store, { name: 'Musterhemd', category: 'top', garmentType: 'Hemd & Bluse', color: 'Hellblau', material: 'GEHEIM-MATERIAL', tags: 'GEHEIM-TAG', source: 'https://example.com/GEHEIM', retailer: 'GEHEIM-SHOP', model: 'GEHEIM-MODELL', brand: 'Beispielmarke', size: 'M' })
  return { store, id: item.id }
}
const op = (value: object) => ({ op: randomUUID(), ...value })
const memory = (): SyncMemory => ({ done: [], ids: {} })

test('Der Kleiderschrank fürs iPhone enthält nur die nötigen Felder und fehlt ohne Freigabe ganz', () => {
  const { store } = fixture()
  const data = buildSnapshot(store, ['wardrobe'], new Date(), { write: 'nachweis' })
  assert.deepEqual(Object.keys(data.wardrobe[0]).sort(), ['brand', 'category', 'color', 'id', 'photo', 'picture', 'size', 'slot', 'title', 'type'])
  assert.doesNotMatch(JSON.stringify(data), /GEHEIM/u)
  assert.equal('wardrobe' in buildSnapshot(store, ['tasks']), false)
})

test('Anlegen, ändern, Foto und Aussortieren vom iPhone; fremde Felder und Bereiche bleiben außen vor', () => {
  const { store, id } = fixture(), photos = new Map([['foto-1', png]]), notes = memory()
  const hooks = { garment: (token: string) => { const photo = photos.get(token); photos.delete(token); return photo && { photo, origin: 'own' as const } } }
  const run = (...ops: object[]) => applyPhoneOps(store, phoneOps(ops.map(op)), notes, ['wardrobe'], hooks)
  assert.equal(run({ type: 'wardrobe.add', id: 'new-1', name: 'Testhose', category: 'bottom', garmentType: 'Hose', color: 'Grau', token: 'foto-1', source: 'https://example.com' }).applied, 1)
  const made = outfitOverview(store).wardrobe.find(item => item.name === 'Testhose')!
  assert.equal(made.hasPhoto, true); assert.equal(made.source, ''); assert.equal(outfitPhoto(store, made.id)?.photo.length, png.length)
  // Abgelaufenes Foto: Das Teil bleibt, das iPhone bekommt einen Hinweis.
  assert.match(run({ type: 'wardrobe.add', id: 'new-2', name: 'Testschal', category: 'accessory', token: 'foto-1' }).skipped.join(), /abgelaufen/u)
  assert.ok(outfitOverview(store).wardrobe.some(item => item.name === 'Testschal' && !item.hasPhoto))
  run({ type: 'wardrobe.edit', id, size: 'L', was: { size: 'M' } })
  const edited = outfitOverview(store).wardrobe.find(item => item.id === id)!
  assert.equal(edited.size, 'L'); assert.equal(edited.material, 'GEHEIM-MATERIAL'); assert.equal(edited.source, 'https://example.com/GEHEIM')
  // Am Mac inzwischen anders: nichts überschreiben, sondern nachfragen.
  assert.equal(run({ type: 'wardrobe.edit', id, size: 'S', was: { size: 'M' } }).conflicts, 1)
  assert.equal(outfitOverview(store).wardrobe.find(item => item.id === id)!.size, 'L')
  run({ type: 'wardrobe.sort', id })
  assert.equal(outfitOverview(store).wardrobe.find(item => item.id === id)!.saleState, 'sorted')
  assert.equal(run({ type: 'wardrobe.edit', id, size: 'S', was: { size: 'L' } }).skipped.length, 1)
  assert.equal(run({ type: 'wardrobe.add', name: 'X', category: 'geheim' }).skipped.length, 1)
  assert.equal(applyPhoneOps(store, phoneOps([op({ type: 'wardrobe.add', name: 'Fremd', category: 'top' })]), memory(), ['tasks']).applied, 0)
})

test('Symbolbilder enthalten nie Text aus dem Schrank', () => {
  const svg = garmentSvg({ name: 'Hemd"><script>', category: 'top', color: '"/><script>alert(1)</script>' })
  assert.doesNotMatch(svg, /script|alert/u); assert.match(svg, /^<svg /u)
})

async function server(hooks: MobileHooks = {}) {
  const probe = createServer(), port = await new Promise<number>(resolve => probe.listen(0, '127.0.0.1', () => { const { port } = probe.address() as { port: number }; probe.close(() => resolve(port)) }))
  const folder = mkdtempSync(join(tmpdir(), 'lp-schrank-')), base = fixture()
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => base.store)
  mobile.connect(hooks); mobile.setup('mac.beispiel.ts.net')
  const key = () => new Uint8Array(Buffer.from(mobile.pairing(), 'base64url'))
  const write = () => createHmac('sha256', Buffer.from(mobile.pairing(), 'base64url')).update('lifepilot-phone-write').digest('base64url')
  const file = (name: string) => join(folder, 'mobile', name)
  return { ...base, mobile, key, write, file, url: `http://127.0.0.1:${port}`, pictures: async () => existsSync(file('pictures.bin')) ? (await unseal(readFileSync(file('pictures.bin')), key())).pictures as Record<string, string> : {},
    end: () => { mobile.disable(); rmSync(folder, { recursive: true, force: true }) } }
}

test('Bilder liegen getrennt; mit Code-Sperre verschwinden sie sofort aus der offenen Bilddatei', async () => {
  const s = await server()
  try {
    await s.mobile.update(['wardrobe'], async () => ({}))
    assert.match((await s.pictures())['w-' + s.id], /^data:image\/svg\+xml;base64,/u)
    await s.mobile.setLock(['wardrobe'], 'muster-code')
    assert.deepEqual(Object.keys(await s.pictures()), [])
    const open = await openSnapshot(readFileSync(s.file('data.bin')), s.key())
    assert.equal('wardrobe' in open, false)
    await s.mobile.update(['wardrobe'], async () => ({}))
    assert.deepEqual(Object.keys(await s.pictures()), [])
  } finally { s.end() }
})

test('Fotoweg: nur mit Schreibnachweis, Freigabe und JPEG; mit Person kein Bild, gespeichert wird erst nach Bestätigung', async () => {
  let person = false, calls = 0
  const s = await server({ garment: async () => { calls++; return person ? { draft: { name: 'Hemd' }, person } : { draft: { name: 'Hemd' }, person, photo: png, token: 'foto-2' } }, garmentPhoto: token => token === 'foto-2' ? { photo: png, origin: 'own' } : undefined })
  const photo = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(2000)])
  const post = (path: string, body: Buffer | string, headers: Record<string, string> = {}) => fetch(s.url + path, { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-lifepilot-write': s.write(), ...headers }, body: new Uint8Array(Buffer.from(body)) })
  try {
    await s.mobile.update(['wardrobe'], async () => ({}))
    assert.equal((await post('/garment', photo, { 'x-lifepilot-write': 'falsch' })).status, 403)
    assert.equal((await post('/garment', photo, { origin: 'https://example.com' })).status, 403)
    assert.equal((await post('/garment', Buffer.alloc(2000))).status, 400)
    assert.equal((await post('/garment', Buffer.concat([photo, Buffer.alloc(4 * 1024 * 1024)]))).status, 413)
    assert.equal(calls, 0)
    const before = outfitOverview(s.store).wardrobe.length
    assert.equal((await (await post('/garment', photo)).json() as { token: string }).token, 'foto-2')
    assert.equal(outfitOverview(s.store).wardrobe.length, before)
    const sync = await post('/sync', JSON.stringify({ ops: [op({ type: 'wardrobe.add', id: 'new-9', name: 'Testhemd', category: 'top', token: 'foto-2' })] }), { 'content-type': 'application/json' })
    assert.equal((await sync.json() as { applied: number }).applied, 1)
    // Das neue Bild ist ohne Warten auf die nächste Aktualisierung da.
    const made = outfitOverview(s.store).wardrobe.find(item => item.name === 'Testhemd')!
    assert.match((await s.pictures())['w-' + made.id], /^data:image\//u)
    person = true
    assert.deepEqual(await (await post('/garment', photo)).json(), { draft: { name: 'Hemd' }, person: true })
    await s.mobile.update(['tasks'], async () => ({}))
    assert.equal((await post('/garment', photo)).status, 403)
    assert.equal(existsSync(s.file('pictures.bin')), false)
  } finally { s.end() }
})

test('Bestehende Kopplung bekommt den Kleiderschrank einmal dazu; abgewählt bleibt er weg', async () => {
  const s = await server()
  try {
    const config = JSON.parse(readFileSync(s.file('config.json'), 'utf8'))
    writeFileSync(s.file('config.json'), JSON.stringify({ ...config, areas: ['tasks'], v: 2 }))
    assert.deepEqual(s.mobile.status().areas, ['tasks', 'wardrobe'])
    await s.mobile.update(['tasks'], async () => ({}))
    assert.deepEqual(s.mobile.status().areas, ['tasks'])
  } finally { s.end() }
})

test('Outfit-Bereich: Looks, Düfte und Verkauf ohne Ort, Quelle, Auftrag und Tragefoto; Aussortiertes lässt sich zurückholen', () => {
  const { store, id } = fixture(), notes = memory(), saved: string[] = []
  const look = { title: 'Musterlook · Schlicht', occasion: 'Rund um Musterhemd', style: 'Schlicht', itemIds: [id], rationale: 'Ruhige Farben.', tips: ['Ärmel krempeln'], prompt: 'GEHEIM-AUFTRAG', date: '2026-12-26',
    weather: { place: 'GEHEIM-ORT', date: '2026-12-26', min: 4.4, max: 9.6 }, trip: { id: 'reise', destination: 'GEHEIM-ZIEL' } }
  store.db.prepare('INSERT INTO outfit_looks VALUES (?,?,?)').run('look-1', JSON.stringify(look), '2026-12-26T10:00:00Z')
  const scent = saveFragrance(store, { name: 'Musterduft', brand: 'Beispielhaus', notes: 'Zeder', description: 'GEHEIM-BESCHREIBUNG', profile: 'Frisch', containerMl: 50, source: 'https://example.com/GEHEIM', occasions: ['Alltag'], times: ['Tagsüber'], seasons: ['Sommer'] }, png, 'image/png')
  const data = buildSnapshot(store, ['wardrobe'], new Date(), { write: 'nachweis' })
  assert.doesNotMatch(JSON.stringify(data), /GEHEIM/u)
  assert.deepEqual([data.outfits.looks[0].title, data.outfits.looks[0].occasion, data.outfits.looks[0].weather, data.outfits.looks[0].trip], ['Musterlook', '', '4 bis 10 °C', true])
  const hooks = { saveLook: (proposal: string) => { saved.push(proposal) } }
  const run = (...ops: object[]) => applyPhoneOps(store, phoneOps(ops.map(op)), notes, ['wardrobe'], hooks)
  const now = () => buildSnapshot(store, ['wardrobe']).outfits
  assert.equal(run({ type: 'scent.tags', id: scent.id, occasions: ['Büro'], seasons: ['Winter'] }).applied, 1); assert.deepEqual(now().scents[0].occasions, ['Büro'])
  assert.equal(run({ type: 'scent.tags', id: scent.id, occasions: ['<b>fett</b>'], seasons: ['Winter'] }).applied, 0)
  // Preis ändern geht nur bei einem laufenden Verkauf.
  assert.equal(run({ type: 'sale.save', id, condition: 'Gut' }).applied, 0)
  run({ type: 'sale.start', id }); assert.equal(now().sales[0].state, 'selling')
  assert.equal(run({ type: 'sale.save', id, condition: 'Sehr gut', flaws: '', original: 60, priceClass: 'Marke', quantity: 1, asking: 1850 }).applied, 1)
  assert.equal(now().sales[0].asking, 1850); assert.match(now().sales[0].text, /Musterhemd/u)
  run({ type: 'sale.stop', id }); assert.equal(now().sales.length, 0)
  run({ type: 'wardrobe.sort', id }); assert.equal(now().sorted.length, 1)
  run({ type: 'wardrobe.restore', id }); assert.equal(now().sorted.length, 0)
  run({ type: 'sale.start', id }, { type: 'sale.sold', id }); assert.equal(now().sales[0].state, 'sold')
  // Verkauftes holt das iPhone nicht zurück.
  assert.equal(run({ type: 'sale.stop', id }).applied, 0); run({ type: 'wardrobe.restore', id }); assert.equal(now().sales[0].state, 'sold')
  run({ type: 'look.save', proposal: 'vorschlag-1' }); assert.deepEqual(saved, ['vorschlag-1'])
  run({ type: 'look.remove', id: 'look-1' }); assert.equal(now().looks.length, 0)
  assert.equal(applyPhoneOps(store, phoneOps([op({ type: 'scent.remove', id: scent.id })]), memory(), ['tasks']).applied, 0); assert.equal(now().scents.length, 1)
  assert.equal(run({ type: 'trip.pack', trip: 'x', item: id, on: true }).applied, 0)
  // Koffer packen braucht beide Freigaben.
  assert.match(applyPhoneOps(store, phoneOps([op({ type: 'trip.pack', trip: 'x', item: id, on: true })]), memory(), ['travel']).skipped.join(), /Kleiderschrank/u)
})

test('Outfit-Anfragen: nur bekannte Felder, Schreibnachweis und Freigabe; Code-Sperre deckt auch Looks und Düfte', async () => {
  assert.throws(() => phoneOutfitRequest({ op: 'link', address: 'http://example.com' }), { status: 400 })
  assert.throws(() => phoneOutfitRequest({ op: 'looks', date: 'morgen', required: [] }), { status: 400 })
  assert.throws(() => phoneOutfitRequest({ op: 'looks', date: '2026-12-26', required: ['../x'] }), { status: 400 })
  assert.throws(() => phoneOutfitRequest({ op: 'loeschen' }), { status: 400 })
  assert.deepEqual(phoneOutfitRequest({ op: 'find', name: 'T-Shirt', brand: '', geheim: 1 }), { op: 'find', name: 'T-Shirt', brand: '' })
  const seen: unknown[] = []
  const s = await server({ outfit: async request => { seen.push(request); return { found: [{ token: 'treffer-1', photo: png, name: 'Testhemd', brand: 'Muster', detail: '', draft: {} }] } } })
  const post = (body: object, headers: Record<string, string> = {}) => fetch(s.url + '/outfit', { method: 'POST', headers: { 'content-type': 'application/json', 'x-lifepilot-write': s.write(), ...headers }, body: JSON.stringify(body) })
  const find = { op: 'find', name: 'Testhemd', brand: '' }
  try {
    saveFragrance(s.store, { name: 'Musterduft', brand: 'Beispielhaus', notes: 'Zeder', description: 'Erfunden', profile: 'Frisch', containerMl: 50, source: 'https://example.com/duft', occasions: ['Alltag'], times: ['Tagsüber'], seasons: ['Sommer'] }, png, 'image/png')
    await s.mobile.update(['wardrobe'], async () => ({}))
    assert.ok(Object.keys(await s.pictures()).some(key => key.startsWith('s-')))
    assert.equal((await post(find, { 'x-lifepilot-write': 'falsch' })).status, 403)
    assert.equal((await post(find, { origin: 'https://example.com' })).status, 403)
    assert.equal(seen.length, 0)
    const hit = (await (await post(find)).json() as { found: { token: string, picture: string }[] }).found[0]
    assert.equal(hit.token, 'treffer-1'); assert.match(hit.picture, /^data:image\//u)
    assert.equal((await post({ op: 'looks', date: '2026-12-26', required: [], trip: 'reise-1' })).status, 403)
    await s.mobile.setLock(['wardrobe'], 'muster-code')
    assert.deepEqual(Object.keys(await s.pictures()), [])
    assert.equal('outfits' in await openSnapshot(readFileSync(s.file('data.bin')), s.key()), false)
    await s.mobile.update(['tasks'], async () => ({}))
    assert.equal((await post(find)).status, 403)
  } finally { s.end() }
})

test('Mehrere Teile vom iPhone: nur mit Schreibnachweis, Freigabe und ausdrücklicher Zustimmung', async () => {
  let calls = 0
  const s = await server({ pieces: async () => { calls++; return [{ token: 'teil-1', photo: png, clean: true, draft: { name: 'Hemd' } }] } })
  const photo = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(2000)])
  const post = (headers: Record<string, string>) => fetch(s.url + '/pieces', { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-lifepilot-write': s.write(), 'x-lifepilot-consent': 'model', ...headers }, body: new Uint8Array(photo) })
  try {
    await s.mobile.update(['wardrobe'], async () => ({}))
    assert.equal((await post({ 'x-lifepilot-write': 'falsch' })).status, 403)
    assert.equal((await post({ origin: 'https://example.com' })).status, 403)
    assert.equal((await post({ 'x-lifepilot-consent': '' })).status, 423)
    assert.equal(calls, 0)
    const { pieces } = await (await post({})).json() as { pieces: { token: string, photo?: unknown }[] }
    assert.deepEqual([pieces.length, pieces[0]!.token, pieces[0]!.photo], [1, 'teil-1', undefined])
    await s.mobile.update(['tasks'], async () => ({}))
    assert.equal((await post({})).status, 403)
    assert.equal(calls, 1)
  } finally { s.end() }
})

test('Reisebilder bleiben erhalten, wenn das iPhone eine Sehenswürdigkeit einplant, auch mit Code-Sperre', async () => {
  const s = await server()
  try {
    const { id } = saveTrip(s.store, previewTrip({ destination: 'Musterstadt', departure: 'Beispielort', start: '2099-05-06', end: '2099-05-08', people: 1, interests: '', transport: 'rail' }).id)
    await loadTripMedia(s.store, id, undefined, { find: async (wishes, _signal, found) => { for (const wish of wishes) found(wish.id, { title: 'Muster.png', page: 'https://commons.wikimedia.org/x', author: 'Erika Muster', license: 'CC BY 4.0', licenseUrl: '', photo: png }) } })
    const link = 't-' + tripMedia(s.store, trip(s.store, id)).city!.id
    const add = () => fetch(s.url + '/sync', { method: 'POST', headers: { 'content-type': 'application/json', 'x-lifepilot-write': s.write() },
      body: JSON.stringify({ ops: [op({ type: 'trip.add', trip: id, rev: trip(s.store, id).revision, date: '2099-05-07', period: 'Abend', text: 'Musterturm', place: 'Musterturm, Musterstadt' })] }) })
    await s.mobile.update(['travel'], async () => ({}))
    assert.match((await s.pictures())[link], /^data:image\/jpeg/u)
    assert.equal((await (await add()).json() as { applied: number }).applied, 1)
    assert.equal((await openSnapshot(readFileSync(s.file('data.bin')), s.key())).travel[0].picture, 'pic:' + link)
    await s.mobile.setLock(['travel'], 'muster-code')
    assert.equal(link in await s.pictures(), false)
  } finally { s.end() }
})
