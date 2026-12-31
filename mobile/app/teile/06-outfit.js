// Outfit-Bereich: sechs Ansichten wie am Mac.
const scentImage=x=>picture(x.picture)?`<img src="${esc(picture(x.picture))}" alt="">`:icon('bottle',44)
const garmentCell=(i,attrs,mark='')=>`<button class="garment" ${attrs}><span class="gpic">${garmentImage(i)}${mark}</span><b>${esc(i.title)}</b><small>${esc(i.waiting?'wartet auf den Mac':[i.type,i.size].filter(Boolean).join(' · '))}</small></button>`
const garmentGroups=(list,cell)=>Object.keys(slots).filter(k=>list.some(i=>i.slot===k)).map(k=>section(slots[k],`<div class="garments">${list.filter(i=>i.slot===k).map(cell).join('')}</div>`)).join('')
/** Look als Legebild: alle Teile auf einer hellen Fläche, wie nebeneinander ausgelegt. */
const flatlay=(ids,big)=>{const list=piecesOf(ids).slice(0,6);return`<span class="flat${big?' big':''}" data-n="${list.length}">${list.map(i=>`<span data-slot="${esc(i.slot||'')}">${garmentImage(i)}</span>`).join('')||icon('shirt',40)}</span>`}
const lookGrid=list=>`<div class="garments">${list.map(l=>`<button class="garment" data-go="look:${esc(l.id)}">${flatlay(l.pieces)}<b>${esc(l.title)}</b><small>${esc(l.waiting?'wartet auf den Mac':[l.occasion,l.style].filter(Boolean)[0]||'')}</small></button>`).join('')}</div>`
function board(l,swap){
  const list=piecesOf(l.pieces),meta=[l.occasion,l.day&&fmt(l.day),l.weather].filter(Boolean),bottle=l.scent&&outfitsView().scents.find(x=>x.id===l.scent.id)
  return flatlay(l.pieces,true)+(meta.length?`<div class="chips tags">${meta.map(m=>pill(m)).join('')}</div>`:'')+(l.why?`<p class="why">${esc(l.why)}</p>`:'')
    +(list.length?card(list.map(i=>{const body=`<span class="mini-pic">${garmentImage(i)}</span>${inner(i.title,i.gone?(i.state==='sold'?'Verkauft':'Zum Verkauf'):[slots[i.slot],i.color,i.brand].filter(Boolean).join(' · '),'')}`;return i.gone?`<div class="row">${body}</div>`:swap&&wardrobeView().some(o=>o.slot===i.slot&&!l.pieces.includes(o.id))?`<div class="row"><button class="open" data-go="garment:${esc(i.id)}">${body}</button><button class="iconbtn" data-swap="${esc(i.id)}" aria-label="${esc(i.title)} tauschen"${working?' disabled':''}>${icon('swap',19)}</button></div>`:`<button class="row" data-go="garment:${esc(i.id)}">${body}<span class="next">${icon('chevron',16)}</span></button>`})):empty('Die Teile dieses Looks sind nicht mehr im Schrank.'))
    +(l.scent?`<${bottle?`button data-go="scent:${esc(bottle.id)}"`:'div'} class="card scent"><span class="mini-pic">${bottle?scentImage(bottle):icon('bottle',26)}</span>${inner(l.scent.name,[l.scent.brand,l.scent.why].filter(Boolean).join(' · '),'')}</${bottle?'button':'div'}>`:'')
    +(l.tips?.length?`<div class="card">${fold('tips:'+(l.id||'deck'),'Styling-Tipps',plural(l.tips.length,'Hinweis','Hinweise'),`<ul class="tips">${l.tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`)}</div>`:'')
}
const thinking=()=>working?`<div class="card thinking" role="status"><i class="spin"></i><b>${esc(working)}</b><small>Das dauert meist unter einer Minute.</small></div>`:''
const deckView=trip=>{const l=deck[deckAt];if(working||!l||deckTrip!==trip)return''
  const kept=outfitsView().looks.some(x=>x.id===l.proposal)||l.saved
  return`<div id="deck">`+(deck.length>1?`<div class="strip deck">${deck.map((x,n)=>`<button data-deck="${n}" aria-pressed="${n===deckAt}" aria-label="Vorschlag ${n+1}: ${esc(x.look.title)}">${flatlay(x.look.pieces)}</button>`).join('')}</div>`:'')+`<h2>${esc(l.look.title)}</h2></div>`+board(l.look,can('wardrobe'))
    +(can('wardrobe')?`<div class="votes" role="group" aria-label="Gefällt dir der Look?"><button data-vote="1" aria-pressed="${l.vote===1}" aria-label="Gefällt mir">${icon('thumb',22)}</button><button class="down" data-vote="-1" aria-pressed="${l.vote===-1}" aria-label="Gefällt mir nicht">${icon('thumb',22)}</button></div>`:'')
    +`<div class="twin">${kept?'<button class="secondary" disabled>Gespeichert</button>':'<button class="primary" data-act="look-save">Look speichern</button>'}<button class="secondary" data-act="look-more">Neue Looks</button></div>`}
/** Outfit des Tages: der Mac wählt es morgens nach Wetter und erstem Termin, ohne KI. */
const dayLook=()=>{const l=data?.outfits?.day;return l&&(!l.look.day||l.look.day===today())&&piecesOf(l.look.pieces).length>1?l:null}
/** Restzeit bis zum Beginn, während des Termins bis zum Ende. */
const restOf=e=>{if(!e||e.day!==today()||!e.start)return''
  const at=v=>{const[h,m]=v.split(':').map(Number);return h*60+m},words=n=>n>=60?Math.floor(n/60)+' Std.'+(n%60?` ${n%60} Min.`:''):n+' Min.'
  const d=new Date(),now=d.getHours()*60+d.getMinutes(),wait=at(e.start)-now
  return wait>0?'in '+words(wait):e.end&&at(e.end)>now?'noch '+words(at(e.end)-now):wait===0?'jetzt':''}
setInterval(()=>{for(const el of document.querySelectorAll('[data-rest]')){const e=calView().find(x=>evKey(x)===el.dataset.rest);el.textContent=restOf(e)}},30000)
const dayCard=()=>{const l=dayLook();return l?`<button class="card daylook" data-act="day-look">${flatlay(l.look.pieces)}<span class="t"><small>Outfit des Tages</small><b>${esc(l.look.title&&l.look.title!=='Outfit des Tages'?l.look.title:'Dein Look für heute')}</b><small>${esc([l.look.occasion,l.look.weather?.replaceAll(' ','\u00a0')].filter(Boolean).join(' · ')||'Passend für heute')}</small></span><span class="next">${icon('chevron',16)}</span></button>`:''}
const quickOccasions=['Alltag','Uni','Büro','Date','Feier','Sport']
function studioTab(v,all){
  if(!all.length)return empty('Dein Schrank ist noch leer. Lege unter „Schrank“ dein erstes Teil an.')
  const f=look_,day=f.date>=data.today?f.date:data.today,events=(data.calendar||[]).filter(e=>e.day===day&&!e.holiday&&e.title),usable_=all.filter(i=>!String(i.id).startsWith('new-')),picked=usable_.filter(i=>f.required.includes(i.id))
  const options=(list,value,first)=>`<option value="">${first}</option>`+list.map(x=>`<option${x===value?' selected':''}>${esc(x)}</option>`).join('')
  const strip=k=>{const list=usable_.filter(i=>i.slot===k);return list.length?`<p class="label">${slots[k]}</p><div class="strip">${list.map(i=>`<button type="button" class="pick" data-need="${esc(i.id)}" aria-pressed="${f.required.includes(i.id)}" aria-label="${esc(i.title)}"><span class="gpic">${garmentImage(i)}</span></button>`).join('')}</div>`:''}
  return shotCard('garment')+(deck.length||working?'':dayCard())+`<form class="card form studio" data-form="studio"><label>Wofür?<input name="occasion" value="${esc(f.occasion)}" maxlength="110" placeholder="Zum Beispiel: Abendessen" autocomplete="off"></label>
    <div class="strip quick">${quickOccasions.map(q=>`<button type="button" data-occasion="${q}" aria-pressed="${f.occasion===q}">${q}</button>`).join('')}</div>
    <div class="pair"><label>Wann<input name="date" type="date" min="${esc(data.today)}" value="${esc(day)}"></label><label>Tageszeit<select name="daypart">${options(['Morgens','Mittags','Abends'],f.daypart,'Egal')}</select></label></div>
    ${events.length?`<label>Termin aus dem Kalender<select name="event"><option value="">Keiner</option>${events.map(e=>{const key=[e.day,e.start,e.title].join('|');return`<option value="${esc(key)}"${key===f.event?' selected':''}>${esc((e.start||'Ganztägig')+' · '+e.title)}</option>`}).join('')}</select></label>`:''}
    ${fold('studio-more','Stil, Wetter und Lieblingsteile',[f.style,picked.length&&plural(picked.length,'Teil gewählt','Teile gewählt')].filter(Boolean).join(' · ')||'Optional',`<label>Stil<select name="style">${options(['Schlicht','Auffällig','Eleganz','Streetwear'],f.style,'Wie im Profil')}</select></label><label class="tickline"><input type="checkbox" class="switch" name="weather"${f.weather?' checked':''}><span>Wetter an meinem Wohnort beachten</span></label><p class="hint">Tippe an, was dabei sein soll. Pro Bereich ein Teil, den Rest ergänzt der Assistent.</p>${Object.keys(slots).map(strip).join('')}`)}
    <button class="primary"${working||!can('wardrobe')?' disabled':''}>${icon('spark',17)} Outfit erstellen</button></form>`+thinking()+deckView('')
}
function closetTab(v,all){
  const names=Object.keys(slots).filter(k=>all.some(i=>i.slot===k)),pick=state.closet&&names.includes(state.closet)?state.closet:'',shown=all.filter(i=>!pick||i.slot===pick),plain=all.filter(i=>!i.photo).length
  return(can('wardrobe')?`<div class="ways">${shotButton('Foto')}<button class="secondary" data-sheet="find:name">${icon('search',17)} Name</button><button class="secondary" data-sheet="find:link">${icon('link',17)} Link</button></div>${data.paint?`<label class="secondary file">${icon('shirt',17)} Mehrere Teile auf einmal<input type="file" accept="image/*" multiple data-pieces aria-label="Fotos mit mehreren Teilen"></label>`:''}`:'')
    +(names.length>1?`<div class="strip quick" role="group" aria-label="Bereich"><button data-closet="" aria-pressed="${!pick}">Alle</button>${names.map(k=>`<button data-closet="${k}" aria-pressed="${pick===k}">${slots[k]}${count(all.filter(i=>i.slot===k).length)}</button>`).join('')}</div>`:'')
    +(garmentGroups(shown,i=>garmentCell(i,`data-go="garment:${esc(i.id)}"`))||empty('Noch keine Teile. Fotografiere dein erstes Kleidungsstück flach ausgebreitet oder such es nach Namen.'))
    +(plain&&!pick&&all.length?`<p class="note">${plural(plain,'Teil zeigt','Teile zeigen')} noch ein Symbolbild. Öffne es und tippe auf „Foto“.</p>`:'')
    +(v.sorted.length&&!pick?`<div class="card">${fold('sorted','Aussortiert',plural(v.sorted.length,'Teil','Teile'),`<div class="garments">${v.sorted.map(i=>garmentCell(i,`data-go="garment:${esc(i.id)}"`)).join('')}</div>`)}</div>`:'')
}
function looksTab(v){
  const own=l=>!l.trip&&!l.why&&!l.waiting,groups=[['Für den Urlaub',v.looks.filter(l=>l.trip)],['Aus dem Assistenten',v.looks.filter(l=>!l.trip&&!own(l))],['Eigene Looks',v.looks.filter(own)]].filter(g=>g[1].length)
  return groups.map(([name,list])=>groups.length>1?section(name,lookGrid(list)):lookGrid(list)).join('')||`<div class="hero"><b>Noch keine Looks</b><span>Lass dir ein Outfit zusammenstellen und speichere, was dir gefällt.</span></div><button class="primary" data-act="studio">Outfit erstellen</button>`
}
function tripTab(v,all){
  if(!data.travel)return empty(isLocked('travel')?'Der Urlaubsplaner ist mit Code geschützt. Entsperre ihn unter „Mehr“.':'Gib den Urlaubsplaner am Mac für das iPhone frei, dann packst du hier deine Kleidung.')
  const trips=data.travel.filter(t=>!t.end||t.end>=data.today);if(!trips.length)return empty('Keine anstehende Reise. Lege sie im Urlaubsplaner an.')
  const t=trips.find(x=>x.id===state.wardTrip)||trips[0],ids=packedOf(t),fixed=all.filter(i=>!String(i.id).startsWith('new-')),packed=fixed.filter(i=>ids.includes(i.id)),rest=fixed.filter(i=>!ids.includes(i.id)),edit=can('travel')
  const cell=on=>i=>garmentCell(i,edit?`data-pack="${esc(i.id)}" aria-pressed="${on}"`:'disabled',on?`<i class="mark">${icon('check',15)}</i>`:edit?`<i class="mark add">${icon('plus',15)}</i>`:'')
  return(trips.length>1?`<div class="strip quick">${trips.map(x=>`<button data-ward-trip="${esc(x.id)}" aria-pressed="${x===t}">${esc(String(x.destination).split(',')[0])}</button>`).join('')}</div>`:'')
    +`<div class="hero"><b>${esc(String(t.destination).split(',')[0])}</b><span>${esc([t.start&&t.end?fmt(t.start,{day:'numeric',month:'short'})+' bis '+fmt(t.end,{day:'numeric',month:'short'}):'',plural(packed.length,'Teil eingepackt','Teile eingepackt')].filter(Boolean).join(' · '))}</span></div>`
    +(packed.length&&can('wardrobe')?`<button class="primary" data-trip-look="${esc(t.id)}"${working?' disabled':''}>${icon('spark',17)} Outfit aus dem Koffer</button>`:'')+thinking()+deckView(t.id)
    +(packed.length?section('Eingepackt',`<div class="garments small">${packed.map(cell(true)).join('')}</div>`):'')
    +(rest.length?(packed.length?`<div class="card">${fold('pack-more','Dazupacken',plural(rest.length,'Teil im Schrank','Teile im Schrank'),rest.length?garmentGroups(rest,cell(false)).replaceAll('class="garments"','class="garments small"'):'')}</div>`:garmentGroups(rest,cell(false)).replaceAll('class="garments"','class="garments small"')):'')
}
function scentTab(v){
  const hits=found?.kind==='scents'?found.list:[]
  return(can('wardrobe')?`<form class="adder" data-form="scent-find"><input name="query" value="${esc(found?.kind==='scents'?found.query:'')}" placeholder="Duft suchen, zum Beispiel mit Marke" aria-label="Duftname" maxlength="200" autocomplete="off"><button aria-label="Suchen"${working?' disabled':''}>${icon('search')}</button></form>`:'')+thinking()
    +(hits.length&&!working?section('Treffer',card(hits.map(h=>`<div class="row"><span class="mini-pic">${h.picture?`<img src="${esc(h.picture)}" alt="">`:icon('bottle',26)}</span>${inner(h.name,[h.brand,h.detail].filter(Boolean).join(' · '),'')}<button class="round plus" data-scent-add="${esc(h.token)}" aria-label="${esc(h.name)} hinzufügen">${icon('plus',18)}</button></div>`))):'')
    +(v.scents.length?`<div class="garments">${v.scents.map(x=>`<button class="garment" data-go="scent:${esc(x.id)}"><span class="gpic">${scentImage(x)}</span><b>${esc(x.name)}</b><small>${esc(x.waiting?'wartet auf den Mac':[x.brand,x.seasons.length===4?'Ganzjährig':x.seasons.join(', ')].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>`:hits.length||working?'':empty('Noch keine Düfte. Such deinen ersten nach Name und Marke, dann schlägt der Assistent ihn zu passenden Looks vor.'))
}
function saleTab(v){
  const open=v.sales.filter(x=>x.state==='selling'),sold=v.sales.filter(x=>x.state==='sold'),cell=x=>`<button class="garment" data-go="sale:${esc(x.id)}"><span class="gpic">${garmentImage(x)}</span><b>${esc(x.name)}</b><small>${esc(x.waiting?'wartet auf den Mac':x.state==='sold'?(x.asking?euro(x.asking):'verkauft'):salePrice(x))}</small></button>`
  return(v.sales.length?stats([['Zum Verkauf',String(open.length)],['Verkauft',String(sold.length)],['Eingenommen',euro(sold.reduce((n,x)=>n+(x.asking||0),0))]]):'')
    +(can('wardrobe')?`<button class="${v.sales.length?'secondary':'primary'}" data-sheet="sellpick:">${icon('tag',17)} Teil verkaufen</button>`:'')
    +(open.length?section('Zum Verkauf',`<div class="garments">${open.map(cell).join('')}</div>`):v.sales.length?'':empty('Wähle ein Teil. Der Mac schlägt einen Preis vor und schreibt den Text für Vinted oder Kleinanzeigen.'))
    +(sold.length?section('Verkauft',`<div class="garments">${sold.map(cell).join('')}</div>`):'')
}
// Produktbild: Codex zeichnet es am Mac aus dem eigenen Foto. Beides steht nebeneinander, das echte Foto bleibt am Mac erhalten.
let painting='',pieces_=[],piecesBusy=''
const paintQuestion=n=>ask(n>1?`${n} Produktbilder erstellen?`:'Produktbild erstellen?','Erstellen',`Codex (dein ChatGPT-Konto) zeichnet aus ${n>1?'den Fotos saubere Produktbilder':'dem Foto ein sauberes Produktbild'}. Dafür ${n>1?'werden die Fotos der Teile':'wird das Foto des Teils'} übertragen, es nutzt dein Kontingent. ${n>1?'Deine echten Fotos bleiben':'Dein echtes Foto bleibt'} erhalten.`,'primary')
const paintChoice=()=>{const g=garmentShot;if(!g||g.saved)return''
  if(g.painted)return`<div class="choice pictures" role="group" aria-label="Bild wählen"><button type="button" data-picture="own" aria-pressed="${g.token!==g.painted.token}">Foto</button><button type="button" data-picture="painted" aria-pressed="${g.token===g.painted.token}">Produktbild</button></div>`
  return data.paint&&g.token&&!g.web?`<button type="button" class="secondary" data-act="paint-shot">${icon('spark',17)} Produktbild erstellen</button>`:''}
async function paint(body){
  try{
    const res=await fetch('/outfit',{method:'POST',signal:AbortSignal.timeout(130_000),headers:{'content-type':'application/json','x-lifepilot-write':data.write},body:JSON.stringify({op:'paint',...body})})
    if(!res.ok){say((await res.text()).slice(0,200)||'Das Produktbild ist nicht gelungen. Versuche es noch einmal.');return null}
    const hit=(await res.json()).found?.[0];return hit?.picture?hit:null
  }catch{say('Der Mac ist gerade nicht erreichbar. Produktbilder brauchen die Verbindung.');return null}
}
function piecesSheet(){
  const on=pieces_.filter(p=>p.on),plain=on.filter(p=>!p.painted),busy=pieces_.some(p=>p.busy)||piecesBusy
  return`<form data-form="pieces">${head('Mehrere Teile')}${piecesBusy?`<div class="thinking" role="status"><i class="spin"></i><b>${esc(piecesBusy)}</b><small>Das dauert meist unter einer Minute.</small></div>`:''}
    ${pieces_.length?`<div class="garments">${pieces_.map((p,n)=>`<div class="garment piece"${p.on?'':' data-off'}><button type="button" class="gpic" data-piece-on="${n}" aria-pressed="${p.on}" aria-label="${esc(p.draft.name)} übernehmen"><img src="${esc(p.show==='painted'?p.painted.picture:p.picture)}" alt=""><i class="mark${p.on?'':' add'}">${p.on?'✓':''}</i>${p.busy?'<i class="veil"><i class="spin"></i></i>':''}</button><input name="n${n}" value="${esc(p.draft.name)}" maxlength="120" aria-label="Name" autocomplete="off"><small>${esc([p.draft.garmentType,p.draft.color].filter(Boolean).join(' · '))}</small>${p.painted?`<div class="choice pictures"><button type="button" data-piece-show="${n}" data-show="own" aria-pressed="${p.show==='own'}">Foto</button><button type="button" data-piece-show="${n}" data-show="painted" aria-pressed="${p.show==='painted'}">Neu</button></div>`:`<button type="button" class="link slim" data-piece-paint="${n}"${busy?' disabled':''}>Produktbild</button>`}</div>`).join('')}</div>`:piecesBusy?'':empty('Kein Teil erkannt. Fotografiere die Kleidung von oben und ohne Personen.')}
    <p class="error" id="sheet-error" hidden></p>
    <div class="row2">${plain.length>1&&!piecesBusy?`<button type="button" class="secondary" data-act="paint-all"${busy?' disabled':''}>${icon('spark',17)} Produktbilder</button>`:''}${on.length?`<button class="primary"${busy?' disabled':''}>${on.length===1?'1 Teil ablegen':on.length+' Teile ablegen'}</button>`:''}</div></form>`
}
const keepNames=()=>{const f=document.querySelector('form[data-form=pieces]');if(f)pieces_.forEach((p,n)=>{const e=f.elements['n'+n];if(e)p.draft.name=e.value})}
const showPieces=()=>{keepNames();if(state.sheet==='pieces:'){const top=$('sheet').firstChild?.scrollTop||0;sheet();if($('sheet').firstChild)$('sheet').firstChild.scrollTop=top}}
async function paintPieces(list){
  if(!await paintQuestion(list.length))return
  for(const p of list)p.busy=true;showPieces()
  for(const p of list){const hit=await paint({token:p.token,part:p.draft.name.slice(0,160)});p.busy=false;if(hit){p.painted=hit;p.show='painted'}else{for(const q of list)q.busy=false;showPieces();return}showPieces()}
}
/** Anfrage an den Mac, die nur dort geht: Looks zusammenstellen, Produkt- und Duftsuche. */
async function studio(body,note){
  if(working)return null
  working=note;say('');render()
  try{
    const res=await fetch('/outfit',{method:'POST',signal:AbortSignal.timeout(110_000),headers:{'content-type':'application/json','x-lifepilot-write':data.write},body:JSON.stringify(body)})
    if(!res.ok){const text=(await res.text()).slice(0,200);say(res.status===404||res.status===405?'Aktualisiere LifePilot zuerst am Mac.':text||'Der Mac konnte die Anfrage gerade nicht bearbeiten.');return null}
    say('');return await res.json()
  }catch{offline=true;say('Der Mac ist gerade nicht erreichbar. Die Suche braucht die Verbindung.');return null}
  finally{working='';render()}
}
/** Anlass wie am Mac aus dem Text lesen. */
const kindOf=t=>/büro|business|arbeit|meeting|präsentation/i.test(t)?'Büro':/dinner|restaurant|date|abend|theater|oper/i.test(t)?'Dinner':/sport|training|fitness|wander/i.test(t)?'Sport':/feier|party|club|geburtstag|ausgehen|bar\b/i.test(t)?'Ausgehen':/uni|vorlesung|hochschule/i.test(t)?'Uni':'Alltag'
/** Ohne Verbindung: aus den Looks wählen, die der Mac beim letzten Abgleich vorbereitet hat; gewünschte Teile kommen an ihren Platz. */
function readyDeck(trip){
  const f=look_,event=trip?'':f.event.split('|').slice(2).join('|'),kind=kindOf(f.occasion.trim()||event)
  const all=(data.outfits?.ready||[]).filter(x=>trip?x.trip===trip:!x.trip&&x.kind===kind),mine=wardrobeView(),there=x=>x.look.pieces.every(id=>mine.some(i=>i.id===id))
  const fits=all.filter(there),styled=fits.filter(x=>!f.style||x.look.style===f.style),want=trip?[]:f.required.map(id=>mine.find(i=>i.id===id)).filter(Boolean)
  return(styled.length?styled:fits).map(x=>{
    if(!want.length)return{...x,look:{...x.look}}
    const pieces=[...x.look.pieces.filter(id=>!want.some(w=>w.id===id||w.slot===mine.find(i=>i.id===id)?.slot)),...want.map(w=>w.id)]
    return{proposal:uid(),look:{...x.look,pieces,why:'',tips:[]}}})
}
function showReady(trip){
  deck=readyDeck(trip);deckAt=0;deckTrip=trip||'';for(const x of deck)studioLooks[x.proposal]=x.look
  render()
  if(!deck.length)return say(trip?'Für diese Reise sind noch keine Looks vorbereitet. Sie kommen mit dem nächsten Abgleich.':'Dafür ist gerade kein Look vorbereitet. Neue kommen mit dem nächsten Abgleich.')
  say('Ohne Verbindung: aus den vorbereiteten Looks gewählt.',true);if(state.page==='wardrobe')$('deck')?.scrollIntoView({behavior:'smooth',block:'start'})
}
/** Teil ohne Verbindung tauschen: reihum das nächste aus demselben Bereich. */
function swapHere(x,item){
  const mine=wardrobeView(),old=mine.find(i=>i.id===item),same=mine.filter(i=>i.slot===old?.slot),free=same.filter(i=>i.id===item||!x.look.pieces.includes(i.id))
  const next=free[(free.findIndex(i=>i.id===item)+1)%free.length];if(!next||next.id===item)return say('Dafür liegt nichts anderes im Schrank.')
  const look={...x.look,pieces:x.look.pieces.map(id=>id===item?next.id:id),why:'',tips:[]},made={proposal:uid(),look};studioLooks[made.proposal]=look;deck[deckAt]=made
}
async function makeLooks(trip){
  if(offline)return showReady(trip)

  const f=look_,day=f.date>=data.today?f.date:data.today,e=trip?null:(data.calendar||[]).find(x=>[x.day,x.start,x.title].join('|')===f.event&&x.day===day),t=trip&&data.travel.find(x=>x.id===trip)
  deck=[];const got=await studio(trip?{op:'looks',occasion:'',date:t.start>data.today?t.start:data.today,required:[],weather:false,trip}
    :{op:'looks',occasion:f.occasion.trim(),date:day,required:f.required,weather:f.weather,...(f.daypart&&{daypart:f.daypart}),...(f.style&&{style:f.style}),...(e&&{event:{title:e.title,...(e.start&&{start:e.start}),...(e.category&&{category:e.category})}})},'Deine Looks entstehen …')
  if(!got?.looks?.length)return offline?showReady(trip):undefined
  deck=got.looks;deckAt=0;deckTrip=trip||'';for(const x of deck)studioLooks[x.proposal]=x.look
  if(state.page==='wardrobe'){render();$('deck')?.scrollIntoView({behavior:'smooth',block:'start'})}
}
const searchBar=`<button class="searchbar" data-go="search">${icon('search',18)}<span>Alles durchsuchen</span></button>`
