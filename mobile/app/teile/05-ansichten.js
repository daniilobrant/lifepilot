/** Leerer Bereich mit dem nächsten Schritt. */
const emptyNext=(title,text,button='')=>`<div class="hero none"><b>${esc(title)}</b><span>${esc(text)}</span></div>${button}`
const card=(rows,none='Nichts vorhanden.')=>rows.length?`<div class="card">${rows.join('')}</div>`:empty(none)
const bar=c=>c?`<span class="bar" data-c="${esc(c)}"></span>`:''
const pill=(text,tone='')=>text?`<span class="pill" data-tone="${tone}">${esc(text)}</span>`:''
const inner=(title,small,end,color)=>`${bar(color)}<span class="t"><b>${esc(title)}</b>${small?`<small>${esc(small)}</small>`:''}</span>${end?`<span class="end">${end}</span>`:''}`
const row=(title,small='',end='',color,go)=>go?`<button class="row" data-go="${go}">${inner(title,small,end,color)}<span class="next">${icon('chevron',16)}</span></button>`:`<div class="row">${inner(title,small,end,color)}</div>`
const fold=(id,title,small,body,end='')=>`<details data-k="${esc(id)}"${state.open.has(id)?' open':''}><summary class="row">${inner(title,small,end)}<span class="next">${icon('chevron',16)}</span></summary><div class="body">${body}</div></details>`
const check=(on,attrs,label)=>`<button class="check${on?' on':''}" ${attrs} aria-pressed="${on}" aria-label="${esc(label)}">${on?icon('check',15):''}</button>`
const tick=(value,title,small,on,color)=>`<button class="row${on?' done':''}" data-flag="${esc(value)}" aria-pressed="${on}">${bar(color)}<span class="check${on?' on':''}">${on?icon('check',15):''}</span>${inner(title,small,'')}</button>`
const segKey=name=>name||`${state.page}:${state.id}`
const at=name=>state.seg[segKey(name)]||0
const seg=(names,name)=>`<div class="seg">${names.map((n,i)=>`<button data-seg="${i}" data-seg-name="${esc(segKey(name))}" aria-pressed="${at(name)===i}">${n}</button>`).join('')}</div>`
/** Sechs Reiter in zwei Reihen, damit keiner am Rand verschwindet. */
const segWide=(names,name)=>seg(names,name).replace('class="seg"','class="seg wide"')
const count=n=>n===''?'':`<em>${n}</em>`
/** Filter mit Namen, waagerecht verschiebbar. */
const outfitNav=(tab,all,v)=>{const b=(i,label,on)=>`<button data-seg="${i}" data-seg-name="wardrobe" aria-pressed="${on}">${label}</button>`,selling=v.sales.filter(x=>x.state==='selling').length
  return`<div class="seg">${b(0,'Outfit',tab===0)}${b(1,'Schrank'+count(all.length),tab===1)}${b(2,'Looks'+count(v.looks.length||''),tab===2)}${b(3,'Mehr',tab>2)}</div>`+(tab>2?`<div class="strip quick" role="group">${b(3,'Urlaub',tab===3)}${b(4,'Parfüm'+count(v.scents.length||''),tab===4)}${b(5,'Verkaufen'+count(selling||''),tab===5)}</div>`:'')}
