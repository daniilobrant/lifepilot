import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseClothingMail } from '../../../hub/runtime/clothing-mail.ts'
import { bookOrderFinance, changeClothingOrder, clothingOrders, clothingPhotoTargets, scanClothingOrders, updateClothingTask } from '../../../hub/runtime/clothing-orders.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { OutfitStudio, outfitOverview } from '../../../hub/runtime/outfits.ts'
import { dateInBerlin } from '../../../hub/runtime/values.ts'
import type { MailContent } from '../../../hub/connectors/google.ts'

const email=(id:string,subject:string,text:string,from='Beispielmode <shop@beispielmode.example>'):MailContent=>({
  id,subject,text,from,dates:[],truncated:false,at:new Date().toISOString(),
})
const ref='LP-39241'
const order=email('order','Deine Bestellbestätigung','Bestellnummer '+ref+'\nArtikel: Baumwoll-T-Shirt\nFarbe: Weiß\nGröße: M\nArtikel: Schwarze Hose\nGröße: 42\nArtikel: Roter Pullover\nGröße: L')
const received=email('arrived','Dein Paket wurde zugestellt','Bestellnummer '+ref)
const tracking='003404340012345678'
const delivery=email('carrier','Deine Sendung wurde zugestellt','Sendungsnummer: '+tracking,'Kurier <paket@kurier.example>')
const inquire=email('ship','Versandbestätigung','Bestellnummer '+ref+'\nSendungsnummer: '+tracking+'\nTeillieferung\nArtikel: Baumwoll-T-Shirt\nFarbe: Weiß\nGröße: M')

test('Clothing order values are taken from the mail with sanitized image and product URLs',()=>{
  const html='<script type="application/ld+json">'+JSON.stringify({
    '@type':'Order',orderNumber:ref,merchant:{name:'Beispielmode'},acceptedOffer:[
      {eligibleQuantity:{value:2},itemOffered:{name:'Baumwoll-T-Shirt',brand:{name:'Beispiel'},color:'Weiß',size:'M',
        image:'https://cdn.beispielmode.example/products/shirt.jpg?recipient=test',url:'https://beispielmode.example/products/shirt?color=white&utm_source=email'}},
      {itemOffered:{name:'Bluetooth-Box'}},
    ],
  })+'</script>'
  const value=parseClothingMail(order,html)!
  assert.equal(value.items.length,2)
  assert.equal(value.items[1].draft.isClothing,false)
  assert.equal(value.items[0].quantity,2)
  assert.equal(value.items[0].draft.size,'M')
  assert.equal(value.items[0].image,'https://cdn.beispielmode.example/products/shirt.jpg')
  assert.equal(value.items[0].draft.source,'https://beispielmode.example/products/shirt?color=white')
  assert.equal(parseClothingMail(email('promo','Newsletter · Bestellbestätigung',order.text),html),undefined)
  assert.equal(parseClothingMail(email('unknown','Versandbestätigung','2 x Baumwoll-T-Shirt')),undefined)
  assert.equal(parseClothingMail(email('other','Deine Bestellbestätigung','Bestellnummer '+ref+'\nArtikel: Bluetooth-Box'))?.items[0].draft.isClothing,false)
})

test('Out-of-order tracking marks only delivered items and deduplicates an order across repeated Gmail scans',()=>{
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[delivery,inquire],'account-a')
    assert.equal(clothingOrders(store).length,0)
    scanClothingOrders(store,[order,order],'account-a')
    const [current]=clothingOrders(store)
    assert.equal(current.items.length,3)
    assert.equal(current.items[0].arrived,true)
    assert.equal(current.items[1].arrived,false)
    assert.equal(current.deliveredOn,null)
    assert.equal(outfitOverview(store).wardrobe.length,0)
    assert.throws(()=>new OutfitStudio().generate(store,{mode:'anchor',style:'Schlicht',required:[current.items[0].wardrobeId],variant:0}),{status:409})
    assert.throws(()=>changeClothingOrder(store,current.id,'return',current.items[1].id),{status:409})
    scanClothingOrders(store,[received,delivery,inquire,order],'account-a')
    const [arrived]=clothingOrders(store)
    assert.ok(arrived.items.every(item=>item.arrived))
    assert.equal(arrived.deliveredOn,dateInBerlin())
    assert.equal(clothingOrders(store).length,1)
  } finally {store.db.close()}
})

