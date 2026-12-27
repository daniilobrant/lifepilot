import { formatQuantity, metricQuantity, parseQuantity } from './grocery-units.ts'
import {matchesRecipe} from './recipe-preferences.ts'
import {grocerySettings,withGrocerySettings} from './grocery-settings.ts'
import { canonicalGroceryName, groceryCategory, groceryKey, groceryRuleCategory } from './grocery-catalog.ts'
import { randomUUID } from 'node:crypto'
import { Problem } from './settings.ts'
import type { Store } from './store.ts'
import { dateInBerlin, isDate } from './values.ts'
import {recipeStockKey, covers, measured, recipeStockStatus, ingredientStock, hasRecipeQuantity, stockedIngredients, scaleRecipeIngredients, validRecipeServings, legacyRecipeServings} from './recipe-portions.ts'
import { saveFinance } from './finance.ts'
import { groceryCategories, legacyGroceryCategories, locations, stockStates, type GroceryInput, type StockItem, type ShoppingItem,
  type GroceryOverview, type GroceryPlan, type GroceryAnswer, type GroceryCategory, type SavedRecipe, type RecipeChoice, type RecipePreference, type RecipeSource } from './grocery-types.ts'

export { groceryKey } from './grocery-catalog.ts'
export { groceryCategory } from './grocery-catalog.ts'
function defaultLocation(category:GroceryCategory) {
  return category==='frozen'?'freezer':category==='home'||category==='care'||category==='pets'||category==='garden'?'home':
    category==='dairy'||category==='meat'||category==='produce'?'fridge':'pantry'
}
function text(value:unknown,length:number) {
  if(value==null) return ''
  if(typeof value!=='string'||value.length>length||/[\x00-\x1f\x7f]/u.test(value)) throw new Problem(400,'Prüfe Name, Menge und Notiz.')
  return value.trim()
}
export function normalizeGrocery(input:unknown): Omit<StockItem,'id'> {
  if(!input||typeof input!=='object'||Array.isArray(input)) throw new Problem(400,'Ungültiger Artikel.')
  const row=input as Record<string,unknown>
  const name=canonicalGroceryName(text(row.name,90))
  if(!groceryKey(name)) throw new Problem(400,'Gib einen Artikelnamen ein.')
  const category = row.category==null ? groceryCategory(name) : groceryCategories.find(([id])=>id===row.category)?.[0]
  if(!category) throw new Problem(400,'Ungültige Kategorie.')
  const location=row.location??defaultLocation(category)
  const status=row.status??'stocked'
  const expiry=row.expiry||null
  if(typeof location!=='string'||!Object.hasOwn(locations,location)||typeof status!=='string'||!Object.hasOwn(stockStates,status)||
      expiry!==null&&!isDate(expiry)) throw new Problem(400,'Ungültiger Lagerort, Bestand oder Datum.')
  return {name,category,quantity:metricQuantity(name,text(row.quantity,50)),note:text(row.note,120),location:location as StockItem['location'],status:status as StockItem['status'],expiry:expiry as string|null}
}
export function refreshLegacyGroceryCatalog(store:Store) {
  for (const table of ['grocery_stock','grocery_shopping','grocery_recent']) {
    const identity=table==='grocery_recent'?'key':'id'
    const update=store.db.prepare(`UPDATE ${table} SET data=? WHERE ${identity}=?`)
    const hasKey=store.db.prepare(`SELECT 1 FROM ${table} WHERE key=?`)
    const rekey=store.db.prepare(`UPDATE ${table} SET key=? WHERE ${identity}=?`)
    for (const row of store.db.prepare(`SELECT ${identity} AS id,key,data FROM ${table}`).all()) {
      const current=JSON.parse(String(row.data))
      const name=canonicalGroceryName(current.name,false)
      const suggested=groceryCategory(name)
      // Frühere Abteilungen auf die heutigen umstellen; Nudeln, Reis und Flocken wandern zu „Getreideprodukte“.
      const mapped=legacyGroceryCategories[current.category]??current.category
      const category=!groceryCategories.some(([id])=>id===mapped) || mapped==='other' && suggested!=='other' || mapped==='pantry' && suggested==='grains' || mapped===groceryRuleCategory(name) ? suggested : mapped
      if (name!==current.name || category!==current.category) update.run(JSON.stringify({...current,name,category}),row.id)
      const canonical=groceryKey(name)
      if (canonical!==row.key && !hasKey.get(canonical)) rekey.run(canonical,row.id)
    }
  }
}

