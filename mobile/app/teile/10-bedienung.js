/** Öffnet eine Seite und merkt sich, woher man kam. */
function go(target){
  const [page,id='']=target.split(/:(.*)/)
  state.stack.push({page:state.page,id:state.id,scroll:$('view').scrollTop})
  state.page=page;state.id=''
  if(page==='search'){state.id='';say('');render(true);return $('q')?.focus()}
  if(page==='tasks'&&id)state.seg.tasks=Object.keys(areaNames).indexOf(id)
  else state.id=id
  say('');render(true);slide(28)
}
/** Neue Seite kommt von rechts, die vorige von links. */
const slide=x=>move($('view'),[{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],320)
function back(quiet){
  if(chat.open)return closeChat()
  if(state.sheet){state.sheet=null;return sheet()}
  const last=state.stack.pop()
  if(last){state.page=last.page;state.id=last.id;if(!quiet)say('');render(last.scroll||true);return void slide(-28)}
  if(!isTab(state.page)){state.page=state.page==='settings'?'start':'more';state.id='';say('');render(true)}
}

document.addEventListener('click',async e=>{
  if(e.target.id==='sheet')return closeSheet()
  // Auch Kalenderzellen und Terminleisten im Monat sind antippbar.
  const b=e.target.closest('button,[role=button],.mcell');if(!b||b.disabled)return;const d=b.dataset
  // Abhaken: der Haken steht sofort und federt kurz, erst dann geht die Zeile.
  if(!calm.matches&&b.matches('button.check:not(.on),button.rcheck')){b.disabled=true;b.classList.add('on');b.innerHTML=icon('check',15);move(b,[{scale:1},{scale:1.2},{scale:1}],220);await new Promise(ok=>setTimeout(ok,180));b.disabled=false}
  if(b.closest('form')&&b.type!=='button')return
  if(b.closest('.ask-box'))return
  if(d.act==='update')return update(false)
  if(d.act==='push')return enablePush().catch(()=>say('Mitteilungen konnten nicht eingeschaltet werden.'))
  if(d.act==='push-test')return fetch('/push-test',{method:'POST',signal:AbortSignal.timeout(15_000),headers:{'content-type':'application/json','x-lifepilot-write':data.write},body:'{}'}).then(r=>say(r.ok?'Testmitteilung gesendet. Sie kommt in wenigen Sekunden.':'Der Mac konnte keine Mitteilung senden.',true),()=>say('Mac nicht erreichbar.',true))
  if(d.act==='widget-script')return fetch('/lifepilot-widget.js',{cache:'no-store'}).then(r=>r.ok?r.text():Promise.reject()).then(t=>navigator.clipboard.writeText(t)).then(()=>say('Skript kopiert. Jetzt in Scriptable einfügen.',true),()=>say('Kopieren ging nicht. Ist der Mac erreichbar?'))
  if(d.act==='widget-url'){if(!data?.widget)return;return navigator.clipboard.writeText(data.widget).then(()=>say('Adresse kopiert. Jetzt das Skript in Scriptable einmal starten.',true),()=>say('Kopieren ging nicht.'))}
  if(d.act==='repair'){state.sheet='pair:';return sheet()}
  if(d.act==='unlock'){const pin=$('pin').value;if(!pin)return;say('Wird geprüft …');if(await unlock(pin)){say('');return render(true)}say('Der Code stimmt nicht.');return}
  if(d.act==='lock'){lockAgain();say('Wieder gesperrt.',true);return render()}
  if(d.act==='pair'){if(!await adopt($('code').value)){say('Das ist kein gültiger Schlüssel.');return}say('');render(true);return update(false)}
  if(b.id==='gear'){if(chat.open)closeChat();if(state.page!=='settings')go('settings');return}
  if(b.id==='pilot')return chat.open?closeChat():openChat()
  if(b.id==='add'){prefill='';if(b.dataset.to.startsWith('appt:'))apptDraft={values:{},place:null,other:null};state.sheet=b.dataset.to;return sheet()}
  if(d.act==='undo')return undo()
  if(d.act==='appt-again'){say('');state.sheet='appt:';return sheet()}
  if(b.closest('#status'))return
  if(b.closest('#chat'))return chatClick(b)
  if(b.id==='back')return back()
  if(d.tab){
    const root=state.stack[0]?.page??state.page,current=isTab(root)?root:'more'
    state.sheet=null;say('')
    // Erneut auf den aktiven Tab: zurück an seinen Anfang, dann nach oben.
    if(d.tab===current){if(state.stack.length){state.stack=[];state.page=d.tab;state.id='';return render(true)}return $('view').scrollTo({top:0,behavior:'smooth'})}
    // Jeder Tab behält seinen Verlauf, wie in iOS-Apps.
    state.tabs[current]={page:state.page,id:state.id,stack:state.stack,scroll:$('view').scrollTop}
    const saved=state.tabs[d.tab]
    Object.assign(state,saved?{page:saved.page,id:saved.id,stack:saved.stack}:{page:d.tab,id:'',stack:[]})
    return render(saved?.scroll||true)
  }
  if(d.go)return go(d.go)
  if(d.need){look_.required=look_.required.includes(d.need)?look_.required.filter(x=>x!==d.need):[...look_.required.filter(x=>wardrobeView().find(i=>i.id===x)?.slot!==wardrobeView().find(i=>i.id===d.need)?.slot),d.need]
    const rows=[...document.querySelectorAll('.studio .strip:not(.quick)')].map(x=>x.scrollLeft);render();document.querySelectorAll('.studio .strip:not(.quick)').forEach((x,n)=>{x.scrollLeft=rows[n]||0});return}
  if(d.occasion){look_.occasion=look_.occasion===d.occasion?'':d.occasion;return render()}
  if(d.deck!==undefined){deckAt=Number(d.deck);const left=document.querySelector('.deck')?.scrollLeft||0;render();const strip=document.querySelector('.deck');if(strip)strip.scrollLeft=left;return}
  if(d.sk!==undefined){state.sightKind=d.sk;const left=b.parentElement.scrollLeft;render();const strip=document.querySelector('#view .strip.quick');if(strip)strip.scrollLeft=left;return}
  if(d.tip!==undefined){state.tipTopic=d.tip;render();return}
  if(d.closet!==undefined){state.closet=d.closet;const left=b.parentElement.scrollLeft;render();const strip=document.querySelector('#view .strip.quick');if(strip)strip.scrollLeft=left;return}
  if(d.wardTrip){state.wardTrip=d.wardTrip;return render()}
  if(d.tripLook)return makeLooks(d.tripLook)
  if(d.act==='day-look'){const l=dayLook();if(!l)return;deck=[{...l}];deckAt=0;deckTrip='';studioLooks[l.proposal]=l.look;state.seg.wardrobe=0;if(state.page!=='wardrobe')go('wardrobe');else render();return $('deck')?.scrollIntoView({behavior:'smooth',block:'start'})}
  if(d.swap){const x=deck[deckAt];if(!x)return;if(offline){swapHere(x,d.swap);return render()}const got=await studio({op:'swap',proposal:x.proposal,item:d.swap},'Teil wird getauscht …');if(got?.looks?.[0]){deck[deckAt]=got.looks[0];studioLooks[got.looks[0].proposal]=got.looks[0].look}else if(offline)swapHere(x,d.swap);return render()}
  if(d.vote){const x=deck[deckAt];if(!x)return;const vote=x.vote===Number(d.vote)?0:Number(d.vote);x.vote=vote;await queue({type:'look.vote',pieces:x.look.pieces,vote})
    if(vote===-1&&deck.length>1){deck.splice(deckAt,1);deckAt=Math.min(deckAt,deck.length-1)}
    render();return say(vote===1?'Gemerkt. Solche Teile kommen öfter dran.':vote===-1?'Gemerkt. Diese Kombination kommt nicht wieder.':'Bewertung entfernt.',true)}
  if(d.picture){const g=garmentShot;if(!g?.painted)return;const x=d.picture==='own'?g.own:g.painted;g.draft={...g.draft,...garmentValues()};g.token=x.token;g.picture=x.picture;return sheet()}
  if(d.act==='paint-shot'||d.act==='paint-item'){
    const i=d.act==='paint-item'?wardrobeView().find(x=>x.id===state.id):null,g=garmentShot,back_=state.sheet;if(i?!i.photo:!g?.token)return
    const typed=i?null:{...g.draft,...garmentValues()};if(!await paintQuestion(1))return
    painting=i?picture(i.picture):g.picture;state.sheet='painting:';sheet()
    const hit=await paint(i?{item:i.id}:{token:g.token,part:(typed.name||'').slice(0,160)})
    // Inzwischen etwas anderes geöffnet: das Bild wartet nicht im Weg.
    if(state.sheet!=='painting:')return
    if(i){if(!hit){state.sheet=null;return sheet()}garmentShot={token:hit.token,picture:hit.picture,saved:picture(i.picture)||true,draft:{}};state.sheet='garmentpic:'+i.id;return sheet()}
    garmentShot={...g,draft:typed,...(hit&&{own:{token:g.token,picture:g.picture},painted:hit,token:hit.token,picture:hit.picture})};state.sheet=back_;return sheet()}
  if(d.pieceOn!==undefined){const p=pieces_[d.pieceOn];p.on=!p.on;return showPieces()}
  if(d.pieceShow!==undefined){pieces_[d.pieceShow].show=d.show;return showPieces()}
  if(d.piecePaint!==undefined){keepNames();return paintPieces([pieces_[d.piecePaint]])}
  if(d.act==='paint-all'){keepNames();return paintPieces(pieces_.filter(p=>p.on&&!p.painted))}
  if(d.act==='look-more')return makeLooks(deckTrip)
  if(d.act==='studio'||d.act==='look-with'){if(d.act==='look-with'){look_.required=[state.id];look_.event='';look_.occasion='';state.seg.wardrobe=0;go('wardrobe');return makeLooks('')}state.seg.wardrobe=0;return render(true)}
  if(d.act==='garment-plain'){const f=b.form,name=f?.elements.name?.value||'',brand=f?.elements.brand?.value||'';garmentShot={draft:{name,brand}};state.sheet='garment:';return sheet()}
  if(d.hit!==undefined){const h=found?.list[Number(d.hit)];if(!h)return;garmentShot={token:h.token,picture:h.picture,web:true,draft:{...h.draft,name:h.draft.name||h.name,brand:h.brand||h.draft.brand}};state.sheet='garment:';return sheet()}
  if(d.act==='sale-copy'){const x=outfitsView().sales.find(y=>y.id===state.id);return navigator.clipboard.writeText([x.title,x.text,'Preis: '+(x.asking?euro(x.asking):euros(x.start))].join('\n\n')).then(()=>say('Inseratstext kopiert.',true),()=>say('Kopieren ging nicht.'))}
  if(d.sheet!==undefined){if(d.sheet.startsWith('find:'))found=null;if(d.sheet.startsWith('garment:')){garmentShot=null;shotOpen=''}prefill=d.prefill||'';if(d.sheet.startsWith('appt:'))apptDraft={values:{},place:null,other:null};state.sheet=d.sheet;return sheet()}
  if(d.act==='close'){state.sheet=null;return render()}
  if(d.pref){if(d.pref==='theme'&&d.value==='auto')localStorage.removeItem('theme');else localStorage.setItem(d.pref,d.value);if(d.pref==='area')state.seg.tasks=Number(d.value);applyTheme()}
  else if(d.seg!==undefined){state.seg[d.segName]=Number(d.seg);if(d.segName==='tasks')localStorage.setItem('area',d.seg);state.seg[d.segName]=Number(d.seg)}
  // Im Monat bleibt die Ansicht stehen und zeigt den Tag darunter; in der Woche öffnet ein Tag die Tagesansicht.
  else if(d.day){state.day=d.day;if(at()!==2)state.seg[segKey()]=0}
  else if(d.move!==undefined)state.day=Number(d.move)?shift(state.day||data.today,Number(d.move)):data.today
  else if(d.mmove!==undefined){const base=state.day||data.today,[y,m]=base.split('-').map(Number),next=new Date(Date.UTC(y,m-1+Number(d.mmove),1)).toISOString().slice(0,10);state.day=next}
  else if(d.flag)await toggleTick(d.flag)
  else if(d.step!==undefined){const p=projectsView().find(x=>x.id===state.id),st=p?.steps.find(x=>x.id===d.step);if(st)await queue({type:'project.step',project:p.id,rev:p.rev,step:st.id,done:!st.done})}
  else if(d.action&&d.order!==undefined){const o=data.orders.find(x=>x.id===state.id);if(!o)return
    await queueUndo({return:'Zum Zurückschicken vorgemerkt.',returned:'Als abgegeben eingetragen.',received:'Als angekommen eingetragen.'}[d.action]||'Behalten.',{type:'order.decide',order:o.id,action:d.action,...(d.order&&{item:d.order})})}
  else if(d.jobDrop){const j=jobsView().find(x=>x.id===d.jobDrop);if(j)await queueUndo('Bewerbung gelöscht.',{type:'job.remove',id:j.id,rev:j.rev})}
  else if(d.check!==undefined){const item=shop().list.find(i=>i.id===d.check);if(item)await queue({type:'shop.check',id:item.id,checked:!item.checked})}
  else if(d.recipe){const [part,index]=d.recipe.split(':'),r=shop().recipes.find(i=>i.id===state.id),entry=r?.[part][Number(index)];if(entry)await queue({type:'recipe.check',id:r.id,part,index:Number(index),checked:!(part==='steps'?entry.done:entry.have)})}
  else if(d.servings){await queue({type:'recipe.servings',id:state.id,servings:Number(d.servings)});render();return update(true)}
  else if(d.act==='missing'){const r=shop().recipes.find(i=>i.id===state.id);await queue(...r.ingredients.filter(i=>!i.have).map(i=>({type:'shop.add',id:fresh(),name:i.name,quantity:i.quantity})));say('Auf die Einkaufsliste gesetzt.',true)}
  else if(d.act==='garment-sort'){await queueUndo('Aussortiert. Es liegt unten im Schrank.',{type:'wardrobe.sort',id:state.id});return back(true)}
  else if(d.act==='photo-back'){await queueUndo('Dein echtes Foto kommt zurück.',{type:'wardrobe.original',id:state.id})}
  else if(d.act==='garment-back'){await queue({type:'wardrobe.restore',id:state.id});say('Wieder im Schrank.',true)}
  else if(d.act==='look-save'){const x=deck[deckAt];if(!x)return;x.saved=true;await queue({type:'look.save',proposal:x.proposal,pieces:x.look.pieces,occasion:x.look.occasion||'',style:x.look.style||''});say('Look gespeichert.',true)}
  else if(d.act==='look-drop'){await queueUndo('Look gelöscht.',{type:'look.remove',id:state.id});return back(true)}
  else if(d.scentAdd){const h=found?.list.find(x=>x.token===d.scentAdd);if(!h)return;scentHits[h.token]=h;found.list=found.list.filter(x=>x!==h);await queue({type:'scent.add',token:h.token});say('Zur Sammlung hinzugefügt.',true)}
  else if(d.act==='scent-drop'){await queueUndo('Duft entfernt.',{type:'scent.remove',id:state.id});return back(true)}
  else if(d.sell||d.act==='sale-start'){const id=d.sell||state.id;state.sheet=null;await queue({type:'sale.start',id});say('Steht jetzt zum Verkauf.',true);if(d.act){state.stack.pop();state.page='wardrobe';state.id='';state.seg.wardrobe=5}return go('sale:'+id)}
  else if(d.act==='sale-sold'){await queueUndo('Als verkauft eingetragen.',{type:'sale.sold',id:state.id})}
  else if(d.act==='sale-stop'){await queueUndo('Wieder im Schrank.',{type:'sale.stop',id:state.id});return back(true)}
  else if(d.pack){const trips=data.travel.filter(t=>!t.end||t.end>=data.today),t=trips.find(x=>x.id===state.wardTrip)||trips[0];await queue({type:'trip.pack',trip:t.id,item:d.pack,on:!packedOf(t).includes(d.pack)})}
  else if(d.act==='drop-recipe'){await queueUndo('Rezept gelöscht.',{type:'recipe.remove',id:state.id});return back(true)}
  else if(d.act==='checkout'){const ids=shop().list.filter(i=>i.checked).map(i=>i.id);if(!ids.length)return;await queueUndo(`${plural(ids.length,'Artikel ist','Artikel sind')} jetzt im Vorrat.`,{type:'shop.checkout',ids})}
  else if(d.act==='drop'){const [kind,id]=state.sheet.split(/:(.*)/);state.sheet=null;await queueUndo('Entfernt.',{type:kind==='stock'?'stock.remove':'shop.remove',id})}
  else if(d.act==='restock'){const item=shop().stock.find(i=>i.id===state.sheet.split(/:(.*)/)[1]);await queue({type:'shop.add',id:fresh(),name:item.name,quantity:''});state.sheet=null;say('Auf die Einkaufsliste gesetzt.',true)}
  else if(d.act==='task-drop'){const id=state.sheet.split(/:(.*)/)[1],t=tasksView().find(x=>x.id===id);if(!t)return;state.sheet=null;await queueUndo('Aufgabe entfernt.',{type:'task.remove',ref:id,rev:String(id).startsWith('new-')?0:t.rev})}
  else if(d.act==='money-drop'){const [id,month]=state.sheet.split(/:(.*)/)[1].split('|'),e=data.money.months.flatMap(x=>x.entries).find(x=>x.id===id&&x.month===month);if(!e)return;state.sheet=null;await queueUndo(`„${e.title}“ gelöscht.`,{type:'money.remove',id,rev:e.rev,month})}
  else if(d.act==='act-drop'){const [tripId,ref]=state.sheet.split(/:(.*)/)[1].split('|'),t=data.travel.find(x=>x.id===tripId);state.sheet=null;await queueUndo('Tagespunkt entfernt.',{type:'trip.remove',trip:tripId,rev:t.rev,items:[ref]})}
  else if(d.blockDrop!==undefined){const p=planningView(),b=p.blocks[Number(d.blockDrop)];if(!b)return;await queueUndo(`„${b.title}“ entfernt.`,{type:'planning.set',rev:data.profile.planning.rev,blocksWas:data.profile.planning.blocks,blocks:p.blocks.filter((_,i)=>i!==Number(d.blockDrop))})}
  else if(d.remDone){const r=remindersView().find(x=>x.id===d.remDone);if(!r)return;await queueUndo(r.repeat==='none'?'Erledigt.':'Erledigt. Nächstes Mal: '+fmt(nextDue(r.due,r.repeat)),{type:'reminder.done',id:r.id,done:true})}
  else if(d.act==='rem-done'||d.act==='rem-drop'){const id=state.sheet.split(/:(.*)/)[1],r=remindersView().find(x=>x.id===id);if(!r)return
    state.sheet=null;await queueUndo(d.act==='rem-drop'?'Erinnerung gelöscht.':'Erledigt.',d.act==='rem-drop'?{type:'reminder.remove',id}:{type:'reminder.done',id,done:true})}
  else if(d.placeHit!==undefined&&placeFor==='new'){const h=placeHits[Number(d.placeHit)];if(!h)return;if(placeTarget==='other')apptDraft.other=h;else apptDraft.place=h;placeHits=[];placeFor='';say('');return sheet()}
  else if(d.apptFind){const q=document.querySelector(`[data-appt-search="${d.apptFind}"]`)?.value?.trim();if(!q)return;return findPlace('new',q,d.apptFind)}
  else if(d.apptClear){apptDraft[d.apptClear]=null;return sheet()}
  else if(d.placeHit!==undefined){const h=placeHits[Number(d.placeHit)],ref=placeFor;if(!h||!ref)return
    await queue(placeTarget==='origin'?{type:'place.set',ref,origin:'other',originPlace:h}:{type:'place.set',ref,place:h});placeHits=[];placeFor='';placeOther='';say('Ort gespeichert. Die Wegzeit rechnet der Mac.',true)}
  else if(d.placeTake){const e=calView().find(x=>x.id===d.placeTake);if(e?.calendarPlace)return findPlace(e.id,e.calendarPlace,'place')}
  else if(d.placeClear){await queueUndo('Ort entfernt.',{type:'place.set',ref:d.placeClear,place:null})}
  else if(d.act==='ev-done'||d.act==='ev-drop'){const id=state.sheet.split(/:(.*)/)[1],e=evBy(id);if(!e)return
    state.sheet=null;await queueUndo(d.act==='ev-done'?'Termin abgeschlossen.':'Termin entfernt.',{type:'event.edit',ref:e.id,rev:e.rev,status:d.act==='ev-done'?'done':'archived'})}
  else if(d.act==='ev-chat'){const id=state.sheet.split(/:(.*)/)[1],e=evBy(id);state.sheet=null;sheet()
    if(e){openChat();const box=document.querySelector('#chat textarea');if(box){box.value=`Termin „${e.title}“ am ${fmt(e.day)}${e.start?' um '+e.start:''}: `;box.focus()}}return}
  else if(d.act==='chat'){openChat();return}
  else if(d.act==='wipe'){if(!await ask('Daten vom iPhone löschen?','Löschen',ops.length?`${plural(ops.length,'Änderung ist','Änderungen sind')} noch nicht am Mac und ${ops.length===1?'geht':'gehen'} verloren.`:'Der Stand am Mac bleibt. Danach musst du neu koppeln.'))return;await clear();data=key=null;ops=[];pics={};etag=picTag='';state.page='start';state.stack=[];say('Gelöscht.')}
  render()})
/** Prüft Tag und Uhrzeit, bevor etwas an den Mac geht. */
function timeProblem(date,start,end){
  if(!date)return'Wähle einen Tag.'
  if(Boolean(start)!==Boolean(end))return'Gib Beginn und Ende an.'
  if(start&&end<=start)return end<'06:00'&&start>'17:00'?'Über Mitternacht geht noch nicht. Leg zwei Termine an oder setz das Ende auf 23:59.':'Das Ende liegt vor dem Beginn.'
  if(date<today()||date===today()&&start&&start<=clockNow())return'Dieser Zeitpunkt ist schon vorbei.'
  return''
}
// Ende wandert mit dem Beginn mit, die Dauer bleibt gleich.
document.addEventListener('focusin',e=>{const f=e.target.form;if(e.target.name==='start'&&e.target.type==='time'&&f?.elements.end)f.dataset.from=e.target.value})
document.addEventListener('change',e=>{const f=e.target.form;if(e.target.name!=='start'||e.target.type!=='time'||!f?.elements.end||!/^(?:appt|ev-edit)$/.test(f.dataset.form))return
  const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3)),was=f.dataset.from||'',end=f.elements.end,length=was&&end.value>was?mins(end.value)-mins(was):60;if(!e.target.value)return
  const next=Math.min(23*60+59,mins(e.target.value)+length);end.value=String(Math.floor(next/60)).padStart(2,'0')+':'+String(next%60).padStart(2,'0');f.dataset.from=e.target.value},true)
