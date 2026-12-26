import assert from 'node:assert/strict'
import test from 'node:test'
import { garmentSearches, largerImage, parseJudgement, parseOutline, sameName } from '../../../hub/connectors/garment-finder.ts'
import { productGallery } from '../../../hub/connectors/outfit-import.ts'
import { printDistance, wornKind } from '../../../hub/connectors/outfit-vision.ts'
import { outfitGarment } from '../../../hub/runtime/outfit-fields.ts'
import { identifiedColor } from '../../../hub/runtime/outfit-palette.ts'
import { parsePicks, stylistPrompt } from '../../../hub/runtime/outfit-stylist.ts'
import { suitableFragrances } from '../../../hub/runtime/wardrobe-extras.ts'
import { fitsOccasion, itemOccasion } from '../../../hub/runtime/outfit-types.ts'
import type { Outfit, WardrobeItem } from '../../../hub/runtime/outfit-types.ts'

test('Modellantworten zu Produktfotos werden streng geprüft', () => {
  assert.deepEqual(parseJudgement({ same:[2,2,9,'1',0], similar:[2,3] },4),{ same:[2], similar:[3] })
  assert.deepEqual(parseJudgement('x',4),{ same:[], similar:[] })
  assert.throws(() => parseOutline({ shape:[[1,2],[3,4]], other:[] }))
  const outline = parseOutline({ shape:[[0,0],[500,0],[1000,0],[1000,1000],[500,1000],[0,1000],[2000,5],['1;rm',3]], other:[[500,500]] })
  assert.equal(outline.shape.length,6)
  assert.deepEqual(outline.other,[[.5,.5]])
})

test('Produktsuche nutzt nur Name, Marke und Farbe', () => {
  const [query] = garmentSearches({ name:'Ripp-Henley für Herren | Shop', brand:'Muster', color:'Marineblau #26314D' })
  assert.match(query,/Muster/u); assert.match(query,/marineblau/u); assert.doesNotMatch(query,/#|Shop/u)
  assert.equal(largerImage('https://images.asos-media.com/products/teil/123456-1-navy?$S$&wid=40'),'https://images.asos-media.com/products/teil/123456-1-navy?$n_960w$&wid=960&fit=constrain')
  assert.equal(sameName('Kurze Wolljacke mit Stehkragen','Wolljacke kurze Stehkragen grau'),true)
  assert.equal(sameName('Kurze Wolljacke mit Stehkragen','Rote Bluse'),false)
  const html = '<img src="https://bild.example.com/teil/goods_18_486066.jpg"><img src="https://bild.example.com/logo_486066.png"><img src="https://bild.example.com/anderes_999999.jpg">'
  assert.deepEqual(productGallery(html,new URL('https://shop.example.com/products/E486066'),null),['https://bild.example.com/teil/goods_18_486066.jpg'])
})

test('Art, Farbe und Schnitt werden aus deutschen Namen erkannt', () => {
  assert.equal(outfitGarment('Seamless Daunenparka für Herren')?.category,'outer')
  assert.equal(outfitGarment('Feinstrick-Rollkragenpullover')?.garmentType,'Pullover & Strick')
  assert.equal(outfitGarment('Baggy Anzugshose')?.category,'bottom')
  assert.equal(outfitGarment('Kapuzenpullover')?.garmentType,'Hoodie & Sweatshirt')
  assert.match(identifiedColor('#26314D'),/^Marineblau/u)
  assert.match(identifiedColor('#D4D6D7'),/^Weiß/u); assert.match(identifiedColor('#BFC1C2'),/^Hellgrau/u)
  assert.match(identifiedColor('#763A4C'),/^Weinrot/u)
  assert.equal(wornKind('outer','Wollmantel'),'coat'); assert.equal(wornKind('shoes','Sneaker'),undefined)
  const print = Buffer.from(new Float32Array([1,2]).buffer).toString('base64')
  assert.equal(printDistance(print,print),0); assert.equal(printDistance(print,''),9)
})

test('Parka und Lederjacke kommen auch für die Uni infrage', () => {
  const outer = (name: string, garmentType: string) => itemOccasion({ name, category:'outer', garmentType, material:'', tags:'' } as never)
  for (const label of [outer('Seamless Daunenparka','Mantel'),outer('Jacke in Lederoptik','Jacke')]) assert.equal(fitsOccasion('Uni',label),true)
  assert.equal(fitsOccasion('Dinner',outer('Jacke in Lederoptik','Jacke')),true)
  assert.equal(outer('Wollmantel','Mantel'),'Büro · Dinner')
})

test('Stylist bekommt nur Angaben zu Teilen und kann nichts erfinden', () => {
  assert.deepEqual(parsePicks({ picks:[{ look:2, title:'Ruhig', why:'Passt.' },{ look:2, title:'x', why:'' },{ look:9, title:'x', why:'' },{ look:1, title:'<b>', why:'https://x.de' }] },3),
    [{ look:2, title:'Ruhig', why:'Passt.' },{ look:1, title:'', why:'' }])
  const item = { id:'geheim-id', name:'Wollpullover', category:'top', color:'Creme', material:'Wolle', fit:'', season:'', tags:'', source:'https://shop.example.com/x', size:'Größe 48', brand:'' } as unknown as WardrobeItem
  const prompt = stylistPrompt([{ itemIds:['geheim-id'], style:'Schlicht', occasion:'Termin bei Max Mustermann' } as unknown as Outfit],[item],{ occasion:'Büro', temperature:8 })
  assert.match(prompt,/Wollpullover/u)
  assert.doesNotMatch(prompt,/geheim-id|shop\.example|Größe 48|Mustermann/u)
})

test('Gleich gut passende Düfte wechseln sich ab', () => {
  const scent = (id: string, profile: string) => ({ id, name:id, brand:'', profile, notes:'', occasions:['Alltag'], seasons:['Winter'], times:['Tagsüber'], pairing:'', containerMl:100, description:'' })
  const list = suitableFragrances([scent('a','Warm & intensiv'),scent('b','Warm & intensiv'),{ ...scent('c','Frisch'), occasions:['Feier'], seasons:['Sommer'], times:['Abends'] }] as never,{ date:'2090-01-05', temperature:4 })
  assert.deepEqual(list.map(entry => entry.id),['a','b'])
})
