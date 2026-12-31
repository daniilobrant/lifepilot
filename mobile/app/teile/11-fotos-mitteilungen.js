// Kassenbon: Foto am iPhone verkleinern, am Mac lokal lesen lassen, dann hier prüfen und buchen.
async function shrink(file){
  const img=await createImageBitmap(file),scale=Math.min(1,1800/Math.max(img.width,img.height)),c=document.createElement('canvas')
  c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  return new Promise(ok=>c.toBlob(ok,'image/jpeg',0.85))
}
// Beim Tippen des Artikelnamens die passende Einheit vorschlagen, solange sie nicht selbst gewählt wurde.
document.addEventListener('input',e=>{const f=e.target.form;if(!f?.classList.contains('grocery')||e.target.name!=='name'||f.unit.dataset.chosen)return;f.unit.value=unitGuess(e.target.value)})
document.addEventListener('change',e=>{if(e.target.name==='unit'&&e.target.form?.classList.contains('grocery'))e.target.dataset.chosen='1'})
// Termin-Entwurf: Eingaben merken, damit Ortssuche und Umschalten (ganztägig, Wiederholen, Startpunkt) nichts verlieren.
const keepAppt=e=>{const f=e.target.form;if(f?.dataset.form!=='appt')return;apptDraft.values=Object.fromEntries(new FormData(f));if(e.type==='change'&&['allDay','repeat','origin'].includes(e.target.name))sheet()}
// Styling-Studio: Eingaben merken, damit der stille Abgleich nichts verliert.
for(const name of ['input','change'])document.addEventListener(name,e=>{const f=e.target.form;if(f?.dataset.form!=='studio'||!e.target.name)return;look_[e.target.name]=e.target.type==='checkbox'?e.target.checked:e.target.value;if(name==='change'&&e.target.name==='date'){look_.event='';render()}})
document.addEventListener('input',keepAppt);document.addEventListener('change',keepAppt)
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.apptSearch){e.preventDefault();document.querySelector(`[data-appt-find="${e.target.dataset.apptSearch}"]`)?.click()}})
document.addEventListener('change',e=>{if(e.target.dataset?.toggle)localStorage.setItem(e.target.dataset.toggle,e.target.checked?'on':'off')})
// Mitteilungsarten: sofort an den Mac (oder vorgemerkt, bis er erreichbar ist).
document.addEventListener('change',async e=>{const k=e.target.dataset?.notifyKind;if(!k)return;await queue({type:'notify.set',kinds:{[k]:e.target.checked}});say(offline?'Vorgemerkt. Geht an den Mac, sobald er erreichbar ist.':'Gespeichert.',true)})
// Rückgabefrist als Termin „Retoure abgeben“ drei Tage vorher (am Mac angelegt, mit Mitteilung).
document.addEventListener('change',async e=>{if(!e.target.matches?.('[data-order-reminder]'))return;const o=data.orders?.find(x=>x.id===state.id);if(!o)return;await queue({type:'order.decide',order:o.id,action:'reminder',value:e.target.checked});say(e.target.checked?'Frist kommt in den Kalender.':'Kalendereintrag entfernt.',true);render()})
// Fotos ohne Verbindung: verschlüsselt auf dem iPhone aufheben und auswerten, sobald der Mac wieder erreichbar ist.
let kept=[],shotOpen='',shotKey=null
const shotNames={receipt:'Kassenbon',garment:'Kleidungsstück'}
async function loadShots(){kept=await get('shots')||[]}
async function keepShot(kind,blob,target=''){
  if(kept.length>=20)return say('Es warten schon 20 Fotos. Gleiche erst mit dem Mac ab.')
  shotKey??=await get('shotkey')
  if(!shotKey){shotKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await put('shotkey',shotKey)}
  const iv=crypto.getRandomValues(new Uint8Array(12)),body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},shotKey,await blob.arrayBuffer()))
  kept.push({id:uid(),kind,target,at:Date.now(),iv,body});await put('shots',kept);render()
  say('Foto aufgehoben. Sobald der Mac erreichbar ist, prüfst du es hier.',true)
}
async function dropShot(id){if(!id)return;kept=kept.filter(x=>x.id!==id);if(shotOpen===id)shotOpen='';await put('shots',kept)}
async function openShot(id){
  const x=kept.find(k=>k.id===id);if(!x)return
  if(offline)return say('Der Mac ist noch nicht erreichbar. Das Foto bleibt aufgehoben.',true)
  shotKey??=await get('shotkey')
  const blob=new Blob([await crypto.subtle.decrypt({name:'AES-GCM',iv:x.iv},shotKey,x.body)],{type:'image/jpeg'})
  return x.kind==='receipt'?readReceipt(blob,id):readGarment(blob,x.target,id)
}
function shotCard(kind){
  const list=kept.filter(x=>(!kind||x.kind===kind)&&can(x.kind==='receipt'?'money':'wardrobe'));if(!list.length)return''
  return section('Fotos zum Prüfen',card(list.map(x=>`<div class="row"><button class="open" data-shot="${x.id}"><span class="kind">${icon('camera',18)}</span>${inner(shotNames[x.kind],`${new Date(x.at).toLocaleString('de-DE',{weekday:'short',hour:'2-digit',minute:'2-digit'})} · ${offline?'wartet auf den Mac':'jetzt prüfen'}`,'')}</button><button class="iconbtn" data-shot-drop="${x.id}" aria-label="Foto verwerfen">${icon('close',18)}</button></div>`)))
}
document.addEventListener('click',async e=>{
  const b=e.target.closest?.('[data-shot],[data-shot-drop]');if(!b)return
  if(b.dataset.shot)return openShot(b.dataset.shot)
  if(await ask('Foto verwerfen?','Verwerfen')){await dropShot(b.dataset.shotDrop);render()}
})
async function readReceipt(blob,shot=''){
  if(offline&&!shot)return keepShot('receipt',blob)
  say('Kassenbon wird am Mac gelesen …')
  try{
    const res=await fetch('/receipt',{method:'POST',signal:AbortSignal.timeout(60_000),headers:{'content-type':'image/jpeg','x-lifepilot-write':data.write},body:blob})
    if(!res.ok){say(res.status===422?'Auf dem Foto war kein Bon lesbar. Fotografiere ihn gerade und näher.':res.status===403?'Finanzen sind am Mac nicht für das iPhone freigegeben.':'Der Mac konnte den Bon gerade nicht lesen. '+(await res.text()).slice(0,120));return}
    receipt=await res.json();shotOpen=shot;say('');state.sheet='receipt:';sheet()
  }catch{offline=true;if(shot){render();return say('Der Mac ist noch nicht erreichbar. Das Foto bleibt aufgehoben.')}await keepShot('receipt',blob)}
}
document.addEventListener('change',async e=>{
  if(!e.target.matches?.('[data-receipt]'))return
  const file=e.target.files?.[0];e.target.value='';if(!file)return
  state.sheet=null;sheet();await readReceipt(await shrink(file))
})
// Mehrere Teile auf einmal: der Mac lässt sie vom Modell benennen und schneidet jedes einzeln aus. Vorher wird gefragt.
document.addEventListener('change',async e=>{
  if(e.target.dataset?.pieces===undefined)return
  if(offline){e.target.value='';return say('Mehrere Teile auf einem Foto erkennt nur der Mac. Einzelne Teile kannst du schon fotografieren, sie werden aufgehoben.')}
  const files=[...e.target.files||[]].slice(0,8);e.target.value='';if(!files.length||!data?.write)return
  if(!await ask(files.length===1?'Foto auswerten?':`${files.length} Fotos auswerten?`,'Auswerten','Dein gewähltes KI-Modell erkennt darauf alle Teile. Achte darauf, dass nur Kleidung zu sehen ist.','primary'))return
  pieces_=[];state.sheet='pieces:'
  for(const[n,file]of files.entries()){
    piecesBusy=files.length>1?`Foto ${n+1} von ${files.length} wird gelesen …`:'Teile werden erkannt …';showPieces();if(!n)sheet()
    try{
      const res=await fetch('/pieces',{method:'POST',signal:AbortSignal.timeout(140_000),headers:{'content-type':'image/jpeg','x-lifepilot-write':data.write,'x-lifepilot-consent':'model'},body:await shrink(file)})
      if(res.ok){keepNames();pieces_.push(...(await res.json()).pieces.filter(p=>p.picture).map(p=>({...p,on:true,show:'own'})))}else say(res.status===404||res.status===405?'Aktualisiere LifePilot zuerst am Mac.':(await res.text()).slice(0,200))
    }catch{say('Mac nicht erreichbar. Versuche es gleich noch einmal.');break}
  }
  piecesBusy='';if(state.sheet==='pieces:'){if(pieces_.length)showPieces();else{state.sheet=null;sheet()}}
})
// Kleidungsstück: Foto verkleinern, am Mac lokal freistellen lassen, hier prüfen und erst dann ablegen.
async function readGarment(blob,id,shot=''){
  if(offline&&!shot)return keepShot('garment',blob,id)
  say('Das Teil wird am Mac freigestellt …')
  try{
    const res=await fetch('/garment',{method:'POST',signal:AbortSignal.timeout(60_000),headers:{'content-type':'image/jpeg','x-lifepilot-write':data.write},body:blob})
    if(!res.ok){say(res.status===403?'Der Kleiderschrank ist am Mac nicht für das iPhone freigegeben.':res.status===422?'Auf dem Foto war kein Kleidungsstück erkennbar. Fotografiere es flach vor ruhigem Hintergrund.':'Der Mac konnte das Foto gerade nicht bearbeiten. '+(await res.text()).slice(0,120));return}
    garmentShot=await res.json();shotOpen=shot;say('');state.sheet=(id?'garmentpic:':'garment:')+id;sheet()
  }catch{offline=true;if(shot){render();return say('Der Mac ist noch nicht erreichbar. Das Foto bleibt aufgehoben.')}await keepShot('garment',blob,id)}
}
document.addEventListener('change',async e=>{
  const id=e.target.dataset?.garmentPhoto;if(id===undefined)return
  const file=e.target.files?.[0];e.target.value='';if(!file||!data?.write)return
  state.sheet=null;sheet();await readGarment(await shrink(file),id)
})
// Mitteilungen: Abo bei Apples Push-Dienst mit dem öffentlichen Schlüssel des Macs; der Mac erfährt nur Adresse und Schlüssel des Abos.
const fromB64url=v=>Uint8Array.from(atob(v.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-v.length%4)%4)),c=>c.charCodeAt(0))
async function enablePush(){
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return say('Mitteilungen gehen nur, wenn LifePilot über das Symbol auf dem Home-Bildschirm geöffnet ist (ab iOS 16.4).')
  if(await Notification.requestPermission()!=='granted')return say('Mitteilungen sind nicht erlaubt. Ändern unter iPhone-Einstellungen → Mitteilungen → LifePilot.')
  const reg=await navigator.serviceWorker.ready,server=fromB64url(data.push.key)
  let sub=await reg.pushManager.getSubscription()
  const same=sub&&new Uint8Array(sub.options.applicationServerKey||[]).every((b,i)=>b===server[i])
  if(sub&&!same){await sub.unsubscribe();sub=null}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:server})
  const j=sub.toJSON()
  const res=await fetch('/push',{method:'POST',signal:AbortSignal.timeout(15_000),headers:{'content-type':'application/json','x-lifepilot-write':data.write},body:JSON.stringify({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth})})
  if(!res.ok)return say('Der Mac hat das Abo nicht angenommen. '+(await res.text()).slice(0,120))
  localStorage.setItem('push','on');say('Mitteilungen sind eingeschaltet.',true);void update(true)
}
document.addEventListener('toggle',e=>{const k=e.target.dataset?.k;if(k)e.target.open?state.open.add(k):state.open.delete(k)},true)
