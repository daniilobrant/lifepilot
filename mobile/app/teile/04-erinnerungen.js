// Erinnerungen wie in Apple Erinnerungen: vier Listen, Hinweis 1/2, Wiederholung. Stand vom Mac plus wartende Änderungen.
const remKinds={health:['Gesundheit','pill'],uni:['Uni & Prüfungen','cap'],contract:['Verträge & Geld','document'],errand:['Bestellungen & Alltag','parcel']}
const remRepeats={none:'Nie',daily:'Täglich',weekly:'Wöchentlich',monthly:'Monatlich'}
const remAlerts=[[5,'5 Minuten vorher'],[15,'15 Minuten vorher'],[30,'30 Minuten vorher'],[60,'1 Stunde vorher'],[120,'2 Stunden vorher'],[1440,'1 Tag vorher'],[2880,'2 Tage vorher'],[4320,'3 Tage vorher'],[10080,'1 Woche vorher']]
const fold_=t=>String(t||'').toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const guessKind=t=>{const x=fold_(t);return /tablette|medikament|einnehmen|pille|tropfen|rezept|apotheke|impfung|vitamin|arzt/.test(x)?'health':/prufung|klausur|anmeldung|ruckmeldung|semester|abgabe|hausarbeit|seminar/.test(x)?'uni':/kundig|abo\b|vertrag|rechnung|bezahl|uberweis|steuer|versicherung|miete|frist/.test(x)?'contract':'errand'}
const nextDue=(d,r)=>{if(r==='daily')return shift(d,1);if(r==='weekly')return shift(d,7);const [y,m,dd]=d.split('-').map(Number),last=new Date(Date.UTC(y,m+1,0)).getUTCDate();return new Date(Date.UTC(y,m,Math.min(dd,last))).toISOString().slice(0,10)}
function remindersView(){
  let list=structuredClone(data.reminders||[])
  for(const o of ops){
    if(o.type==='reminder.add'){const kind=o.kind||guessKind(o.title);list.push({id:o.id,rev:0,title:o.title,kind,icon:remKinds[kind][1],due:o.due||today(),time:o.time||'',alert1:o.alert1??null,alert2:o.alert2??null,repeat:o.repeat||'none',deadline:Boolean(o.deadline),note:o.note||'',from:''})}
    const r=list.find(x=>x.id===o.id);if(!r)continue
    if(o.type==='reminder.edit'){for(const k of ['title','time','alert1','alert2','repeat','deadline','note','kind'])if(o[k]!==undefined)r[k]=o[k];if(o.due_date)r.due=o.due_date;r.icon=remKinds[r.kind]?.[1]||r.icon}
    if(o.type==='reminder.done'&&o.done!==false){if(r.repeat==='none')list=list.filter(x=>x!==r);else{let n=nextDue(r.due,r.repeat);while(n<=today())n=nextDue(n,r.repeat);r.due=n}}
    if(o.type==='reminder.remove')list=list.filter(x=>x!==r)
  }
  // Eine tägliche Erinnerung ist nie „8 Tage überfällig“, sie steht heute an.
  for(const r of list)if(r.repeat==='daily'&&r.due<today())r.due=today()
  return list.sort((a,b)=>(a.due+(a.time||'99')).localeCompare(b.due+(b.time||'99')))
}
/** Erinnerungen an einem Tag (Serien fortgeschrieben); Überfälliges zählt zu heute. */
function remindersOn(d){
  if(!data.reminders)return[]
  return remindersView().filter(r=>{if(r.due===d)return true;if(d===today()&&r.due<d)return true;if(r.repeat==='none'||r.due>d)return false
    if(r.repeat==='daily')return true;if(r.repeat==='weekly')return (Date.parse(d)-Date.parse(r.due))/864e5%7===0;return Number(d.slice(8))===Math.min(Number(r.due.slice(8)),new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).getUTCDate())})}
