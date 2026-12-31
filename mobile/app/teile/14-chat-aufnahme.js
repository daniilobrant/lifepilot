// Sprachnachricht: Aufnahme am iPhone (MP4), Umwandlung in Text lokal am Mac mit Apples Spracherkennung.
// Die iOS-Spracherkennung im Browser hängt in Home-Bildschirm-Apps; die Aufnahme funktioniert dort zuverlässig.
// Die Aufnahme wird hier in einfaches WAV (16 kHz, mono) umgewandelt; das liest die Spracherkennung am Mac sicher.
async function toWav(blob,shared){
  const raw=await blob.arrayBuffer(),Ctx=window.AudioContext||window.webkitAudioContext,ctx=shared||new Ctx()
  let audio;try{audio=await ctx.decodeAudioData(raw.slice(0))}finally{if(!shared)ctx.close?.()}
  const rate=16000,length=Math.max(1,Math.ceil(audio.duration*rate)),off=new OfflineAudioContext(1,length,rate),src=off.createBufferSource()
  src.buffer=audio;src.connect(off.destination);src.start();const pcm=(await off.startRendering()).getChannelData(0)
  const out=new DataView(new ArrayBuffer(44+pcm.length*2)),txt=(o,t)=>[...t].forEach((c,i)=>out.setUint8(o+i,c.charCodeAt(0)))
  txt(0,'RIFF');out.setUint32(4,36+pcm.length*2,true);txt(8,'WAVE');txt(12,'fmt ');out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true)
  out.setUint32(24,rate,true);out.setUint32(28,rate*2,true);out.setUint16(32,2,true);out.setUint16(34,16,true);txt(36,'data');out.setUint32(40,pcm.length*2,true)
  for(let i=0;i<pcm.length;i++)out.setInt16(44+i*2,Math.max(-1,Math.min(1,pcm[i]))*0x7fff,true)
  return new Blob([out.buffer],{type:'audio/wav'})
}
// Wellenform wie am Mac: Pegel des Mikrofons, damit man sieht, dass und wann aufgenommen wird.
function wave(){
  const rec=chat.rec;if(!rec||!chat.recording)return
  const now=performance.now()
  if(rec.an&&now-(rec.tick||0)>70){
    rec.tick=now;const buf=new Uint8Array(rec.an.fftSize);rec.an.getByteTimeDomainData(buf)
    let sum=0;for(const x of buf){const d=(x-128)/128;sum+=d*d}
    rec.levels.push(Math.min(1,Math.sqrt(sum/buf.length)*5));if(rec.levels.length>30)rec.levels.shift()
    const bars=$('chat').querySelectorAll('.wave i'),n=bars.length
    bars.forEach((b,i)=>{const l=rec.levels[rec.levels.length-n+i]??0;b.style.height=Math.max(3,Math.round(l*26))+'px'})
    const sec=Math.floor((Date.now()-rec.started)/1000);$('chat').querySelector('.rec-label').textContent=`Aufnahme läuft · ${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`
  }
  chat.raf=requestAnimationFrame(wave)
}
/** Aufnahme beenden: sofort im Bild, die Daten folgen. iOS meldet das Ende nicht immer, daher ein Rückfall nach 2,5 Sekunden. */
function finishRecording(discard){
  const rec=chat.rec;if(!rec||rec.stopping)return
  rec.stopping=true;rec.discard=discard;chat.recording=false;clearTimeout(chat.limit);cancelAnimationFrame(chat.raf)
  try{if(rec.r.state!=='inactive'){rec.r.requestData?.();rec.r.stop()}}catch{}
  rec.fallback=setTimeout(()=>void transcribe(rec),2500)
  if(!discard)chat.dictating=true
  drawChat()
}
function stopListening(discard=true){finishRecording(discard)}
async function transcribe(rec){
  if(!rec||rec.done)return
  rec.done=true;clearTimeout(rec.fallback);if(chat.rec===rec)chat.rec=null
  rec.stream.getTracks().forEach(t=>t.stop())
  if(rec.discard||!rec.parts.length){rec.ctx?.close?.();chat.dictating=false;if(!rec.discard)chat.error='Die Aufnahme war leer. Versuch es noch einmal.';return drawChat()}
  chat.dictating=true;chat.error='';drawChat()
  try{
    const res=await fetch('/dictation',{method:'POST',signal:AbortSignal.timeout(100_000),headers:{'content-type':'audio/wav','x-lifepilot-write':data.write},body:await toWav(new Blob(rec.parts,{type:rec.r.mimeType||'audio/mp4'}),rec.ctx)})
    const answer=await res.json().catch(()=>({}))
    if(!res.ok)throw Object.assign(new Error(answer.error||'Die Aufnahme konnte nicht umgewandelt werden.'),{status:res.status})
    const box=$('chat').querySelector('textarea'),said=String(answer.text||'').trim()
    chat.dictating=false
    if(!said){chat.error='Es wurde nichts erkannt. Sprich etwas näher am iPhone.';return drawChat()}
    box.value=(box.value.trim()?box.value.trim()+' ':'')+said
    if(localStorage.getItem('autosend')==='on'){const text=box.value;box.value='';drawChat();return void chatSend(text)}
  }catch(e){chat.error=e.status?e.message:'Der Mac ist gerade nicht erreichbar.'}
  finally{rec.ctx?.close?.()}
  chat.dictating=false;drawChat()
}
async function record(){
  if(chat.recording)return finishRecording(false)
  if(chat.rec||chat.dictating)return
  // Das Audio-Objekt entsteht direkt beim Tippen, sonst bleibt es unter iOS stumm.
  const Ctx=window.AudioContext||window.webkitAudioContext
  let ctx=null;try{ctx=new Ctx();void ctx.resume?.()}catch{ctx=null}
  let stream
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}
  catch{ctx?.close?.();chat.error='Kein Zugriff aufs Mikrofon. Erlaube es unter iPhone-Einstellungen → Safari → Mikrofon (oder in der App beim Nachfragen).';return drawChat()}
  const type=['audio/mp4','audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported?.(t))
  const r=type?new MediaRecorder(stream,{mimeType:type}):new MediaRecorder(stream)
  const rec={r,stream,ctx,parts:[],levels:[],started:Date.now()}
  r.ondataavailable=e=>{if(e.data?.size)rec.parts.push(e.data)}
  r.onstop=()=>void transcribe(rec)
  if(ctx)try{const an=ctx.createAnalyser();an.fftSize=512;ctx.createMediaStreamSource(stream).connect(an);rec.an=an}catch{}
  chat.rec=rec;chat.recording=true;chat.error=''
  r.start(1000);drawChat();wave()
  chat.limit=setTimeout(()=>finishRecording(false),90_000)
}
// Anhang wie am Mac: Datei oder Bild (Text wird am Mac lokal gelesen) oder Vorratsfoto/Kassenbon (lokale Erkennung am Mac).
document.addEventListener('change',async e=>{
  const kind=e.target.dataset?.chatfile;if(!kind)return
  const file=e.target.files?.[0];e.target.value='';if(!file)return
  if(/\.(txt|md)$/i.test(file.name)){
    if(file.size>8000){chat.error='Textdateien dürfen höchstens 8 KB groß sein.';return drawChat()}
    chat.note={name:file.name.slice(-110),text:await file.text()};return drawChat()
  }
  if(file.size>15*1024*1024){chat.error='Die Datei ist zu groß.';return drawChat()}
  const pdf=/\.pdf$/i.test(file.name)||file.type==='application/pdf'
  if(pdf&&file.size>5*1024*1024){chat.error='PDFs dürfen höchstens 5 MB groß sein.';return drawChat()}
  chat.reading=true;chat.error='';drawChat()
  try{
    const body=pdf?file:await shrink(file)
    const res=await fetch('/attachment',{method:'POST',signal:AbortSignal.timeout(60_000),headers:{'content-type':'application/octet-stream','x-lifepilot-write':data.write,'x-lifepilot-kind':kind},body})
    const answer=await res.json().catch(()=>({}))
    if(!res.ok)throw Object.assign(new Error(answer.error||'Der Anhang konnte nicht gelesen werden.'),{status:res.status})
    const base=(file.name||'Foto').replace(/\.[^.]*$/,'').slice(0,90)||'Foto'
    chat.note={name:kind==='photo'?'Vorrat-'+base+'.txt':pdf?base+'.pdf':base+'.jpg',text:answer.text}
    const box=$('chat').querySelector('textarea')
    if(kind==='photo'&&!box.value.trim())box.value='Prüfe die aus meinem Vorratsfoto erkannten Artikel und schlage die Aktualisierung vor.'
  }catch(err){chat.error=err.status?err.message:'Der Mac ist gerade nicht erreichbar.'}
  chat.reading=false;drawChat()
})
function chatClick(b){
  const a=b.dataset.chat
  if(a==='close')return closeChat()
  if(a==='new'){chat.current='';chat.view=null;chat.overlap=null;chat.note=null;chat.info='';localStorage.removeItem('chat');return drawChat()}
  if(a==='retry'){chat.error='';drawChat();return refreshChat()}
  if(a==='say')return chatSend(b.dataset.text)
  if(a==='open'){const page=chatPage(chat.view?.open);if(page){closeChat();return isTab(page)?tabTo(page):go(page)}return}
  if(a==='part-say')return partSay(b.dataset)
  if(a==='part-yes'||a==='part-no'){const p=chat.view?.parts?.find(x=>x.id===b.dataset.run);if(p?.approval)return decideParts([p],a==='part-yes'?'approve':'deny');return}
  if(a==='parts-all')return decideParts(chat.view.parts.filter(p=>p.approval?.kind==='adopt'&&!p.questions.length),'approve')
  if(a==='approve')return chatDecide('approve')
  if(a==='google')return chatDecide('approve',true)
  if(a==='deny'){chat.overlap=null;return chatDecide('deny')}
  if(a==='overlap')return chatDecide('approve',chat.overlap?.google,chat.overlap?.token)
  if(a==='mic')return record()
  if(a==='rec-cancel')return finishRecording(true)
  if(a==='range'){const f=$('chat').querySelector('[data-range=from]').value,t=$('chat').querySelector('[data-range=to]').value;if(!f||!t||t<f){chat.error='Wähle Anfang und Ende.';return drawChat()}return chatSend(fmt(f)+' bis '+fmt(t))}
  if(a==='trip-yes'||a==='trip-no')return tripDecide(b.dataset.offer,a==='trip-yes')
  if(a==='trip-pick'&&chat.view){chat.trip=null;chat.tripLoading=chat.view.id+':'+chat.view.turn;drawChat();return loadTrip(chat.view,b.dataset.trip)}
  if(a==='file'||a==='photo')return $('chat').querySelector(`[data-chatfile=${a==='file'?'doc':'photo'}]`).click()
  if(a==='unattach'){chat.note=null;return drawChat()}
  if(a==='inbox'&&chat.view&&!chat.busy){chat.busy=true;drawChat();return chatApi({op:'inbox',run:chat.view.id},150_000).then(x=>{chat.view=x.run;chat.info=x.note||'';chat.error='';void update(true)},e=>{chat.error=e.status?e.message:'offline'}).finally(()=>{chat.busy=false;drawChat()})}
  if(a==='again'){const text=lastSaid(chat.view);chat.current='';chat.view=null;localStorage.removeItem('chat');return chatSend(text)}
  if(a==='cancel'&&chat.view)return chatApi({op:'cancel',run:chat.view.id}).then(x=>{chat.view=x.run;drawChat()},()=>{})
}
document.addEventListener('submit',e=>{if(e.target.dataset?.form!=='chat')return;e.preventDefault();e.stopImmediatePropagation();const box=e.target.querySelector('textarea'),text=box.value;box.value='';void chatSend(text)},true)
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&e.target.matches?.('#chat textarea')){e.preventDefault();e.target.form.requestSubmit()}})