export function groceryOverview(store:Store):GroceryOverview {
  return {
    stock:store.db.prepare('SELECT id,data FROM grocery_stock ORDER BY key').all().map(row=>({...JSON.parse(String(row.data)),id:row.id})),
    shopping:store.db.prepare('SELECT id,data,checked FROM grocery_shopping ORDER BY rowid').all().map(row=>({...JSON.parse(String(row.data)),id:row.id,checked:Boolean(row.checked)})),
    recent:store.db.prepare('SELECT key,data FROM grocery_recent ORDER BY purchased_at DESC LIMIT 20').all().map(row=>({...JSON.parse(String(row.data)),id:row.key,checked:false})),
  }
}
function existing(store:Store, table:'grocery_stock'|'grocery_shopping',id:string) {
  if(!store.db.prepare('SELECT 1 FROM '+table+' WHERE id=?').get(id)) throw new Problem(404,'Artikel nicht gefunden.')
}
export function putGrocery(store:Store, place:'stock'|'shopping',input:unknown,id?:string) {
  const product=normalizeGrocery(input)
  const nameKey=groceryKey(product.name)
  const table=place==='stock'?'grocery_stock':'grocery_shopping'
  const duplicate=store.db.prepare('SELECT id FROM '+table+' WHERE key=?').get(nameKey)?.id
  if (!id && duplicate && place==='shopping') {
    const prior=store.db.prepare('SELECT data FROM grocery_shopping WHERE id=?').get(duplicate)
    const previous=JSON.parse(String(prior?.data))
    if (previous.quantity && !product.quantity) product.quantity=previous.quantity
    if (previous.note && !product.note) product.note=previous.note
  }
  if(id && duplicate && duplicate!==id) throw new Problem(409,'Diesen Artikel gibt es bereits.')
  const key=id??(duplicate as string|undefined)??randomUUID()
  const data=JSON.stringify(place==='stock'?product:{name:product.name,category:product.category,quantity:product.quantity,note:product.note,expiry:product.expiry})
  if(id||duplicate) {
    existing(store,table,key)
    store.db.prepare('UPDATE '+table+' SET key=?,data=? WHERE id=?').run(nameKey,data,key)
  } else {
    if(Number(store.db.prepare('SELECT count(*) AS n FROM '+table).get()?.n)>=500) throw new Problem(409,'In dieser Liste sind bereits 500 Artikel.')
    store.db.prepare('INSERT INTO '+table+' (id,key,data) VALUES (?,?,?)').run(key,nameKey,data)
  }
  return {id:key}
}
export function removeGrocery(store:Store,place:'stock'|'shopping',id:string) {
  const table=place==='stock'?'grocery_stock':'grocery_shopping'
  existing(store,table,id)
  store.db.prepare('DELETE FROM '+table+' WHERE id=?').run(id)
}
export function checkGrocery(store:Store,id:string,checked:boolean) {
  existing(store,'grocery_shopping',id)
  store.db.prepare('UPDATE grocery_shopping SET checked=? WHERE id=?').run(Number(checked),id)
}
function stockByName(store:Store,key:string) {
  const prior=store.db.prepare('SELECT data FROM grocery_stock WHERE key=?').get(key)
  return prior ? normalizeGrocery(JSON.parse(String(prior.data))) : null
}
function receive(store:Store,input:GroceryInput&{id:string}) {
  const item=normalizeGrocery(input),key=groceryKey(item.name)
  const saved=stockByName(store,key)
  putGrocery(store,'stock',{...item,...(saved?{location:saved.location,note:saved.note||item.note}:{}),status:'stocked'})
  // Immer über die Kennung löschen: Der gespeicherte Namensschlüssel kann aus einer älteren Version stammen.
  store.db.prepare('DELETE FROM grocery_shopping WHERE id=?').run(input.id)
  store.db.prepare('INSERT INTO grocery_recent VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data,purchased_at=excluded.purchased_at')
    .run(key,JSON.stringify({name:item.name,category:item.category,quantity:item.quantity,note:item.note}),new Date().toISOString())
}
function capHistory(store:Store) {
  store.db.exec('DELETE FROM grocery_recent WHERE key IN (SELECT key FROM grocery_recent ORDER BY purchased_at DESC LIMIT -1 OFFSET 100)')
}
export function checkout(store:Store, expected:string[]) {
  const items=groceryOverview(store).shopping.filter(item=>item.checked)
  if(!items.length||items.map(item=>item.id).sort().join()!==[...expected].sort().join()) throw new Problem(409,'Der Einkaufswagen hat sich geändert. Prüfe ihn erneut.')
  // Zwei Artikel desselben Produkts (z. B. zwei Sorten Reis): eine angegebene Menge bleibt stehen, wenn die zweite fehlt.
  const amounts=new Map<string,string>()
  for(const item of items) {
    const key=groceryKey(item.name),quantity=item.quantity||amounts.get(key)||''
    if(quantity) amounts.set(key,quantity)
    receive(store,{...item,quantity})
  }
  capHistory(store)
}
export function acceptGroceryRows(store:Store,kind:'stock'|'receipt',rows:GroceryInput[],receipt?:{title:string,cents:number,date?:string}) {
  for(const row of rows) {
    if(kind==='receipt') putGrocery(store,'shopping',row)
    else {
      const current=stockByName(store,groceryKey(row.name))
      putGrocery(store,'stock',{
        ...row,
        ...(current?{location:current.location, expiry:row.expiry??current.expiry, note:row.note||current.note,
          quantity:row.quantity||current.quantity,status:row.status??current.status}:{}),
      })
    }
  }
  if(receipt) {
    const day=receipt.date??dateInBerlin()
    saveFinance(store,{kind:'expense',title:receipt.title,cents:receipt.cents,category:'Lebensmittel & Einkauf',date:day},day.slice(0,7))
  }
}

