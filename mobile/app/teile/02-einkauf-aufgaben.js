// Einkauf: Anzeige ist der Stand vom Mac plus die noch wartenden Änderungen.
const lower=v=>String(v).trim().toLocaleLowerCase('de-DE')
/** Abteilung und Symbol eines neuen Artikels: ganzer Name, sonst das letzte Wort („Bio Rucola“), sonst „Sonstiges“. */
const nameKey=n=>fold_(n).replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim()
let shelfMap=null,shelfOf=null
function guessShelf(name){
  const names=data.shop?.names;if(!names)return{category:'other',emoji:''}
  if(shelfOf!==names){shelfOf=names;shelfMap=new Map(Object.entries(names).flatMap(([category,list])=>list.map(([n,emoji])=>[nameKey(n),{category,emoji}])))}
  const k=nameKey(name);return shelfMap.get(k)||shelfMap.get(k.split(' ').at(-1))||{category:'other',emoji:''}
}
function shop(){
  const view=structuredClone(data.shop||{list:[],stock:[],recipes:[]})
  const toStock=item=>{const found=view.stock.find(s=>lower(s.name)===lower(item.name));if(found){found.status='stocked';if(item.quantity)found.quantity=item.quantity}else view.stock.push({id:item.id,name:item.name,quantity:item.quantity,category:item.category,location:'pantry',status:'stocked'})}
  for(const o of ops){
    const inList=view.list.find(i=>i.id===o.id),inStock=view.stock.find(i=>i.id===o.id),recipe=view.recipes.find(i=>i.id===o.id)
    if(o.type==='shop.add'){const found=view.list.find(i=>lower(i.name)===lower(o.name));if(found){if(o.quantity)found.quantity=o.quantity}else view.list.push({id:o.id,name:o.name,quantity:o.quantity||'',...guessShelf(o.name),note:'',checked:false})}
    if(o.type==='shop.edit'&&inList)Object.assign(inList,{quantity:o.quantity},o.name?{name:o.name}:{},o.category?{category:o.category}:{})
    if(o.type==='shop.check'&&inList)inList.checked=o.checked
    if(o.type==='shop.remove')view.list=view.list.filter(i=>i.id!==o.id)
    if(o.type==='shop.checkout'){view.list.filter(i=>o.ids.includes(i.id)).forEach(toStock);view.list=view.list.filter(i=>!o.ids.includes(i.id))}
    if(o.type==='stock.add'){const found=view.stock.find(i=>lower(i.name)===lower(o.name));if(found){found.status='stocked';if(o.quantity)found.quantity=o.quantity}else view.stock.push({id:o.id,name:o.name,quantity:o.quantity||'',...guessShelf(o.name),location:o.location||'pantry',status:'stocked'})}
    if(o.type==='stock.edit'&&inStock)Object.assign(inStock,{quantity:o.quantity,status:o.status,location:o.location},o.name?{name:o.name}:{},o.category?{category:o.category}:{},o.expiry?{expiry:o.expiry}:{})
    if(o.type==='stock.remove')view.stock=view.stock.filter(i=>i.id!==o.id)
    if(o.type==='recipe.add')view.recipes.unshift({id:o.id,title:o.title,servings:o.servings,url:'',ingredients:o.ingredients.map(i=>({...i,have:false})),steps:o.steps.map(text=>({text,done:false})),waiting:true})
    if(o.type==='recipe.edit'&&recipe)Object.assign(recipe,{title:o.title,servings:o.servings,ingredients:o.ingredients.map(i=>({...i,have:recipe.ingredients.find(x=>x.name===i.name)?.have||false})),steps:o.steps.map(text=>({text,done:recipe.steps.find(x=>x.text===text)?.done||false}))})
    if(o.type==='recipe.check'&&recipe){const entry=recipe[o.part][o.index];if(entry)entry[o.part==='steps'?'done':'have']=o.checked}
    if(o.type==='recipe.servings'&&recipe)recipe.servings=o.servings
    if(o.type==='recipe.remove')view.recipes=view.recipes.filter(i=>i.id!==o.id)
  }
  return view
}
const uid=()=>crypto.randomUUID()
const fresh=()=>'new-'+uid()
async function queue(...changes){
  ops.push(...changes.map(change=>({op:uid(),...change})));await put('ops',ops);sendSoon()
}
const HOLD=6000
/** Wie queue, aber sechs Sekunden lang umkehrbar. Erst danach geht die Änderung an den Mac. */
async function queueUndo(text,...changes){
  const made=changes.map(change=>({op:uid(),...change,hold:Date.now()+HOLD}));ops.push(...made);await put('ops',ops)
  undoing=made.map(o=>o.op);say(text,true,{act:'undo',label:'Rückgängig',stay:HOLD});setTimeout(()=>void update(true),HOLD+200)
}
async function undo(){
  const ids=undoing||[],there=ops.some(o=>ids.includes(o.op));ops=ops.filter(o=>!ids.includes(o.op));await put('ops',ops)
  say(there?'Rückgängig gemacht.':'Das ist schon am Mac angekommen.',true);render()
}

