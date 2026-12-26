// Produktbilder, mehrere Teile je Foto, Daumen und Tausch. Nur erfundene Teile, kein Modellaufruf.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { attachOutfitPhoto, detachOutfitPhoto, originalPhoto, outfitOverview, outfitPhoto, OutfitStudio, restoreOutfitPhoto, saveWardrobe, voteLook } from '../../../hub/runtime/outfits.ts'
import { parseImagePieces } from '../../../hub/adapters/codex-image.ts'
import { paintEvents, paintGarment, paintPrompt } from '../../../hub/adapters/codex-paint.ts'
import { phoneOutfitRequest } from '../../../hub/runtime/mobile-outfit.ts'
import { applyPhoneOps, phoneOps } from '../../../hub/runtime/mobile-sync.ts'
import { buildSnapshot } from '../../../hub/runtime/mobile-snapshot.ts'

const png = (n: number) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(60, n)])
const piece = (store: Store, name: string, category: string, color: string) => saveWardrobe(store, { name, category, color }).id
const closet = () => {
  const store = new Store(':memory:', 'private')
  const ids = { shirt: piece(store, 'Weißes T-Shirt', 'top', 'Weiß'), shirt2: piece(store, 'Graues T-Shirt', 'top', 'Grau'), jeans: piece(store, 'Blaue Jeans', 'bottom', 'Blau'), jeans2: piece(store, 'Schwarze Jeans', 'bottom', 'Schwarz'), shoes: piece(store, 'Weiße Sneaker', 'shoes', 'Weiß') }
  return { store, ids }
}

test('Produktbild: echtes Foto bleibt liegen, lässt sich zurückholen und verschwindet mit einem neuen Foto', () => {
  const { store, ids } = closet()
  try {
    attachOutfitPhoto(store, ids.shirt, png(1), 'image/png', 'own')
    assert.throws(() => restoreOutfitPhoto(store, ids.shirt), /echte Foto/u)
    attachOutfitPhoto(store, ids.shirt, png(2), 'image/png', 'own', png(1))
    assert.equal(outfitOverview(store).wardrobe.find(i => i.id === ids.shirt)!.painted, true)
    assert.deepEqual([outfitPhoto(store, ids.shirt)!.photo[10], originalPhoto(store, ids.shirt)!.photo[10]], [2, 1])
    assert.equal(buildSnapshot(store, ['wardrobe']).wardrobe.find((i: { id: string }) => i.id === ids.shirt).painted, true)
    const result = applyPhoneOps(store, phoneOps([{ op: 'pic-op-0001', type: 'wardrobe.original', id: ids.shirt }]), { done: [], ids: {} })
    assert.equal(result.applied, 1)
    assert.equal(outfitPhoto(store, ids.shirt)!.photo[10], 1)
    assert.equal(originalPhoto(store, ids.shirt), undefined)
    attachOutfitPhoto(store, ids.shirt, png(2), 'image/png', 'web', png(1)); assert.equal(originalPhoto(store, ids.shirt)!.origin, 'web')
    attachOutfitPhoto(store, ids.shirt, png(3), 'image/png', 'own'); assert.equal(originalPhoto(store, ids.shirt), undefined)
    attachOutfitPhoto(store, ids.shirt, png(2), 'image/png', 'own', png(3)); detachOutfitPhoto(store, ids.shirt)
    assert.equal(originalPhoto(store, ids.shirt), undefined)
  } finally { store.db.close() }
})