const remLine=r=>`<div class="remline">${can('reminders')?`<button class="rcheck small" data-rem-done="${esc(r.id)}" aria-label="${esc(r.title)} erledigt"></button>`:''}<button class="remopen" data-sheet="rem:${esc(r.id)}"><b>${esc(r.title)}</b>${r.time?`<em>${esc(r.time)}</em>`:''}</button></div>`
/** Erinnerungen eines Kalendertags: nach den Terminen, ab drei zusammengefasst. */
const remBand=(d,compact)=>{const list=remindersOn(d);if(!list.length)return''
  return compact?`<span class="rchip" aria-label="${list.length} Erinnerung${list.length===1?'':'en'}">${icon('bell',12)}${list.length>1?list.length:''}</span>`
    :list.length<3?`<div class="remband">${list.map(remLine).join('')}</div>`:`<div class="card">${fold('rem:'+d,plural(list.length,'Erinnerung','Erinnerungen'),list.slice(0,3).map(r=>r.title).join(', '),`<div class="remband">${list.map(remLine).join('')}</div>`)}</div>`}
const remRow=r=>{const meta=[r.due===today()?'Heute':r.due<today()?until(r.due):fmt(r.due),r.time,r.repeat!=='none'?remRepeats[r.repeat]:'',r.from].filter(Boolean).join(' · ')
  return`<div class="row remrow" data-kind="${esc(r.kind)}"><button class="rcheck" data-rem-done="${esc(r.id)}" aria-label="${esc(r.title)} erledigt"></button><button class="open" data-sheet="rem:${esc(r.id)}"><span class="kind">${icon(remKinds[r.kind]?.[1]||'bell',18)}</span>${inner(r.title,meta,r.deadline?pill('Frist'):'').replace('<small>',r.due<today()?'<small class="late">':'<small>')}</button></div>`}
function uniView(){
  const u=structuredClone(data.uni),all=u.semesters.flatMap(s=>s.courses)
  for(const o of ops)if(o.type==='uni.grade'){const c=all.find(x=>x.id===o.id);if(c)Object.assign(c,{grade:o.grade,waiting:true})}
  return u
}
function moneyView(){
  const m=structuredClone(data.money)
  for(const o of ops){for(const month of m.months){const e=month.entries.find(x=>x.id===o.id&&x.month===month.month)
    const shift_=by=>{month.variable+=by;month.spending+=by;month.balance-=by}
    if(e?.kind==='expense'&&o.type==='money.edit')shift_(o.cents-e.cents)
    if(e?.kind==='expense'&&o.type==='money.remove')shift_(-e.cents)
    if(o.type==='money.edit'&&e)Object.assign(e,{title:o.title||e.title,cents:o.cents,category:o.category||e.category,date:o.date||e.date})
    if(o.type==='money.remove')month.entries=month.entries.filter(x=>x.id!==o.id)}
    if(o.type==='money.add'||o.type==='money.receipt'){const month=m.months.find(x=>String(o.date||'').startsWith(x.month));if(month){month.variable+=o.cents;month.spending+=o.cents;month.balance-=o.cents}if(month)month.entries.unshift({id:o.op,title:o.title,kind:'expense',category:o.category||'Lebensmittel',cents:o.cents,date:o.date,day:0,yearly:false,renewal:'',month:month.month})}}
  return m
}
const waiting=(n=ops.filter(o=>!o.hold).length)=>n&&offline?`<div class="waiting"><span>${plural(n,'Änderung wartet','Änderungen warten')} auf den Mac</span><button data-act="update">Jetzt senden</button></div>`:''
const fmt=(day,o={weekday:'short',day:'numeric',month:'short'})=>day?new Date(day+'T12:00:00').toLocaleDateString('de-DE',o):''
const nice=text=>String(text||'').replace(/\b(\d{4}-\d{2}-\d{2})\b/g,d=>fmt(d,{day:'numeric',month:'long',year:'numeric'}))
const short=day=>fmt(day,{day:'numeric',month:'numeric'})
const monthName=m=>fmt(m+'-01',{month:'long'})
const shift=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*864e5).toISOString().slice(0,10)
const today=()=>new Date().toLocaleDateString('sv-SE')
const days=day=>Math.round((Date.parse(day)-Date.parse(today()))/864e5)
const until=day=>{if(!day)return'';const n=days(day);return n<-1?`${-n} Tage überfällig`:n===-1?'seit gestern':n===0?'heute':n===1?'morgen':`in ${n} Tagen`}
const euro=c=>((c||0)/100).toLocaleString('de-DE',{style:'currency',currency:'EUR'})
const plural=(n,one,many)=>`${n} ${n===1?one:many}`

const empty=text=>`<div class="card"><p class="empty">${esc(text)}</p></div>`