test('Only declined items create one deadline task and either checklist marks the matching article returned',()=>{
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[received,order],'account-a')
    const [{id,items}]=clothingOrders(store)
    const [shirt,trousers,pullover]=items
    assert.equal(changeClothingOrder(store,id,'kept',shirt.id).taskId,null)
    assert.deepEqual(outfitOverview(store).wardrobe.map(item=>item.id),[shirt.wardrobeId])
    const first=changeClothingOrder(store,id,'return',trousers.id)
    const taskId=first.taskId!
    assert.ok(taskId)
    assert.equal(outfitOverview(store).wardrobe.some(item=>item.id===trousers.wardrobeId),false)
    assert.equal(changeClothingOrder(store,id,'return',pullover.id).taskId,taskId)
    assert.equal(store.workspace.list().length,1)
    changeClothingOrder(store,id,'deadline',undefined,'2090-10-24')
    assert.equal(store.workspace.get(taskId).due_date,'2090-10-24')
    changeClothingOrder(store,id,'returned',trousers.id)
    const firstTask=store.workspace.get(taskId)
    assert.deepEqual(firstTask.steps.map(item=>item.done),[true,false])
    updateClothingTask(store,taskId,firstTask.revision,{steps:firstTask.steps.map(step=>({...step,done:true}))},'ui')
    assert.equal(store.workspace.get(taskId).status,'done')
    assert.deepEqual(clothingOrders(store)[0].items.map(item=>item.decision),['kept','returned','returned'])
    // Zurückgegebene Artikel bekommen höchstens ein Bild am Bestellposten, nie im Kleiderschrank.
    assert.ok(clothingPhotoTargets(store,id).filter(target=>target.wardrobe).length<=1)
  } finally {store.db.close()}
})

test('Keeping every garment leaves no return task',()=>{
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[order],'account-b')
    const [{id,items}]=clothingOrders(store)
    changeClothingOrder(store,id,'received')
    for (const item of items) changeClothingOrder(store,id,'kept',item.id)
    assert.equal(clothingOrders(store)[0].taskId,null)
    assert.equal(store.workspace.list().length,0)
    assert.ok(outfitOverview(store).wardrobe.every(item=>!item.orderState))
  } finally {store.db.close()}
})

test('A mixed order tracks non-clothing returns and books separate confirmed movements once',()=>{
  const store=new Store(':memory:')
  try {
    const mixed={...order,text:'Bestellnummer '+ref+'\nArtikel: Bluetooth-Box\nArtikel: Baumwoll-T-Shirt\nGröße: M'}
    scanClothingOrders(store,[mixed,received],'account-a')
    const [{id,items}]=clothingOrders(store)
    const [speaker,shirt]=items
    assert.equal(speaker.draft.isClothing,false)
    assert.equal(speaker.wardrobeId,null)
    assert.throws(()=>bookOrderFinance(store,id,'refund',dateInBerlin(),1500))
    assert.equal(changeClothingOrder(store,id,'kept',speaker.id).items[0].wardrobeId,null)
    assert.equal(changeClothingOrder(store,id,'kept',shirt.id).status,'closed')
    assert.deepEqual(outfitOverview(store).wardrobe.map(item=>item.id),[shirt.wardrobeId])
    assert.equal(changeClothingOrder(store,id,'return',speaker.id).status,'return')
    assert.equal(changeClothingOrder(store,id,'returned',speaker.id).status,'closed')
    assert.equal(bookOrderFinance(store,id,'purchase',dateInBerlin(),2500).totals.purchaseBooked,true)
    assert.equal(bookOrderFinance(store,id,'refund',dateInBerlin(),1500).totals.refundBooked,true)
    bookOrderFinance(store,id,'refund',dateInBerlin(),1500)
    assert.equal(store.db.prepare('SELECT count(*) AS total FROM order_finance_entries').get()?.total,2)
  } finally {store.db.close()}
})


test('Month filtering includes confirmed order decisions occurring after delivery',()=>{
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[{...order,at:'2025-12-30T12:00:00Z'},{...received,at:'2026-01-02T12:00:00Z'}],'account-a')
    const [tracked]=clothingOrders(store,'2025-12')
    assert.equal(clothingOrders(store,'2026-01')[0].id,tracked.id)
    assert.deepEqual(clothingOrders(store,'2025-11'),[])
    const before=tracked.items[0].wardrobeId
    changeClothingOrder(store,tracked.id,'return',tracked.items[0].id)
    const kept=changeClothingOrder(store,tracked.id,'kept',tracked.items[0].id)
    assert.equal(kept.items[0].wardrobeId,before)
    assert.equal(clothingOrders(store,dateInBerlin().slice(0,7))[0].id,tracked.id)
    assert.equal(clothingOrders(store,'2025-11',tracked.id)[0].id,tracked.id)
  } finally {store.db.close()}
})