test('Daumen runter: genau diese Kombination kommt nicht wieder; Tausch ändert nur ein Teil', () => {
  const { store, ids } = closet(), studio = new OutfitStudio()
  try {
    const query = { mode: 'inspiration', occasion: '', required: [], variant: 0, temperature: 21 }
    const first = studio.compose(store, query).looks[0]!, key = [...first.itemIds].sort().join()
    voteLook(store, first.itemIds, -1)
    assert.ok(!studio.compose(store, query).looks.some(look => [...look.itemIds].sort().join() === key))
    voteLook(store, first.itemIds, 0)
    assert.ok(studio.compose(store, query).looks.some(look => [...look.itemIds].sort().join() === key))
    assert.throws(() => voteLook(store, ['x'], 1)); assert.throws(() => voteLook(store, first.itemIds, 5))
    const made = studio.propose({ ...first, itemIds: [ids.shirt, ids.jeans, ids.shoes] })
    const swapped = studio.swap(store, made.proposal, ids.jeans)
    assert.deepEqual(swapped.look.itemIds, [ids.shirt, ids.jeans2, ids.shoes])
    assert.deepEqual(studio.swap(store, swapped.proposal, ids.jeans2).look.itemIds, [ids.shirt, ids.jeans, ids.shoes])
    assert.throws(() => studio.swap(store, made.proposal, ids.shoes), /nichts anderes/u)
    assert.throws(() => studio.swap(store, 'weg', ids.jeans), /abgelaufen/u)
    studio.save(store, studio.keep('5f0d3c52-1111-4222-8333-444455556666', swapped.look))
    assert.equal(outfitOverview(store).looks.length, 1)
  } finally { store.db.close() }
})

test('Mehrere Teile: nur brauchbare Rahmen und Angaben werden übernommen', () => {
  const box = { left: 100, top: 50, right: 500, bottom: 700 }
  const seen = parseImagePieces({ items: [{ name: 'Ripp-Shirt', category: 'top', color: 'Weinrot', ...box }, { name: 'Zu klein', category: 'top', ...box, right: 110 }, { name: 'Außerhalb', category: 'top', ...box, bottom: 4000 }, { name: 'Ohne Art', category: 'möbel', ...box }, null] })
  assert.equal(seen.length, 1)
  assert.deepEqual(seen[0]!.box, { left: .1, top: .05, width: .4, height: .65 })
  assert.deepEqual(parseImagePieces('x'), [])
})

test('Bild-KI: nur das Bildwerkzeug ist erlaubt, im Testprofil gesperrt', async () => {
  const good = paintEvents(), line = (value: object) => JSON.stringify(value) + '\n'
  const text = line({ type: 'thread.started', thread_id: '01a2b44e-bf44-7982-9594-5ec87393ebe8' }) + line({ type: 'item.completed', item: { type: 'tool_call', tool: 'image_generation' } })
  assert.equal(good.read(text.slice(0, 30)), ''); assert.equal(good.read(text.slice(30)), '')
  assert.deepEqual(good.result(), { thread: '01a2b44e-bf44-7982-9594-5ec87393ebe8', painted: true, limited: false })
  const full = paintEvents(); full.read(line({ type: 'error', message: 'You’ve hit your usage limit.' })); assert.equal(full.result().limited, true)
  assert.match(paintEvents().read(line({ type: 'item.started', item: { type: 'tool_call', tool: 'shell' } })), /gesperrt/u)
  assert.match(paintEvents().read(line({ type: 'item.started', item: { type: 'web_search' } })), /gesperrt/u)
  const strange = paintEvents(); strange.read(line({ type: 'thread.started', thread_id: '../../etc' })); assert.equal(strange.result().thread, '')
  assert.match(paintPrompt('Weißes T-Shirt'), /Datenmaterial.*Teil: Weißes T-Shirt$/u)
  await assert.rejects(paintGarment(png(1), 'png', 'Shirt'), /gesperrt/u)
})

test('iPhone: Tausch und Produktbild nur mit gültigen Angaben', () => {
  assert.deepEqual(phoneOutfitRequest({ op: 'swap', proposal: 'a-1', item: 'b-2' }), { op: 'swap', proposal: 'a-1', item: 'b-2' })
  assert.equal(phoneOutfitRequest({ op: 'paint', token: 'a-1', part: 'Shirt' }).op, 'paint')
  for (const bad of [{ op: 'swap', proposal: '../x', item: 'b' }, { op: 'paint' }, { op: 'paint', token: 'a', item: 'b' }, { op: 'paint', token: 'a', part: 'x'.repeat(200) }]) assert.throws(() => phoneOutfitRequest(bad))
})
