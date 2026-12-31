// Gesten: vom linken Rand zurück, seitlich Reiter wechseln, Blatt nach unten schließen. Aktualisiert wird unsichtbar im Hintergrund.
// Ungesicherte Eingaben im Blatt: vor dem Wegwischen oder Danebentippen nachfragen (HIG sheets.md › Mobile).
const sheetDirty=()=>(state.sheet==='pieces:'&&pieces_.length>0)||(state.sheet==='painting:')||[...document.querySelectorAll('#sheet form input,#sheet form textarea,#sheet form select')].some(el=>el.type==='checkbox'||el.type==='radio'?el.checked!==el.defaultChecked:el.tagName==='SELECT'?[...el.options].some(o=>o.selected!==o.defaultSelected):el.value!==el.defaultValue)
const closeSheet=async()=>{const from=state.sheet;if(sheetDirty()&&!await ask(from==='pieces:'?'Erkannte Teile verwerfen?':from==='painting:'?'Produktbild abbrechen?':'Eingaben verwerfen?',from==='painting:'?'Schließen':'Verwerfen'))return;if(state.sheet!==from)return;if(from==='pieces:')pieces_=[];state.sheet=null;render()}
let swipe
const canBack=()=>state.stack.length>0||!isTab(state.page)
document.addEventListener('touchstart',e=>{
  const t=e.touches[0],inView=e.target.closest('#view'),inSheet=e.target.closest('.panel .head')
  swipe=e.touches.length>1?null:{x:t.clientX,y:t.clientY,lastX:t.clientX,lastY:t.clientY,at:e.timeStamp,vx:0,vy:0,edge:t.clientX<28,view:!!inView&&!e.target.closest('input,textarea,select,.seg,.strip,.chart'),sheet:!!inSheet,panel:e.target.closest('.panel')}
},{passive:true})
// Blatt und Seite folgen dem Finger; über den Anschlag hinaus geht es nur zäh weiter.
document.addEventListener('touchmove',e=>{
  const s=swipe;if(!s)return
  const t=e.touches[0],dt=Math.max(1,e.timeStamp-s.at);s.vx=(t.clientX-s.lastX)/dt;s.vy=(t.clientY-s.lastY)/dt;s.lastX=t.clientX;s.lastY=t.clientY;s.at=e.timeStamp
  if(calm.matches)return
  const dx=t.clientX-s.x,dy=t.clientY-s.y
  if(s.sheet&&s.panel)s.panel.style.transform=`translateY(${dy>0?dy:dy/8}px)`
  else if(s.edge&&!state.sheet&&!chat.open&&canBack()&&(s.pull||dx>10&&Math.abs(dy)<dx)){s.pull=true;$('view').style.transform=`translateX(${Math.max(0,dx)}px)`}
},{passive:true})
const settle=el=>{const from=el.style.transform;if(!from)return;el.style.transform='';move(el,[{transform:from},{transform:'none'}],340)}
document.addEventListener('touchcancel',()=>{if(swipe?.panel)settle(swipe.panel);settle($('view'));swipe=null},{passive:true})
document.addEventListener('touchend',e=>{
  if(!swipe)return
  const t=e.changedTouches[0],dx=t.clientX-swipe.x,dy=t.clientY-swipe.y,s=swipe,rest=e.timeStamp-s.at>90;swipe=null
  // Ein kurzer Schwung zählt wie der Weg, den er noch zurücklegen würde.
  if(s.sheet){const reach=dy+(rest?0:s.vy*160);if(dy>12&&reach>Math.min(160,(s.panel?.offsetHeight||400)*.35)&&Math.abs(dx)<Math.max(60,dy)){void closeSheet().then(()=>{if(s.panel?.isConnected&&s.panel.parentElement?.id==='sheet')settle(s.panel)})}else if(s.panel)settle(s.panel);return}
  if(state.sheet)return
  if(s.edge){const go_=dx>24&&dx+(rest?0:s.vx*160)>110&&Math.abs(dy)<Math.max(60,dx);if(go_){$('view').style.transform='';back()}else settle($('view'));return}
  if(!s.view||Math.abs(dx)<70||Math.abs(dy)>45)return
  const step=dx<0?1:-1
  // Im Kalender blättert Wischen Tage oder Wochen, sonst die Reiter oben.
  if(state.page==='cal'&&at()<2){state.day=shift(state.day||data.today,step*(at()===1?7:1));return render()}
  const tabs_=document.querySelector('#view .seg');if(!tabs_)return
  const all=[...tabs_.querySelectorAll('button[data-seg]')],now=all.findIndex(b=>b.getAttribute('aria-pressed')==='true'),next=all[now+step]
  if(next)next.click()
},{passive:true})

