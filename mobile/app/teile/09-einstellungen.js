// Profil, Planung und Mitteilungen: Stand vom Mac plus wartende Änderungen (gehen raus, sobald der Mac erreichbar ist).
function profileView(){const fields={...(data.profile?.fields||{})};for(const o of ops)if(o.type==='profile.set')for(const[k,c]of Object.entries(o.fields||{}))fields[k]=c.value;return fields}
function planningView(){const p=structuredClone(data.profile?.planning||{routine:{},blocks:[]});for(const o of ops)if(o.type==='planning.set'){if(o.routine)Object.assign(p.routine,o.routine);if(o.blocks)p.blocks=o.blocks};return p}
function notifyView(){const n=structuredClone(data.notify||{kinds:{},quiet:{on:false,from:'22:00',to:'07:00'},catalog:[]});for(const o of ops)if(o.type==='notify.set'){if(o.kinds)Object.assign(n.kinds,o.kinds);if(o.quiet)n.quiet=o.quiet};return n}
const splitList=v=>String(v||'').split(',').map(x=>x.trim()).filter(Boolean)
const chipSet=(name,options,value,custom)=>{const chosen=splitList(value),extra=chosen.filter(x=>!options.includes(x))
  return`<div class="chipset">${[...options,...extra].map(o=>`<label class="chipbox"><input type="checkbox" name="${name}" value="${esc(o)}"${chosen.includes(o)?' checked':''}><span>${esc(o)}</span></label>`).join('')}</div>${custom?`<input name="${name}__own" placeholder="Eigenes hinzufügen (mit Komma trennen)" autocomplete="off">`:''}`}
