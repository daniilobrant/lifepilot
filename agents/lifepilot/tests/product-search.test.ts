import assert from 'node:assert/strict'
import test from 'node:test'
import { hitTitle, ofBrand, rankHits } from '../../../hub/connectors/product-search.ts'
import { garmentBrand } from '../../../hub/runtime/garment-brand.ts'

const hit = (name: string, host = 'shop.example.com', path = 'teil') => ({ name, source:`https://${host}/${path}`, image:`https://${host}/${encodeURIComponent(name)}.jpg` })

test('Suche nach Name ordnet nach Übereinstimmung und lässt Unpassendes weg', () => {
  const found = rankHits('slim fit weißes tshirt',[hit('Weiße Jeans slim fit'),hit('T-Shirt Basic'),hit('Slim Fit T-Shirt weißes Rundhals'),hit('Weißes T-Shirt Mockup'),hit('T-Shirt slim','a.example.com','damen/shirts')],/\bdamen\b/iu)
  assert.deepEqual(found.map(entry => entry.name),['Slim Fit T-Shirt weißes Rundhals','T-Shirt Basic'])
  assert.deepEqual(rankHits('Muster’s 501',[hit("Muster's 501 Original"),hit('Muster 7')]).map(entry => entry.name),["Muster's 501 Original"])
  assert.equal(hitTitle(hit('Das Model trägt ein weißes T-Shirt')),'T-Shirt von shop.example.com')
  assert.equal(hitTitle(hit('Weißes T-Shirt Basic')),'Weißes T-Shirt Basic')
  assert.deepEqual(rankHits('T-Shirt',[hit('T-Shirt weiß','depositphotos.com')]),[])
  assert.equal(rankHits('T-Shirt',Array.from({ length:9 },(_,index) => hit('T-Shirt '+index,'www.gleich.example.com'))).length,3)
})

test('Mit Marke stehen Treffer dieser Marke vorn', () => {
  const list = [hit('Slim Fit T-Shirt weiß'),hit('T-Shirt von Muster & Söhne'),hit('T-Shirt Basic','www.muster-soehne.example.com')]
  assert.equal(rankHits('Muster & Söhne T-Shirt',list,undefined,'Muster & Söhne')[0].name,'T-Shirt von Muster & Söhne')
  assert.equal(ofBrand(hit('Shirt','shop.testmarke.de'),'Testmarke'),true)
  assert.equal(ofBrand(hit('Costume Shirt'),'COS'),false)
})

test('Marke kommt aus Name, eigenem Shop oder Bestellung und wird nie geraten', () => {
  assert.equal(garmentBrand({ name:'ASOS DESIGN Testhemd' }),'ASOS DESIGN')
  assert.equal(garmentBrand({ name:'Topman Testshirt' },'ASOS'),'Topman')
  assert.equal(garmentBrand({ name:'Testjacke', source:'https://www.zara.com/de/x' }),'Zara')
  assert.equal(garmentBrand({ name:'Testjeans' },'Weekday'),'Weekday')
  assert.equal(garmentBrand({ name:'Testshirt' },'ASOS'),'')
  assert.equal(garmentBrand({ name:'Costume Hemd', source:'https://zara.com.example.org/x' }),'')
  assert.equal(garmentBrand({ name:'Topman Shirt', brand:'Eigene Marke' }),'Eigene Marke')
})
