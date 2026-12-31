import { fileURLToPath } from 'node:url'
import { phoneScript } from '../../../hub/runtime/mobile.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { completeQuantity, defaultUnit, groceryUnits, metricQuantity, parseQuantity } from '../../../hub/runtime/grocery-units.ts'
import { groceryCategory } from '../../../hub/runtime/grocery-catalog.ts'
import { quickReplyFor } from '../../../hub/ui/chat-quick-replies.ts'

test('Pantry items get units, realistic quantities and fitting categories',()=>{
  assert.equal(completeQuantity('Schinken','2'),'200 g')
  assert.equal(completeQuantity('Milch',''),'1000 ml')
  assert.equal(completeQuantity('Kartoffeln',''),'1 kg')
  assert.equal(completeQuantity('Tomaten','2'),'2 Stück')
  assert.equal(completeQuantity('Hähnchenbrustfilet','250 g'),'250 g')
  assert.equal(completeQuantity('Basilikum','1 Handvoll Blätter'),'25 g')
  assert.equal(defaultUnit('Olivenöl'),'ml')
  assert.deepEqual(parseQuantity('1,5 kg'),{amount:'1,5',unit:'kg',rest:''})
  assert.equal(groceryCategory('Schinken'),'meat')
  assert.equal(groceryCategory('Thai-Basilikum'),'produce')
  assert.equal(groceryCategory('Kidneybohnen'),'pantry')
  assert.equal(groceryCategory('Backpulver'),'pantry')
})

test('Only five units exist and household measures become grams or millilitres',()=>{
  assert.deepEqual([...groceryUnits],['Stück','g','kg','ml','l'])
  assert.equal(metricQuantity('Olivenöl','2 EL'),'30 ml')
  assert.equal(metricQuantity('Salz','1 TL'),'5 g')
  assert.equal(metricQuantity('Passierte Tomaten','1 Dose'),'400 g')
  assert.equal(metricQuantity('Knoblauch','2 Zehen'),'2 Stück')
  assert.equal(metricQuantity('Petersilie','1 Bund'),'30 g')
  assert.equal(metricQuantity('Gouda','3 Scheiben'),'60 g')
  assert.equal(metricQuantity('Milch','1 Flasche'),'1 l')
})

test('Clarifying questions offer two choices plus none, or yes and no',()=>{
  assert.deepEqual(quickReplyFor(['Meinst du Thai-Basilikum oder normales Basilikum?']),{kind:'choices',choices:['Thai-Basilikum','Normales Basilikum','Keins von beiden']})
  assert.deepEqual(quickReplyFor(['Meinst du mit „Raps“ Rapsöl oder etwas anderes?']),{kind:'choices',choices:['Rapsöl','Etwas anderes']})
  assert.deepEqual(quickReplyFor(['Soll ich Schinken auf die Einkaufsliste setzen?']),{kind:'choices',choices:['Ja','Nein']})
})

test('Equivalent ingredients in the pantry cover a recipe: pasta shapes, cooking oils, minced meat, passata',async()=>{
  const {ingredientStock}=await import('../../../hub/runtime/recipe-portions.ts')
  const stock=[['Nudeln','1,5 kg'],['Rapsöl','500 ml'],['Gemischtes Hack','500 g'],['Passata','400 g']].map(([name,quantity],index)=>
    ({id:String(index),name,quantity,note:'',category:'pantry',location:'pantry',status:'stocked',expiry:null})) as never
  const need=[['Spaghetti','100 g'],['Olivenöl','1 EL'],['Hackfleisch','125 g'],['Passierte Tomaten','150 g'],['Parmesan','15 g']].map(([name,quantity])=>({name,quantity}))
  assert.deepEqual(ingredientStock(need,stock),['enough','enough','enough','enough','missing'])
})