const meals: { title:string, items:[string,string][], steps:string[] }[] = [
  {title:'Hähnchen-Gemüse-Pfanne',items:[['Hähnchen','150 g'],['Paprika','½ Stück'],['Zwiebel','½ Stück'],['Olivenöl','1 EL'],['Reis','70 g']],steps:['Hähnchen in Stücke schneiden und in Öl anbraten.','Paprika und Zwiebel zugeben und mitbraten.','Mit Reis servieren.']},
  {title:'Rührei mit Schinken',items:[['Eier','2 Stück'],['Schinken','50 g'],['Butter','10 g'],['Brot','2 Scheiben']],steps:['Schinken in Würfel schneiden und in Butter anbraten.','Verquirlte Eier zugeben und stocken lassen.','Mit Brot servieren.']},
  {title:'Spaghetti Carbonara',items:[['Spaghetti','100 g'],['Schinken','60 g'],['Eier','1 Stück'],['Parmesan','20 g']],steps:['Spaghetti kochen.','Schinken anbraten, Ei und Parmesan verquirlen.','Pasta mit Schinken und der Eiermischung vom Herd vermengen.']},
  {title:'Hackfleisch-Reispfanne',items:[['Hackfleisch','125 g'],['Reis','70 g'],['Zwiebel','½ Stück'],['Paprika','½ Stück'],['Olivenöl','1 EL']],steps:['Reis garen.','Hack mit Zwiebel in Öl krümelig braten, Paprika zugeben.','Mit dem Reis mischen und würzen.']},
  {title:'Schweinemedaillons mit Kartoffeln',items:[['Schweinefilet','150 g'],['Kartoffeln','200 g'],['Butter','10 g'],['Zwiebel','½ Stück']],steps:['Kartoffeln kochen.','Filet in Scheiben schneiden und in Butter braten.','Mit Zwiebeln und Kartoffeln servieren.']},
  {title:'Thunfisch-Nudeln',items:[['Nudeln','100 g'],['Thunfisch','1 Dose'],['Passierte Tomaten','150 g'],['Zwiebel','½ Stück']],steps:['Nudeln kochen.','Zwiebel anschwitzen, Tomaten und Thunfisch zugeben.','Mit den Nudeln mischen.']},
  {title:'Rindergulasch mit Nudeln',items:[['Rindfleisch','150 g'],['Zwiebel','1 Stück'],['Paprika','½ Stück'],['Passierte Tomaten','100 g'],['Nudeln','100 g']],steps:['Fleisch würfeln und scharf anbraten.','Zwiebel, Paprika und Tomaten zugeben und weich schmoren.','Mit Nudeln servieren.']},
  {title:'Käse-Schinken-Omelett',items:[['Eier','2 Stück'],['Käse','30 g'],['Schinken','40 g'],['Butter','10 g']],steps:['Eier verquirlen und in Butter stocken lassen.','Mit Käse und Schinken füllen und zusammenklappen.']},
  {title:'Gebratener Lachs mit Kartoffeln',items:[['Lachs','150 g'],['Kartoffeln','200 g'],['Zitrone','½ Stück'],['Butter','10 g']],steps:['Kartoffeln kochen.','Lachs in Butter von beiden Seiten braten.','Mit Zitrone und Kartoffeln servieren.']},
  {title:'Wurst-Kartoffel-Pfanne',items:[['Wurst','1 Stück'],['Kartoffeln','200 g'],['Zwiebel','½ Stück'],['Olivenöl','1 EL']],steps:['Kartoffeln kochen und in Scheiben schneiden.','Mit Wurst und Zwiebel in Öl braten.']},
  {title:'Tomatenpasta',items:[['Spaghetti','100 g'],['Passierte Tomaten','150 g'],['Zwiebel','½ Stück'],['Knoblauch','1 Zehe'],['Olivenöl','1 EL']],steps:['Spaghetti nach Packungsangabe kochen.','Zwiebel und Knoblauch in Olivenöl anschwitzen, Tomaten dazugeben und einkochen.','Pasta mit der Sauce mischen.']},
  {title:'Pasta Bolognese',items:[['Spaghetti','100 g'],['Hackfleisch','125 g'],['Passierte Tomaten','150 g'],['Zwiebel','½ Stück'],['Knoblauch','1 Zehe'],['Olivenöl','1 EL'],['Parmesan','15 g']],steps:['Zwiebel und Knoblauch fein schneiden und in Olivenöl anbraten.','Hackfleisch anbraten, Tomaten dazugeben und die Sauce köcheln.','Spaghetti kochen und mit Sauce und Parmesan servieren.']},
  {title:'Gemüseomelett',items:[['Eier','2 Stück'],['Paprika','½ Stück'],['Zwiebel','½ Stück'],['Olivenöl','1 TL']],steps:['Gemüse klein schneiden und in der Pfanne anschwitzen.','Eier verquirlen, darübergeben und stocken lassen.']},
  {title:'Kichererbsensalat',items:[['Kichererbsen','150 g'],['Gurke','½ Stück'],['Tomaten','1 Stück'],['Zitrone','½ Stück'],['Olivenöl','1 EL']],steps:['Abgetropfte Kichererbsen und geschnittenes Gemüse mischen.','Zitronensaft und Olivenöl als Dressing dazugeben.']},
  {title:'Bananen-Porridge',items:[['Haferflocken','50 g'],['Milch','200 ml'],['Banane','1 Stück']],steps:['Haferflocken mit Milch unter Rühren aufkochen.','Banane schneiden und zum Porridge geben.']},
  {title:'Kartoffel-Gemüse-Pfanne',items:[['Kartoffeln','250 g'],['Zucchini','½ Stück'],['Paprika','½ Stück'],['Zwiebel','½ Stück'],['Olivenöl','1 EL']],steps:['Kartoffeln würfeln und in Öl anbraten.','Geschnittenes Gemüse dazugeben und zusammen garen.']},
  {title:'Hähnchen mit Paprikareis',items:[['Hähnchen','150 g'],['Reis','75 g'],['Paprika','1 Stück'],['Olivenöl','1 TL']],steps:['Reis garen und Paprika würfeln.','Hähnchen in Öl vollständig durchgaren. Paprika mitbraten und den Reis dazu servieren.']},
  {title:'Zucchini-Hack-Pfanne',items:[['Hackfleisch','150 g'],['Zucchini','1 Stück'],['Passierte Tomaten','120 g'],['Olivenöl','1 TL']],steps:['Zucchini würfeln und in Öl anbraten.','Hackfleisch vollständig durchgaren, Tomaten dazugeben und einkochen.']},
  {title:'Ofenkartoffeln mit Kräuterquark',items:[['Kartoffeln','250 g'],['Quark','150 g'],['Olivenöl','1 TL'],['Zitrone','½ Stück']],steps:['Kartoffeln in Spalten schneiden, mit Öl mischen und im Ofen garen.','Quark mit etwas Zitronensaft glatt rühren und dazu reichen.']},
  {title:'Würzige Linsen mit Tomaten',items:[['Linsen','80 g'],['Passierte Tomaten','150 g'],['Zwiebel','½ Stück'],['Olivenöl','1 TL']],steps:['Linsen nach Packungsangabe garen.','Zwiebel in Öl anschwitzen, Tomaten zugeben und die Linsen unterheben.']},
  {title:'Lachs mit Zitronengemüse',items:[['Lachs','150 g'],['Brokkoli','170 g'],['Zitrone','½ Stück'],['Olivenöl','1 TL']],steps:['Brokkoli dämpfen und mit Zitrone abschmecken.','Lachs in Öl garen und mit dem Gemüse servieren.']},
  {title:'Tofu mit Brokkoli und Reis',items:[['Tofu','130 g'],['Brokkoli','170 g'],['Reis','75 g'],['Olivenöl','1 TL']],steps:['Reis garen und den Brokkoli klein schneiden.','Tofu in Öl anbraten, Brokkoli hinzufügen und mit dem Reis servieren.']},
  {title:'Tomaten-Mozzarella-Salat',items:[['Tomaten','2 Stück'],['Mozzarella','100 g'],['Olivenöl','1 TL']],steps:['Tomaten und Mozzarella in Scheiben schneiden.','Auf einem Teller anrichten und mit Olivenöl beträufeln.']},
  {title:'Knusprige Kichererbsen mit Karotten',items:[['Kichererbsen','150 g'],['Karotten','150 g'],['Olivenöl','1 EL']],steps:['Karotten in Stücke schneiden und Kichererbsen abtropfen lassen.','Beides mit Öl mischen und im Ofen rösten.']},
  {title:'Hähnchenroulade mit Spinat und Mozzarella',items:[['Hähnchenbrust','170 g'],['Spinat','70 g'],['Mozzarella','60 g'],['Knoblauch','1 Zehe'],['Olivenöl','1 EL']],steps:['Spinat mit Knoblauch in etwas Öl zusammenfallen lassen und abtropfen lassen.','Hähnchenbrust flach aufschneiden, mit Spinat und Mozzarella füllen und aufrollen.','Roulade rundum anbraten und anschließend vollständig durchgaren.']},
  {title:'Pilzrisotto mit Parmesan',items:[['Reis','85 g'],['Champignons','150 g'],['Zwiebel','½ Stück'],['Gemüsebrühe','300 ml'],['Parmesan','25 g'],['Butter','10 g']],steps:['Pilze in Scheiben schneiden und kräftig anbraten.','Zwiebel und Reis in Butter anschwitzen. Brühe nach und nach unter Rühren zugeben, bis der Reis cremig ist.','Pilze und geriebenen Parmesan unterheben.']},
  {title:'Linsenragout mit gerösteter Aubergine',items:[['Linsen','80 g'],['Aubergine','1 Stück'],['Passierte Tomaten','180 g'],['Zwiebel','½ Stück'],['Olivenöl','1 EL']],steps:['Aubergine würfeln, mit Öl vermengen und im Ofen rösten.','Zwiebel anbraten, Linsen und Tomaten dazugeben und leise garen.','Geröstete Aubergine unter das Ragout heben und kurz ziehen lassen.']},
]
function recoverRecipeQuantities(title:string,ingredients:GroceryInput[],base:number,steps:string[]){
  const meal=meals.find(entry=>groceryKey(entry.title)===groceryKey(title))
  const known=new Map(scaleRecipeIngredients((meal?.items??[]).map(([name,quantity])=>({name,quantity})),1,base)
    .map(item=>[groceryKey(item.name),item.quantity]))
  const mentions=steps.flatMap(step=>Array.from(step.matchAll(
    /(?<![\p{L}\p{N}.,])((?:\d+(?:[,.]\d+)?[½¼¾⅓⅔⅛]?|[½¼¾⅓⅔⅛])\s*(?:kg|g|ml|l|el|tl|stück|zehen?|scheiben?|dosen?))\s+([^,.;:]+)/giu)))
  return ingredients.map(item=>{
    if(item.quantity?.trim())return item
    const name=groceryKey(item.name)
    const explicit=new Set(mentions.filter(([, ,after])=>(' '+groceryKey(after)+' ').startsWith(' '+name+' '))
      .map(([,quantity])=>quantity))
    const quantity=explicit.size===1?[...explicit][0]:explicit.size===0?known.get(name):undefined
    return quantity?{...item,quantity}:item
  })
}
export function normalizeRecipeAnswer(answer:GroceryAnswer):GroceryAnswer {
  if(!answer.ingredients?.length)return answer
  const base=answer.baseServings??answer.servings??legacyRecipeServings
  const source=recoverRecipeQuantities(answer.title,answer.baseIngredients??answer.ingredients,base,answer.steps)
    .map(item=>item.quantity?{...item,quantity:metricQuantity(item.name,item.quantity)}:item)
  return {...answer,baseServings:base,baseIngredients:source,
    ingredients:scaleRecipeIngredients(source,base,answer.servings??base)}
}
function unique(items:GroceryInput[]) {
  return [...new Map(items.map(item=>[groceryKey(item.name),item])).values()]
}
/** Wählt der Nutzer ausdrücklich „alle“ bzw. „auch vorhandene“, kommen auch vorrätige Artikel auf die Liste. */
export const allOnList='Alle auf die Liste, auch vorhandene'
export function includesStocked(message:string){
  const text=message.toLocaleLowerCase('de-DE')
  return text.includes(allOnList.toLocaleLowerCase('de-DE'))||/\b(?:trotzdem|auch\s+(?:die\s+)?(?:vorhandenen|vorrätigen|vorhandene|vorrätige)|alle\s+(?:artikel\s+)?(?:auf|drauf))\b/u.test(text)
}
const tidyAmount=(value:number)=>String(Math.round(value*100)/100).replace('.',',')
/** Fehlmenge in der Einheit der Anfrage: 5 Bananen gebraucht, 2 da → „3 Stück“. */
function shortfall(request:string,stock:string){
  const need=measured(request),have=measured(stock),asked=parseQuantity(request)
  if(!need||!have||need.kind!==have.kind||!asked.amount||have.value>=need.value)return null
  const unit=measured('1 '+(asked.unit||'Stück'))?.value||1
  return formatQuantity(tidyAmount((need.value-have.value)/unit),asked.unit||'Stück')
}
export function groceryAnswer(store:Store,plan:GroceryPlan,day=dateInBerlin(),options:{includeStocked?:boolean}={}):GroceryAnswer {
  const {stock,shopping}=groceryOverview(store)
  const known=new Map(stock.map(item=>[groceryKey(item.name),item]))
  const candidate=(name:string)=>known.get(groceryKey(name))
  const available=(name:string)=>covers(candidate(name),{name},day)
  const empty={title:'',available:[],missing:[],steps:[],write:null,rows:[]} satisfies GroceryAnswer
  const proposed=unique(plan.items.map(row=>({name:row.name,quantity:metricQuantity(row.name,row.quantity??''),status:row.status??undefined})))
  if(plan.groceryIntent==='stock_read') return {...empty,title:'Aktueller Vorrat',available:stock.filter(x=>available(x.name)).slice(0,40).map(x=>x.name+(x.status==='low'?' · knapp':''))}
  if(plan.groceryIntent==='list_read') return {...empty,title:'Noch zu kaufen',available:shopping.filter(x=>!x.checked).slice(0,40).map(x=>x.name)}
  if(plan.groceryIntent==='shop_remove') {
    const keys=new Set(proposed.map(item=>groceryKey(item.name)))
    const rows=shopping.filter(item=>keys.has(groceryKey(item.name)))
    return {...empty,title:'Von der Einkaufsliste entfernen',rows,write:rows.length?'remove':null}
  }
  // Ganze Liste oder ganzen Vorrat leeren: zeigt jeden Artikel, gelöscht wird erst nach der Bestätigung.
  if(plan.groceryIntent==='shop_clear') return {...empty,title:shopping.length?'Einkaufsliste leeren':'Die Einkaufsliste ist schon leer.',rows:shopping,write:shopping.length?'remove':null}
  if(plan.groceryIntent==='stock_clear') return {...empty,title:stock.length?'Vorrat leeren':'Der Vorrat ist schon leer.',rows:stock,write:stock.length?'remove_stock':null}
  if(plan.groceryIntent==='stock_add'||plan.groceryIntent==='receipt')return {...empty,title:plan.title??'Vorrat aktualisieren',
    rows:proposed,write:proposed.length?plan.groceryIntent==='receipt'?'receipt':'stock':null,
    ...(plan.totalCents!==null&&plan.groceryIntent==='receipt'?{totalCents:plan.totalCents}:{})}
  if(plan.groceryIntent==='ideas') {
    const options=groceryIdeas(store,day,stock,plan.servings??1,plan.preferences)
    return {...empty,title:'Rezeptideen aus deinem Vorrat',options}
  }
  const recipe=plan.groceryIntent==='recipe' && plan.steps.length>0
  const servings=plan.servings??legacyRecipeServings
  const requested=recipe?recoverRecipeQuantities(plan.title??'',proposed,servings,plan.steps):proposed
  const mentioned = new Map((plan.onHand ?? []).map(item=>[groceryKey(item.name),item]))
  const has = (item:GroceryInput) => {
    const supplied=mentioned.get(groceryKey(item.name))
    if (supplied) {
      const have=measured(supplied.quantity ?? ''), need=measured(item.quantity)
      if (need?have&&have.kind===need.kind&&have.value>=need.value:!item.quantity) return true
    }
    return recipe&&item.quantity?recipeStockStatus(candidate(item.name),item,day)==='enough':covers(candidate(item.name),item,day)
  }
  const stockRows = unique((plan.onHand ?? []).filter(item=>item.save)
    .map(item=>({name:item.name,quantity:item.quantity??''})))
  const queued=new Set(shopping.map(item=>groceryKey(item.name)))
  if(!recipe&&plan.groceryIntent==='shop_add'){
    // Ausdrücklicher Einkaufswunsch: Mengen mit dem Vorrat vergleichen. Fehlt nur ein Teil, kommt genau die Fehlmenge auf die Liste;
    // Vorrätiges bleibt weg, bis der Nutzer „alle“ wählt.
    const available:string[]=[],missing:GroceryInput[]=[],stocked:GroceryInput[]=[],listed:string[]=[]
    for(const item of requested){
      const own=candidate(item.name),usable=own&&own.status!=='empty'&&!(own.expiry&&own.expiry<day)
      const gap=usable&&item.quantity&&own.quantity?shortfall(item.quantity,own.quantity):null
      if(!usable)missing.push(item)
      else if(gap){missing.push({...item,quantity:gap});available.push(`${item.name} · ${own.quantity} da, ${item.quantity} gebraucht → ${gap} auf die Liste`)}
      else{stocked.push(item);available.push(item.name+' · '+(own.quantity?own.quantity+' da':'da, Menge unbekannt')+(own.status==='low'?' (knapp)':''))}
    }
    const wanted=options.includeStocked?[...missing,...stocked]:missing
    const rows=wanted.filter(x=>{const on=queued.has(groceryKey(x.name));if(on)listed.push(x.name);return !on})
    const ask=!options.includeStocked&&stocked.length>0
    return {...empty,title:plan.title??(rows.length?'Auf die Einkaufsliste':'Schon alles da'),available,missing:wanted,rows,write:rows.length?'shop':null,steps:plan.steps,
      ...(listed.length?{onList:listed}:{}),...(ask?{askAll:allOnList}:{})}
  }
  const have=requested.filter(has).map(x=>x.name+(candidate(x.name)?.status==='low'?' · Menge prüfen':''))
  const missing=requested.filter(x=>!has(x))
  const rows=missing.filter(x=>!queued.has(groceryKey(x.name)))
  return {...empty,title:plan.title??'Einkaufsliste prüfen',available:have,missing,rows,write:recipe?'recipe':rows.length?'shop':null,steps:plan.steps,...(recipe?{ingredients:requested,stockRows,servings}:{})}
}
export function adoptGrocery(store:Store,answer:GroceryAnswer,day=dateInBerlin()) {
  if(answer.write==='stock'||answer.write==='receipt') {
    acceptGroceryRows(store,answer.write,answer.rows)
    return
  }
  if(answer.write==='remove'||answer.write==='remove_stock') {
    // Nur Artikel, die noch genau so vorhanden sind; inzwischen Neues bleibt stehen.
    const [table,place]=answer.write==='remove'?['grocery_shopping','shopping'] as const:['grocery_stock','stock'] as const
    for(const row of answer.rows) {
      if(row.id && store.db.prepare(`SELECT 1 FROM ${table} WHERE id=? AND key=?`).get(row.id,groceryKey(row.name))) removeGrocery(store,place,row.id)
    }
    return
  }
  if(answer.write==='recipe') {
    saveRecipe(store,answer)
    for (const item of answer.stockRows ?? []) {
      const existing=groceryOverview(store).stock.find(row=>groceryKey(row.name)===groceryKey(item.name))
      if (existing?.status==='stocked' && !item.quantity) continue
      putGrocery(store,'stock',existing ? {...existing,...item,quantity:item.quantity || existing.quantity,status:'stocked'} : item)
    }
  }
  if(answer.write!=='shop' && answer.write!=='recipe') throw new Problem(409,'Kein Einkaufsentwurf vorhanden.')
  const view=groceryOverview(store)
  for(const row of answer.rows) {
    const key=groceryKey(row.name)
    if(view.shopping.some(item=>groceryKey(item.name)===key)||
      view.stock.some(item=>groceryKey(item.name)===key&&covers(item,row,day))) continue
    putGrocery(store,'shopping',{...row,note:''})
  }
}