const weekdayShort=['Mo','Di','Mi','Do','Fr','Sa','So'],blockCats={university:'Uni',work:'Arbeit',leisure:'Freizeit'}
function settings(){
  const pref=(name,fallback)=>localStorage.getItem(name)||fallback
  const seg_=(name,options,value)=>`<div class="seg">${options.map(([v,n])=>`<button data-pref="${name}" data-value="${v}" aria-pressed="${value===v}">${n}</button>`).join('')}</div>`
  const line=(title,small,end='')=>`<div class="row"><span class="t"><b>${title}</b>${small?`<small>${small}</small>`:''}</span>${end?`<span class="end">${end}</span>`:''}</div>`
  const action=(act,title,small,tone='')=>`<button class="row${tone?' '+tone:''}" data-act="${act}"><span class="t"><b>${title}</b>${small?`<small>${small}</small>`:''}</span><span class="next">${icon('chevron',16)}</span></button>`
  const toggle=(name,title,small)=>`<label class="row switchrow"><span class="t"><b>${title}</b>${small?`<small>${small}</small>`:''}</span><input type="checkbox" class="switch" data-toggle="${name}"${localStorage.getItem(name)==='on'?' checked':''}></label>`
  // Übersicht mit Kategorien; jede Kategorie öffnet eine eigene Seite (Zurück führt zur Übersicht).
  const page=state.id,parts={}
  const state_=loading?'Gleicht ab …':offline?'Nicht erreichbar':data?'Verbunden':'Noch kein Stand'
  const allowed='Notification' in window?Notification.permission:'unsupported',paired=Boolean(data?.push?.connected&&localStorage.getItem('push')==='on')
  const pushState=!data?.push?.key?'Am Mac aus':paired&&allowed==='granted'?'Ein':allowed==='denied'?'Blockiert':'Aus'
  if(key)parts.conn=['Verbindung zum Mac',`${state_}${data?' · '+stamp():''}`,()=>section('Mac',`<div class="card">${line('Mac',data?`Stand ${esc(stamp())}`:'',`<span class="state ${offline?'off':'on'}">${state_}</span>`)}${ops.length?line(plural(ops.length,'Änderung wartet','Änderungen warten'),'Gehen automatisch raus, sobald der Mac erreichbar ist.'):''}${data?.incomplete?.length?line('Unvollständig',esc(data.incomplete.join(', '))):''}${line('Adresse',esc(location.host))}</div>
      <button class="secondary" data-act="update"${loading?' disabled':''}>${loading?'Wird abgeglichen …':'Jetzt abgleichen'}</button><p class="note">LifePilot gleicht automatisch im Hintergrund ab, solange die App offen ist und Tailscale verbunden ist.</p>`)
    +section('Ohne Verbindung',card([row('Geht immer','Einkauf, Vorrat, Kalender, Aufgaben, Erinnerungen, Outfits, Finanzen, Reisen, Projekte, Bewerbungen und Bestellungen',''),row('Wird nachgeholt','Fotos von Kassenbons und Kleidung: aufgehoben, bis der Mac erreichbar ist',''),row('Braucht den Mac','Pilot-Chat, Diktat, Orts- und Produktsuche','')]))
    +(data?.areas?.length?section('Vom Mac freigegeben',`<div class="card pad"><p class="chips">${data.areas.map(a=>`<span class="pill">${esc(areaLabels[a]||a)}</span>`).join('')}</p><p class="small">Welche Bereiche aufs iPhone kommen und was du hier ändern darfst, wählst du am Mac unter Einstellungen → iPhone.</p></div>`):'')]
  if(data)parts.push=['Mitteilungen',pushState,()=>{
    const n=notifyView(),on=(k,d)=>typeof n.kinds[k]==='boolean'?n.kinds[k]:d
    const pairing=data.push?.key?`<div class="card">${line('Mitteilungen ans iPhone','Ende-zu-Ende verschlüsselt über Apples Push-Dienst.',`<span class="state ${pushState==='Ein'?'on':'off'}">${pushState}</span>`)}</div>
      ${allowed==='denied'?'<p class="note">Mitteilungen sind am iPhone blockiert. Erlauben unter iPhone-Einstellungen → Mitteilungen → LifePilot.</p>':''}
      <div class="row2"><button class="${paired?'secondary':'primary'}" data-act="push">${paired?'Neu koppeln':'Einschalten'}</button>${paired?'<button class="secondary" data-act="push-test">Testmitteilung</button>':''}</div>`
      :`<div class="card">${line('Am Mac ausgeschaltet','Einschalten am Mac unter Einstellungen → iPhone → Abgleich und Siri, dann hier koppeln.')}</div>`
    const kinds=(n.catalog||[]).map(g=>section(g.title,`<div class="card">${g.items.map(i=>`<label class="row switchrow"><span class="t"><b>${esc(i.label)}</b><small>${esc(i.detail)}</small></span><input type="checkbox" class="switch" data-notify-kind="${esc(i.key)}"${on(i.key,i.on)?' checked':''}></label>`).join('')}</div>`)).join('')
    const quiet=section('Ruhezeit',`<form data-form="quiet" class="card pad"><label class="tickline"><input type="checkbox" class="switch" name="on"${n.quiet.on?' checked':''}><span>Nachts nicht stören</span></label><div class="pair"><label>Von<input name="from" type="time" value="${esc(n.quiet.from)}" required></label><label>Bis<input name="to" type="time" value="${esc(n.quiet.to)}" required></label></div><p class="note">Bestellungen, Posteingang und Aufgaben warten bis zum Ende der Ruhezeit. Erinnerungen mit eigener Uhrzeit kommen trotzdem.</p><button class="secondary">Ruhezeit speichern</button></form>`)
    return section('Koppeln',pairing)+(data.notify?`<p class="note">Wähle, wofür eine Mitteilung kommt. Änderungen gehen an den Mac, sobald er erreichbar ist.</p>`+kinds+quiet:'')}]
  // Profil wie am Mac (alle Felder), fürs iPhone kompakt mit aufklappbaren Bereichen.
  if(data?.profile)parts.profile=['Profil',profileView().name||'Noch leer',()=>{
    const f=profileView(),o=data.profile.options||{},can_=can('profile')
    const opt=(name,list,value)=>`<select name="${name}">${list.map(([v,n])=>`<option value="${esc(v)}"${v===value?' selected':''}>${esc(n)}</option>`).join('')}</select>`
    const yn=[['','Keine Angabe'],['yes','Ja'],['no','Nein']]
    return `<form data-form="profile" class="profileform">
      ${section('Über mich',`<div class="card pad"><label>Anzeigename<input name="name" maxlength="90" value="${esc(f.name)}" autocomplete="nickname"></label><label>Wohnort<input name="location" maxlength="100" value="${esc(f.location)}" placeholder="Stadt"></label><div class="pair"><label>Geburtstag<input name="birthday" type="date" value="${esc(f.birthday)}"></label><label>Größe (cm)<input name="height" inputmode="numeric" maxlength="3" value="${esc(f.height)}"></label></div></div>`)}
      ${section('Studium & Beruf',`<div class="card pad"><label>Studium<input name="study" maxlength="160" value="${esc(f.study)}"></label><label>Beruf${opt('occupation',[['','Keine Angabe'],...(o.occupations||[]).map(x=>[x,x])],f.occupation)}</label><label>Stellenbezeichnung<input name="jobTitle" maxlength="120" value="${esc(f.jobTitle)}"></label></div>`)}
      ${section('Interessen',`<div class="card">${(o.interestGroups||[]).map(g=>{const n=g.items.filter(x=>splitList(f.interests).includes(x)).length;return`<details class="more inrow"><summary>${esc(g.title)}${n?` <em class="count">${n}</em>`:''}</summary>${chipSet('interests',g.items,f.interests.split(',').filter(x=>g.items.includes(x.trim())).join(','))}</details>`}).join('')}<details class="more inrow"><summary>Eigene Interessen</summary>${chipSet('interests',[],splitList(f.interests).filter(x=>!(o.interestGroups||[]).some(g=>g.items.includes(x))).join(','),true)}</details></div>`)}
      ${section('Alltag',`<div class="card pad"><div class="pair"><label>Tagesrhythmus${opt('rhythm',Object.entries(o.rhythms||{}),f.rhythm)}</label><label>Ernährung${opt('diet',Object.entries(o.diets||{}),f.diet)}</label></div><label>Personen im Haushalt<input name="household" inputmode="numeric" maxlength="2" value="${esc(f.household)}"></label>
        <details class="more"><summary>Allergien & Unverträglichkeiten</summary>${chipSet('allergies',o.allergies||[],f.allergies,true)}</details><details class="more"><summary>Unterwegs mit</summary>${chipSet('transport',o.transports||[],f.transport,true)}</details><details class="more"><summary>Sprachen</summary>${chipSet('languages',o.languages||[],f.languages,true)}</details></div>`)}
      ${section('Aussehen & Reisen',`<div class="card pad"><div class="pair"><label>Brille${opt('glasses',yn,f.glasses)}</label><label>Kontaktlinsen${opt('contacts',yn,f.contacts)}</label></div><label>Einreisehinweise${opt('travelCitizenship',[['','Aus dem Wohnort ableiten'],['eu','EU-Staatsangehörigkeit'],['other','Einreise individuell prüfen']],f.travelCitizenship)}</label></div>`)}
      ${section('Hinweise für Pilot',`<div class="card pad"><label>Was Pilot bei der Planung beachten soll<textarea name="preferences" rows="3" maxlength="600">${esc(f.preferences)}</textarea></label></div>`)}
      ${can_?'<button class="primary">Profil speichern</button>':'<p class="note">Profil und Planung sind am Mac nur zum Ansehen freigegeben.</p>'}
      <p class="note">Ohne Verbindung wird gespeichert, sobald der Mac wieder erreichbar ist. Ändert der Mac dasselbe Feld inzwischen anders, entscheidest du am Mac.</p></form>`}]
  if(data?.profile)parts.planning=['Planung & Briefing',(()=>{const r=planningView().routine||{};return`Morgens ${r.morning||'–'} · Abends ${r.evening||'–'}`})(),()=>{
    const p=planningView(),r=p.routine||{},can_=can('profile')
    const blocks=(p.blocks||[]).map((b,n)=>`<div class="row"><span class="t"><b>${esc(b.title)}</b><small>${b.days.map(d=>weekdayShort[d-1]).join(', ')} · ${esc(b.start)}–${esc(b.end)} · ${esc(blockCats[b.category]||'')}${b.travel?' · mit Weg':''}</small></span>${can_?`<button class="iconbtn" data-block-drop="${n}" aria-label="${esc(b.title)} entfernen">${icon('close',16)}</button>`:''}</div>`).join('')
    return section('Briefing',`<form data-form="routine" class="card pad"><div class="pair"><label>Morgenbriefing<input name="morning" type="time" value="${esc(r.morning||'07:30')}" required></label><label>Vorabend<input name="evening" type="time" value="${esc(r.evening||'20:00')}" required></label></div><label>Vom Aufstehen bis zum Losgehen (Minuten)<input name="ready" inputmode="numeric" maxlength="3" value="${esc(String(r.ready??45))}"></label><label class="tickline"><input type="checkbox" class="switch" name="notify"${r.notify!==false?' checked':''}><span>Auch als Mitteilung am Mac</span></label>${can_?'<button class="secondary">Speichern</button>':''}</form>`)
      +section('Wochenrhythmus',`<div class="card">${blocks||'<p class="empty">Noch keine festen Zeiten.</p>'}</div>${can_?`<details class="more card pad"><summary>${icon('plus',16)} Feste Zeit hinzufügen</summary><form data-form="block-new"><label>Name<input name="title" maxlength="60" required placeholder="Zum Beispiel Training"></label><fieldset><legend>Tage</legend><div class="chipset">${weekdayShort.map((d,i)=>`<label class="chipbox"><input type="checkbox" name="days" value="${i+1}"><span>${d}</span></label>`).join('')}</div></fieldset><div class="pair"><label>Von<input name="start" type="time" required></label><label>Bis<input name="end" type="time" required></label></div><label>Bereich<select name="category">${Object.entries(blockCats).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label><label class="tickline"><input type="checkbox" class="switch" name="travel"><span>Mit Weg (für die Losgehzeit)</span></label><button class="secondary">Hinzufügen</button></form></details>`:''}`)
      +`<p class="note">Orte (Zuhause, Arbeit, Hochschule) und Haltestellen stellst du am Mac ein; Adressen bleiben dort.${Object.values(p.places||{}).some(Boolean)?' Hinterlegt: '+Object.entries({home:'Zuhause',work:'Arbeit',university:'Hochschule',leisure:'Sport'}).filter(([k])=>p.places[k]).map(([,n])=>n).join(', ')+'.':' Noch ist keiner hinterlegt.'}</p>`}]
  const themeName={auto:'Automatisch',light:'Hell',dark:'Dunkel'}[pref('theme','auto')]
  parts.look=['Darstellung & Start',`${themeName} · ${pref('size','normal')==='large'?'große Schrift':'normale Schrift'}`,()=>section('Erscheinungsbild',`${seg_('theme',[['auto','Automatisch'],['light','Hell'],['dark','Dunkel']],pref('theme','auto'))}${seg_('size',[['normal','Normale Schrift'],['large','Große Schrift']],pref('size','normal'))}`)
    +(data?section('Beim Öffnen',`<p class="label">Erste Seite</p>${seg_('home',[['start','Start'],['cal','Kalender'],['tasks','Aufgaben']],pref('home','start'))}<p class="label">Aufgaben zuerst in</p>${seg_('area',[['0','Uni'],['1','Privat'],['2','Arbeit']],pref('area','0'))}`):'')]
  if(data&&can('pilot'))parts.chat=['Pilot-Chat',localStorage.getItem('autosend')==='on'?'Sprachnachricht direkt senden':'Sprachnachricht zuerst prüfen',()=>section('Sprachnachricht',`<div class="card">${toggle('autosend','Direkt senden','Nach der Aufnahme geht der erkannte Text ohne weiteres Antippen an Pilot.')}${line('Spracherkennung','Die Aufnahme wird am Mac mit Apples Spracherkennung lokal in Text umgewandelt und danach gelöscht.')}</div><p class="note">Ohne Verbindung zum Mac ist der Chat nicht verfügbar. Alles andere funktioniert weiter.</p>`)]
  if(key){
    const lockLine=data?.lock?.areas?.length?line('Code-Sperre',data.lock.areas.map(a=>areaLabels[a]).join(', '),`<span class="state ${codeKey?'off':'on'}">${codeKey?'Offen':'Gesperrt'}</span>`):line('Code-Sperre','Keine Bereiche gesperrt. Festlegen am Mac unter Einstellungen → iPhone.')
    parts.safe=['Sicherheit',data?.lock?.areas?.length?(codeKey?'Bereiche offen':'Bereiche gesperrt'):'Verschlüsselt auf dem iPhone',()=>section('Schutz',`<div class="card">${lockLine}${codeKey?action('lock','Wieder sperren','Gesperrte Bereiche sofort schließen'):''}</div><p class="note">Der Stand liegt verschlüsselt auf dem iPhone. Schutz bieten Face ID bzw. der Code deines iPhones.</p>`)
      +section('Gerät',`<div class="card">${action('repair','Neu koppeln','Mit einem neuen Schlüssel vom Mac verbinden')}${action('wipe','Daten vom iPhone löschen','Entfernt Stand, Schlüssel und wartende Änderungen','risky')}</div>`)]
  }
  // Widget für den Home-Bildschirm über die kostenlose App Scriptable; die Adresse mit Schlüssel landet dort im Schlüsselbund.
  if(data)parts.widget=['Widget',data.widget?'Bereit zum Einrichten':'Am Mac aus',()=>data.widget?section('Widget „Heute“',`<div class="card pad"><ol class="steps">
      <li>Lade die kostenlose App <b>Scriptable</b> aus dem App Store.</li>
      <li>Tippe hier auf <b>Skript kopieren</b>. In Scriptable oben rechts <b>+</b>, einfügen, oben den Namen <b>LifePilot</b> eingeben und auf <b>Fertig</b> tippen.</li>
      <li>Tippe hier auf <b>Widget-Adresse kopieren</b> und starte danach das Skript in Scriptable einmal. Es legt die Adresse sicher im Schlüsselbund ab und zeigt eine Vorschau.</li>
      <li>Home-Bildschirm lange drücken → <b>Bearbeiten</b> → <b>Widget hinzufügen</b> → <b>Scriptable</b>, Größe wählen (mittel oder groß empfohlen). Widget antippen → bei <b>Script</b> „LifePilot“ wählen.</li></ol></div>
      <div class="row2"><button class="primary" data-act="widget-script">Skript kopieren</button><button class="secondary" data-act="widget-url">Widget-Adresse kopieren</button></div>
      <p class="note">Das Widget zeigt Termine und Fristen von heute, den nächsten Weg und das Wetter, hell oder dunkel wie dein iPhone. Es kann nichts ändern und zeigt keine Orte. Die Adresse funktioniert nur über Tailscale; schaltest du das Widget am Mac aus oder koppelst neu, ist sie ungültig.</p>`)
      :section('Widget „Heute“',`<div class="card">${line('Am Mac ausgeschaltet','Einschalten am Mac unter Einstellungen → iPhone → Abgleich und Siri → „Widget für den Home-Bildschirm“.')}</div>`)]
  parts.about=['Über',APP_VERSION,()=>section('LifePilot',`<div class="card">${line('Version',APP_VERSION)}${key?line('Mac',esc(location.host)):''}</div>`)]
  if(page&&parts[page])return[parts[page][0],'',parts[page][2]()]
  const entry=id=>`<button class="row" data-go="settings:${id}"><span class="t"><b>${parts[id][0]}</b><small>${esc(parts[id][1])}</small></span><span class="next">${icon('chevron',16)}</span></button>`
  const group=(title,ids)=>{const have=ids.filter(id=>parts[id]);return have.length?section(title,`<div class="card">${have.map(entry).join('')}</div>`):''}
  return['Einstellungen','',group('Persönlich',['profile','planning'])+group('Mitteilungen',['push'])+group('App',['look','chat','widget'])+group('Verbindung',['conn'])+group('Schutz & Info',['safe','about'])]
}
const dark=matchMedia('(prefers-color-scheme: dark)')
function applyTheme(){const set=localStorage.getItem('theme');document.documentElement.dataset.theme=set==='light'||set==='dark'?set:dark.matches?'dark':'light';document.documentElement.dataset.size=localStorage.getItem('size')==='large'?'large':'normal'}
const tabs=[['start','home','Start'],['cal','calendar','Kalender'],['tasks','listtodo','Aufgaben'],['news','news','News'],['more','more','Mehr']]
const isTab=page=>tabs.some(t=>t[0]===page)
function welcome(){
  return['LifePilot','',key?'<div class="hero"><b>Gekoppelt</b><span>Hole jetzt den Stand vom Mac.</span></div><button class="primary" data-act="update">Aktualisieren</button>':'<div class="hero"><b>Noch nicht gekoppelt</b><span>Kopiere in LifePilot unter Einstellungen → iPhone den Schlüssel und füge ihn hier ein.</span></div><input class="key" id="code" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Schlüssel vom Mac" aria-label="Schlüssel vom Mac"><button class="primary" data-act="pair">Koppeln</button>']
}
let shown=''
/** Das Plus oben legt immer das an, was zur Seite passt. */
function addTarget(){
  const p=state.page;if(!data||isLocked(pageArea[p]))return['','']
  if(p==='start')return['calendar','reminders','tasks','shop','money'].some(can)?['addpick:','Neu anlegen']:['','']
  if(p==='cal')return can('calendar')||can('reminders')?['addpick:'+(state.day||data.today),'Neu: Termin oder Erinnerung']:['','']
  const list={tasks:['tasknew:'+Object.keys(areaNames)[at('tasks')],'Neue Aufgabe'],reminders:['remnew:'+(Object.keys(remKinds)[at('reminders')-1]||''),'Neue Erinnerung'],jobs:['job:','Neue Bewerbung'],travel:['tripnew:','Neue Reise'],projects:['projectnew:'+['uni','arbeit','privat'][at('projects')],'Neues Projekt'],money:at('money')<2?['spend:','Neue Ausgabe']:null,shop:at('shop')===2?['newrecipe:','Neues Rezept']:null}
  return list[p]&&can(pageArea[p])?list[p]:['','']
}
function render(top){
  const own=state.page==='settings'
  // Ein Anzeigefehler betrifft nur diese Seite; Tableiste und Daten bleiben nutzbar.
  let title='LifePilot',sub='',html=''
  try{[title,sub,html]=own?settings():!data?welcome():isLocked(pageArea[state.page])?locked(pageArea[state.page]):pages[state.page]()}
  catch{html='<div class="hero"><b>Diese Seite lässt sich gerade nicht anzeigen</b><span>Deine Daten sind weiter gespeichert.</span></div><button class="secondary" data-act="update">Erneut versuchen</button>'}
  const scroll=$('view').scrollTop,here=`${state.page}:${state.id}`,kept=shown===here?keepForms($('view')):[]
  $('title').textContent=title;$('sub').textContent=sub;$('view').innerHTML=html;backForms($('view'),kept)
  $('view').dataset.page=state.page
  document.querySelector('header').classList.toggle('long',title.length>16)
  $('back').hidden=!state.stack.length&&(isTab(state.page)||(!data&&!own));$('back').innerHTML=icon('back')
  $('gear').innerHTML=icon('gear',21);$('gear').hidden=own||(data&&!isTab(state.page))
  $('add').innerHTML=icon('plus',22);{const[to,label]=addTarget();$('add').hidden=!to;$('add').dataset.to=to;$('add').title=label;$('add').setAttribute('aria-label',label)}
  $('pilot').innerHTML=icon('leaf',20)+'<i class="dot"></i>';$('pilot').hidden=!can('pilot');$('pilot').classList.toggle('away',offline)
  $('nav').hidden=!data
  const root=state.stack[0]?.page??state.page,marked=isTab(root)?root:'more'
  // Tableiste mit Symbol und Beschriftung (HIG tab-bars.md › Best practices: Tab-Beschriftungen helfen bei der Navigation).
  const due=data?.tasks?tasksView().filter(x=>x.due&&x.due<=today()&&!taskDone(x.id)).length:0
  $('nav').innerHTML=tabs.map(t=>`<button data-tab="${t[0]}"${marked===t[0]?' aria-current="page"':''}><i>${icon(t[1],22)}${t[0]==='tasks'&&due?`<em class="count" aria-hidden="true">${due}</em>`:''}</i><span>${t[2]}</span>${t[0]==='tasks'&&due?`<span class="sr">, ${due} fällig</span>`:''}</button>`).join('')
  // Kürzeres Thema auf derselben Reiseseite: sichtbaren Bereich freihalten, damit nichts nach oben rutscht.
  if(!top&&shown===here&&state.page==='trip'){const view=$('view'),hold=document.createElement('div');hold.ariaHidden='true';view.append(hold)
    hold.style.height=Math.max(0,Math.ceil(scroll+view.clientHeight-(hold.getBoundingClientRect().top-view.getBoundingClientRect().top+view.scrollTop)))+'px'}
  $('view').scrollTop=top?(typeof top==='number'?top:0):shown===here?scroll:0
  shown=here
  sheet()
}