test('Recipe ideas vary between requests and meat requests offer several meat dishes',async()=>{
  const {Store}=await import('../../../hub/runtime/store.ts')
  const {groceryIdeas}=await import('../../../hub/runtime/grocery.ts')
  const store=new Store(':memory:')
  try{
    const lists=[0,3,7].map(rotation=>groceryIdeas(store,undefined,undefined,1,{excluded:[],mode:'meat'},[],rotation).map(idea=>idea.title).join('|'))
    assert.ok(new Set(lists).size>=2)
    for(const list of lists)assert.equal(list.split('|').length,4)
  }finally{store.db.close()}
})

test('Mengen lassen sich in Zahl und Einheit zerlegen und wieder zusammensetzen', async () => {
  const {splitQuantity,joinQuantity}=await import('../../../hub/runtime/recipe-portions.ts')
  assert.deepEqual(splitQuantity('250 g'),{amount:250,unit:'g'})
  assert.deepEqual(splitQuantity('4'),{amount:4,unit:'Stück'})
  assert.equal(splitQuantity('nach Geschmack').amount,null)
  assert.equal(joinQuantity(1.5,'l'),'1,5 l')
  assert.equal(joinQuantity(4,'Stück'),'4 Stück')
})
test('Synonyme führen zur selben Produkt-ID', async () => {
  const {productId}=await import('../../../hub/runtime/grocery-catalog.ts')
  assert.equal(productId('Hühnereier'),productId('Eier'))
})

test('Abteilungen wie in Einkaufslisten-Apps, eigenes Emoji je Artikel',async()=>{
  const { groceryEmoji } = await import('../../../hub/runtime/grocery-catalog.ts')
  const { groceryCategories } = await import('../../../hub/runtime/grocery-types.ts')
  assert.deepEqual(groceryCategories.map(([,label])=>label),['Obst & Gemüse','Brot & Gebäck','Fleisch & Fisch','Milch & Käse','Getreideprodukte','Zutaten & Gewürze',
    'Snacks & Süßwaren','Pflege & Gesundheit','Haushalt','Tierbedarf','Baumarkt & Garten','Getränke','Fertig- & Tiefkühlprodukte','Eigene Artikel'])
  for (const [name,category] of [['Spaghetti','grains'],['Haferflocken','grains'],['Basmatireis','grains'],['Blumenerde','garden'],['Batterien','garden'],['Ibuprofen','care'],
    ['Toilettenpapier','home'],['Pommes','frozen'],['Olivenöl','pantry'],['Katzenfutter','pets'],['Croissants','bakery'],['Feta','dairy']]) assert.equal(groceryCategory(name),category,name)
  assert.equal(groceryEmoji('Bananen'),'🍌'); assert.equal(groceryEmoji('Knoblauch'),'🧄'); assert.equal(groceryEmoji('Spaghetti'),'🍝'); assert.equal(groceryEmoji('Blumenerde'),'🪴')
  assert.equal(groceryEmoji('Irgendwas Neues','other'),'📝')
})

test('Artikel mit irreführendem Wortteil landen in der richtigen Abteilung, am iPhone gilt dieselbe Reihenfolge',async()=>{
  for (const [name,category] of [['Rucola','produce'],['Bio Rucola','produce'],['Schweinefilet','meat'],['Blumenkohl','produce'],['Passierte Tomaten','pantry'],['Crème fraîche','dairy'],
    ['Teelichter','home'],['Hähnchen-Nuggets','frozen'],['Multivitaminsaft','drinks'],['Dinkelbrot','bakery']]) assert.equal(groceryCategory(name),category,name)
  const { groceryCategories } = await import('../../../hub/runtime/grocery-types.ts')
  const { readFileSync } = await import('node:fs')
  const phone=phoneScript(fileURLToPath(new URL('../../../mobile/app', import.meta.url))).toString('utf8').match(/const groups=(\[\[.*\]\])/u)![1]
  assert.deepEqual([...phone.matchAll(/\['(\w+)','/gu)].map(match=>match[1]),groceryCategories.map(([id])=>id))
})
