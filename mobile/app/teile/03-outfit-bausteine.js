// Kleiderschrank: Stand vom Mac plus wartende Änderungen vom iPhone.
const slots={base:'T-Shirts & Langarm',knit:'Pullover & Strick',bottom:'Hosen & Röcke',outer:'Jacken & Mäntel',shoes:'Schuhe',accessory:'Accessoires'}
const garmentTypes={top:['Oberteile',['T-Shirt','Langarmshirt','Hemd & Bluse','Pullover & Strick','Hoodie & Sweatshirt']],bottom:['Hosen & Röcke',['Hose','Jeans','Shorts','Rock']],outer:['Jacken & Mäntel',['Jacke','Mantel','Blazer']],shoes:['Schuhe',['Sneaker','Loafer','Stiefel','Sandalen']],accessory:['Accessoires',['Tasche','Gürtel','Schal','Mütze']]}
const slotOf=i=>i.category==='top'?/Pullover|Hoodie/.test(i.type)?'knit':'base':i.category
let garmentShot=null
const shots={}
function wardrobeView(){
  const list=structuredClone(data.wardrobe||[])
  for(const o of ops){
    if(o.type==='wardrobe.add'){const i={id:o.id,title:o.name,category:o.category,type:o.garmentType,color:o.color,brand:o.brand,size:o.size,photo:Boolean(shots[o.token]),picture:shots[o.token]||'',waiting:true};i.slot=slotOf(i);list.push(i);continue}
    if(o.type==='wardrobe.restore'){const back=data.outfits?.sorted.find(x=>x.id===o.id);if(back)list.push({...back,waiting:true});continue}
    const i=list.find(x=>x.id===o.id);if(!i)continue
    if(o.type==='wardrobe.sort'||o.type==='sale.start')list.splice(list.indexOf(i),1)
    if(o.type==='wardrobe.original'){i.waiting=true;i.painted=false}
    if(o.type==='wardrobe.photo'){i.waiting=true;if(shots[o.token]){i.picture=shots[o.token];i.photo=true}}
    if(o.type==='wardrobe.edit'){i.waiting=true;if(o.name!==undefined)i.title=o.name;if(o.category!==undefined&&o.category!==i.category){i.category=o.category;i.slot=slotOf({...i,type:o.garmentType??i.type})}if(o.garmentType!==undefined)i.type=o.garmentType;for(const k of['color','brand','size'])if(o[k]!==undefined)i[k]=o[k]}
  }
  return list
}
// Looks, Düfte, Verkauf und Aussortiertes: Stand vom Mac plus wartende Änderungen.
const studioLooks={},scentHits={}
function outfitsView(){
  const v={sorted:[],looks:[],scents:[],sales:[],...structuredClone(data.outfits||{})}
  for(const o of ops){
    if(o.type==='look.save'&&(studioLooks[o.proposal]||o.pieces)&&!v.looks.some(l=>l.id===o.proposal))v.looks.unshift({id:o.proposal,saved:today(),waiting:true,...(studioLooks[o.proposal]||{title:'Dein Outfit',occasion:o.occasion||'',style:o.style||'',pieces:o.pieces,why:'',tips:[]})})
    if(o.type==='look.remove')v.looks=v.looks.filter(l=>l.id!==o.id)
    if(o.type==='scent.add'&&scentHits[o.token]){const h=scentHits[o.token];v.scents.unshift({id:'new-'+o.token,name:h.name,brand:h.brand,ml:0,profile:'',notes:'',pairing:'',occasions:[],seasons:[],picture:h.picture,waiting:true})}
    if(o.type==='scent.remove')v.scents=v.scents.filter(x=>x.id!==o.id)
    if(o.type==='scent.tags'){const x=v.scents.find(y=>y.id===o.id);if(x){Object.assign(x,{occasions:o.occasions,seasons:o.seasons});for(const k of ['times','notes','pairing'])if(o[k]!==undefined)x[k]=o[k];x.guide={...x.guide,timing:'',season:''};for(const k of ['character','purpose','intensity'])if(o[k]!==undefined)x.guide[k]=o[k]}}
    if(o.type==='wardrobe.sort'){const i=(data.wardrobe||[]).find(x=>x.id===o.id);if(i)v.sorted.push(i)}
    if(o.type==='wardrobe.restore')v.sorted=v.sorted.filter(x=>x.id!==o.id)
    if(o.type==='sale.start'){const i=(data.wardrobe||[]).find(x=>x.id===o.id);if(i&&!v.sales.some(x=>x.id===o.id))v.sales.unshift({id:i.id,name:i.title,state:'selling',condition:'Gut',flaws:'',original:null,asking:null,priceClass:'',quantity:1,created:today(),sold:'',slot:i.slot,title:i.title,text:'',from:0,to:0,start:0,note:'',picture:i.picture,waiting:true})}
    const x=v.sales.find(y=>y.id===o.id);if(!x)continue
    if(o.type==='sale.sold')Object.assign(x,{state:'sold',sold:today(),waiting:true})
    if(o.type==='sale.stop')v.sales=v.sales.filter(y=>y!==x)
    if(o.type==='sale.save')Object.assign(x,{condition:o.condition,flaws:o.flaws,original:o.original,priceClass:o.priceClass,quantity:o.quantity,...(!o.estimate&&{asking:o.asking}),waiting:true})
  }
  return v
}
/** Teile eines Looks, auch wenn sie inzwischen verkauft oder aussortiert sind. */
const piecesOf=ids=>{const v=outfitsView(),all=[...wardrobeView(),...v.sorted,...v.sales.map(x=>({...x,title:x.name,gone:true}))];return ids.map(id=>all.find(i=>i.id===id)).filter(Boolean).sort((a,b)=>lookOrder.indexOf(a.slot)-lookOrder.indexOf(b.slot))}
const lookOrder=['outer','knit','base','bottom','shoes','accessory']
const packedOf=t=>{let ids=[...t.clothes||[]];for(const o of ops)if(o.type==='trip.pack'&&o.trip===t.id)ids=o.on?[...new Set([...ids,o.item])]:ids.filter(x=>x!==o.item);return ids}
const euros=n=>(n||0).toLocaleString('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0})
const salePrice=x=>x.asking?euro(x.asking):x.start?'ca. '+euros(x.start):'Preis offen'
// Das Styling-Studio merkt sich Eingaben und Vorschläge, solange die App offen ist.
let look_={occasion:'',date:'',daypart:'',style:'',weather:true,event:'',required:[]},deck=[],deckAt=0,deckTrip='',working='',found=null
const garmentImage=i=>picture(i.picture)?`<img src="${esc(picture(i.picture))}" alt="">`:icon('shirt',44)
const shotButton=(label,id='',cls='secondary')=>`<label class="${cls} file">${icon('camera',17)} ${label}<input type="file" accept="image/*" data-garment-photo="${esc(id)}" aria-label="${label}"></label>`
function jobsView(){
  let list=structuredClone(data.jobs||[])
  for(const o of ops){if(o.type==='job.add')list.unshift({id:o.id,rev:0,company:o.company,role:o.role,location:o.location||'',status:'applied',followUp:'',applied:o.applied||'',url:''})
    if(o.type==='job.remove')list=list.filter(x=>x.id!==o.id)
    const j=list.find(x=>x.id===o.id);if(o.type==='job.edit'&&j)Object.assign(j,{status:o.status||j.status,followUp:o.followUp??j.followUp})}
  return list
}
function projectsView(){
  const list=structuredClone(data.projects||[])
  for(const o of ops){if(o.type==='project.create'){list.unshift({id:o.id,rev:0,title:o.title,area:o.area,priority:'medium',date:o.date||'',approx:'',description:'',steps:o.steps.map((title,n)=>({id:o.op+n,title,phase:'',done:false,date:'',approx:''})),waiting:true});continue}
    const p=list.find(x=>x.id===o.project);if(!p)continue
    if(o.type==='project.step'){const st=p.steps.find(x=>x.id===o.step);if(st)st.done=o.done}
    if(o.type==='project.add')p.steps.push({id:o.op,title:o.title,phase:'',done:false,date:o.date||'',approx:''})}
  return list
}
