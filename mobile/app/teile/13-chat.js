// ——— Pilot-Chat: läuft über den Mac. Ohne Verbindung ist er nicht verfügbar; alles andere geht offline weiter. ———
const chat={open:false,current:localStorage.getItem('chat')||'',view:null,overlap:null,busy:false,error:'',timer:0,listening:false,recognition:null}
async function chatApi(body,wait=20_000){
  const res=await fetch('/chat',{method:'POST',signal:AbortSignal.timeout(wait),headers:{'content-type':'application/json','x-lifepilot-write':data.write},body:JSON.stringify(body)})
  if(!res.ok)throw Object.assign(new Error((await res.text()).slice(0,200)||'Fehler'),{status:res.status})
  offline=false;return res.json()
}
const chatOpen=run=>run&&!['failed','cancelled','denied'].includes(run.state)
async function refreshChat(){
  if(!chat.open)return
  try{
    if(chat.current){const {runs}=await chatApi({op:'view',runs:[chat.current]});chat.view=runs[0]||null;if(!chat.view){chat.current='';localStorage.removeItem('chat')}}
    else chat.view=null
    chat.error=''
  }catch(e){chat.error=e.status?e.message:'offline';if(!e.status)offline=true}
  drawChat()
  clearTimeout(chat.timer)
  if(chat.open)chat.timer=setTimeout(refreshChat,chat.view?.busy||chat.view?.state==='queued'?1500:6000)
}
function openChat(){const shut=$('chat').hidden;chat.open=true;$('chat').hidden=false;if(shut)move($('chat'),[{transform:'translateY(100%)'},{transform:'none'}],420);document.body.classList.add('chatting');drawChat();void refreshChat()}
function closeChat(){chat.open=false;clearTimeout(chat.timer);stopListening();$('chat').hidden=true;document.body.classList.remove('chatting')}
const bubble=m=>`<div class="msg ${m.who}">${m.lines.map(l=>`<p>${esc(l)}</p>`).join('')}</div>`
// Karte von LifePilot selbst, Teilaufträge einer Nachricht und Sprung in den passenden Bereich.
const chatPages={Start:'start',Kalender:'cal',Aufgaben:'tasks',News:'news',Posteingang:'inbox',Bestellungstracker:'orders','Vorrat & Einkauf':'shop','Finanzen & Abos':'money',Projekte:'projects',Bewerbungen:'jobs',Urlaubsplaner:'travel','Outfit-Assistent':'wardrobe',Unirechner:'uni',Einstellungen:'settings'}
function chatPage(open){const page=open?.tab==='Erinnerungen'?'reminders':chatPages[open?.page];return page&&(isTab(page)||page==='settings'||data?.[pageArea[page]])?page:''}
// „Titel · Zeit · Zusatz“ bekommt eine ruhige zweite Zeile, wie am Mac.
function cardLine(l){const cut=l.indexOf(' · ');return /^Bisher(?: eingetragen)?: /u.test(l)?`<small>${esc(l)}</small>`:cut<0||/^(?:\d|Neu: )/u.test(l)?esc(l):`${esc(l.slice(0,cut))}<small>${esc(l.slice(cut+3))}</small>`}
const chatLines=c=>`<div class="chat-card">${c.title?`<b>${esc(c.title)}</b>`:''}${c.lines.length?`<ul class="chat-list">${c.lines.map(l=>`<li>${cardLine(l)}</li>`).join('')}</ul>`:''}</div>`
const partState=p=>p.busy||p.state==='permission'?'Wird vorbereitet':p.questions.length&&p.state==='review'?'Braucht deine Antwort':p.approval?'Wartet auf dein OK':p.state==='accepted'?'Erledigt':p.state==='review'?'':'Nicht übernommen'
function partsCard(v){
  const open=v.parts.filter(p=>p.approval?.kind==='adopt'&&!p.questions.length)
  return `<div class="chat-card parts"><b>${open.length?`${open.length===1?'Eine Sache':open.length+' Dinge'} vorbereitet`:v.parts.some(p=>p.questions.length&&p.state==='review')?'Noch eine Frage offen':'Alles erledigt'}</b>${v.parts.map(p=>{
    const said=p.messages.filter(m=>m.who==='pilot').at(-1)?.lines||[],ask=p.questions.length&&p.state==='review'
    return `<details${ask||!p.approval&&p.state==='accepted'&&said.length&&!p.detail?' open':''}><summary><span><b>${esc(p.title)}</b><small>${esc(p.approval&&p.detail?p.detail:[p.detail,partState(p)].filter(Boolean).join(' · '))}</small></span></summary>
      ${said.length?`<ul class="chat-list">${said.map(l=>`<li>${esc(l.replace(/^• /u,''))}</li>`).join('')}</ul>`:''}${p.card?chatLines(p.card):''}${ask?p.questions.map(q=>`<p>${esc(q)}</p>`).join('')+`<div class="chips">${p.choices.map(c=>`<button data-chat="part-say" data-run="${p.id}" data-turn="${p.turn}" data-text="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:''}
      ${p.approval?`<div class="row2"><button class="secondary" data-chat="part-yes" data-run="${p.id}">${esc(p.approval.yes)}</button><button class="secondary" data-chat="part-no" data-run="${p.id}">Nein</button></div>`:''}</details>`}).join('')}
    ${open.length>1?`<button class="primary" data-chat="parts-all"${chat.busy?' disabled':''}>${chat.busy?'Wird übernommen …':'Alle übernehmen'}</button>`:''}</div>`
}
async function decideParts(parts,decision){
  if(chat.busy)return
  chat.busy=true;chat.error='';drawChat()
  const failed=[]
  for(const p of parts){try{const answer=await chatApi({op:'decide',run:p.id,approval:p.approval.id,decision});chat.view=answer.run;if(answer.overlap)failed.push(`${p.title}: Überschneidung mit ${answer.overlap.conflicts[0]?.title||'einem Termin'}. Bestätige das am Mac.`)}catch(e){failed.push(e.status?`${p.title}: ${e.message}`:'Der Mac ist gerade nicht erreichbar.')}}
  chat.busy=false;chat.info=failed.join(' ');if(decision==='approve')void update(true);drawChat();void refreshChat()
}
const lastSaid=v=>[...(v?.messages||[])].reverse().find(m=>m.who==='du')?.lines.join('\n')||''
/** Das Chatfenster wird einmal aufgebaut; danach ändern sich nur Verlauf und Knöpfe. So bleiben Text und Tastatur beim Aktualisieren erhalten. */
function chatFrame(){
  if($('chat').querySelector('.chat-log'))return
  $('chat').innerHTML=`<div class="chat-head"><button class="round" data-chat="close" aria-label="Chat schließen">${icon('close',18)}</button><b>Pilot</b><button class="link" data-chat="new" hidden>Neuer Chat</button></div>
    <div class="chat-log" id="chatlog"></div>
    <div class="chat-attach" hidden></div>
    <form class="chat-input" data-form="chat"><textarea name="text" rows="1" maxlength="4000" aria-label="Nachricht an Pilot"></textarea>
      <div class="rec" hidden><button type="button" class="round" data-chat="rec-cancel" aria-label="Aufnahme verwerfen">${icon('close',16)}</button><div class="rec-mid"><small class="rec-label">Aufnahme läuft</small><div class="wave">${'<i></i>'.repeat(30)}</div></div><button type="button" class="round send" data-chat="mic" aria-label="Aufnahme beenden">${icon('stop',16)}</button></div>
      <span class="chat-tools"></span>
      <input type="file" hidden data-chatfile="doc" accept=".txt,.md,.pdf,.png,.jpg,.jpeg,image/*"><input type="file" hidden data-chatfile="photo" accept="image/*" capture="environment"></form>`
  chat.body=''
}
function drawChat(){
  chatFrame()
  const v=chat.view,away=chat.error==='offline'
  const body=away?`<div class="chat-away">${icon('leaf',30)}<b>Mac nicht erreichbar</b><span>Der Pilot-Chat läuft über deinen Mac. Schalte Tailscale ein oder wecke den Mac. Alles andere in LifePilot funktioniert weiter und wird später abgeglichen.</span><button class="secondary" data-chat="retry">Erneut versuchen</button></div>`
    :!v?`<div class="chat-hello">${icon('leaf',30)}<b>Was soll Pilot erledigen?</b><div class="chips">${['Was steht heute an?','Setz Milch auf die Einkaufsliste','Welche Fristen kommen?','Plan mir morgen den Tag'].map(t=>`<button data-chat="say" data-text="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`
    :v.messages.map(bubble).join('')+(v.card?chatLines(v.card):'')+(v.parts?.length?partsCard(v):'')+(v.busy?`${v.note?`<div class="msg pilot">${esc(v.note)}</div>`:''}<div class="msg pilot typing"><i></i><i></i><i></i></div>`:'')
      +(v.questions.length?`<div class="msg pilot">${v.questions.map(q=>`<p>${esc(q)}</p>`).join('')}</div>`:'')
      +(v.choices.length?`<div class="chips">${v.choices.map(c=>`<button data-chat="say" data-text="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:'')
      +(v.range?`<div class="chat-card range"><div class="row2"><label>Von<input type="date" data-range="from"></label><label>Bis<input type="date" data-range="to"></label></div><button class="primary" data-chat="range">Zeitraum übernehmen</button></div>`:'')
      +(!v.approval&&v.open&&!v.open.now&&v.state!=='failed'?chatPage(v.open)?`<div class="chips"><button data-chat="open">${esc(v.open.label)}</button></div>`:`<p class="chat-note">${esc(v.open.label)} geht am Mac.</p>`:'')
      +(v.more?.length?`<div class="chips">${v.more.map(c=>`<button data-chat="say" data-text="${esc(c)}">${esc(c)}</button>`).join('')}</div>`:'')
      +(v.mac?`<p class="chat-note">${esc(v.mac)}</p>`:'')
      +(v.action==='inbox'?`<div class="chat-card"><b>E-Mails jetzt am Mac abrufen?</b><div class="row2"><button class="primary" data-chat="inbox"${chat.busy?' disabled':''}>${chat.busy?'Läuft …':'Durchlauf starten'}</button></div></div>`:'')
      +(v.action==='trip'?tripCard(v):'')
      +(chat.info?`<p class="chat-note">${esc(chat.info)}</p>`:'')
      +(chat.overlap?`<div class="chat-card warn"><b>Überschneidung</b>${chat.overlap.conflicts.map(c=>`<p>${esc(c.title)} · ${esc(c.at.replace('T',' '))}</p>`).join('')}${chat.overlap.incomplete?'<p>Der Google-Kalender war nicht vollständig lesbar.</p>':''}<div class="row2"><button class="primary" data-chat="overlap">Trotzdem eintragen</button><button class="secondary" data-chat="deny">Nicht eintragen</button></div></div>`
        :v.approval&&!v.parts?.length?`<div class="chat-card"><b>${esc(v.approval.question)}</b><div class="row2"><button class="primary" data-chat="approve">${esc(v.approval.yes)}</button>${v.approval.google?'<button class="secondary" data-chat="google">Auch in Google</button>':''}<button class="secondary" data-chat="deny">Nein</button></div></div>`:'')
      +(v.error?`<p class="chat-note bad">${esc(v.error)}</p>${lastSaid(v)?'<div class="chips"><button data-chat="again">Erneut senden</button></div>':''}`:'')
  const note=chat.error&&!away?`<p class="chat-note bad">${esc(chat.error)}</p>`:''
  const log=$('chatlog')
  if(body+note!==chat.body){const bottom=log.scrollHeight-log.scrollTop-log.clientHeight<80||!chat.body;log.innerHTML=body+note;chat.body=body+note;if(bottom)log.scrollTop=log.scrollHeight}
  $('chat').querySelector('[data-chat=new]').hidden=!v
  const box=$('chat').querySelector('textarea'),rec=$('chat').querySelector('.rec'),live=chat.recording||chat.dictating||chat.reading
  box.disabled=away;box.placeholder=away?'Offline':'Nachricht';box.hidden=live;rec.hidden=!live
  rec.classList.toggle('busy',!chat.recording)
  rec.querySelector('.rec-label').textContent=chat.recording?'Aufnahme läuft':chat.reading?'Anhang wird am Mac gelesen …':'Wird am Mac in Text umgewandelt …'
  rec.querySelectorAll('button').forEach(b=>b.disabled=!chat.recording)
  const attach=$('chat').querySelector('.chat-attach')
  attach.hidden=!chat.note;attach.innerHTML=chat.note?`${icon('clip',15)}<span>${esc(chat.note.name)}</span><button type="button" data-chat="unattach" aria-label="Anhang entfernen">${icon('close',14)}</button>`:''
  const off=away||chat.busy||live
  const tools=live?'':`<button type="button" class="round tool" data-chat="file" aria-label="Datei oder Bild anhängen"${off?' disabled':''}>${icon('clip',18)}</button><button type="button" class="round tool" data-chat="photo" aria-label="Vorratsfoto oder Kassenbon"${off?' disabled':''}>${icon('camera',18)}</button>`
    +(window.MediaRecorder&&navigator.mediaDevices?.getUserMedia?`<button type="button" class="round mic" data-chat="mic" aria-label="Sprachnachricht"${off?' disabled':''}>${icon('mic',18)}</button>`:'')
    +(v?.busy?`<button type="button" class="round send" data-chat="cancel" aria-label="Abbrechen">${icon('stop',16)}</button>`:`<button class="round send" aria-label="Senden"${off?' disabled':''}>${icon('send',18)}</button>`)
  const slot=$('chat').querySelector('.chat-tools');if(slot.dataset.html!==tools){slot.innerHTML=tools;slot.dataset.html=tools}
}
// Reiseänderung wie am Mac: Vorschlag am Mac holen, mit Ja/Nein bestätigen.
const dm=d=>d?d.slice(8,10)+'.'+d.slice(5,7)+'.':''
function tripCard(v){
  const key=v.id+':'+v.turn,t=chat.trip?.key===key?chat.trip:null
  if(!t){if(!chat.tripLoading){chat.tripLoading=key;void loadTrip(v)}return '<div class="chat-card"><b>Änderung wird vorbereitet …</b></div>'}
  const r=t.result
  if(r.message)return `<p class="chat-note">${esc(r.message)}</p>`
  if(r.choices)return `<div class="chat-card"><b>Welche Reise meinst du?</b><div class="chips">${r.choices.map(c=>`<button data-chat="trip-pick" data-trip="${esc(c.id)}">${esc(c.destination)} · ${dm(c.start)}</button>`).join('')}</div></div>`
  const o=r.offer,list=a=>`<ul class="chat-list">${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`
  const many=(o.activities||[o.activity]).length>1
  const what=o.action==='remove'?`${many?'Diese Tagespunkte':'Diesen Tagespunkt'} vom ${dm(o.from)} löschen?`+list(o.activities)
    :o.action==='edit'?`Am ${dm(o.from)} so ändern?`+(o.changes||[]).map(c=>`<p class="was">${esc(c.before)}</p><p class="neu">${esc(c.after)}</p>`).join('')
    :o.title?`Den Tag ${dm(o.to)} in „${esc(o.title)}“ umbenennen?`
    :`${many?'Diese Tagespunkte':'Diesen Tagespunkt'} vom ${dm(o.from)} auf den ${dm(o.to)}${o.period?' ('+esc(o.period)+')':''} legen?`+list(o.activities||[o.activity])
  return `<div class="chat-card trip">${o.note?`<p class="chat-note">${esc(o.note)}</p>`:''}<b>${what.split('<')[0]}</b>${what.slice(what.split('<')[0].length)}<div class="row2"><button class="primary" data-chat="trip-yes" data-offer="${esc(o.id)}"${chat.busy?' disabled':''}>Ja, ändern</button><button class="secondary" data-chat="trip-no" data-offer="${esc(o.id)}"${chat.busy?' disabled':''}>Nein</button></div></div>`
}
async function loadTrip(v,trip){
  const key=v.id+':'+v.turn
  try{const x=await chatApi({op:'trip',run:v.id,...(trip&&{trip})},120_000);chat.trip={key,result:x.trip}}
  catch(e){chat.trip={key,result:{message:e.status?e.message:'Der Mac ist gerade nicht erreichbar.'}}}
  chat.tripLoading='';drawChat()
}
async function tripDecide(offer,approved){
  const v=chat.view;if(!v||chat.busy)return
  chat.busy=true;drawChat()
  try{const x=await chatApi({op:'tripDecide',run:v.id,offer,approved},120_000);chat.trip={key:v.id+':'+v.turn,result:{message:x.trip.message}};if(approved)void update(true)}
  catch(e){chat.error=e.status?e.message:'offline'}
  chat.busy=false;drawChat()
}
async function chatSend(text){
  text=String(text||'').trim();if(!text||chat.busy)return
  chat.busy=true;chat.overlap=null;chat.info='';drawChat()
  try{
    const v=chat.view,follow=v&&chatOpen(v)&&!v.busy
    let answer
    // Ein Anhang beginnt wie am Mac einen neuen Auftrag.
    const note=chat.note
    if(note)answer=await chatApi({op:'send',text,note})
    else{try{answer=await chatApi(follow?{op:'send',text,run:v.id,turn:v.turn}:{op:'send',text})}
    catch(e){if(follow&&e.status===409)answer=await chatApi({op:'send',text,previous:v.id});else throw e}}
    chat.note=null
    chat.view=answer.run;chat.current=answer.run.id;localStorage.setItem('chat',chat.current);chat.error=''
    // Nur bei der frischen Antwort: Darstellung umstellen oder Bereich öffnen.
    if(answer.run.theme){localStorage.setItem('theme',answer.run.theme);applyTheme()}
    if(answer.run.open?.now){const page=chatPage(answer.run.open);if(page){chat.busy=false;closeChat();return page==='start'||isTab(page)?tabTo(page):go(page)}chat.info=answer.run.open.label+' geht am Mac.'}
  }catch(e){chat.error=e.status?e.message:'offline'}
  chat.busy=false;drawChat();clearTimeout(chat.timer);chat.timer=setTimeout(refreshChat,1200)
}
function tabTo(page){state.stack=[];state.page=page;state.id='';say('');render(true)}
async function partSay({run,turn,text}){
  if(chat.busy)return
  chat.busy=true;drawChat()
  try{const answer=await chatApi({op:'send',text,run,turn:Number(turn)});chat.view=answer.run;chat.error=''}catch(e){chat.error=e.status?e.message:'offline'}
  chat.busy=false;drawChat();clearTimeout(chat.timer);chat.timer=setTimeout(refreshChat,1200)
}
async function chatDecide(decision,google=false,token){
  const v=chat.view;if(!v?.approval||chat.busy)return
  chat.busy=true;drawChat()
  try{const answer=await chatApi({op:'decide',run:v.id,approval:v.approval.id,decision,google,...(token&&{overlapToken:token})});chat.view=answer.run;chat.overlap=answer.overlap?{...answer.overlap,google}:null;chat.error=''
    if(decision==='approve'&&!answer.overlap)void update(true)}
  catch(e){chat.error=e.status?e.message:'offline'}
  chat.busy=false;drawChat();void refreshChat()
}