/** Symbol nach Betreff: Paket, Termin, Bewerbung, Geld oder normale Mail. */
const mailIcon=m=>{const x=String(m.subject||'').toLowerCase();return /paket|liefer|bestell|versand|retour/.test(x)?'parcel':/rechnung|zahlung|betrag|abo/.test(x)?'wallet':/bewerb|gespräch|stelle/.test(x)?'briefcase':/semester|prüfung|hochschul|uni/.test(x)?'cap':/termin|einladung/.test(x)?'calendar':'inbox'}
const chips_=(list,name)=>`<div class="strip quick" role="group">${list.map(([label,n],i)=>`<button data-seg="${i}" data-seg-name="${esc(segKey(name))}" aria-pressed="${at(name)===i}">${esc(label)}${count(n)}</button>`).join('')}</div>`
const bars=(value,max,label)=>`<progress max="${Math.max(1,max)}" value="${Math.max(0,Math.min(value,Math.max(1,max)))}"${label?` aria-label="${esc(label)}"`:''}></progress>`
const stats=list=>`<div class="card sum">${list.map(([label,value])=>`<div><small>${esc(label)}</small><b>${esc(value)}</b></div>`).join('')}</div>`
// Farbiges Zeichen im Urlaubsplaner, gleiche Farben wie am Mac.
const badge=(n,tone='plain')=>`<span class="sym" data-tone="${esc(tone)}">${icon(P[n]?n:'pin',19)}</span>`
const periodIcon={Vormittag:'sun',Nachmittag:'clock',Abend:'moon'},periodTone={Vormittag:'yellow',Nachmittag:'orange',Abend:'purple'}
const plannedDay=(t,name)=>t.days.find(d=>d.activities.some(a=>a.text.toLowerCase().includes(name.toLowerCase())))?.date
function tripTips(t,edit){
  const topic=t.tips.some(x=>x.topic===state.tipTopic)?state.tipTopic:'Sehenswürdigkeiten',tip=t.tips.find(x=>x.topic===topic)
  if(!tip)return empty('Keine Tipps.')
  const tiles=`<div class="topics" role="group" aria-label="Tipp-Themen">${t.tips.map(x=>`<button data-tip="${esc(x.topic)}" aria-pressed="${x.topic===topic}">${badge(x.icon,x.tone)}<span>${esc(x.label||x.topic)}</span></button>`).join('')}</div>`
  const shot=(v,sym,tone,alt)=>picture(v)?`<img src="${picture(v)}" alt="${esc(alt)}" loading="lazy">`:`<span class="noshot" data-tone="${esc(tone)}">${icon(P[sym]?sym:'pin',28)}</span>`
  let html=''
  if(topic==='Sehenswürdigkeiten'&&t.sights?.length){const kinds=[...new Set(t.sights.map(s=>s.kind))],kind=kinds.includes(state.sightKind)?state.sightKind:''
    html=`<div class="strip quick" role="group" aria-label="Art">${[['','Alle',t.sights.length],...kinds.map(k=>[k,k,t.sights.filter(s=>s.kind===k).length])].map(([v,l,n])=>`<button data-sk="${esc(v)}" aria-pressed="${v===kind}">${esc(l)}${count(n)}</button>`).join('')}</div><div class="sights">${t.sights.map((s,n)=>{if(kind&&s.kind!==kind)return'';const on=plannedDay(t,s.name);return`<article>${shot(s.picture,s.icon,s.tone,s.name)}<div><b>${esc(s.name)}</b><p>${esc(s.text)}</p><small>${esc([s.top?'Highlight':s.kind,s.minutes?s.minutes>=60?String(Math.round(s.minutes/6)/10).replace('.',',')+' Std.':s.minutes+' Min.':'',s.area].filter(Boolean).join(' · '))}</small>${on?`<span class="on">${icon('check',16)} ${esc(short(on))}</span>`:edit?`<button class="secondary" data-sheet="sight:${esc(t.id)}|${n}">${icon('plus',16)} Reiseplan</button>`:''}</div></article>`}).join('')}</div>`}
  else if(topic==='Lokales Essen')html=card(tip.entries.map(e=>`<div class="row dish">${shot(e.picture,'food','orange',e.title)}<span class="t"><b>${esc(e.title.replace(/\s*\(.*\)$/,''))}</b><small>${esc(e.detail)}</small></span></div>`))
  else if(topic==='Nützliche Sätze'){const names=[...new Set((t.phrases||[]).map(p=>p.category))]
    html=names.map(n=>section(n,card(t.phrases.filter(p=>p.category===n).map(p=>`<div class="row phrase"><span class="t"><b>${esc(p.original)}</b>${p.pronunciation?`<small>[${esc(p.pronunciation)}]</small>`:''}</span><span class="de">${esc(p.german)}</span></div>`)))).join('')||empty('Noch keine Sätze.')}
  else{const own=tip.entries.some(e=>e.urgent&&e.value),facts=[...(topic==='Sicherheit'&&!own&&t.emergency?[{label:'Notruf',value:t.emergency,urgent:true}]:[]),...tip.entries.filter(e=>e.value)],rest=tip.entries.filter(e=>!e.value),groups=[...new Set(rest.map(e=>e.section||''))]
    html=(facts.length?`<div class="tfacts">${facts.map(e=>e.urgent?`<a class="sos" href="tel:${esc(e.value.replace(/[^\d+]/g,''))}" aria-label="${esc(e.label)} ${esc(e.value)} anrufen">${icon('phone',17)}<small>${esc(e.label)}</small><b>${esc(e.value)}</b></a>`:`<div class="tfact">${badge(e.icon,/wasser/i.test(e.label)?'blue':'yellow')}<span><small>${esc(e.label)}</small><b>${esc(e.value)}</b></span></div>`).join('')}</div>`:'')
      +groups.map(g=>(g?`<h2>${esc(g)}</h2>`:'')+card(rest.filter(e=>(e.section||'')===g).map((e,n)=>{const k='tip:'+t.id+topic+g+n;return e.detail?`<details data-k="${esc(k)}"${state.open.has(k)?' open':''}><summary class="row">${badge(e.icon,e.tone)}${inner(e.title)}<span class="next">${icon('chevron',16)}</span></summary><div class="body"><p>${esc(e.detail)}</p></div></details>`:`<div class="row">${badge(e.icon,e.tone)}${inner(e.title)}</div>`}))).join('')}
  return tiles+html+(t.credits?.length&&/Sehens|Essen/.test(topic)?card([fold('credits:'+t.id,'Bildnachweise','Wikimedia Commons',`<ul class="credits">${t.credits.map(c=>`<li><a href="${esc(c.page)}" target="_blank" rel="noopener noreferrer">${esc(c.title)}</a> · ${esc([c.author,c.license].filter(Boolean).join(' · '))}</li>`).join('')}</ul>`)]):'')
}
const section=(title,html)=>`<h2>${esc(title)}</h2>${html}`
// Wann muss ich los? Der Mac rechnet aus Orten und Fahrzeiten; hier stehen nur Uhrzeit und Ziel.
const clockNow=()=>new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})
const planOf=day=>[data.day?.today,data.day?.tomorrow].find(p=>p&&p.day===day)
const leaveFor=e=>e.start?planOf(e.day)?.departures.find(d=>!d.later&&d.start===e.start&&d.title===e.title):null
// Termine antippen: eigene abschließen, umbenennen oder entfernen; Google-Termine ändert Pilot im Chat.
/** Serien teilen sich eine Kennung; erst Tag und Beginn machen den einzelnen Termin eindeutig. */
const evKey=e=>e.id?[e.id,e.day,e.start].join('|'):'g|'+[e.day,e.start,e.title].join('|')
const evBy=key=>calView().find(e=>evKey(e)===key)
const event=e=>{if(e.trip)return`<button class="row" data-go="trip:${esc(e.trip)}">${inner(e.title,'ganztägig · Urlaubsplaner','',e.category)}<span class="next">${icon('chevron',16)}</span></button>`
  if(e.holiday)return `<div class="row holiday"><span class="bar" data-c="holiday"></span><span class="t"><b>${esc(e.title)}</b><small>Feiertag</small></span></div>`
  const leave=leaveFor(e),small=e.start?`${e.start}${e.end?'–'+e.end:''}${leave?' · '+leave.minutes+' Min. Weg':''}`:'ganztägig',end=leave?pill('los '+leave.leave,'good'):''
  const key=evKey(e)
  return can('calendar')||can('pilot')?`<button class="row" data-sheet="ev:${esc(key)}">${inner(e.title,small,end,e.category)}<span class="next">${icon('chevron',16)}</span></button>`:row(e.title,small,end,e.category)}