const sideRecipes:Record<string,{name:string,quantity:string,step:string}>={
  kartoffel:{name:'Kartoffeln',quantity:'180 g',step:'Beilage: Kartoffeln schälen, in gleich große Stücke schneiden und in Salzwasser garen.'},
  reis:{name:'Reis',quantity:'60 g',step:'Beilage: Reis nach Packungsangabe garen.'},
  nudeln:{name:'Nudeln',quantity:'60 g',step:'Beilage: Nudeln nach Packungsangabe garen.'},
  salat:{name:'Kopfsalat',quantity:'80 g',step:'Beilage: Salat waschen, abtropfen lassen und in Stücke zupfen.'},
}

export function groceryIdeas(store:Store,day=dateInBerlin(),stock=groceryOverview(store).stock,servings=1,
  requested:RecipePreference={excluded:[]},web:RecipeSource[]=[],rotation=0){
  const preference=withGrocerySettings(requested,grocerySettings(store))
  const local:RecipeSource[]=meals.map(meal=>({title:meal.title,servings:1,steps:meal.steps,
    ingredients:meal.items.map(([name,quantity])=>({name,quantity}))}))
  const side=preference.side?sideRecipes[groceryKey(preference.side)]:undefined
  const queue=new Set(groceryOverview(store).shopping.flatMap(item=>[groceryKey(item.name),recipeStockKey(item.name)]))
  const options=[...web,...local].flatMap((source,index)=>{
    const original=source.ingredients
    if(side&&original.some(item=>groceryKey(item.name)===groceryKey(side.name)))return []
    const addition=side?scaleRecipeIngredients([side],1,source.servings).map(({name,quantity})=>({name,quantity})):[]
    const baseIngredients=[...original,...addition]
    const title=source.title+(side?' mit '+side.name+' als Beilage':'')
    const steps=side?[...source.steps,side.step]:source.steps
    const filter=preference.side&&!side?{...preference,include:[...(preference.include??[]),preference.side]}:preference
    if(!matchesRecipe(baseIngredients,filter,title,steps))return []
    const ingredients=scaleRecipeIngredients(baseIngredients,source.servings,servings)
    const statuses=ingredientStock(ingredients,stock,day)
    const available=ingredients.filter((_,i)=>statuses[i]==='enough').map(item=>item.name)
    const missing=ingredients.filter((item,i)=>statuses[i]!=='enough'&&Boolean(measured(item.quantity)))
    const rows=ingredients.filter((item,i)=>Boolean(measured(item.quantity))&&!queue.has(groceryKey(item.name))&&!queue.has(recipeStockKey(item.name))&&
      ['missing','short'].includes(statuses[i]))
    const matched=available.length
    const priority=stock.filter(item=>item.status==='low'&&available.some(name=>groceryKey(name)===groceryKey(item.name))).length
    const answer:GroceryAnswer={title:title.slice(0,120),write:null,rows,missing,available,steps:steps.slice(0,12),
      ingredients,baseIngredients,servings,baseServings:source.servings,sourceUrl:source.url}
    return [{answer,matched,priority,order:(index+rotation)%Math.max(1,web.length+local.length)}]
  })
  options.sort((a,b)=>a.answer.missing.length-b.answer.missing.length||
    b.matched-a.matched||Number(Boolean(b.answer.sourceUrl))-Number(Boolean(a.answer.sourceUrl))||b.priority-a.priority||a.order-b.order)
  const seen=new Set<string>()
  const distinct=options.flatMap(({answer})=>{
    const key=groceryKey(answer.title)
    if(seen.has(key))return []
    seen.add(key)
    return [answer]
  })
  const ready=distinct.filter(idea=>!idea.missing.length)
  // Aus den besten Treffern wechselt die Auswahl bei jeder Anfrage, damit nicht immer dieselben Rezepte erscheinen.
  const pool=(ready.length>=3?ready:distinct).slice(0,10)
  const offset=pool.length>4?Math.abs(rotation)%pool.length:0
  const selection=[...pool.slice(offset),...pool.slice(0,offset)].slice(0,4)
  const online=distinct.find(idea=>idea.sourceUrl&&(idea.available.length>=2||idea.missing.length<=3))
  if(online&&!selection.some(idea=>idea.sourceUrl))return [...selection.slice(0,3),online]
  return selection
}