// Häkchen: Stand vom Mac, überschrieben von einer noch wartenden Änderung.
const sameTick=(type,a,b)=>o=>o.type===type&&(type==='task.check'?o.ref===a:o.trip===a&&o.item===b)
const flag=(match,base)=>{const last=ops.findLast(match);return last?last.done:base}
const taskDone=id=>flag(sameTick('task.check',id),false)
const tripDone=(trip,item)=>flag(sameTick('trip.check',trip,item.id),item.done)
async function toggleTick(value){
  const [kind,a,b]=value.split('|'),type=kind+'.check'
  const item=kind==='trip'?(()=>{const t=data.travel.find(x=>x.id===a);return[...t.packing,...t.checklist].find(x=>x.id===b)})():null
  const match=sameTick(type,a,b),base=item?item.done:false,done=!flag(match,base)
  // Solange gerade gesendet wird, bleibt die frühere Änderung stehen; sonst hebt ein zweites Antippen sie einfach auf.
  if(!loading)ops=ops.filter(o=>!match(o))
  if(loading||done!==base)await(kind==='task'&&done?queueUndo('Erledigt.',{type,ref:a,done}):queue(kind==='task'?{type,ref:a,done}:{type,trip:a,item:b,done}))
  else await put('ops',ops)
}
const can=area=>Boolean(data?.write&&data.areas?.includes(area))
// Aufgaben: Stand vom Mac plus wartende Änderungen (neu, geändert, entfernt).
function tasksView(){
  let list=structuredClone(data.tasks||[])
  for(const o of ops){
    if(o.type==='task.add')list.push({id:o.id,title:o.title,area:o.area,deadline:Boolean(o.due),priority:o.priority||'medium',due:o.due||'',source:'Vom iPhone',rev:0,editable:true})
    const t=list.find(x=>x.id===o.ref)
    if(o.type==='task.edit'&&t)Object.assign(t,{title:o.title||t.title,due:o.due??t.due,area:o.area||t.area,priority:o.priority||t.priority})
    if(o.type==='task.remove')list=list.filter(x=>x.id!==o.ref)
  }
  return list
}
// Reise: Stand vom Mac plus wartende Verschiebungen, Entfernungen und Tagestitel.
function tripView(t){
  const v=structuredClone(t)
  for(const o of ops.filter(x=>x.trip===t.id)){
    if(o.type==='trip.move'){
      const moving=v.days.flatMap(d=>d.activities.filter(a=>o.items.includes(a.id)))
      v.days.forEach(d=>{d.activities=d.activities.filter(a=>!o.items.includes(a.id))})
      const target=v.days.find(d=>d.date===o.date)
      if(target){target.activities.push(...moving.map(a=>({...a,period:o.period||a.period})));target.activities.sort((a,b)=>periods.indexOf(a.period)-periods.indexOf(b.period))}
    }
    if(o.type==='trip.add'){const d=v.days.find(x=>x.date===o.date);if(d)d.activities.push({id:'',period:o.period,text:o.text,place:o.place,fixed:true,icon:o.icon||'pin'})}
    if(o.type==='trip.remove')v.days.forEach(d=>{d.activities=d.activities.filter(a=>!o.items.includes(a.id))})
    if(o.type==='trip.title'){const d=v.days.find(x=>x.date===o.date);if(d)d.title=o.title}
  }
  return v
}
// Weitere Bereiche: Stand vom Mac plus wartende Änderungen, damit Antippen sofort sichtbar ist.
function ordersView(){
  const list=structuredClone(data.orders||[])
  for(const o of ops.filter(x=>x.type==='order.decide')){const order=list.find(x=>x.id===o.order);if(!order)continue
    if(o.action==='received')order.items.forEach(i=>{i.arrived=true})
    else if(o.action==='deadline'){order.deadline=o.value;order.deadlineNote=''}
    else if(o.action==='reminder'){order.reminder=o.value===true}
    else{const item=order.items.find(i=>i.id===o.item);if(item){item.decision=o.action==='kept_other'?'kept':o.action;item.forOther=o.action==='kept_other'}}}
  return list
}