/** Kalender mit den noch nicht abgeglichenen Änderungen vom iPhone. */
function calView(){
  let list=(data.calendar||[]).map(e=>({...e}))
  // Reisen aus dem Urlaubsplaner stehen an jedem Reisetag im Kalender und öffnen die Reise.
  for(const t of data.travel||[])if(t.start&&t.end)for(let d=t.start;d<=t.end;d=shift(d,1))list.push({title:String(t.destination||'Reise').split(',')[0]+' Urlaub',category:'leisure',day:d,start:'',end:'',trip:t.id})
  for(const o of ops)if(o.type==='event.create')list.push({title:o.title,category:o.category||'',day:o.date,start:o.allDay?'':o.start,end:o.allDay?'':o.end,id:o.id,rev:0,pending:true})
  for(const o of ops)if(o.type==='event.edit'){const own=list.filter(x=>x.id===o.ref),e=own.find(x=>o.from&&x.day===o.from.day&&x.start===o.from.start)||own[0];if(!e)continue;if(o.title)for(const x of own)x.title=o.title;if(o.date)Object.assign(e,{day:o.date,start:o.start||'',end:o.end||''});if(o.status==='done'||o.status==='archived')list=list.filter(x=>x.id!==o.ref)}
  return list.sort((a,b)=>(a.day+(a.start||'')).localeCompare(b.day+(b.start||'')))}