export function recipeRecommendations(store:Store,plan:GroceryPlan,web:RecipeSource[],rotation=0){
  const preference=plan.preferences??{excluded:[]}
  const options=groceryIdeas(store,undefined,undefined,plan.servings??1,preference,web,rotation)
  const recipeNotice=[
    !options.length?'Es gibt aktuell keinen Treffer für diese Zutatenwünsche. Passe die Auswahl an.':'',
    preference.allergy?'Prüfe bei Allergien die Produktetiketten und mögliche Kreuzkontakte.':'',
  ].filter(Boolean).join(' ')
  return {title:'Rezeptideen aus deinem Vorrat',available:[],missing:[],steps:[],write:null,rows:[],options,recipeNotice} satisfies GroceryAnswer
}

function recipeFields(value:unknown) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Problem(400,'Ungültiges Rezept.')
  const {title,ingredients,baseIngredients,steps,servings,baseServings,sourceUrl}=value as Record<string,unknown>
  const originals=baseIngredients??ingredients
  if(!Array.isArray(originals)||originals.length<1||originals.length>30||!Array.isArray(steps)||steps.length<1||steps.length>12) {
    throw new Problem(400,'Das Rezept braucht Zutaten und Zubereitungsschritte.')
  }
  if([servings,baseServings].some(count=>count!==undefined&&!validRecipeServings(count)))throw new Problem(400,'Wähle zwischen 1 und 24 Portionen.')
  const name=text(title,120)
  const instructions=steps.map(step=>text(step,280))
  if(!name||instructions.some(step=>!step)) throw new Problem(400,'Rezeptname und Schritte sind erforderlich.')
  const portions=validRecipeServings(servings)?servings:legacyRecipeServings
  const base=validRecipeServings(baseServings)?baseServings:portions
  let source:string|undefined
  if(typeof sourceUrl==='string'&&sourceUrl.length<=500){
    try{
      const url=new URL(sourceUrl)
      if(url.protocol==='https:'&&!url.username&&!url.password)source=url.href
    }catch{ /* Recipe data can be saved without a source link. */ }
  }
  return {title:name,...(source&&{sourceUrl:source}),ingredients:recoverRecipeQuantities(name,originals.map(item=>{
    const {name,quantity}=normalizeGrocery(item)
    return {name,quantity}
  }),base,instructions),steps:instructions,servings:portions,baseServings:base}
}
function recipeFromRow(row:{id:unknown, data:unknown, created_at:unknown}):SavedRecipe {
  const recipe=JSON.parse(String(row.data)) as SavedRecipe
  const base=recipe.baseServings??recipe.servings??legacyRecipeServings
  return {...recipe,id:String(row.id),savedAt:String(row.created_at),baseServings:base,servings:recipe.servings??base,
    ingredients:recoverRecipeQuantities(recipe.title,recipe.ingredients,base,recipe.steps)}
}
export function listRecipes(store:Store):SavedRecipe[] {
  const {stock}=groceryOverview(store)
  return store.db.prepare('SELECT id,data,created_at FROM grocery_recipes ORDER BY created_at DESC,rowid DESC LIMIT 200').all()
    .map(row=>{
      const recipe=recipeFromRow({id:row.id,data:row.data,created_at:row.created_at})
      const ingredients=scaleRecipeIngredients(recipe.ingredients,recipe.baseServings??legacyRecipeServings,recipe.servings??legacyRecipeServings)
      return {...recipe,baseIngredients:recipe.ingredients,ingredients,ingredientChecks:stockedIngredients(ingredients,stock)
        .map((enough,index)=>recipe.ingredientOverrides?.[index]??(enough||!recipe.ingredientOverrides&&recipe.ingredientChecks[index]))}
    })
}
export function saveRecipe(store:Store,value:unknown) {
  const data=recipeFields(value)
  const past=listRecipes(store)
  const repeated=past.find(recipe=>recipe.title===data.title &&
    recipe.baseServings===data.baseServings&&JSON.stringify([recipe.baseIngredients,recipe.steps])===JSON.stringify([data.ingredients,data.steps]))
  if(repeated)return updateRecipePortions(store,repeated.id,data.servings)
  if(past.length>=200)throw new Problem(409,'Hier sind bereits 200 Rezepte gespeichert.')
  const id=randomUUID()
  store.db.prepare('INSERT INTO grocery_recipes VALUES (?,?,?)').run(id,JSON.stringify({...data,
    ingredientChecks:stockedIngredients(scaleRecipeIngredients(data.ingredients,data.baseServings,data.servings),groceryOverview(store).stock),ingredientOverrides:data.ingredients.map(()=>null),stepChecks:data.steps.map(()=>false)}),new Date().toISOString())
  return {id}
}
export function updateRecipePortions(store:Store,id:string,servings:number,quantities?:unknown){
  if(!validRecipeServings(servings))throw new Problem(400,'Wähle zwischen 1 und 24 Portionen.')
  const row=store.db.prepare('SELECT data,created_at FROM grocery_recipes WHERE id=?').get(id)
  if(!row)throw new Problem(404,'Rezept nicht gefunden.')
  const recipe=recipeFromRow({id,data:row.data,created_at:row.created_at})
  const {id:_,savedAt:__,...data}=recipe
  if(quantities!==undefined){
    if(!Array.isArray(quantities)||quantities.length!==data.ingredients.length)throw new Problem(400,'Prüfe die Zutatenmengen.')
    data.ingredients=data.ingredients.map((item,index)=>{
      const quantity=text(quantities[index],50)
      if(!hasRecipeQuantity(quantity))throw new Problem(400,'Gib eine messbare Menge für '+item.name+' ein.')
      return {...item,quantity}
    })
  }
  store.db.prepare('UPDATE grocery_recipes SET data=? WHERE id=?').run(JSON.stringify({...data,servings}),id)
  return {id}
}
export function applyRecipeChoice(store:Store,answer:GroceryAnswer,choice:RecipeChoice) {
  if(!choice.save&&!choice.shop)return {...choice,added:0}
  const recipe=recipeFields(answer)
  const ingredients=scaleRecipeIngredients(recipe.ingredients,recipe.baseServings,choice.servings)
  const view=groceryOverview(store)
  const statuses=ingredientStock(ingredients,view.stock)
  const queued=new Set(view.shopping.map(item=>groceryKey(item.name)))
  const missing=ingredients.filter((item,index)=>['short','missing'].includes(statuses[index])&&
    Boolean(measured(item.quantity))&&!queued.has(groceryKey(item.name)))
  if(choice.save)saveRecipe(store,{...recipe,servings:choice.servings})
  if(choice.shop&&missing.length)adoptGrocery(store,{...answer,write:'shop',rows:missing})
  return {...choice,added:choice.shop?missing.length:0}
}
export function checkRecipe(store:Store,id:string,part:'ingredients'|'steps',index:number,checked:boolean) {
  const row=store.db.prepare('SELECT data FROM grocery_recipes WHERE id=?').get(id)
  if(!row)throw new Problem(404,'Rezept nicht gefunden.')
  const recipe=JSON.parse(String(row.data)) as SavedRecipe
  const values=part==='ingredients'?recipe.ingredientChecks:recipe.stepChecks
  if(!Number.isSafeInteger(index)||index<0||index>=values.length)throw new Problem(400,'Ungültiger Checklisteneintrag.')
  values[index]=checked
  if(part==='ingredients'){
    const overrides=recipe.ingredientOverrides??recipe.ingredients.map((_,i)=>i!==index&&recipe.ingredientChecks[i]?true:null)
    overrides[index]=checked
    recipe.ingredientOverrides=overrides
  }
  store.db.prepare('UPDATE grocery_recipes SET data=? WHERE id=?').run(JSON.stringify(recipe),id)
  return {ok:true}
}
/** Name, Portionen, Zutaten und Schritte eines gespeicherten Rezepts ändern. Häkchen bleiben, solange Zutat und Schritt gleich heißen. */
export function editRecipe(store:Store,id:string,value:unknown) {
  const row=store.db.prepare('SELECT data,created_at FROM grocery_recipes WHERE id=?').get(id)
  if(!row)throw new Problem(404,'Rezept nicht gefunden.')
  const before=recipeFromRow({id,data:row.data,created_at:row.created_at}),next=recipeFields(value)
  const {sourceUrl,...data}=next,url=sourceUrl??before.sourceUrl
  const kept=data.ingredients.map(item=>{const n=before.ingredients.findIndex(old=>old.name===item.name);return n<0?null:before.ingredientOverrides?.[n]??null})
  store.db.prepare('UPDATE grocery_recipes SET data=? WHERE id=?').run(JSON.stringify({...data,...(url&&{sourceUrl:url}),
    ingredientChecks:stockedIngredients(scaleRecipeIngredients(data.ingredients,data.baseServings,data.servings),groceryOverview(store).stock),ingredientOverrides:kept,
    stepChecks:data.steps.map(step=>{const n=before.steps.indexOf(step);return n>=0&&Boolean(before.stepChecks[n])})}),id)
  return {ok:true}
}
export function removeRecipe(store:Store,id:string) {
  if(!store.db.prepare('DELETE FROM grocery_recipes WHERE id=?').run(id).changes)throw new Problem(404,'Rezept nicht gefunden.')
  return {ok:true}
}