const started=Date.now()
function reveal(){setTimeout(()=>{$('splash').classList.add('gone');setTimeout(()=>$('splash').hidden=true,350)},Math.max(0,900-(Date.now()-started)))}
// Mitteilung angetippt: passenden Bereich öffnen.
function openFrom(open){if(!data||!open)return;if(open==='chat'){if(can('pilot'))openChat();return}
  const page={reminders:'reminders',tasks:'tasks',orders:'orders',inbox:'inbox',calendar:'cal'}[open];if(page&&(page==='cal'||data[pageArea[page]]))go(page)}
async function boot(){
  applyTheme();dark.addEventListener('change',applyTheme)
  if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('message',e=>openFrom(e.data?.open))}
  await pair()
  key=await get('key')||null;ops=await get('ops')||[];await loadShots();void navigator.storage?.persist?.().catch(()=>{});etag=await get('etag')||'';picTag=await get('picTag')||''
  state.seg.tasks=Number(localStorage.getItem('area'))||0
  const home=localStorage.getItem('home');if(home==='cal'||home==='tasks')state.page=home
  const bytes=await get('bundle')
  if(key&&bytes)try{const stored=await unseal(bytes);if(usable(stored))data=stored}catch{say('Der gespeicherte Stand ist nicht lesbar.')}
  const picBytes=await get('pictures');if(key&&picBytes)try{pics=(await unseal(picBytes)).pictures||{}}catch{pics={}}
  render()
  if(data){reveal();await update(true)}else{await update(true);reveal()}
  const asked=new URLSearchParams(location.search);if(asked.has('chat')||asked.has('open')){history.replaceState(null,'','/');openFrom(asked.has('chat')?'chat':asked.get('open'))}
}
addEventListener('hashchange',()=>location.reload())
// Beim Zurückkommen sendet die App wartende Änderungen und holt still den neuesten Stand.
// Neue App-Version am Mac: beim Zurückkehren selbst neu laden (Home-Bildschirm-Apps laufen sonst mit der alten Fassung weiter).
async function checkVersion(){try{const t=await (await fetch('/sw.js',{cache:'no-store',signal:AbortSignal.timeout(8_000)})).text(),v=/lifepilot-mobile-v(\d+)/.exec(t)?.[1];if(v&&v!==APP_VERSION.replace(/^.*App\s*/,'')&&!chat.recording&&!chat.busy&&!ops.length)location.reload()}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(codeKey){lockAgain();render()}}else{void update(true);if(chat.open)void refreshChat();void checkVersion()}})
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='code'||e.target.id==='pin'))e.target.nextElementSibling?.click()})
boot().catch(()=>{reveal();say('Die App konnte nicht starten.')})