document.addEventListener('input',e=>{if(e.target.id==='q'){state.query=e.target.value;$('hits').innerHTML=searchList()}})
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[role=button]')){e.preventDefault();e.target.click()}
  if(e.key==='Escape'&&state.sheet)closeSheet()
  // Tab bleibt im offenen Blatt.
  if(e.key==='Tab'&&state.sheet&&!document.querySelector('.ask-box')){const all=[...$('sheet').querySelectorAll('button,input,select,textarea,a[href],summary')].filter(x=>!x.disabled&&x.offsetParent);const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}})
document.addEventListener('submit',async e=>{
  e.preventDefault()
  const form=e.target,f=Object.fromEntries(new FormData(form)),kind=form.dataset.form,id=form.dataset.id,text=v=>String(v??'').trim()
  // Abgeschickte Formulare werden nach dem Neuzeichnen nicht wieder gefüllt; bei einem Fehler bleiben die Eingaben stehen.
  form.dataset.sent='1'
  const bad=message=>{delete form.dataset.sent;const box=form.querySelector('#sheet-error');if(box){box.textContent=message;box.hidden=false;box.scrollIntoView({block:'nearest'})}else say(message)}
  const cents=()=>{const n=centsOf(f.amount);return n>0&&n<=(kind==='receipt'?1_000_000:10_000_000)?n:0},noAmount=()=>bad(centsOf(f.amount)>0?`Höchstens ${kind==='receipt'?'10.000':'100.000'} €. Prüfe das Komma.`:'Gib einen Betrag ein, zum Beispiel 12,50.')
  if(f.amount!==undefined&&f.unit!==undefined&&text(f.amount)&&!/^(?:\d+(?:[.,]\d+)?|½|¼|¾)$/.test(text(f.amount)))return bad('Die Menge ist eine Zahl, zum Beispiel 2 oder 0,5.')
  if(kind==='shop'||kind==='stock'){const name=text(f.name);if(!name)return bad('Welcher Artikel?')
    const there=(kind==='shop'?shop().list:shop().stock).find(i=>lower(i.name)===lower(name)),had=there&&splitQty(there.quantity),n=v=>Number(String(v).replace(',','.'))
    if(there&&kind==='shop'){
      // Schon auf der Liste: gleiche Einheit wird addiert statt still ersetzt.
      const sum=text(f.amount)&&had.amount&&had.unit===f.unit&&n(had.amount)>0&&n(f.amount)>0?String(Math.round((n(had.amount)+n(f.amount))*1000)/1000).replace('.',',')+' '+f.unit:qtyOf(f)
      if(sum&&sum!==there.quantity)await queue({type:'shop.edit',id:there.id,quantity:sum,was:there.quantity??''})
      say(`${there.name} steht schon auf der Liste${sum?`, jetzt ${sum}`:''}.`,true)
    }else{await queue({type:kind+'.add',id:fresh(),name,quantity:qtyOf(f)});if(state.sheet)say('Auf der Einkaufsliste.',true)}
    if(!state.sheet){render();return document.querySelector(`#view form[data-form=${kind}] [name=name]`)?.focus()}}
  // Bei Mengen schickt das iPhone mit, was es zuletzt gesehen hat; hat der Mac sie inzwischen selbst geändert, entscheidest du dort.
  if(kind==='list-edit')await queue({type:'shop.edit',id,quantity:qtyOf(f),...(text(f.name)&&{name:text(f.name)}),...(f.category&&{category:f.category}),was:shop().list.find(i=>i.id===id)?.quantity??''})
  if(kind==='stock-edit')await queue({type:'stock.edit',id,quantity:qtyOf(f),status:f.status,location:f.location,...(text(f.name)&&{name:text(f.name)}),...(f.category&&{category:f.category}),...(text(f.expiry)&&{expiry:text(f.expiry)}),was:shop().stock.find(i=>i.id===id)?.quantity??''})
  if(kind==='profile'){const fd=new FormData(form),now=profileView(),list=name=>[...fd.getAll(name).map(String),...splitList(fd.get(name+'__own'))].filter((x,i,a)=>a.findIndex(y=>y.toLowerCase()===x.toLowerCase())===i).join(', ')
    const next={name:text(f.name),location:text(f.location),birthday:text(f.birthday),height:text(f.height),study:text(f.study),occupation:f.occupation||'',jobTitle:text(f.jobTitle),interests:list('interests'),rhythm:f.rhythm||'',diet:f.diet||'',household:text(f.household),allergies:list('allergies'),transport:list('transport'),languages:list('languages'),glasses:f.glasses||'',contacts:f.contacts||'',travelCitizenship:f.travelCitizenship||'',preferences:text(f.preferences)}
    const was=data.profile.fields,changed=Object.fromEntries(Object.entries(next).filter(([k,v])=>v!==(now[k]??'')).map(([k,v])=>[k,{value:v,was:was[k]??''}]))
    if(Object.keys(changed).length){await queue({type:'profile.set',fields:changed});say(offline?'Gespeichert. Geht an den Mac, sobald er erreichbar ist.':'Profil gespeichert.',true)}else say('Keine Änderung.',true);return render()}
  if(kind==='routine'){const r=planningView().routine||{},next={morning:text(f.morning),evening:text(f.evening),ready:Math.max(0,Math.min(240,Number(f.ready)||0)),notify:f.notify==='on'}
    const changed=Object.fromEntries(Object.entries(next).filter(([k,v])=>v!==r[k]));if(Object.keys(changed).length){await queue({type:'planning.set',routine:changed,was:Object.fromEntries(Object.keys(changed).map(k=>[k,data.profile.planning.routine[k]]))});say('Gespeichert.',true)};return render()}
  if(kind==='block-new'){const days=new FormData(form).getAll('days').map(Number);if(!text(f.title)||!days.length||!f.start||!f.end||f.end<=f.start)return bad('Name, mindestens ein Tag und eine gültige Zeit fehlen.')
    const p=planningView();await queue({type:'planning.set',rev:data.profile.planning.rev,blocksWas:data.profile.planning.blocks,blocks:[...p.blocks,{title:text(f.title),days,start:f.start,end:f.end,category:f.category,travel:f.travel==='on'}]});say('Feste Zeit hinzugefügt.',true);return render()}
  if(kind==='quiet'){await queue({type:'notify.set',quiet:{on:f.on==='on',from:f.from,to:f.to}});say('Ruhezeit gespeichert.',true);return render()}
  if(kind==='rem'){if(!text(f.title))return
    const values={title:text(f.title),due_date:text(f.due)||today(),time:text(f.time)||null,repeat:f.repeat||'none',alert1:f.alert1?Number(f.alert1):null,alert2:f.alert2?Number(f.alert2):null,deadline:f.deadline==='on',note:text(f.note),...(f.kind&&{kind:f.kind})}
    if(id){const r=remindersView().find(x=>x.id===id);if(!r)return;const now={title:r.title,due_date:r.due,time:r.time||null,repeat:r.repeat,alert1:r.alert1??null,alert2:r.alert2??null,deadline:Boolean(r.deadline),note:r.note||'',kind:r.kind}
      const changed=Object.fromEntries(Object.entries(values).filter(([k,v])=>v!==now[k]));if(Object.keys(changed).length)await queue({type:'reminder.edit',id,rev:r.rev,...changed});say('Gespeichert.',true)}
    else{const{due_date,...rest}=values;await queue({type:'reminder.add',id:fresh(),...rest,due:due_date});say('Erinnerung angelegt.',true)}}
  if(kind==='appt'){if(!text(f.title))return
    const alert=v=>v===''||v===undefined?null:Number(v)
    if(apptDraft.place&&f.origin==='other'&&!apptDraft.other)return bad('Suche den Ort, von dem du losgehst.')
    const wrong=timeProblem(f.date,f.allDay==='on'?'':f.start,f.allDay==='on'?'':f.end);if(wrong)return bad(wrong)
    if(f.repeat&&f.repeat!=='none'&&(!f.until||f.until<f.date||(Date.parse(f.until)-Date.parse(f.date))/864e5>366))return bad('Wähle, bis wann sich der Termin wiederholt, höchstens ein Jahr.')
    await queue({type:'event.create',id:fresh(),title:text(f.title),date:text(f.date),allDay:f.allDay==='on',start:text(f.start),end:text(f.end),repeat:f.repeat||'none',until:text(f.until),alert1:alert(f.alert1),alert2:alert(f.alert2),category:f.category||undefined,note:text(f.note),
      ...(apptDraft.place&&{place:apptDraft.place,origin:f.origin||'home',mode:f.mode||'transit',...(f.origin==='other'&&{originPlace:apptDraft.other})})})
    apptDraft={values:{},place:null,other:null};state.day=text(f.date);say(offline?'Termin vorgemerkt. Er geht an den Mac, sobald er erreichbar ist.':`Termin am ${fmt(f.date)} eingetragen.`,true)}
  if(kind==='place-search'){if(!text(f.q))return;return findPlace(id,text(f.q),form.dataset.target||'place')}
  if(kind==='place-route'){const e=calView().find(x=>x.id===id),p=e&&placeOf(e);if(!p)return
    if(f.origin==='other'&&!p.other){placeOther=id;placeFor=id;placeTarget='origin';placeHits=[];say('Suche jetzt den Ort, von dem du losgehst.');return sheet()}
    await queue({type:'place.set',ref:id,origin:f.origin,mode:f.mode});say('Weg gespeichert.',true);return sheet()}
  if(kind==='ev-edit'){const e=evBy(id);if(!e||!text(f.title))return
    const moved=f.date!==e.day||(f.start||'')!==(e.start||'')||(f.end||'')!==(e.end||''),wrong=moved&&timeProblem(f.date,f.start,f.end);if(wrong)return bad(wrong)
    const title=text(f.title)!==e.title&&text(f.title)
    if(moved||title){await queue({type:'event.edit',ref:e.id,rev:e.rev,...(title&&{title}),...(moved&&{from:{day:e.day,start:e.start},date:f.date,start:f.start||'',end:f.end||''})});if(moved&&state.page==='cal')state.day=f.date;say(moved?`Verschoben auf ${fmt(f.date)}${f.start?', '+f.start:''}.`:'Gespeichert.',true)}}
  if(kind==='trip-new'){if(!text(f.destination)||!text(f.departure))return bad('Ziel und Startort fehlen.')
    if(f.end<f.start)return bad('Die Rückreise liegt vor der Hinreise.');if((Date.parse(f.end)-Date.parse(f.start))/864e5>30)return bad('Höchstens 31 Tage am Stück.');if(f.transport==='flight'&&f.luggage==='open')return bad('Wähle beim Flug dein Gepäck.')
    await queue({type:'trip.create',id:fresh(),destination:text(f.destination),departure:text(f.departure),start:f.start,end:f.end,people:Number(f.people)||1,transport:f.transport,luggage:f.luggage});say('Reise angelegt.',true)}
  if(kind==='project-new'){const steps=text(f.steps).split('\n').map(text).filter(Boolean);if(!text(f.title))return bad('Das Projekt braucht einen Namen.');if(steps.length>20)return bad('Höchstens 20 Schritte auf einmal.')
    await queue({type:'project.create',id:fresh(),title:text(f.title),area:f.area,date:text(f.date),steps:steps.map(x=>x.slice(0,120))});state.seg.projects=['uni','arbeit','privat'].indexOf(f.area);say('Projekt angelegt.',true)}
  if(kind==='task-new'){if(!text(f.title))return
    const p=f.project?data.projects?.find(x=>x.id===f.project):null
    if(p)await queue({type:'project.add',project:p.id,rev:p.rev,title:text(f.title),date:text(f.due)})
    else await queue({type:'task.add',id:fresh(),title:text(f.title),area:f.area||'uni',due:text(f.due),priority:f.priority||'medium',detail:text(f.detail)})
    state.sheet=null;sheet();say(p?'Als Schritt in „'+p.title+'“ angelegt.':'Aufgabe angelegt.',true);return render()}
  if(kind==='task-edit'){const t=tasksView().find(x=>x.id===id);if(!t||!text(f.title))return;await queue({type:'task.edit',ref:id,rev:t.rev,title:text(f.title),due:text(f.due),area:f.area,...(f.priority&&{priority:f.priority})});say('Gespeichert.',true)}
  if(kind==='order-deadline'){const o=data.orders?.find(x=>x.id===state.id);if(!o||!text(f.day))return;await queue({type:'order.decide',order:o.id,action:'deadline',value:text(f.day)});say('Rückgabefrist gespeichert.',true);return render()}
  if(kind==='event'){if(!text(f.title)||!text(f.day))return;await queue({type:'event.add',title:text(f.title),day:text(f.day),start:text(f.start),end:text(f.end)});say('Gesendet: Pilot schlägt den Termin am Mac vor.',true)}
  if(kind==='spend'){if(!cents())return noAmount();await queue({type:'money.add',title:text(f.title)||'Ausgabe',cents:cents(),category:f.category,date:text(f.date)});say(`${euro(cents())} gespeichert.`,true)}
  if(kind==='sight'){const [tripId,n]=id.split('|'),t=data.travel.find(x=>x.id===tripId),s=t.sights[Number(n)];await queue({type:'trip.add',trip:tripId,rev:t.rev,date:f.date,period:f.period,text:s.name,place:s.name+', '+t.destination.split(',')[0],icon:s.icon});say('Im Reiseplan.',true)}
  if(kind==='act-move'){const [tripId,ref]=id.split('|'),t=data.travel.find(x=>x.id===tripId);await queue({type:'trip.move',trip:tripId,rev:t.rev,items:[ref],date:f.date,period:f.period})}
  if(kind==='dtitle'){const [tripId,date]=id.split('|'),t=data.travel.find(x=>x.id===tripId);if(!text(f.title))return;await queue({type:'trip.title',trip:tripId,rev:t.rev,date,title:text(f.title)})}
  if(kind==='garment'){const [category,garmentType='']=String(f.kind).split(/\|(.*)/),next={name:text(f.name),category,garmentType,color:text(f.color),brand:text(f.brand),size:text(f.size)};if(!next.name||!category)return
    if(id){const i=wardrobeView().find(x=>x.id===id);if(!i)return;const now={name:i.title,category:i.category,garmentType:i.type,color:i.color,brand:i.brand,size:i.size},changed=Object.keys(next).filter(k=>next[k]!==(now[k]||''))
      if(changed.length)await queue({type:'wardrobe.edit',id,...Object.fromEntries(changed.map(k=>[k,next[k]])),was:Object.fromEntries(changed.map(k=>[k,now[k]||'']))})}
    else{const shot=garmentShot;garmentShot=null;if(shot?.token)shots[shot.token]=shot.picture;await queue({type:'wardrobe.add',id:fresh(),...next,...(shot?.token&&{token:shot.token})});await dropShot(shotOpen)}
    say(offline?'Gespeichert. Geht an den Mac, sobald er erreichbar ist.':id?'Gespeichert.':'Abgelegt.',true)}
  if(kind==='studio')return makeLooks('')
  if(kind==='scent-find'){const query=text(f.query);if(query.length<3)return say('Gib den Duftnamen ein.',true);document.activeElement?.blur();found={kind:'scents',query,list:[]};const got=await studio({op:'scents',query},'Düfte werden gesucht …');if(got){found.list=got.found||[];if(!found.list.length)say('Dazu gibt es keinen sicheren Treffer. Ergänze die Marke.')}return render()}
  if(kind==='find'){const link=id==='link',name=text(f.name),brand=text(f.brand);document.activeElement?.blur();found={kind:'garments',name,brand,list:[]}
    const got=await studio(link?{op:'link',address:text(f.address)}:{op:'find',name,brand},link?'Das Produkt wird geladen …':'Bilder werden gesucht …')
    if(state.sheet!=='find:'+id)return
    if(!got){found.note=$('status').textContent;say('');return sheet()}
    found.list=got.found||[]
    if(link&&found.list[0]){const h=found.list[0];garmentShot={web:true,...(h.token&&{token:h.token,picture:h.picture}),draft:{...h.draft,name:h.name,brand:h.brand}};state.sheet='garment:'}
    else if(!found.list.length)found.note='Dazu kam kein sauberes Bild. Versuche es mit Marke oder mach ein Foto.'
    return sheet()}
  if(kind==='sale'){const asking=text(f.asking)?centsOf(f.asking):null,original=text(f.original)?Math.round(centsOf(f.original)/100):null,quantity=Number(f.quantity)||1
    if(asking!==null&&!(asking>0)||original!==null&&!(original>0)||quantity<1||quantity>20)return bad('Prüfe Preis und Anzahl.')
    await queue({type:'sale.save',id,condition:f.condition,flaws:text(f.flaws),original,priceClass:f.priceClass,quantity,asking,...(asking===null&&{estimate:true})});say('Gespeichert.',true)}
  if(kind==='scent'){const fd=new FormData(form),occasions=fd.getAll('occasions'),seasons=fd.getAll('seasons'),times=fd.getAll('times'),said=Object.fromEntries(['intensity','character','purpose','notes','pairing'].map(k=>[k,text(f[k])]));if(!occasions.length||!seasons.length||!times.length)return bad('Wähle mindestens einen Anlass, eine Jahreszeit und eine Tageszeit.');if(!said.character||!said.purpose)return bad('Fülle Charakter und „Ideal für“ aus.');await queue({type:'scent.tags',id,occasions,seasons,times,...said});say('Gespeichert.',true)}
  if(kind==='pieces'){keepNames();const list=pieces_.filter(p=>p.on);if(list.some(p=>!text(p.draft.name)))return bad('Gib jedem Teil einen Namen.')
    const made=list.map(p=>{const x=p.show==='painted'?p.painted:p;shots[x.token]=x.picture;return{type:'wardrobe.add',id:fresh(),name:text(p.draft.name),category:p.draft.category,garmentType:p.draft.garmentType||'',color:p.draft.color||'',brand:p.draft.brand||'',size:'',token:x.token}})
    await queue(...made);pieces_=[];state.closet='';say(plural(made.length,'Teil liegt','Teile liegen')+' im Schrank.',true)}
  if(kind==='garmentpic'&&garmentShot?.token){shots[garmentShot.token]=garmentShot.picture;await queue({type:'wardrobe.photo',id,token:garmentShot.token});await dropShot(shotOpen);garmentShot=null;say('Neues Foto gespeichert.',true)}
  if(kind==='receipt'&&receipt){if(!cents())return noAmount()
    const rows=new FormData(form).getAll('row').map(n=>receipt.rows[Number(n)]).filter(Boolean)
    await queue({type:'money.receipt',operation:receipt.operation,title:text(f.title)||'Einkauf',cents:cents(),date:text(f.date),rows});await dropShot(shotOpen);receipt=null;say(`Kassenbon über ${euro(cents())} gebucht.`,true)}
  if(kind==='pair'){if(!await adopt(f.code))return bad('Das ist kein gültiger Schlüssel.');state.sheet=null;state.page='start';state.stack=[];render(true);return update(false)}
  if(kind==='step-new'){if(!text(f.title))return bad('Wie heißt der Schritt?');const p=projectsView().find(x=>x.id===state.id);await queue({type:'project.add',project:p.id,rev:p.rev,title:text(f.title),date:text(f.date)});document.activeElement?.blur()}
  if(kind==='job-edit'){const j=jobsView().find(x=>x.id===id);if(!j)return;await queue({type:'job.edit',id,rev:j.rev,status:f.status,followUp:text(f.followUp)});say('Gespeichert.',true)}
  if(kind==='job-new'){if(!text(f.company)||!text(f.role))return;await queue({type:'job.add',id:fresh(),company:text(f.company),role:text(f.role),location:text(f.location),applied:text(f.applied)});state.seg.jobs=0;say('Bewerbung angelegt.',true)}
  if(kind==='grade'){const v=text(f.grade).replace('.',','),was=data.uni.semesters.flatMap(s=>s.courses).find(x=>x.id===id)?.grade??''
    if(v&&!/^(?:[1-3](?:,\d)?|4(?:,0)?|5(?:,0)?)$/.test(v))return bad('Gib eine Note von 1,0 bis 5,0 ein, zum Beispiel 1,7.')
    const next=v&&!v.includes(',')?v+',0':v
    await queue({type:'uni.grade',id,grade:next,was});say(offline?'Gespeichert. Geht an den Mac, sobald er erreichbar ist.':'Note gespeichert.',true)}
  if(kind==='money-edit'){const [mid,month]=id.split('|'),e=data.money.months.flatMap(x=>x.entries).find(x=>x.id===mid&&x.month===month)
    if(!e)return;if(!cents())return noAmount()
    await queue({type:'money.edit',id:mid,rev:e.rev,month,title:text(f.title),cents:cents(),category:f.category||'',date:text(f.date)});say('Gespeichert.',true)}
  if(kind==='ask'){if(!text(f.text))return;await queue({type:'pilot.ask',text:text(f.text)});form.reset();say('An Pilot gesendet.',true)}
  if(kind==='recipe'){
    const lines=v=>text(v).split('\n').map(text).filter(Boolean)
    const ingredients=lines(f.ingredients).map(line=>{const m=line.match(/^((?:\d+(?:[.,/]\d+)?|½|¼|¾)\s*(?:(?:g|kg|ml|l|EL|TL|Stk\.?|Stück|Prisen?|Dosen?|Bund|Zehen?|Packung(?:en)?|x)(?=\s))?)\s+(.+)$/i);return m?{name:m[2],quantity:m[1].trim()}:{name:line,quantity:''}})
    const steps=lines(f.steps)
    const problem=ingredients.length>30||steps.length>12?'Höchstens 30 Zutaten und 12 Schritte.':steps.some(s=>s.length>280)?'Ein Schritt darf höchstens 280 Zeichen lang sein.':ingredients.some(i=>i.name.length>90)?'Eine Zutat ist zu lang.':!ingredients.length||!steps.length||!text(f.title)?'Name, Zutaten und Schritte fehlen noch.':''
    if(problem)return bad(problem)
    await queue({type:id?'recipe.edit':'recipe.add',id:id||fresh(),title:text(f.title),servings:Number(f.servings)||2,ingredients,steps});say(id?'Gespeichert.':'Rezept gespeichert.',true)
  }
  state.sheet=null;render()})