const steps=(d,k)=>d.steps?.length?fold('route:'+k+d.start,'Verbindung mit Bus und Bahn','',`<ol class="steps">${d.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`):''
function going(){
  const day=today(),now=clockNow(),evening=now>='17:00',plan=planOf(day),next=planOf(shift(day,1)),rows=[]
  const soon=t=>{const [h,m]=t.split(':').map(Number),[H,M]=now.split(':').map(Number);return h*60+m>=H*60+M-15}
  const list=plan?.departures||[]
  // Wie am Mac: ist der frühere Weg vorbei, zählt der nächste Termin am selben Ort als eigener Weg.
  list.forEach((d,i)=>{if(soon(d.leave)&&(!d.later||!list.slice(0,i).some(p=>soon(p.leave))))rows.push(row(`Los um ${d.leave} ${d.to}`,`${d.later?'Falls du noch zu Hause bist · ':''}${d.title} um ${d.start} · ${d.minutes} Min. Weg`,'',undefined)+steps(d,'r'+i))})
  if(evening&&next?.wake){const d=next.departures.find(x=>!x.later);rows.push(row(`Morgen aufstehen um ${next.wake}`,d?`Los um ${d.leave} ${d.to} · ${d.title} um ${d.start}`:next.first?`${next.first.title} um ${next.first.start}`:'')+(d?steps(d,'t'):''))}
  return rows.length?section('Unterwegs',card(rows)):''
}
// Sonntags: Rückblick auf die Woche und Ausblick auf die nächste.
function weekCards(){
  const w=data.week;if(!w||new Date().getDay()!==0||w.sunday!==today())return''
  const n=w.next,line=(a,b)=>row(a,b)
  const block=(id,title,small,body)=>`<div class="card">${body?fold(id,title,small,body):row(title,small)}</div>`
  return section('Deine Woche',block('week:done',w.done.count?`${plural(w.done.count,'Aufgabe','Aufgaben')} erledigt`:plural(w.events,'Termin','Termine')+' diese Woche',w.done.count?plural(w.events,'Termin','Termine')+' diese Woche':'Keine Aufgabe abgehakt',w.done.titles.map(t=>`<p>${esc(t)}</p>`).join('')))+
    section('Nächste Woche',block('week:next',`${plural(n.events,'Termin','Termine')} · ${plural(n.deadlines.length,'Frist','Fristen')}`,[n.wake?'Montag aufstehen um '+n.wake:'',n.busiest?`am vollsten ${fmt(n.busiest.day,{weekday:'long'})}`:''].filter(Boolean).join(' · '),[...n.deadlines.map(d=>`<p><strong>Frist ${esc(fmt(d.day))}</strong><br>${esc(d.title)}</p>`),...n.highlights.map(h=>`<p><strong>${esc(fmt(h.day))} · ${esc(h.time)}</strong><br>${esc(h.title)}</p>`)].join('')))
}

const dueRow=t=>tick('task|'+t.id,t.title,[t.due?(days(t.due)<0?until(t.due):short(t.due)):'',t.source].filter(Boolean).join(' · '),taskDone(t.id),areaColor[t.area])
const openTasks=()=>tasksView().filter(t=>!taskDone(t.id))