test('An order item with a verified product link can queue a photo without a known color',()=>{
  const store=new Store(':memory:')
  try {
    const source='https://beispielmode.example/products/shirt'
    const html='<script type="application/ld+json">'+JSON.stringify({
      '@type':'Order',orderNumber:ref,acceptedOffer:[
        {itemOffered:{name:'Baumwoll-T-Shirt',url:source}},
        {itemOffered:{name:'Schwarze Hose'}},
      ],
    })+'</script>'
    const parsed=parseClothingMail(order,html)!
    scanClothingOrders(store,[{...order,clothing:parsed}],'test-account')
    const [tracked]=clothingOrders(store)
    assert.equal(tracked.items[0].canLoadPhoto,true)
    // Ohne Link sucht LifePilot über den Produktnamen.
    assert.equal(tracked.items[1].canLoadPhoto,true)
    assert.deepEqual(clothingPhotoTargets(store,tracked.id).map(item=>item.source),[source,''])
  } finally {store.db.close()}
})

test('Behaltene Teile werden automatisch als Ausgabe gebucht und wachsen mit weiteren',()=>{
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[received,order],'account-a')
    const [{id,items}]=clothingOrders(store)
    const price=(itemId:string,cents:number)=>{
      const row=store.db.prepare('SELECT details FROM clothing_order_items WHERE id=?').get(itemId) as {details:string}
      store.db.prepare('UPDATE clothing_order_items SET details=? WHERE id=?').run(JSON.stringify({...JSON.parse(row.details),cents}),itemId)
    }
    price(items[0].id,2550);price(items[1].id,1000)
    changeClothingOrder(store,id,'kept',items[0].id)
    const booked=()=>store.db.prepare("SELECT json_extract(data,'$.cents') AS cents FROM finance_entries WHERE kind='expense'").all().map(row=>Number(row.cents))
    assert.deepEqual(booked(),[2550])
    changeClothingOrder(store,id,'kept',items[1].id)
    assert.deepEqual(booked(),[3550])
  } finally {store.db.close()}
})

test('Behalten für jemand anderen: gebucht, aber nicht im Kleiderschrank; zurück in den eigenen Schrank geht auch',()=>{
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[order,received],'account-k')
    const view=clothingOrders(store)[0]
    const [shirt,pants]=view.items
    const wardrobeNames=()=>outfitOverview(store).wardrobe.filter(item=>!item.orderState).map(item=>item.name)
    changeClothingOrder(store,view.id,'kept_other',shirt.id)
    changeClothingOrder(store,view.id,'kept',pants.id)
    const after=clothingOrders(store)[0]
    assert.equal(after.items[0].decision,'kept'); assert.equal(after.items[0].forOther,true); assert.equal(after.items[0].wardrobeId,null)
    assert.ok(!wardrobeNames().includes(shirt.draft.name))
    assert.ok(wardrobeNames().includes(pants.draft.name))
    // „Doch in meinen Kleiderschrank“
    changeClothingOrder(store,view.id,'kept',shirt.id)
    assert.ok(wardrobeNames().includes(shirt.draft.name))
    assert.equal(clothingOrders(store)[0].items[0].forOther,undefined)
  } finally { store.db.close() }
})

test('Rückgabefrist: aus der Mail („30 Tage Rückgaberecht“) ab Lieferung, eigene Eingabe bleibt, bekannte Shops ohne Angabe',async()=>{
  const { returnDaysFromText, knownPolicy, deadlineFrom } = await import('../../../hub/runtime/return-policies.ts')
  assert.equal(returnDaysFromText('Du hast 30 Tage Rückgaberecht.'),30)
  assert.equal(returnDaysFromText('100 Tage kostenloser Rückversand'),100)
  assert.equal(returnDaysFromText('Rückgabe innerhalb von 14 Tagen möglich'),14)
  assert.equal(returnDaysFromText('Lieferung in 2 Tagen'),null)
  assert.equal(knownPolicy('zalando.de')?.days,100)
  assert.deepEqual(deadlineFrom({days:30,basis:'delivery',source:'laut Bestellmail'},'2026-12-01',null,'Shop').deadline,null)
  assert.equal(deadlineFrom({days:30,basis:'delivery',source:'laut Bestellmail'},'2026-12-01','2026-12-04','Shop').deadline,'2027-01-03')
  const store=new Store(':memory:')
  try {
    const withPolicy=email('order2','Deine Bestellbestätigung',order.text+'\nDu hast 30 Tage Rückgaberecht ab Erhalt der Ware.')
    scanClothingOrders(store,[withPolicy],'account-d')
    let view=clothingOrders(store)[0]
    assert.equal(view.deadline,null); assert.match(view.deadlineNote??'',/30 Tage ab Lieferung/u)
    changeClothingOrder(store,view.id,'received')
    view=clothingOrders(store)[0]
    const today=dateInBerlin(), expected=new Date(Date.parse(today+'T12:00:00Z')+30*86400000).toISOString().slice(0,10)
    assert.equal(view.deadline,expected); assert.equal(view.deadlineSource,'policy')
    changeClothingOrder(store,view.id,'deadline',undefined,'2027-02-01')
    scanClothingOrders(store,[received],'account-d')
    view=clothingOrders(store)[0]
    assert.equal(view.deadline,'2027-02-01'); assert.equal(view.deadlineSource,'user')
  } finally { store.db.close() }
})

test('Eine früher eingetragene Frist ohne Herkunft wird nicht automatisch überschrieben',async()=>{
  const { updateReturnDeadline } = await import('../../../hub/runtime/clothing-orders.ts')
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[email('order3','Deine Bestellbestätigung',order.text+'\n30 Tage Rückgaberecht'),received],'account-l')
    const id=clothingOrders(store)[0].id
    store.db.prepare('UPDATE clothing_orders SET deadline=?,deadline_source=NULL,deadline_note=NULL WHERE id=?').run('2026-11-27',id)
    assert.equal(updateReturnDeadline(store,id),false)
    assert.equal(clothingOrders(store)[0].deadline,'2026-11-27')
  } finally { store.db.close() }
})

test('Rückgabefrist wird zur Erinnerung „Retoure abgeben“ mit Hinweisen, erledigt sich nach Rückgabe, abschaltbar',async()=>{
  const { listReminders } = await import('../../../hub/runtime/reminders.ts')
  const store=new Store(':memory:')
  try {
    scanClothingOrders(store,[order,received],'account-r')
    const view=clothingOrders(store)[0]
    changeClothingOrder(store,view.id,'deadline',undefined,'2099-01-20')
    let item=listReminders(store).find(entry=>entry.source==='order:'+view.id)!
    assert.match(item.title,/^Retoure abgeben · /u); assert.equal(item.due_date,'2099-01-20'); assert.equal(item.kind,'errand')
    assert.deepEqual([item.alert1,item.alert2,item.deadline],[4320,1440,true])
    assert.equal(clothingOrders(store)[0].reminderDay,'2099-01-20')
    // Kein Kalendertermin mehr.
    assert.ok(!store.workspace.list().some(task=>task.title.startsWith('Retoure abgeben')))
    changeClothingOrder(store,view.id,'deadline',undefined,'2099-01-25')
    assert.equal(listReminders(store).find(entry=>entry.source==='order:'+view.id)!.due_date,'2099-01-25')
    changeClothingOrder(store,view.id,'reminder',undefined,false)
    assert.ok(!listReminders(store).some(entry=>entry.source==='order:'+view.id))
    changeClothingOrder(store,view.id,'reminder',undefined,true)
    item=listReminders(store).find(entry=>entry.source==='order:'+view.id)!
    for (const part of clothingOrders(store)[0].items) changeClothingOrder(store,view.id,'return',part.id)
    for (const part of clothingOrders(store)[0].items) changeClothingOrder(store,view.id,'returned',part.id)
    assert.ok(!listReminders(store).some(entry=>entry.id===item.id))
  } finally { store.db.close() }
})

test('Retouren-Mail mit Artikelliste über zwei Bestellungen: genannte Artikel gelten als zurückgegeben, Behaltenes bleibt', async () => {
  const { returnedItems } = await import('../../../hub/runtime/clothing-mail.ts')
  const lines = ['Deine Rücksendung', '2 zurückzusendende Artikel',
    'Wollmantel Beispiel in Schwarz', '99,00 €', 'Schwarz / L / Anzahl 1', 'Bestellnr.: 1000000001', 'Rücksendegrund: Zu groß',
    'Strickjacke Muster in Grau', '49,00 €', 'Grau / M / Anzahl 1', 'Bestellnr.: 1000000002', 'Rücksendegrund: Gefällt nicht']
  assert.deepEqual(returnedItems(lines), [
    { reference: '1000000001', name: 'Wollmantel Beispiel in Schwarz', color: 'Schwarz', size: 'L', quantity: 1 },
    { reference: '1000000002', name: 'Strickjacke Muster in Grau', color: 'Grau', size: 'M', quantity: 1 }])
  assert.deepEqual(returnedItems(['Bestellnr.: 1000000001', 'Danke für deine Bestellung']), [])
})
