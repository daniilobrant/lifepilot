// Handy-App: zeigt den zuletzt geladenen Stand. Kein Modell, kein Chat, keine Verbindung außer zum eigenen Ursprung.
// Zurück an den Mac gehen ausschließlich die dort erlaubten Änderungen: Einkauf, Vorrat, Rezepte, Aufgaben, Reisen, Ausgaben,
// Terminwünsche und Aufträge an Pilot. Termine und Aufträge bestätigst du am Mac.
const P={card:'M3 6h18v12H3zM3 10h18M7 15h4',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19',wand:'m3 18 2 2L19 6l-2-2ZM13 8l3 3M5 3v6M2 6h6m12 7v6m-3-3h6',chat:'M20 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 14-4Z',moon:'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z',chip:'M7 7h10v10H7zM10 3v4m4-4v4m-4 10v4m4-4v4M3 10h4m-4 4h4m10-4h4m-4 4h4',landmark:'M3 9l9-5 9 5zM5 9v8m5-8v8m4-8v8m5-8v8M3 20h18',shield:'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4',heart:'M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.500A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11ZM7 12h3l1.500-3 2 5 1-2H17',food:'M7 3v7a2.500 2.500 0 0 0 5 0V3M9.500 3v18M17 3c-2 1-3 4-3 7v3h3zm0 0v18',people:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500a6 6 0 0 1 3.500 5.500',alert:'M12 4 2.500 20h19zM12 10v5m0 2v.5',translate:'M3 5h10M8 3v2m3 0c-1 5-4 8-8 10m2-7c1 3 4 5 7 6m0 7 4.500-10L21 21m-7.500-3h6',phone:'M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z',drop:'M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12Z',ban:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM5.700 5.700l12.600 12.600',coin:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM15 9a4 4 0 1 0 0 6M7 11h5m-5 2.500h5',train:'M6 4h12a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1ZM5 11h14M8 21l2-4m6 4-2-4M9 14h.01M15 14h.01',car:'M4 16v-4l2-6h12l2 6v4zM4 12h16M4 16v3h3v-3m10 0v3h3v-3M7.500 14h.01m9 0h.01',walk:'M13 5a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3ZM8 21l3-6-1-6 3-1 2 4 3 1M10 9 7 11v3m4 1 3 2 1 4',ticket:'M3 7h18v3.500a1.500 1.500 0 0 0 0 3V17H3v-3.500a1.500 1.500 0 0 0 0-3zM14 7v2m0 2v2m0 2v2',device:'M7 2h10v20H7zM11 19h2',bed:'M3 18V6m0 9h18v3m0-3v-2a3 3 0 0 0-3-3h-8v5M6.500 12a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3Z',bus:'M5 4h14v13H5zM5 11h14M8 17v3m8-3v3M8 14h.01M16 14h.01',wave:'M3 8c3-3 5 3 9 0s6 3 9 0M3 13c3-3 5 3 9 0s6 3 9 0M3 18c3-3 5 3 9 0s6 3 9 0',tree:'M12 3 6 11h3l-4 6h14l-4-6h3zM12 17v4',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',museum:'M4 4h16v13H4zM7 14l3-4 2.500 3L15 9l3 5M8 21h8',sound:'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6m2.500-9a8 8 0 0 1 0 12',star:'m12 3 2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7z',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l4 2',refresh:'M20 12a8 8 0 1 1-2.5-5.8M20 4v4h-4',map:'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14m6-12v14',pill:'M10.500 20.500l10-10a4.950 4.950 0 1 0-7-7l-10 10a4.950 4.950 0 1 0 7 7z M8.500 8.500l7 7',cap:'M2 9l10-5 10 5-10 5z M6 11v5c3 2.500 9 2.500 12 0v-5 M22 9v6',document:'M6 3h8l5 5v13H6z M14 3v5h5 M9 13h7M9 17h5',check:'M5 12.500l4.500 4.500L19 7.500',thumb:'M7 11v9H4v-9z M7 11l4-7.500c1.600 0 2.600 1.200 2.300 2.800L12.800 9H18a2 2 0 0 1 2 2.400l-1.400 7a2 2 0 0 1-2 1.600H7',swap:'M4 9h13l-3.500-3.500 M20 15H7l3.500 3.500',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 16l4 4',link:'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',bottle:'M10 3h4v3h-4zM8 9h8M7 12a3 3 0 0 1 3-3V6h4v3a3 3 0 0 1 3 3v9H7zM7 14h10',tag:'M4 4h8l8 8-8 8-8-8z M8.5 8.5h.01',shirt:'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z',camera:'M4 7h4l2-3h4l2 3h4v12H4z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',home:'m3 10 9-7 9 7v10H3z M9 20v-7h6v7',calendar:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16m-12 5h2m4 0h2',listtodo:'m3 6 2 2 3-4m3 3h10M4 13h3v3H4zm7 1h10M4 20h3m4 0h10',news:'M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h5',more:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',basket:'M3 9h18l-2 11H5z M8 9l4-6 4 6M9 13v3m6-3v3',plane:'M17 3c2-1 4 1 3 3l-5 6 3 7-2 2-5-6-4 3v3l-2 1-2-5-2-2 1-2 5 1 3-3-7-5 2-2 8 3z',inbox:'M3 13 6 5h12l3 8v6H3z M3 13h5l2 3h4l2-3h5',folder:'M3 6h7l2 2h9v12H3z M7 12h10m-10 4h7',briefcase:'M8 7V5h8v2M3 7h18v13H3z M3 12h18m-11 0v2h4v-2',parcel:'M3 6l9-3 9 3v12l-9 3-9-3z M3 6l9 3 9-3M12 9v12m-5-16 9 3v6',wallet:'M3 6h16v13H3z M3 6l12-3v3m4 5h2v5h-5a2.5 2.5 0 0 1 0-5z',gear:'M19.0 10.3 L21.5 10.5 L21.5 13.5 L19.0 13.7 L18.2 15.7 L19.8 17.6 L17.6 19.8 L15.7 18.2 L13.7 19.0 L13.5 21.5 L10.5 21.5 L10.3 19.0 L8.3 18.2 L6.4 19.8 L4.2 17.6 L5.8 15.7 L5.0 13.7 L2.5 13.5 L2.5 10.5 L5.0 10.3 L5.8 8.3 L4.2 6.4 L6.4 4.2 L8.3 5.8 L10.3 5.0 L10.5 2.5 L13.5 2.5 L13.7 5.0 L15.7 5.8 L17.6 4.2 L19.8 6.4 L18.2 8.3Z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',back:'M15 5l-7 7 7 7',chevron:'M9 5l7 7-7 7',plus:'M12 5v14M5 12h14',edit:'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',spark:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',leaf:'M18 6c-3 2-7 0-10 3a5.5 5.5 0 0 0 8 8c3-3 1-7 2-11ZM6 19l5-5',mic:'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',send:'M5 12h13M13 6l6 6-6 6',clip:'m9 13 6-6a2 2 0 0 1 3 3l-8 8a4 4 0 0 1-6-6l9-9',camera:'M4 8h3l2-3h6l2 3h3v11H4z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',close:'M6 6l12 12M18 6 6 18',stop:'M7 7h10v10H7z',bell:'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',pin:'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'}
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(n,s=20)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>`

// Abteilungen und Reihenfolge wie in Einkaufslisten-Apps (etwa Bring!). Unbekannte (frühere) Abteilungen landen bei „Eigene Artikel“.
// Reihenfolge wie beim Gang durch den Laden, Tiefgekühltes zuletzt (gleich wie hub/runtime/grocery-types.ts).
const groups=[['produce','Obst & Gemüse','🥦'],['bakery','Brot & Gebäck','🥖'],['meat','Fleisch & Fisch','🥩'],['dairy','Milch & Käse','🧀'],['grains','Getreideprodukte','🌾'],['pantry','Zutaten & Gewürze','🧂'],['snacks','Snacks & Süßwaren','🍫'],['care','Pflege & Gesundheit','🧴'],['home','Haushalt','🧽'],['pets','Tierbedarf','🐾'],['garden','Baumarkt & Garten','🪴'],['drinks','Getränke','🥤'],['frozen','Fertig- & Tiefkühlprodukte','🧊'],['other','Eigene Artikel','📝']]
const catOf=i=>groups.some(g=>g[0]===i.category)?i.category:'other'
const places={fridge:'Kühlschrank',freezer:'Gefrierfach',pantry:'Speisekammer',home:'Haushalt & Bad'}
const stockStates={stocked:'Vorrätig',low:'Wird knapp',empty:'Leer'}
// Mengen wie am Mac: Zahl plus Einheit zum Auswählen; die Einheit wird aus dem Artikelnamen vorgeschlagen.
const units=['Stück','g','kg','ml','l']
const unitGuess=n=>{const k=String(n||'').toLocaleLowerCase('de-DE');return /milch|wasser|saft|\b(?:ö|o)l\b|öl$|essig|sauce|soße|sahne|drink|cola|limo|bier|wein|shampoo|duschgel|spülmittel|waschmittel|reiniger/.test(k)?'ml'
  :/kartoffeln?$/.test(k)?'kg':/hack|fleisch|hähnchen|pute|rind|schwein|käse|gouda|mozzarella|feta|nudel|spaghetti|pasta|reis|mehl|zucker|butter|joghurt|quark|skyr|kaffee|tee\b|beeren|spinat|pilz|champignon|lachs|fisch|schinken|speck|tofu|schokolade|chips|kräuter|basilikum|petersilie|gewürz|salz|pfeffer|paprikapulver|brot\b|toast|linsen|bohnen|haferflocken|müsli|honig|marmelade/.test(k)?'g':'Stück'}
const splitQty=q=>{const v=String(q||'').trim(),m=v.match(/^(\d+(?:[.,]\d+)?|½|¼|¾)\s*(Stück|Stk\.?|g|kg|ml|l)?$/i);if(!v)return{amount:'',unit:'',free:''}
  return m?{amount:m[1],unit:m[2]?units.find(u=>u.toLowerCase()===m[2].toLowerCase().replace(/^stk\.?$/,'stück'))||'Stück':'Stück',free:''}:{amount:'',unit:'',free:v}}
const qtyField=(q,name)=>{const p=splitQty(q),unit=p.unit||unitGuess(name);return p.free?`<label>Menge<input name="quantity" value="${esc(p.free)}" maxlength="50" autocomplete="off"></label>`
  :`<div class="pair"><label>Menge<input name="amount" inputmode="decimal" maxlength="8" value="${esc(p.amount)}" placeholder="–" autocomplete="off"></label><label>Einheit<select name="unit">${units.map(u=>`<option${u===unit?' selected':''}>${u}</option>`).join('')}</select></label></div>`}
const qtyOf=f=>f.quantity!==undefined?String(f.quantity).trim():String(f.amount||'').trim()?String(f.amount).trim().replace('.',',')+' '+(f.unit||'Stück'):''
const catSelect=value=>`<label>Kategorie<select name="category"><option value="">Automatisch</option>${groups.map(([id,name])=>`<option value="${id}"${value===id?' selected':''}>${name}</option>`).join('')}</select></label>`
const areaNames={uni:'Uni',privat:'Privat',arbeit:'Arbeit'}
const areaColor={uni:'university',privat:'leisure',arbeit:'work'}
const priorities={high:'Hoch',medium:'Mittel',low:'Niedrig'}
const stages={ordered:'Bestellt',shipping:'Unterwegs',review:'Zugestellt',return:'Retoure offen',closed:'Abgeschlossen',cancelled:'Storniert'}
const decisions={pending:'Entscheidung offen',kept:'Behalten',return:'Retoure offen',returned:'Zurückgegeben'}
const jobStates={applied:'Beworben',reply:'Rückmeldung erhalten',interview:'Vorstellungsgespräch',offer:'Zusage',rejected:'Absage',withdrawn:'Zurückgezogen'}
const jobGroups=[['Beworben',['applied']],['Im Austausch',['interview','reply']],['Beendet',['offer','rejected','withdrawn']]]
const kinds={income:'Einnahme',fixed:'Fixkosten',subscription:'Abo',expense:'Ausgabe'}
const bookingState={confirmed:'bestätigt',pending:'offen',cancelled:'storniert'}
const areaLabels={calendar:'Kalender',tasks:'Aufgaben',reminders:'Erinnerungen',profile:'Profil & Planung',news:'News',shop:'Einkauf',travel:'Urlaubsplaner',projects:'Projekte',orders:'Bestellungen',inbox:'Posteingang',jobs:'Bewerbungen',money:'Finanzen',pilot:'Pilot-Chat',wardrobe:'Outfit-Assistent'}
const periods=['Vormittag','Nachmittag','Abend']
const spendKinds=['Lebensmittel & Einkauf','Essen & Trinken','Transport & Mobilität','Shopping','Wohnen & Haushalt','Gesundheit & Pflege','Bildung & Arbeit','Freunde & Familie','Sonstiges']

// Ablage: Schlüssel (nicht auslesbar), verschlüsselter Stand und noch nicht gesendete Änderungen.
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('lifepilot-mobile',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
const kv=async(mode,fn)=>{const db=await open();return new Promise((ok,no)=>{const t=db.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>{db.close();ok(r.result)};t.onerror=()=>{db.close();no(t.error)}})}
const get=k=>kv('readonly',s=>s.get(k)),put=(k,v)=>kv('readwrite',s=>s.put(v,k)),clear=()=>kv('readwrite',s=>s.clear())

let data=null,key=null,ops=[],loading=false,again=false,codeKey=null,codeSalt='',pics={},etag='',picTag='',receipt=null
const state={page:'start',id:'',seg:{},day:'',stack:[],open:new Set(),sheet:null,tabs:{}}
const unseal=async bytes=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))))
// Code-Sperre: gesperrte Bereiche liegen doppelt verschlüsselt im Stand. Erst der Code öffnet sie; sein Schlüssel bleibt nur im Arbeitsspeicher.
const b64=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0))
const parts=area=>area==='calendar'?['calendar','day','week']:area==='wardrobe'?['wardrobe','outfits']:[area]
const pageArea={cal:'calendar',tasks:'tasks',reminders:'reminders',news:'news',shop:'shop',recipe:'shop',travel:'travel',trip:'travel',projects:'projects',project:'projects',orders:'orders',order:'orders',inbox:'inbox',jobs:'jobs',money:'money',uni:'uni',pilot:'pilot',wardrobe:'wardrobe',garment:'wardrobe',look:'wardrobe',scent:'wardrobe',sale:'wardrobe'}
const isLocked=area=>Boolean(data?.lock?.areas.includes(area))&&!(area in data)
async function openLocked(){
  if(!data?.lock||!codeKey||codeSalt!==data.lock.salt)return false
  const bytes=b64(data.lock.sealed)
  const hidden=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},codeKey,bytes.slice(12))))
  // Nur die gesperrten Bereiche übernehmen, nichts anderes.
  for(const area of data.lock.areas)for(const part of parts(area))if(Object.hasOwn(hidden,part))data[part]=hidden[part]
  return true
}
async function unlock(code){
  const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveKey'])
  codeKey=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b64(data.lock.salt),iterations:data.lock.rounds},material,{name:'AES-GCM',length:256},false,['decrypt'])
  codeSalt=data.lock.salt
  try{return await openLocked()}catch{codeKey=null;return false}
}
function lockAgain(){codeKey=null;for(const area of data?.lock?.areas||[])for(const part of parts(area))delete data[part]}
function locked(area){
  return[areaLabels[area]||'Gesperrt','Mit Code geschützt','<div class="hero"><b>Mit Code geschützt</b><span>Gib den Code ein, den du am Mac unter Einstellungen → iPhone festgelegt hast.</span></div><input class="key" id="pin" type="password" autocomplete="off" autocapitalize="off" placeholder="Code" aria-label="Code"><button class="primary" data-act="unlock">Entsperren</button>']
}
let fading,undoing=null
// Meldungen schweben über dem Inhalt, verschieben nichts und gehen von selbst; bei umkehrbaren Aktionen mit „Rückgängig“.
const say=(text,short,action)=>{clearTimeout(fading);const box=$('status');if(!action)undoing=null;box.innerHTML=text?`<span>${esc(text)}</span>${action?`<button data-act="${action.act}">${esc(action.label)}</button>`:''}`:'';box.hidden=!text;if(text)fading=setTimeout(()=>say(''),action?.stay||(short?4000:9000))}
/** Rückfrage in der App statt im Browserdialog. */
const head=title=>`<div class="head"><b>${esc(title)}</b><button type="button" data-act="close">Abbrechen</button></div>`
// Bewegung: federnd, kurz, jederzeit unterbrechbar; mit „Bewegung reduzieren“ entfällt sie ganz.
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const spring=CSS.supports('transition-timing-function','linear(0,1)')?'linear(0,.066,.202,.36,.51,.639,.742,.821,.878,.918,.946,.977,.991,1)':'cubic-bezier(.2,.8,.2,1)'
const move=(el,frames,ms=340)=>calm.matches||!el?.animate?null:el.animate(frames,{duration:ms,easing:spring})
const ask=(text,ok,detail='',look='danger')=>new Promise(done=>{const box=document.createElement('div'),before=document.activeElement;box.className='ask-box'
  box.innerHTML=`<div role="alertdialog" aria-modal="true" aria-label="${esc(text)}"><b>${esc(text)}</b>${detail?`<p>${esc(detail)}</p>`:''}<div class="row2"><button type="button" class="secondary" data-no>Abbrechen</button><button type="button" class="${look}" data-yes>${esc(ok)}</button></div></div>`
  const end=value=>{box.remove();before?.focus?.();done(value)}
  box.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-yes]'))end(true);else if(e.target===box||e.target.closest('[data-no]'))end(false)})
  box.addEventListener('keydown',e=>{if(e.key==='Escape')end(false)})
  document.querySelector('.phone').append(box);move(box.firstChild,[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],260);box.querySelector('[data-no]').focus()})
/** Betrag in Cent, wie getippt: „12,50“, „12.50“, „1.250“ oder „1.250,00 €“. */
const centsOf=value=>{const v=String(value??'').replace(/[\s€']/g,''),n=v.includes(',')?(/^[\d.]*,\d{1,2}$/.test(v)?Number(v.replace(/\./g,'').replace(',','.')):NaN):/^\d{1,3}(\.\d{3})+$/.test(v)?Number(v.replace(/\./g,'')):/^\d+(\.\d{1,2})?$/.test(v)?Number(v):NaN;return Math.round(n*100)}
const stamp=()=>data?new Date(data.created).toLocaleString('de-DE',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):''
const usable=next=>next&&next.format===3

async function adopt(text){
  const m=String(text).trim().match(/(?:^|#k=)([A-Za-z0-9_-]{43})$/)
  if(!m)return false
  const raw=Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0))
  await clear();data=null;ops=[]
  key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
  await put('key',key)
  return true
}
async function pair(){
  if(!location.hash.startsWith('#k='))return
  const text=location.hash
  history.replaceState(null,'',location.pathname)
  await adopt(text)
}
/** Sendet wartende Änderungen. Gibt einen Hinweis zurück, falls etwas nicht übernommen wurde. */
async function send(){
  // Umkehrbares wartet ein paar Sekunden; Späteres bleibt dahinter, damit die Reihenfolge stimmt.
  const held=ops.findIndex(o=>o.hold>Date.now()),ready=held<0?ops:ops.slice(0,held)
  if(!ready.length)return''
  if(!data?.write)return'Der Mac nimmt noch keine Änderungen an. Aktualisiere dort einmal den iPhone-Stand.'
  const batch=ready.slice(0,100).map(({hold,...o})=>o)
  const res=await fetch('/sync',{signal:AbortSignal.timeout(15_000),method:'POST',headers:{'content-type':'application/json','x-lifepilot-write':data.write},body:JSON.stringify({ops:batch})})
  // Mac kurz beschäftigt: still in wenigen Sekunden erneut senden, ohne dass du etwas tippen musst.
  if(res.status===409){clearTimeout(retry_);retry_=setTimeout(()=>void update(true),4000);return''}
  if(!res.ok)return'Der Mac hat die Änderungen nicht angenommen. Sie bleiben auf dem Handy.'
  const result=await res.json(),sent=new Set(batch.map(o=>o.op))
  ops=ops.filter(o=>!sent.has(o.op));await put('ops',ops)
  const back=batch.find(o=>o.type==='event.create'&&result.rejected?.includes(o.op))
  if(back){const{op,type,id,place,originPlace,allDay,...rest}=back;apptDraft={values:{...rest,allDay:allDay?'on':'',alert1:rest.alert1??'',alert2:rest.alert2??''},place:place||null,other:originPlace||null}
    setTimeout(()=>say(`„${back.title}“ wurde nicht angelegt. ${result.skipped[0]||''}`,false,{act:'appt-again',label:'Ändern',stay:15000}));return''}
  const clash=result.conflicts?` ${plural(result.conflicts,'Änderung wartet','Änderungen warten')} am Mac auf deine Entscheidung, weil der Eintrag dort inzwischen geändert wurde.`:''
  if(result.skipped?.length||clash)return`${result.skipped?.length?'Nicht übernommen: '+[...new Set(result.skipped)].join(' '):''}${clash}`.trim()
  return ops.length&&!(ops[0].hold>Date.now())?send():''
}
// Verbindung zum Mac: offline heißt, der letzte Versuch kam nicht durch (etwa VPN aus). Dann wird öfter neu versucht.
let offline=false,lastTry=0
// Automatischer Abgleich bleibt unsichtbar; nur ausdrückliches Aktualisieren und Probleme mit Änderungen werden gemeldet.
const reached=()=>{offline=false;return false}
async function update(quiet){
  if(!key)return
  if(loading){again=true;return}
  const was=offline;let fresh_=!quiet
  loading=true;lastTry=Date.now();if(state.page==='settings'&&state.id==='conn')render()
  try{
    let res,note=''
    // Nur neu laden, was sich am Mac geändert hat (ETag); Bilder liegen in einer eigenen Datei.
    try{const n=ops.length;note=await send();if(ops.length!==n)fresh_=true;res=await fetch('/data.bin',{cache:'no-store',signal:AbortSignal.timeout(10_000),headers:data&&etag?{'if-none-match':etag}:{}})}catch{offline=true;if(!quiet||!data)say(data?`Mac nicht erreichbar. Du siehst den Stand von ${stamp()}.${ops.length?' Änderungen werden gesendet, sobald er erreichbar ist.':''}`:'Mac nicht erreichbar.');return}
    if(res.status===304){if(note)say(note);else if(!reached(quiet))say(quiet?'':`Aktuell, Stand ${stamp()}.`,true);await pictures();return}
    if(!res.ok){say('Am Mac liegt noch kein Stand.');return}
    const bytes=new Uint8Array(await res.arrayBuffer())
    let next
    try{next=await unseal(bytes)}catch{say('Der Stand passt nicht zum Schlüssel. Lösche in den Einstellungen die Daten und kopple neu.');return}
    if(!usable(next)){say('Aktualisiere den iPhone-Stand einmal am Mac (Einstellungen → iPhone).');return}
    fresh_=true;data=next;etag=res.headers.get('etag')||'';await put('bundle',bytes);await put('etag',etag);await openLocked().catch(()=>{codeKey=null});await pictures()
    if(note)say(note)
    else if(!reached(quiet))say(quiet?'':`Aktualisiert, Stand ${stamp()}.`,true)
  }finally{loading=false;if(offline!==was||state.page==='settings')fresh_=true;if(fresh_&&!state.sheet&&(!quiet||!document.activeElement?.matches('input,textarea,select')))render();if(again){again=false;void update(true)}}
}

async function pictures(){
  const linked=i=>String(i.picture).startsWith('pic:')
  if(!data?.orders?.some(o=>o.items.some(linked))&&![...data?.wardrobe||[],...Object.values(data?.outfits||{}).flat(),...(data?.travel||[]).flatMap(t=>[t,...t.sights||[],...(t.tips||[]).flatMap(x=>x.entries)])].some(linked)){
    // Bilder nicht mehr freigegeben oder jetzt per Code gesperrt: auch die alte Kopie auf dem iPhone entfernen.
    if(Object.keys(pics).length){pics={};picTag='';await put('pictures',null);await put('picTag','')}
    return
  }
  try{
    const res=await fetch('/pictures.bin',{cache:'no-store',signal:AbortSignal.timeout(60_000),headers:picTag&&Object.keys(pics).length?{'if-none-match':picTag}:{}})
    if(res.status===304||!res.ok)return
    const bytes=new Uint8Array(await res.arrayBuffer());pics=(await unseal(bytes)).pictures||{};picTag=res.headers.get('etag')||''
    await put('pictures',bytes);await put('picTag',picTag)
  }catch{}
}
const picture=v=>String(v||'').startsWith('pic:')?pics[v.slice(4)]||'':v||''
// Automatischer Abgleich: Änderungen gehen kurz nach dem Antippen an den Mac; solange die App offen ist, holt sie jede Minute den Stand.
let soon_
let retry_=0
const sendSoon=()=>{clearTimeout(soon_);soon_=setTimeout(()=>void update(true),1500)}
// Solange die App offen ist: alle 30 Sekunden abgleichen, ohne Verbindung alle 8 Sekunden neu versuchen. So greift es auch,
// wenn das VPN erst nach dem Öffnen verbindet. Nur geänderte Daten werden geladen.
setInterval(()=>{if(!document.hidden&&key&&!state.sheet&&!loading&&Date.now()-lastTry>=(offline?8_000:30_000))void update(true)},2_000)
for(const name of ['online','focus','pageshow'])addEventListener(name,()=>{if(key&&!document.hidden)void update(true)})

// Einkauf: Anzeige ist der Stand vom Mac plus die noch wartenden Änderungen.
const lower=v=>String(v).trim().toLocaleLowerCase('de-DE')
/** Abteilung und Symbol eines neuen Artikels: ganzer Name, sonst das letzte Wort („Bio Rucola“), sonst „Sonstiges“. */
const nameKey=n=>fold_(n).replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,' ').trim()
let shelfMap=null,shelfOf=null
function guessShelf(name){
  const names=data.shop?.names;if(!names)return{category:'other',emoji:''}
  if(shelfOf!==names){shelfOf=names;shelfMap=new Map(Object.entries(names).flatMap(([category,list])=>list.map(([n,emoji])=>[nameKey(n),{category,emoji}])))}
  const k=nameKey(name);return shelfMap.get(k)||shelfMap.get(k.split(' ').at(-1))||{category:'other',emoji:''}
}
function shop(){
  const view=structuredClone(data.shop||{list:[],stock:[],recipes:[]})
  const toStock=item=>{const found=view.stock.find(s=>lower(s.name)===lower(item.name));if(found){found.status='stocked';if(item.quantity)found.quantity=item.quantity}else view.stock.push({id:item.id,name:item.name,quantity:item.quantity,category:item.category,location:'pantry',status:'stocked'})}
  for(const o of ops){
    const inList=view.list.find(i=>i.id===o.id),inStock=view.stock.find(i=>i.id===o.id),recipe=view.recipes.find(i=>i.id===o.id)
    if(o.type==='shop.add'){const found=view.list.find(i=>lower(i.name)===lower(o.name));if(found){if(o.quantity)found.quantity=o.quantity}else view.list.push({id:o.id,name:o.name,quantity:o.quantity||'',...guessShelf(o.name),note:'',checked:false})}
    if(o.type==='shop.edit'&&inList)Object.assign(inList,{quantity:o.quantity},o.name?{name:o.name}:{},o.category?{category:o.category}:{})
    if(o.type==='shop.check'&&inList)inList.checked=o.checked
    if(o.type==='shop.remove')view.list=view.list.filter(i=>i.id!==o.id)
    if(o.type==='shop.checkout'){view.list.filter(i=>o.ids.includes(i.id)).forEach(toStock);view.list=view.list.filter(i=>!o.ids.includes(i.id))}
    if(o.type==='stock.add'){const found=view.stock.find(i=>lower(i.name)===lower(o.name));if(found){found.status='stocked';if(o.quantity)found.quantity=o.quantity}else view.stock.push({id:o.id,name:o.name,quantity:o.quantity||'',...guessShelf(o.name),location:o.location||'pantry',status:'stocked'})}
    if(o.type==='stock.edit'&&inStock)Object.assign(inStock,{quantity:o.quantity,status:o.status,location:o.location},o.name?{name:o.name}:{},o.category?{category:o.category}:{},o.expiry?{expiry:o.expiry}:{})
    if(o.type==='stock.remove')view.stock=view.stock.filter(i=>i.id!==o.id)
    if(o.type==='recipe.add')view.recipes.unshift({id:o.id,title:o.title,servings:o.servings,url:'',ingredients:o.ingredients.map(i=>({...i,have:false})),steps:o.steps.map(text=>({text,done:false})),waiting:true})
    if(o.type==='recipe.edit'&&recipe)Object.assign(recipe,{title:o.title,servings:o.servings,ingredients:o.ingredients.map(i=>({...i,have:recipe.ingredients.find(x=>x.name===i.name)?.have||false})),steps:o.steps.map(text=>({text,done:recipe.steps.find(x=>x.text===text)?.done||false}))})
    if(o.type==='recipe.check'&&recipe){const entry=recipe[o.part][o.index];if(entry)entry[o.part==='steps'?'done':'have']=o.checked}
    if(o.type==='recipe.servings'&&recipe)recipe.servings=o.servings
    if(o.type==='recipe.remove')view.recipes=view.recipes.filter(i=>i.id!==o.id)
  }
  return view
}
const uid=()=>crypto.randomUUID()
const fresh=()=>'new-'+uid()
async function queue(...changes){
  ops.push(...changes.map(change=>({op:uid(),...change})));await put('ops',ops);sendSoon()
}
const HOLD=6000
/** Wie queue, aber sechs Sekunden lang umkehrbar. Erst danach geht die Änderung an den Mac. */
async function queueUndo(text,...changes){
  const made=changes.map(change=>({op:uid(),...change,hold:Date.now()+HOLD}));ops.push(...made);await put('ops',ops)
  undoing=made.map(o=>o.op);say(text,true,{act:'undo',label:'Rückgängig',stay:HOLD});setTimeout(()=>void update(true),HOLD+200)
}
async function undo(){
  const ids=undoing||[],there=ops.some(o=>ids.includes(o.op));ops=ops.filter(o=>!ids.includes(o.op));await put('ops',ops)
  say(there?'Rückgängig gemacht.':'Das ist schon am Mac angekommen.',true);render()
}

// Häkchen: Stand vom Mac, überschrieben von einer noch wartenden Änderung.
const sameTick=(type,a,b)=>o=>o.type===type&&(type==='task.check'?o.ref===a:o.trip===a&&o.item===b)
const flag=(match,base)=>{const last=ops.findLast(match);return last?last.done:base}
const taskDone=id=>flag(sameTick('task.check',id),false)
const tripDone=(trip,item)=>flag(sameTick('trip.check',trip,item.id),item.done)
async function toggleTick(value){
  const [kind,a,b]=value.split('|'),type=kind+'.check'
  const item=kind==='trip'?(()=>{const t=data.travel.find(x=>x.id===a);return[...t.packing,...t.checklist].find(x=>x.id===b)})():null
  const match=sameTick(type,a,b),base=item?item.done:false,done=!flag(match,base)
  // Solange gerade gesendet wird, bleibt die frühere Änderung stehen; sonst hebt ein zweites Antippen sie einfach auf.
  if(!loading)ops=ops.filter(o=>!match(o))
  if(loading||done!==base)await(kind==='task'&&done?queueUndo('Erledigt.',{type,ref:a,done}):queue(kind==='task'?{type,ref:a,done}:{type,trip:a,item:b,done}))
  else await put('ops',ops)
}
const can=area=>Boolean(data?.write&&data.areas?.includes(area))
// Aufgaben: Stand vom Mac plus wartende Änderungen (neu, geändert, entfernt).
function tasksView(){
  let list=structuredClone(data.tasks||[])
  for(const o of ops){
    if(o.type==='task.add')list.push({id:o.id,title:o.title,area:o.area,deadline:Boolean(o.due),priority:o.priority||'medium',due:o.due||'',source:'Vom iPhone',rev:0,editable:true})
    const t=list.find(x=>x.id===o.ref)
    if(o.type==='task.edit'&&t)Object.assign(t,{title:o.title||t.title,due:o.due??t.due,area:o.area||t.area,priority:o.priority||t.priority})
    if(o.type==='task.remove')list=list.filter(x=>x.id!==o.ref)
  }
  return list
}
// Reise: Stand vom Mac plus wartende Verschiebungen, Entfernungen und Tagestitel.
function tripView(t){
  const v=structuredClone(t)
  for(const o of ops.filter(x=>x.trip===t.id)){
    if(o.type==='trip.move'){
      const moving=v.days.flatMap(d=>d.activities.filter(a=>o.items.includes(a.id)))
      v.days.forEach(d=>{d.activities=d.activities.filter(a=>!o.items.includes(a.id))})
      const target=v.days.find(d=>d.date===o.date)
      if(target){target.activities.push(...moving.map(a=>({...a,period:o.period||a.period})));target.activities.sort((a,b)=>periods.indexOf(a.period)-periods.indexOf(b.period))}
    }
    if(o.type==='trip.add'){const d=v.days.find(x=>x.date===o.date);if(d)d.activities.push({id:'',period:o.period,text:o.text,place:o.place,fixed:true,icon:o.icon||'pin'})}
    if(o.type==='trip.remove')v.days.forEach(d=>{d.activities=d.activities.filter(a=>!o.items.includes(a.id))})
    if(o.type==='trip.title'){const d=v.days.find(x=>x.date===o.date);if(d)d.title=o.title}
  }
  return v
}
// Weitere Bereiche: Stand vom Mac plus wartende Änderungen, damit Antippen sofort sichtbar ist.
function ordersView(){
  const list=structuredClone(data.orders||[])
  for(const o of ops.filter(x=>x.type==='order.decide')){const order=list.find(x=>x.id===o.order);if(!order)continue
    if(o.action==='received')order.items.forEach(i=>{i.arrived=true})
    else if(o.action==='deadline'){order.deadline=o.value;order.deadlineNote=''}
    else if(o.action==='reminder'){order.reminder=o.value===true}
    else{const item=order.items.find(i=>i.id===o.item);if(item){item.decision=o.action==='kept_other'?'kept':o.action;item.forOther=o.action==='kept_other'}}}
  return list
}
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
/** Alle Bereiche, die es auf diesem iPhone gibt, mit anderen Wörtern, unter denen man sie sucht. */
const searchAreas=()=>[['start','home','Heute','start übersicht'],['cal','calendar','Kalender','termine woche'],['reminders','bell','Erinnerungen','tablette'],['tasks','listtodo','Aufgaben','fristen todo'],['travel','plane','Urlaubsplaner','reisen urlaub'],['uni','cap','Unirechner','noten schnitt ects studium'],['projects','folder','Projekte','uni arbeit'],['jobs','briefcase','Bewerbungen','jobs stellen'],['inbox','inbox','Posteingang','mails email'],['shop','basket','Einkauf','vorrat rezepte lebensmittel'],['orders','parcel','Bestellungen','pakete lieferung'],['money','wallet','Finanzen','geld budget depot abos'],['wardrobe','shirt','Outfit-Assistent','kleidung schrank looks'],['news','news','News','nachrichten'],['settings','gear','Einstellungen','profil mitteilungen']]
  .filter(([page])=>(page==='settings'||pages[page])&&(!pageArea[page]||data[pageArea[page]]||isLocked(pageArea[page]))).map(([page,symbol,name,words])=>({page,symbol,name,words,small:pageArea[page]&&isLocked(pageArea[page])?'mit Code':''}))
/** Suche über alles, was gerade auf dem iPhone liegt. Gesperrte Bereiche sind nicht dabei; nichts verlässt das Gerät. */
function searchHits(query){
  const words=fold_(query).split(/\s+/).filter(Boolean),out=[];if(!words.length||words.join('').length<2)return[]
  const add=(area,title,small,attr,more='')=>{const text=fold_([title,small,more].join(' '));if(words.every(w=>text.includes(w)))out.push({area,title,small,attr,rank:fold_(title).startsWith(words[0])?0:fold_(title).includes(words[0])?1:2})}
  const go_=x=>`data-go="${esc(x)}"`,sh=x=>`data-sheet="${esc(x)}"`
  for(const x of searchAreas())add('Bereiche',x.name,x.small,go_(x.page),x.words)
  if(data.calendar)for(const e of calView())if(!e.holiday&&e.day>=today())add('Termine',e.title,[fmt(e.day),e.start].filter(Boolean).join(' · '),e.trip?go_('trip:'+e.trip):sh('ev:'+evKey(e)))
  if(data.tasks)for(const t of tasksView())add('Aufgaben',t.title,[areaNames[t.area],t.due&&fmt(t.due)].filter(Boolean).join(' · '),sh('task:'+t.id))
  if(data.reminders)for(const x of remindersView())add('Erinnerungen',x.title,[fmt(x.due),x.time].filter(Boolean).join(' · '),sh('rem:'+x.id),x.note)
  if(data.shop){const s=shop();for(const i of s.list)add('Einkauf',i.name,['Einkaufsliste',i.quantity].filter(Boolean).join(' · '),sh('list:'+i.id));for(const i of s.stock)add('Einkauf',i.name,['Vorrat',i.quantity].filter(Boolean).join(' · '),sh('stock:'+i.id));for(const x of s.recipes)add('Rezepte',x.title,plural(x.ingredients.length,'Zutat','Zutaten'),go_('recipe:'+x.id),x.ingredients.map(i=>i.name).join(' '))}
  for(const t of data.travel||[])add('Reisen',t.destination,`${fmt(t.start,{day:'numeric',month:'short'})} bis ${fmt(t.end,{day:'numeric',month:'short'})}`,go_('trip:'+t.id),[...t.bookings.map(b=>b.name),...t.days.map(d=>d.title)].join(' '))
  if(data.projects)for(const p of projectsView()){add('Projekte',p.title,areaNames[p.area],go_('project:'+p.id));for(const x of p.steps)if(!x.done)add('Projekte',x.title,'Schritt in '+p.title,go_('project:'+p.id))}
  if(data.orders)for(const o of ordersView())add('Bestellungen',o.merchant,o.items.slice(0,3).map(i=>i.name).join(', ')||stages[o.status],go_('order:'+o.id),o.items.map(i=>[i.name,i.brand].join(' ')).join(' ')+' '+o.reference)
  if(data.jobs)for(const j of jobsView())add('Bewerbungen',j.company,[j.role,jobStates[j.status]].join(' · '),go_('jobs'))
  ;(data.inbox||[]).forEach((m,n)=>add('Posteingang',m.subject,[m.from,short(m.day)].filter(Boolean).join(' · '),sh('mail:'+n)))
  if(data.money)for(const e of moneyView().months.flatMap(m=>m.entries))add('Finanzen',e.title,[euro(e.cents),e.date?fmt(e.date):monthName(e.month)].join(' · '),e.kind==='income'||!can('money')?go_('money'):sh('money:'+e.id+'|'+e.month),e.category)
  if(data.wardrobe){for(const i of wardrobeView())add('Kleiderschrank',i.title,[i.type,i.brand,i.color].filter(Boolean).join(' · '),go_('garment:'+i.id));for(const l of outfitsView().looks)add('Kleiderschrank',l.title,'Look',go_('look:'+l.id))}
  for(const n of data.news?.items||[])add('News',n.headline,n.source,go_('news'),n.summary)
  return out.sort((a,b)=>a.rank-b.rank).slice(0,60)
}
function searchList(){
  const q=state.query||'',hits=searchHits(q);if(fold_(q).trim().length<2)return section('Bereiche',card(searchAreas().map(x=>`<button class="row" data-go="${x.page}"><span class="rowicon">${icon(x.symbol,18)}</span>${inner(x.name,x.small)}<span class="next">${icon('chevron',16)}</span></button>`)))
  return hits.length?[...new Set(hits.map(h=>h.area))].map(a=>section(a,card(hits.filter(h=>h.area===a).slice(0,8).map(h=>`<button class="row" ${h.attr}>${inner(h.title,h.small)}<span class="next">${icon('chevron',16)}</span></button>`)))).join(''):emptyNext('Nichts gefunden',`Zu „${q.trim()}“ gibt es auf dem iPhone nichts.`)
}
// Wetter: dieselben Symbole und derselbe Zeitstrahl wie am Mac (hub/runtime/weather-shared.ts). Der Stand reicht sieben Tage, auch ohne Mac.
const skyIcons={"clear":[["sun","M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"]],"clear-night":[["moon","M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"]],"partly":[["sun","M19.5 8.5a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0ZM16 1.5v1.5m7 5.5h-1.5M21 3.5l-1 1M11 3.5l1 1"],["cloud","M6.5 20a3.6 3.6 0 0 1-.4-7.18A5 5 0 0 1 15.5 12.3a3.9 3.9 0 0 1 .3 7.7z"]],"partly-night":[["moon","M21.5 9.5A5.5 5.5 0 0 1 14.5 2.5a5.5 5.5 0 1 0 7 7Z"],["cloud","M6.5 20a3.6 3.6 0 0 1-.4-7.18A5 5 0 0 1 15.5 12.3a3.9 3.9 0 0 1 .3 7.7z"]],"cloudy":[["cloud","M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 9.5a4.3 4.3 0 0 1 .3 8.5z"]],"fog":[["cloud","M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 6.5a4.3 4.3 0 0 1 .3 8.5z"],["rain","M6 18.5h12M8 21.5h8"]],"drizzle":[["cloud","M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 6.5a4.3 4.3 0 0 1 .3 8.5z"],["rain","M9.5 18l-.7 2.5M14.5 18l-.7 2.5"]],"rain":[["cloud","M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 6.5a4.3 4.3 0 0 1 .3 8.5z"],["rain","M8 18l-1 3.5M12.5 18l-1 3.5M17 18l-1 3.5"]],"snow":[["cloud","M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 6.5a4.3 4.3 0 0 1 .3 8.5z"],["rain","M8 18.2v.1M12 18.2v.1M16 18.2v.1M10 21.3v.1M14 21.3v.1"]],"thunder":[["cloud","M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 6.5a4.3 4.3 0 0 1 .3 8.5z"],["sun","m12.5 15.5-2.5 3.5h3.5l-2 3.5"]],"rise":[["sun","M3 19h18M7 19a5 5 0 0 1 10 0M12 4v6M9.5 6.5 12 4l2.5 2.5"]],"set":[["sun","M3 19h18M7 19a5 5 0 0 1 10 0M12 4v6M9.5 7.5 12 10l2.5-2.5"]]}
const skyNames={"clear":"Klar","partly":"Teils bewölkt","cloudy":"Bewölkt","fog":"Nebel","drizzle":"Leichter Regen","rain":"Regen","snow":"Schnee","thunder":"Gewitter"}
const skyName=(s,night)=>s==='clear'&&!night?'Sonnig':skyNames[s],skyKey=(s,night)=>night&&skyIcons[s+'-night']?s+'-night':s
const skyIcon=(n,s=26)=>`<svg class="sky" aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24">${skyIcons[n].map(([t,d])=>`<path data-tone="${t}" d="${d}"/>`).join('')}</svg>`
function weatherStrip(w,day,now){
  const isToday=day===now.slice(0,10),from=isToday?now.slice(0,13)+':00':day+'T00:00',first=w.hours.findIndex(h=>h.at>=from);if(first<0)return[]
  const hours=w.hours.slice(first,first+24),last=hours[hours.length-1].at.slice(0,13)+':59',start=isToday?now:from
  return [...hours.map((h,n)=>({at:h.at,label:isToday&&!n?'Jetzt':h.at.slice(11,13)+' Uhr',icon:skyKey(h.sky,h.night),name:skyName(h.sky,h.night),temp:h.temp,rain:h.rain})),
    ...w.days.flatMap(d=>[{at:d.day+'T'+d.rise,label:d.rise,icon:'rise',name:'Sonnenaufgang'},{at:d.day+'T'+d.set,label:d.set,icon:'set',name:'Sonnenuntergang'}]).filter(i=>i.at.length===16&&i.at>=start&&i.at<=last)].sort((a,b)=>a.at.localeCompare(b.at))
}
const stripList=list=>`<ol class="w-strip" tabindex="0" aria-label="Verlauf">${list.map(i=>`<li aria-label="${esc([i.label,i.name,i.temp===undefined?'':i.temp+' Grad, '+(i.rain||0)+' Prozent Regen'].filter(Boolean).join(', '))}"><span>${esc(i.label)}</span>${skyIcon(i.icon,24)}${i.temp===undefined?`<small>${i.icon==='rise'?'Aufgang':'Untergang'}</small>`:`<b>${i.temp}°</b><small${(i.rain||0)>=30?' data-wet':''}>${i.rain||0} %</small>`}</li>`).join('')}</ol>`
const weatherNow=()=>{const w=data.weather;if(!w)return null
  const at_=new Date().toLocaleString('sv-SE',{timeZone:w.zone||'Europe/Berlin'}).replace(' ','T').slice(0,16),day=at_.slice(0,10),list=w.days.filter(d=>d.day>=day);return list.length?{w,at_,day,list,place:w.place+(w.away?' · auf Reise':'')}:null}
// Klein auf Start: jetzt und die nächsten 24 Stunden. Die sieben Tage stehen im Blatt.
function weatherCard(){
  const n=weatherNow(),strip=n?weatherStrip(n.w,n.day,n.at_):[],hour=strip.find(i=>i.temp!==undefined);if(!hour)return''
  return `<div class="card weather" role="group" aria-label="${esc('Wetter in '+n.place)}"><button class="w-now" data-sheet="weather:${n.day}"><small>${esc(n.place)}</small><span>${skyIcon(hour.icon,30)}<b>${hour.temp}°</b></span><small>${esc(hour.name)}</small><i>7 Tage</i></button>${stripList(strip)}</div>`
}
function weatherSheet(id){
  const n=weatherNow();if(!n)return''
  const d=n.list.find(x=>x.day===id)||n.list[0],isToday=d.day===n.day
  return `${head('Wetter in '+n.place).replace('>Abbrechen<','>Fertig<')}<div class="w-week"><div class="w-days">${n.list.map(x=>`<button type="button" data-sheet="weather:${x.day}" aria-pressed="${x===d}" aria-label="${esc(`${x.day===n.day?'Heute':fmt(x.day,{weekday:'long'})}, ${skyName(x.sky,false)}, ${x.min} bis ${x.max} Grad, Regen bis ${x.rain||0} Prozent`)}"><span>${x.day===n.day?'Heute':esc(fmt(x.day,{weekday:'short'}))}</span>${skyIcon(x.sky,24)}<span>${x.max}°</span><small>${x.min}°</small><small${(x.rain||0)>=30?' data-wet':''}>${x.rain||0} %</small></button>`).join('')}</div>
    <p><b>${isToday?'Heute':esc(fmt(d.day,{weekday:'long'}))} · ${skyName(d.sky,false)}</b><br>${d.min}° bis ${d.max}°${d.rise&&d.set?` · Sonne ${esc(d.rise)} – ${esc(d.set)}`:''}</p>${stripList(weatherStrip(n.w,d.day,n.at_))}
    <small class="w-source">Stand ${esc(new Date(n.w.updated).toLocaleString('de-DE',{...(new Date(n.w.updated).toLocaleDateString('sv-SE')!==today()&&{weekday:'short'}),hour:'2-digit',minute:'2-digit'}))} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>, DWD</small></div>`
}
const pages={
search:()=>['Suche','',`<div class="searchbar field">${icon('search',18)}<input id="q" type="search" enterkeyhint="search" value="${esc(state.query||'')}" placeholder="Alles durchsuchen" aria-label="Alles durchsuchen" autocomplete="off"></div><div id="hits" aria-live="polite">${searchList()}</div>`],
start:()=>{const now=new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),day=today(),events=calView()
  const free=events.filter(e=>e.holiday&&e.day>=day&&days(e.day)<=3),next=events.find(e=>!e.holiday&&(e.day>day||(e.day===day&&(!e.start||(e.end||e.start)>=now))))
  const mine=events.filter(e=>!e.holiday&&e.day===day&&e!==next&&(!e.start||(e.end||e.start)>=now))
  let html=next?`<button class="hero" data-sheet="ev:${esc(evKey(next))}"><span>${restOf(next).startsWith('noch')?'Läuft gerade':'Nächster Termin'}</span><b>${esc(next.title)}</b><span>${esc(next.day===day?'Heute':fmt(next.day))}${next.start?' · '+esc(next.start):''}</span>${restOf(next)?`<strong data-rest="${esc(evKey(next))}">${esc(restOf(next))}</strong>`:''}</button>`:''
  const all=data.tasks?tasksView():[],late=all.filter(t=>t.due&&t.due<day),now_=all.filter(t=>t.due===day),soon=all.filter(t=>t.due>day&&days(t.due)<=14).slice(0,4)
  html=waiting()+searchBar+shotCard()+html+(free.length?`<p class="holiday-band">${esc(free.map(e=>`${e.title} · ${e.day===day?'heute':fmt(e.day)}`).join(' · '))}</p>`:'')+weatherCard()+going()
  // Reihenfolge nach Dringlichkeit: Fälliges, Rest des Tages, Erinnerungen; Outfit und Rückblick danach.
  if(now_.length)html+=section('Heute fällig',card(now_.map(dueRow)))
  if(late.length)html+=`<div class="card">${fold('start:late',plural(late.length,'überfällige Frist','überfällige Fristen'),'Antippen zum Anzeigen',late.map(dueRow).join(''),pill(String(late.length),'warn'))}</div>`
  if(mine.length)html+=section('Außerdem heute',card(mine.map(event)))
  if(data.reminders){const near=remindersView().filter(r=>days(r.due)<=7),rem=[...near.filter(r=>r.due===day),...near.filter(r=>r.due!==day)];html+=section('Erinnerungen',card(rem.slice(0,4).map(remRow),'Keine Erinnerungen in den nächsten sieben Tagen.')+(remindersView().length>4?`<button class="linkish" data-go="reminders">Alle ${remindersView().length} Erinnerungen</button>`:''))}
  if(data.wardrobe)html+=dayCard()
  if(soon.length)html+=section('Demnächst',card(soon.map(t=>row(t.title,`${fmt(t.due)} · ${areaNames[t.area]}`,esc(until(t.due)),areaColor[t.area],'tasks:'+t.area))))
  const quick=[]
  if(data.orders){const n=data.orders.filter(o=>['ordered','shipping','review','return'].includes(o.status)).length;quick.push(row(plural(n,'Bestellung offen','Bestellungen offen'),'','',undefined,'orders'))}
  if(data.shop){const n=shop().list.filter(i=>!i.checked).length;quick.push(row(`Einkauf: ${n} offen`,'','',undefined,'shop'))}
  if(data.inbox)quick.push(row(`Posteingang: ${data.inbox.length} wichtig`,'','',undefined,'inbox'))
  if(quick.length)html+=section('Kurz notiert',card(quick))
  html+=weekCards()
  return['Heute',fmt(day,{weekday:'long',day:'numeric',month:'long'}),html]},
cal:()=>{if(!data.calendar)return['Kalender','',empty('Der Kalender ist am Mac nicht für das iPhone ausgewählt.')]
  const all=calView(),events=all.filter(e=>!e.holiday),holidays=new Map(all.filter(e=>e.holiday).map(e=>[e.day,e.title]))
  const day=state.day||data.today,monday=shift(day,-((new Date(day+'T12:00:00Z').getUTCDay()+6)%7)),week=[0,1,2,3,4,5,6].map(i=>shift(monday,i))
  // Punkte je Tag in der Farbe der Kategorie (Arbeit, Uni, Freizeit), höchstens drei, dazu der Feiertag als eigene Markierung.
  const dots=d=>{const cats=[...new Set(events.filter(e=>e.day===d).map(e=>e.category||'other'))].slice(0,3);return`<span class="dots">${cats.map(c=>`<i data-c="${esc(c)}"></i>`).join('')}${remindersOn(d).length?'<i data-c="reminder"></i>':''}</span>`}
  const dayBtn=(d,label,cls='')=>`<button class="${cls}" data-day="${d}" aria-pressed="${d===day}"${holidays.has(d)?' data-holiday title="'+esc(holidays.get(d))+'"':''}${d===data.today?' data-today':''}>${label}<b>${Number(d.slice(8))}</b>${dots(d)}</button>`
  const holidayBand=d=>holidays.has(d)?`<p class="holiday-band">Feiertag · ${esc(holidays.get(d))}</p>`:''
  const dayList=d=>{const list=events.filter(e=>e.day===d);return holidayBand(d)+(list.length?card(list.map(event)):`<p class="free">Keine Termine</p>`)+(remindersOn(d).length?section('Erinnerungen',remBand(d)):'')}
  // Eine Zeile zum Blättern: zurück, Zeitraum, vor; „Heute“ nur, wenn man woanders ist.
  const pager=(label,attr,by,here)=>`<div class="calnav"><button class="iconbtn" ${attr}="-${by}" aria-label="Zurück blättern">${icon('back',18)}</button><b>${esc(label)}</b>${here?'':'<button class="pillbtn" data-move="0">Heute</button>'}<button class="iconbtn" ${attr}="${by}" aria-label="Weiter blättern">${icon('chevron',18)}</button></div>`
  // „+“ sitzt oben in der Leiste neben dem Zahnrad (HIG toolbars.md: Aktionen der Ansicht gehören in die Leiste).
  const propose=''
  const view=at()
  let body
  if(view===2){
    // Monat: der ganze Monat als Kalender, darunter die Termine des gewählten Tages.
    const first=day.slice(0,8)+'01',start=shift(first,-((new Date(first+'T12:00:00Z').getUTCDay()+6)%7))
    const cells=[];for(let d=start;cells.length<42&&(cells.length<35||d.slice(0,7)===first.slice(0,7));d=shift(d,1))cells.push(d)
    while(cells.length%7)cells.push(shift(cells[cells.length-1],1))
    // Jede Zelle zeigt Tag, Feiertag und die Termine als kleine, anklickbare Leisten in der Kategoriefarbe.
    // Wie im Apple Kalender: die Leisten sind nur Vorschau, Antippen wählt den Tag; darunter stehen die Einträge in voller Größe.
    const chip=e=>`<i class="mbar" data-c="${esc(e.category||'')}"></i>`
    const cell=d=>{const list=events.filter(e=>e.day===d),cls=[d.slice(0,7)!==first.slice(0,7)?'out':'',d===day?'sel':''].filter(Boolean).join(' ')
      return`<div class="mcell ${cls}" role="button" tabindex="0" aria-label="${esc(fmt(d,{weekday:'long',day:'numeric',month:'long'}))}${holidays.has(d)?', '+esc(holidays.get(d)):''}, ${plural(list.length,'Termin','Termine')}" data-day="${d}"${holidays.has(d)?' data-holiday':''}${d===data.today?' data-today':''}><b>${Number(d.slice(8))}</b>${remindersOn(d).length?'<i class="rdot"></i>':''}${list.slice(0,3).map(chip).join('')}${list.length>3?`<span class="more">+${list.length-3}</span>`:''}</div>`}
    body=`${pager(fmt(day,{month:'long',year:'numeric'}),'data-mmove',1,day.slice(0,7)===data.today.slice(0,7))}
      <div class="month big"><div class="mhead">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(w=>`<span>${w}</span>`).join('')}</div>${cells.map(cell).join('')}</div>`
      +section(fmt(day,{weekday:'long',day:'numeric',month:'long'}),dayList(day))
  }else{
    const strip=`${pager(monday.slice(5,7)===week[6].slice(5,7)?`${Number(monday.slice(8))}. bis ${fmt(week[6],{day:'numeric',month:'long'})}`:`${short(monday)} bis ${short(week[6])}`,'data-move',7,day===data.today)}<div class="week">${week.map(d=>dayBtn(d,esc(fmt(d,{weekday:'short'})))).join('')}</div>`
    // Woche: genau Montag bis Sonntag, jeder Tag mit seinen Terminen. Tag: nur der gewählte Tag.
    const weekDay=d=>{const list=events.filter(e=>e.day===d);return section(fmt(d)+(holidays.has(d)?' · '+esc(holidays.get(d)):''),(list.length?card(list.map(event)):`<p class="free">Keine Termine</p>`)+remBand(d))}
    // Laufende Woche: ab heute; die vergangenen Tage bleiben zugeklappt erreichbar.
    const gone=week.includes(data.today)?week.filter(d=>d<data.today):[]
    body=strip+(view===1?(gone.length?`<div class="card">${fold('week:gone','Vergangene Tage',`${fmt(gone[0],{weekday:'short'})}${gone.length>1?' bis '+fmt(gone.at(-1),{weekday:'short'}):''}`,gone.map(weekDay).join(''))}</div>`:'')+week.filter(d=>!gone.includes(d)).map(weekDay).join(''):dayList(day))
  }
  return['Kalender',fmt(day,{month:'long',year:'numeric'}),seg(['Tag','Woche','Monat'])+propose+body]},
tasks:()=>{if(!data.tasks)return['Aufgaben','',empty('Aufgaben sind am Mac nicht für das iPhone ausgewählt.')]
  const ids=Object.keys(areaNames),pick=ids[at('tasks')],day=today(),open_=tasksView(),late=open_.filter(t=>t.due&&t.due<day).sort((a,b)=>a.due<b.due?-1:1),list=open_.filter(t=>t.area===pick&&!(t.due&&t.due<day))
  const taskRow=t=>{const on=taskDone(t.id);return`<div class="row${on?' done':''}">${bar(areaColor[t.area])}${check(on,`data-flag="task|${esc(t.id)}"`,t.title)}<button class="open" data-sheet="task:${esc(t.id)}">${inner(t.title,[t.due?(days(t.due)<2?until(t.due)[0].toUpperCase()+until(t.due).slice(1):fmt(t.due)):'',t.due&&t.due<day?areaNames[t.area]:'',t.source].filter(Boolean).join(' · '),'').replace('<small>',t.due&&days(t.due)<0?'<small class="late">':'<small>')}</button></div>`}
  const parts=[['Heute',t=>t.due===day],['Nächste 7 Tage',t=>t.due>day&&days(t.due)<=7],['Später',t=>t.due&&days(t.due)>7],['Ohne Frist',t=>!t.due]]
  return['Aufgaben',`${openTasks().length} offen`,(late.length?section('Überfällig',card(late.map(taskRow))):'')+seg(ids.map(id=>areaNames[id]+count(openTasks().filter(t=>t.area===id).length)),'tasks')+waiting()+(list.length?parts.map(([name,fits])=>{const hit=list.filter(fits);return hit.length?section(name,card(hit.map(taskRow))):''}).join(''):emptyNext(late.some(t=>t.area===pick)?'Sonst nichts offen':'Alles erledigt',late.some(t=>t.area===pick)?'Das Überfällige steht oben.':`In ${areaNames[pick]} ist nichts offen.`,can('tasks')?`<button class="secondary" data-sheet="tasknew:${pick}">${icon('plus',17)} Neue Aufgabe</button>`:''))]},
reminders:()=>{if(!data.reminders)return['Erinnerungen','',empty('Erinnerungen sind am Mac nicht für das iPhone ausgewählt.')]
  const all=remindersView(),ids=['all',...Object.keys(remKinds)],pick=ids[at('reminders')],list=pick==='all'?all:all.filter(r=>r.kind===pick),day=today()
  const parts=[['Überfällig',r=>r.due<day],['Heute',r=>r.due===day],['Morgen',r=>r.due===shift(day,1)],['Nächste 7 Tage',r=>r.due>shift(day,1)&&days(r.due)<=7],['Später',r=>days(r.due)>7]]
  const late=all.filter(r=>r.due<day).length
  return['Erinnerungen',`${all.filter(r=>r.due===day).length} heute${late?' · '+late+' überfällig':''}`,chips_([['Alle',all.length],...Object.values(remKinds).map(([n],x)=>[n,all.filter(r=>r.kind===Object.keys(remKinds)[x]).length])],'reminders')+waiting()
    +(list.length?parts.map(([name,fits])=>{const hit=list.filter(fits);return hit.length?section(name,card(hit.map(remRow))):''}).join(''):emptyNext('Nichts offen',pick==='all'?'Lege eine Erinnerung an oder sag im Pilot-Chat „Erinner mich morgen um 9 an …“.':'In dieser Liste steht gerade nichts.',can('reminders')?`<button class="secondary" data-sheet="remnew:${pick==='all'?'':pick}">${icon('plus',17)} Neue Erinnerung</button>`:''))]},
news:()=>{const n=data.news?.items||[],names=[...new Set(n.map(x=>x.category))],pick=names[at()-1]
  if(!n.length)return['News','',emptyNext('Noch kein Briefing','Das Nachrichten-Briefing entsteht am Mac im Bereich News und kommt mit dem nächsten Abgleich hierher.')]
  return['News',data.news?.created?'Briefing vom '+new Date(data.news.created).toLocaleDateString('de-DE'):'Kein Briefing',seg(['Alle',...names.map(x=>esc(x[0].toUpperCase()+x.slice(1)))])+(()=>{const list=n.filter(x=>!pick||x.category===pick),[first,...rest]=list,link=x=>x.url?`<p><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Quelle öffnen</a></p>`:'',cat=x=>x.category?x.category[0].toUpperCase()+x.category.slice(1):''
    return(first?`<article class="card pad lead-story body"><small>${esc(cat(first))} · Wichtigste Meldung</small><b>${esc(first.headline)}</b><p>${esc(first.details||first.summary)}</p><small>${esc(first.source)}</small>${link(first)}</article>`:'')+(rest.length?card(rest.map(x=>fold('news:'+x.headline,x.headline,[pick?'':cat(x),x.source].filter(Boolean).join(' · '),`<p>${esc(x.summary)}</p><p>${esc(x.details)}</p>${link(x)}`))):'')})()]},
more:()=>{const tile=(p,i,n,s)=>`<button class="tile" data-go="${p}"><i>${icon(i)}</i><b>${n}</b><small>${esc(isLocked(pageArea[p])?'mit Code':s)}</small></button>`,have=(k,x)=>data[k]||isLocked(k)?x:''
  return['Mehr','Alle weiteren Bereiche',searchBar+`<h2>Planen</h2><div class="tiles">${have('travel',tile('travel','plane','Urlaubsplaner',plural(data.travel?.length,'Reise','Reisen')))}${have('projects',tile('projects','folder','Projekte',`${data.projects?.length} aktiv`))}${have('uni',tile('uni','cap','Unirechner',`Schnitt ${data.uni?.average||'–'}`))}${have('jobs',tile('jobs','briefcase','Bewerbungen',`${data.jobs?.length} gesamt`))}${have('inbox',tile('inbox','inbox','Posteingang',`${data.inbox?.length} wichtig`))}</div><h2>Persönlich</h2><div class="tiles">${have('shop',tile('shop','basket','Einkauf',`${data.shop?shop().list.length:0} auf der Liste`))}${have('orders',tile('orders','parcel','Bestellungen',`${data.orders?.length} gesamt`))}${have('money',tile('money','wallet','Finanzen','mit Depot'))}${have('wardrobe',tile('wardrobe','shirt','Outfit-Assistent',data.wardrobe?[plural(wardrobeView().length,'Teil','Teile'),data.outfits?.looks.length&&plural(outfitsView().looks.length,'Look','Looks')].filter(Boolean).join(' · '):''))}</div><h2>LifePilot</h2><div class="tiles">${can('pilot')?`<button class="tile" data-act="chat"><i>${icon('leaf')}</i><b>Pilot-Chat</b><small>${offline?'Mac nicht erreichbar':'Schreiben oder sprechen'}</small></button>`:''}${tile('settings','gear','Einstellungen','Profil, Mitteilungen')}</div>`]},

shop:()=>{const s=shop(),tab=at('shop')
  const adder=(kind,name)=>`<form class="adder grocery" data-form="${kind}"><input name="name" placeholder="${name}" aria-label="${name}" maxlength="90" autocomplete="off"><input name="amount" class="amount" inputmode="decimal" placeholder="Menge" aria-label="Menge" maxlength="8" autocomplete="off"><select name="unit" class="unit" aria-label="Einheit">${units.map(u=>`<option>${u}</option>`).join('')}</select><button aria-label="Hinzufügen">${icon('plus')}</button></form>`
  let html=''
  if(tab===0){
    const bought=s.list.filter(i=>i.checked)
    const ware=i=>{const [,name,emoji]=groups.find(g=>g[0]===catOf(i));return`<div class="ware${i.checked?' on':''}"><button class="pickware" data-check="${esc(i.id)}" aria-pressed="${Boolean(i.checked)}" aria-label="${esc(i.name)}${i.quantity?', '+esc(i.quantity):''}, ${name}"><i>${i.checked?icon('check',26):esc(i.emoji||emoji)}</i><b>${esc(i.name)}</b><small>${esc([i.quantity,i.note].filter(Boolean).join(' · '))}</small></button><button class="wareedit" data-sheet="list:${esc(i.id)}" aria-label="${esc(i.name)} bearbeiten">⋯</button></div>`}
    // Je Abteilung ein Regal, Erledigtes sammelt sich am Ende im Wagen.
    const aisle=(name,items)=>items.length?`<section class="aisle" data-n="${name==='Im Wagen'?3:Math.min(3,items.length)}"><h2>${esc(name)}${items.length>1?count(items.length):''}</h2>${items.map(ware).join('')}</section>`:''
    const shelf_=groups.map(([id,name])=>aisle(name,s.list.filter(i=>!i.checked&&catOf(i)===id))).join('')+aisle('Im Wagen',bought),shelf=shelf_&&`<div class="shelves">${shelf_}</div>`
    html=adder('shop','Neuer Artikel')+(shelf||emptyNext('Liste ist leer','Tippe oben einen Artikel ein. Die Abteilung sortiert LifePilot selbst.'))+
      `<div class="dock"${s.list.length?'':' hidden'}><button class="primary" data-act="checkout"${bought.length?'':' disabled'}>Einkauf beenden${bought.length?` · ${bought.length}`:''}</button></div>`
  }else if(tab===1){
    html=adder('stock','Neuer Vorrat')+(Object.entries(places).map(([id,name])=>{const hit=s.stock.filter(i=>i.location===id).sort((a,b)=>a.name.localeCompare(b.name,'de'));return hit.length?section(name,card(hit.map(i=>`<button class="row" data-sheet="stock:${esc(i.id)}">${inner((i.emoji?i.emoji+'  ':'')+i.name,i.expiry?'haltbar bis '+short(i.expiry):'',`${esc(i.quantity)}${i.status!=='stocked'?pill(stockStates[i.status],'warn'):''}`)}<span class="next">${icon('edit',15)}</span></button>`))):''}).join('')||emptyNext('Noch kein Vorrat','Beende einen Einkauf oder trag oben ein, was du zu Hause hast.'))
  }else html=s.recipes.length?card(s.recipes.map(r=>r.waiting?row(r.title,'wartet auf den Mac'):row(r.title,[r.servings?plural(r.servings,'Portion','Portionen'):'',plural(r.ingredients.length,'Zutat','Zutaten')].filter(Boolean).join(' · '),'',undefined,'recipe:'+r.id))):emptyNext('Noch keine Rezepte','Schreib eins auf oder lass dir am Mac etwas aus deinem Vorrat vorschlagen.',can('shop')?`<button class="secondary" data-sheet="newrecipe:">${icon('plus',17)} Neues Rezept</button>`:'')
  return['Einkauf',tab===1?plural(s.stock.length,'Artikel im Vorrat','Artikel im Vorrat'):tab===2?plural(s.recipes.length,'Rezept','Rezepte'):`${s.list.filter(i=>!i.checked).length} offen`,seg(['Liste','Vorrat','Rezepte'],'shop')+waiting()+html]},
recipe:()=>{const r=shop().recipes.find(i=>i.id===state.id);if(!r)return['Rezept','',empty('Dieses Rezept gibt es nicht mehr.')]
  const missing=r.ingredients.filter(i=>!i.have)
  return[r.title,'Rezept',`<div class="card"><div class="row"><span class="t"><b>Portionen</b></span><span class="stepper"><button data-servings="${r.servings-1}" aria-label="Weniger Portionen"${r.servings<=1?' disabled':''}>−</button><b>${r.servings||'–'}</b><button data-servings="${(r.servings||0)+1}" aria-label="Mehr Portionen"${r.servings>=24?' disabled':''}>+</button></span></div></div>`+
    section('Zutaten',card(r.ingredients.map((i,n)=>`<div class="row">${check(i.have,`data-recipe="ingredients:${n}"`,i.name)}<span class="t"><b>${esc(i.name)}</b></span><span class="end">${esc(i.quantity)}</span></div>`)))+
    `<button class="secondary" data-act="missing"${missing.length?'':' disabled'}>${missing.length?`${plural(missing.length,'fehlende Zutat','fehlende Zutaten')} auf die Einkaufsliste`:'Alles vorhanden'}</button>`+
    section('Zubereitung',card(r.steps.map((s,n)=>`<div class="row top${s.done?' done':''}">${check(s.done,`data-recipe="steps:${n}"`,`Schritt ${n+1}`)}<span class="t"><p>${esc(s.text)}</p></span></div>`)))+
    (r.url?`<p class="note"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Quelle öffnen</a></p>`:'')+(can('shop')?`<div class="twin"><button class="secondary" data-sheet="newrecipe:${esc(r.id)}">${icon('edit',17)} Bearbeiten</button><button class="danger" data-act="drop-recipe">Löschen</button></div>`:'')]},

travel:()=>{const trips=data.travel||[],day=today(),coming=trips.filter(t=>t.end>=day),past=trips.filter(t=>t.end<day).reverse()
  const trip=t=>`<button class="cardlink" data-go="trip:${esc(t.id)}"><span class="head"><b>${esc(t.destination)}</b>${t.end<day?pill('vorbei'):t.start<=day?pill('läuft','good'):pill(until(t.start),'good')}</span><small>${esc(fmt(t.start,{day:'numeric',month:'short'}))} – ${esc(fmt(t.end,{day:'numeric',month:'short',year:'numeric'}))}${t.people?' · '+plural(t.people,'Person','Personen'):''}</small>${t.packing.some(p=>tripDone(t.id,p))?bars(t.packing.filter(p=>tripDone(t.id,p)).length,t.packing.length,'Gepackt'):''}</button>`
  // Die nächste Reise groß, mit Countdown und dem, was noch zu tun ist.
  const next_=t=>{const open=t.checklist.filter(c=>!tripDone(t.id,c)).length,packed=t.packing.filter(p=>tripDone(t.id,p)).length
    return`<button class="hero triphero" data-go="trip:${esc(t.id)}">${picture(t.picture)?`<img src="${picture(t.picture)}" alt="">`:''}<span>${t.start<=day?'Läuft gerade':'Nächste Reise'}</span><b class="big">${esc(t.destination.split(',')[0])}</b><span>${esc(fmt(t.start,{day:'numeric',month:'long'}))} bis ${esc(fmt(t.end,{day:'numeric',month:'long'}))}${t.people?' · '+plural(t.people,'Person','Personen'):''}</span><strong>${esc(t.start<=day?'noch '+plural(days(t.end)+1,'Tag','Tage'):until(t.start))}</strong>${t.packing.length?bars(packed,t.packing.length,'Gepackt')+`<span>${packed} von ${t.packing.length} gepackt${open?' · '+open+' Vorbereitungen offen':''}</span>`:''}</button>`}
  return['Urlaubsplaner',plural(trips.length,'Reise','Reisen'),ops.filter(o=>o.type==='trip.create').map(o=>`<div class="card">${row(o.destination,'wartet auf den Mac',pill('neu','good'))}</div>`).join('')+(coming.length?next_(coming[0])+(coming.length>1?section('Danach',coming.slice(1).map(trip).join('')):''):'')+(past.length?section('Vergangen',past.map(trip).join('')):'')||(ops.some(o=>o.type==='trip.create')?'':emptyNext('Keine Reise geplant','Ziel und Zeitraum reichen. Packliste und Vorbereitung legt LifePilot dazu an.',can('travel')?`<button class="secondary" data-sheet="tripnew:">${icon('plus',17)} Neue Reise</button>`:''))]},
trip:()=>{const base=(data.travel||[]).find(x=>x.id===state.id);if(!base)return['Reise','',empty('Diese Reise gibt es nicht mehr.')]
  const t=tripView(base),edit=can('travel'),tab=at(),photo=picture(t.picture)
  const packed=t.packing.filter(p=>tripDone(t.id,p)).length
  let html=''
  // Tagespunkte antippen: verschieben oder entfernen; Tagestitel lässt sich umbenennen. Feste Buchungen bleiben am Mac.
  const activity=a=>{const body=`${badge(a.icon||'pin')}<span class="t"><b>${esc(edit&&!a.fixed&&a.id&&a.short||a.text)}</b></span>`
    return edit&&!a.fixed&&a.id?`<button class="row stop" data-sheet="act:${esc(t.id)}|${esc(a.id)}">${body}<span class="next">${icon('edit',15)}</span></button>`:`<div class="row stop">${body}</div>`}
  const day_=d=>t.bookings.filter(b=>b.date===d.date&&b.status==='confirmed').sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')).map(b=>`<div class="row stop">${badge(b.icon||'ticket',b.tone)}<span class="t"><b>${esc(b.name)}</b><small>${esc(b.time||'Zeit offen')}</small></span></div>`).join('')+(periods.map(p=>{const list=d.activities.filter(a=>a.period===p);return list.length?`<h3 class="period" data-tone="${periodTone[p]}">${icon(periodIcon[p],16)}${p}</h3>${list.map(activity).join('')}`:''}).join('')||'<p>Noch offen.</p>')
  const now=today(),plain=d=>!d.title||d.title==='Zeit vor Ort'
  if(tab===0)html=card(t.days.map((d,n)=>`<details data-k="day:${esc(t.id+n)}"${state.open.has('day:'+t.id+n)?' open':''}><summary class="row"><span class="tdate"${d.date===now?' data-today':''}><small>${esc(fmt(d.date,{weekday:'short'}))}</small><b>${Number(d.date.slice(8))}</b></span>${inner(plain(d)?fmt(d.date,{weekday:'long'}):d.title,d.activities.length?plural(d.activities.length,'Punkt','Punkte'):'Noch frei')}<span class="next">${icon('chevron',16)}</span></summary><div class="body">${day_(d)}${edit?`<button class="link" data-sheet="dtitle:${esc(t.id)}|${d.date}">Tagestitel ändern</button>`:''}</div></details>`),'Noch kein Tagesplan.')
  if(tab===4)html=t.bookings.length?card([...t.bookings].sort((a,b)=>(a.date+(a.time||'99')).localeCompare(b.date+(b.time||'99'))).map(b=>`<div class="row">${badge(b.icon||'ticket',b.tone)}<span class="t"><b>${esc(b.name||b.kind)}</b><small>${esc([b.date&&short(b.date)+(b.until?'–'+short(b.until):''),b.time].filter(Boolean).join(' · '))}</small>${b.location?`<small>${esc([b.origin,b.location].filter(Boolean).join(' → '))}</small>`:''}</span><span class="end">${pill(bookingState[b.status],b.status==='confirmed'?'good':'warn')}</span></div>`))+'<p class="note">Buchungsnummern und Unterlagen bleiben am Mac.</p>':emptyNext('Noch keine Buchungen','Bestätigungen aus deinen Mails erkennt der Mac von selbst.')
  if(tab===1){const names=[...new Set(t.packing.map(p=>p.category))];html=(t.packing.length?`<div class="card pad"><b>${packed} von ${t.packing.length} gepackt</b>${bars(packed,t.packing.length)}</div>`:'')+(names.map(n=>{const list=t.packing.filter(p=>p.category===n);return`<h2 class="cat">${badge(list[0].icon||'briefcase',list[0].tone)}${esc(n||'Sonstiges')}</h2>`+card(list.map(p=>tick(`trip|${t.id}|${p.id}`,p.text,p.quantity>1?p.quantity+' Stück':'',tripDone(t.id,p))))}).join('')||empty('Keine Packliste.'))}
  if(tab===2)html=card(t.checklist.map(c=>`<div class="tasked">${badge(c.icon||'listtodo',c.tone)}${tick(`trip|${t.id}|${c.id}`,c.text,'',tripDone(t.id,c))}${c.detail?`<details data-k="info:${esc(c.id)}"${state.open.has('info:'+c.id)?' open':''}><summary aria-label="Erklärung zu ${esc(c.text)}">${icon('chevron',16)}</summary><p>${esc(c.detail)}</p></details>`:''}</div>`),'Nichts vorzubereiten.')
  if(tab===3)html=tripTips(t,edit)
  return[t.destination,`${fmt(t.start,{day:'numeric',month:'short'})} – ${fmt(t.end,{day:'numeric',month:'short'})}`,`<div class="ticket${photo?' photo':''}">${photo?`<img src="${photo}" alt="">`:''}<span>${icon('plane',26)}</span><div><b>${t.end<now?'Vorbei':t.start<=now?'Du bist unterwegs':until(t.start)[0].toUpperCase()+until(t.start).slice(1)}</b><small>${esc([plural(t.days.length,'Tag','Tage'),t.people?plural(t.people,'Person','Personen'):''].filter(Boolean).join(' · '))}</small></div></div>`+seg(['Plan','Packen','Vorher','Tipps','Buchungen'])+waiting()+html]},

// Noten lassen sich eintragen, auch ohne Verbindung; Kurse und Regeln pflegt man am Mac.
uni:()=>{const u=data.uni&&uniView();if(!u)return['Unirechner','',emptyNext('Noch keine Kurse','Richte den Unirechner am Mac ein, dann stehen Schnitt und Noten auch hier.')]
  const goal=u.goal?({reached:`Ziel ${u.goal.grade} erreicht`,impossible:`Ziel ${u.goal.grade} nicht mehr erreichbar`,possible:`Ziel ${u.goal.grade}: noch Ø ${u.goal.need||'–'} nötig`})[u.goal.state]:'Kein Ziel gesetzt'
  const grade=c=>c.grade?`<strong>${esc(c.grade)}</strong>`:c.passed?pill('bestanden','good'):'offen'
  return['Unirechner',`${u.ects} von ${u.target} ECTS`,`<div class="hero"><span>Aktueller Schnitt</span><b class="big">${esc(u.average)}</b><span>${esc([u.exact&&'genau '+u.exact,'bestmöglich '+u.best].filter(Boolean).join(' · '))}</span>${bars(u.ects,u.target,'Erreichte ECTS')}<span>${esc(goal)}</span></div>`
    +(u.trend.length>1?section('Notenverlauf',`<div class="card pad">${trendBars(u.trend)}</div>`):'')
    +section('Semester',card(u.semesters.map(s=>{const p=u.trend.find(x=>x.semester===s.semester),open=s.courses.filter(c=>!c.grade&&!c.passed).length
      return fold('uni:'+s.semester,`${s.semester}. Semester`,[s.name,open?open+' offen':''].filter(Boolean).join(' · '),s.courses.map(c=>can('uni')&&c.edit?`<button class="row" data-sheet="grade:${esc(c.id)}">${inner(c.name,`${c.ects} ECTS${c.waiting?' · wartet auf den Mac':''}`,grade(c))}<span class="next">${icon('chevron',16)}</span></button>`:row(c.name,`${c.ects} ECTS`,grade(c))).join(''),p?`<span class="nowrap">Ø ${esc(p.average.toFixed(2).replace('.',','))}</span>`:'')})))]},
projects:()=>{const all=data.projects?projectsView():[],ids=['uni','arbeit','privat'],pick=ids[at('projects')],list=all.filter(p=>p.area===pick)
  return['Projekte',`${all.length} aktiv`,seg(ids.map(id=>areaNames[id]+count(all.filter(p=>p.area===id).length)),'projects')+(list.map(p=>{const done=p.steps.filter(s=>s.done).length,next=p.steps.find(s=>!s.done)
    return`<button class="cardlink" ${p.waiting?'disabled':`data-go="project:${esc(p.id)}"`}><span class="head"><b>${esc(p.title)}</b>${p.waiting?pill('wartet'):p.date?pill(until(p.date),days(p.date)<8?'warn':''):''}</span>${bars(done,p.steps.length)}<small>${done} von ${p.steps.length} Schritten${p.date?' · bis '+esc(short(p.date)):p.approx?' · '+esc(p.approx):''}</small>${next?`<span class="nextstep"><small>Als Nächstes</small>${esc(next.title)}</span>`:''}</button>`}).join('')||emptyNext('Noch kein Projekt',`In ${areaNames[pick]} läuft gerade nichts.`,can('projects')?`<button class="secondary" data-sheet="projectnew:${pick}">${icon('plus',17)} Neues Projekt</button>`:''))]},
project:()=>{const p=(data.projects?projectsView():[]).find(x=>x.id===state.id);if(!p)return['Projekt','',empty('Dieses Projekt gibt es nicht mehr.')]
  const done=p.steps.filter(s=>s.done),todo=p.steps.filter(s=>!s.done),edit=can('projects')
  // Schritte am iPhone abhaken; neue Schritte anlegen. Feinheiten wie Phasen bearbeitest du am Mac.
  const step=s=>edit&&s.id?`<div class="row${s.done?' done':''}">${check(s.done,`data-step="${esc(s.id)}"`,s.title)}<span class="t"><b>${esc(s.title)}</b><small>${esc([s.phase,s.date?fmt(s.date):s.approx].filter(Boolean).join(' · '))}</small></span>${!s.done&&s.date?`<span class="end">${esc(until(s.date))}</span>`:''}</div>`
    :row(s.title,[s.phase,s.date?fmt(s.date):s.approx].filter(Boolean).join(' · '),s.done?pill('erledigt','good'):s.date?esc(until(s.date)):'')
  const adder=edit?`<form class="adder" data-form="step-new"><input name="title" placeholder="Neuer Schritt" aria-label="Neuer Schritt" maxlength="120" autocomplete="off"><input name="date" type="date" aria-label="Bis"><button aria-label="Hinzufügen">${icon('plus')}</button></form>`:''
  return[p.title,`${areaNames[p.area]} · Priorität ${priorities[p.priority]||''}`,stats([['Erledigt',`${done.length}/${p.steps.length}`],['Offen',String(todo.length)],['Ziel',p.date?short(p.date):p.approx||'offen']])+(p.description?`<p class="lead">${esc(p.description)}</p>`:'')+adder+section('Offene Schritte',card(todo.map(step),'Alles erledigt.'))+(done.length?`<div class="card">${fold('done:'+p.id,`Erledigt (${done.length})`,'',done.map(step).join(''))}</div>`:'')]},

jobs:()=>{const all=data.jobs?jobsView():[],tab=at('jobs'),[,states]=jobGroups[tab],edit=can('jobs')
  const change=j=>edit&&j.id?`<form class="inline" data-form="job-edit" data-id="${esc(j.id)}"><label>Status<select name="status">${Object.entries(jobStates).map(([v,n])=>`<option value="${v}"${j.status===v?' selected':''}>${n}</option>`).join('')}</select></label><label>Nachfassen am<input name="followUp" type="date" value="${esc(j.followUp)}"></label><button class="secondary">Speichern</button></form>`:''
  const way=['applied','reply','interview','offer'],dots=j=>{const at_=way.indexOf(j.status);return at_<0?'':`<span class="stage-dots" role="img" aria-label="Schritt ${at_+1} von 4">${way.map((x,i)=>`<i${i<=at_?' data-on':''}></i>`).join('')}</span>`}
  const job=j=>fold('job:'+j.company+j.role,j.role,j.company,dots(j)+change(j)+`<dl>${[['Ort',j.location],['Beworben am',j.applied&&fmt(j.applied,{day:'numeric',month:'long',year:'numeric'})],['Nachfassen',j.followUp&&`${fmt(j.followUp)} (${until(j.followUp)})`]].filter(x=>x[1]).map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${j.url?`<p><a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">Stelle öffnen</a></p>`:''}${edit&&j.id?`<button class="link risky" data-job-drop="${esc(j.id)}">Bewerbung löschen</button>`:''}`,j.followUp&&days(j.followUp)<=0&&tab<2?pill('Nachfassen','warn'):'')
  return['Bewerbungen',`${all.length} gesamt`,seg(jobGroups.map(([name,s])=>name+count(all.filter(j=>s.includes(j.status)).length)),'jobs')+(states.map(s=>{const hit=all.filter(j=>j.status===s);return hit.length?(states.length===1?card(hit.map(job)):section(jobStates[s],card(hit.map(job)))):''}).join('')||emptyNext('Hier ist gerade nichts',tab===0?'Trag deine nächste Bewerbung ein, dann erinnert dich LifePilot ans Nachfassen.':'Sobald sich ein Status ändert, steht sie hier.',edit&&tab===0?`<button class="secondary" data-sheet="job:">${icon('plus',17)} Neue Bewerbung</button>`:''))]},

orders:()=>{const all=data.orders?ordersView():[],active=all.filter(o=>!['closed','cancelled'].includes(o.status)),list=at('orders')?all.filter(o=>!active.includes(o)):active
  const order=o=>`<button class="cardlink" data-go="order:${esc(o.id)}"><span class="head"><b>${esc(o.merchant)}</b>${pill(stages[o.status],o.status==='return'?'warn':['shipping','review','delivered'].includes(o.status)?'good':'')}</span><small>${[plural(o.items.length,'Artikel','Artikel'),o.total!=null?euro(o.total):'',o.ordered?'bestellt '+short(o.ordered):''].filter(Boolean).map(esc).join(' · ')}</small>${o.items.some(i=>picture(i.picture))?`<span class="thumbs">${o.items.filter(i=>picture(i.picture)).slice(0,4).map(i=>`<img src="${esc(picture(i.picture))}" alt="">`).join('')}</span>`:''}${o.deadline&&o.status!=='closed'&&o.status!=='cancelled'?`<small class="hint">Rückgabe bis ${esc(fmt(o.deadline))} · ${esc(until(o.deadline))}</small>`:o.estimated&&!o.delivered?`<small class="hint">Erwartet ${esc(fmt(o.estimated))}</small>`:''}</button>`
  return['Bestellungen',`${active.length} aktiv`,seg(['Aktiv'+count(active.length),'Abgeschlossen'+count(all.length-active.length)],'orders')+(list.map(order).join('')||emptyNext('Keine Bestellungen',at('orders')?'Abgeschlossenes sammelt sich hier.':'Bestellmails erkennt der Mac von selbst.'))]},
order:()=>{const o=(data.orders?ordersView():[]).find(x=>x.id===state.id);if(!o)return['Bestellung','',empty('Diese Bestellung gibt es nicht mehr.')]
  const edit=can('orders')&&o.status!=='cancelled'
  // Je nach Stand: angekommen → behalten oder zurückschicken → abgegeben.
  // „Für jemand anderen“: wird gebucht, kommt aber nicht in den Kleiderschrank.
  const acts=i=>!edit||!i.id?'':!i.arrived?'':i.decision==='pending'?`<span class="mini"><button data-order="${esc(i.id)}" data-action="kept">Behalten</button><button data-order="${esc(i.id)}" data-action="return">Zurückgeben</button></span><button class="link slim" data-order="${esc(i.id)}" data-action="kept_other">Für jemand anderen</button>`
    :i.decision==='return'?`<span class="mini"><button data-order="${esc(i.id)}" data-action="returned">Abgegeben</button><button data-order="${esc(i.id)}" data-action="kept">Doch behalten</button></span>`
    :i.decision==='kept'?`<details class="slim" data-k="dec:${esc(i.id)}"${state.open.has('dec:'+i.id)?' open':''}><summary class="link slim">Ändern</summary><span class="mini">${i.forOther?`<button data-order="${esc(i.id)}" data-action="kept">In meinen Kleiderschrank</button>`:`<button data-order="${esc(i.id)}" data-action="kept_other">Nicht für mich</button>`}<button data-order="${esc(i.id)}" data-action="return">Zurückgeben</button></span></details>`:''
  const arrive=edit&&o.items.some(i=>!i.arrived)?`<button class="secondary" data-order="" data-action="received">Ist angekommen</button>`:''
  // Rückgabefrist: automatisch aus Mail und Shopregeln ermittelt, hier jederzeit änderbar.
  const due=edit&&(o.deadline||o.deadlineNote||o.items.some(i=>i.decision==='pending'||i.decision==='return'))?section('Rückgabefrist',`<form class="card pad inline" data-form="order-deadline"><label>Rückgabe bis<input type="date" name="day" value="${esc(o.deadline||'')}" required></label>${o.deadlineNote?`<p class="note">Automatisch ermittelt: ${esc(o.deadlineNote)}</p>`:''}<button class="secondary">Frist speichern</button>${o.deadline?`<label class="row switchrow"><span class="t"><b>In den Kalender eintragen</b><small>${o.reminder&&o.reminderDay?'Termin „Retoure abgeben“ am '+esc(short(o.reminderDay))+', mit Mitteilung. Verschwindet, sobald alles erledigt ist.':'Drei Tage vor Fristende als Termin, mit Mitteilung aufs iPhone.'}</small></span><input type="checkbox" class="switch" data-order-reminder${o.reminder?' checked':''}></label>`:''}</form>`):''
  const way=[['Bestellt',o.ordered],['Versendet',o.shipped],[o.delivered||!o.estimated?'Zugestellt':'Erwartet',o.delivered||o.estimated],['Rückgabe bis',o.deadline],['Storniert',o.cancelled]].filter(x=>x[1])
  const facts=[['Summe',o.total!=null?euro(o.total):''],['Erstattung',o.refund?euro(o.refund)+(o.refundOn?' am '+short(o.refundOn):''):''],['Bestellnummer',o.reference],...o.tracking.map(t=>['Sendungsnummer',t])].filter(x=>x[1])
  return[o.merchant,stages[o.status]||'',`<div class="card pad"><ol class="way">${way.map(([n,d],i)=>`<li${(n==='Erwartet'||n==='Rückgabe bis')?' class="open"':''}><b>${n}</b><span>${esc(fmt(d,{weekday:'short',day:'numeric',month:'short'}))}</span></li>`).join('')}</ol></div>`+
    section(plural(o.items.length,'Artikel','Artikel'),card(o.items.map(i=>`<div class="item">${picture(i.picture)?`<img src="${esc(picture(i.picture))}" alt="${esc(i.name)}">`:`<span class="nopic">${icon('parcel',26)}</span>`}<span class="t"><b>${esc(i.name)}</b><small>${esc([i.brand,i.color,i.size&&'Größe '+i.size].filter(Boolean).join(' · '))}</small><span class="line">${i.cents!=null?`<strong>${euro(i.cents)}</strong>`:''}${pill(!i.arrived&&i.decision==='pending'?(o.status==='cancelled'?'Storniert':'Noch nicht da'):i.forOther?'Für jemand anderen':decisions[i.decision],i.decision==='kept'?'good':i.decision==='return'?'warn':'')}</span>${acts(i)}</span></div>`),'Keine Artikel erkannt.'))+arrive+due+
    (facts.length?section('Details',`<div class="card"><dl>${facts.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>`):'')]},

wardrobe:()=>{const tab=at('wardrobe'),v=outfitsView(),all=wardrobeView()
  const views=[studioTab,closetTab,looksTab,tripTab,scentTab,saleTab]
  return['Outfit-Assistent',[plural(all.length,'Teil','Teile'),v.looks.length&&plural(v.looks.length,'Look','Looks')].filter(Boolean).join(' · '),
    outfitNav(tab,all,v)+waiting()+views[tab](v,all)]},
garment:()=>{const v=outfitsView(),old=v.sorted.find(x=>x.id===state.id),i=wardrobeView().find(x=>x.id===state.id)||old;if(!i)return['Kleidungsstück','',empty('Dieses Teil ist nicht mehr im Kleiderschrank.')]
  const facts=[['Art',i.type],['Farbe',i.color],['Marke',i.brand],['Größe',i.size]].filter(x=>x[1]),worn=v.looks.filter(l=>l.pieces.includes(i.id)),fixed=!String(i.id).startsWith('new-')
  return[i.title,i.waiting?'wartet auf den Mac':old?'Aussortiert':slots[i.slot]||'',`<div class="gpic big">${garmentImage(i)}</div>`+(old?'':fixed?`<button class="primary" data-act="look-with">${icon('spark',17)} Outfit damit erstellen</button>`:'')
    +(facts.length?`<div class="card"><dl>${facts.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>`:'')
    +(worn.length?section('In deinen Looks',lookGrid(worn)):'')
    +(!can('wardrobe')||!fixed?'':old?`<button class="secondary" data-act="garment-back">In den Schrank zurück</button>`:`<div class="twin"><button class="secondary" data-sheet="garment:${esc(i.id)}">${icon('edit',17)} Bearbeiten</button>${shotButton(i.photo?'Neues Foto':'Foto',i.id)}</div>${i.painted?`<button class="secondary" data-act="photo-back">Original zurückholen</button>`:data.paint&&i.photo?`<button class="secondary" data-act="paint-item">${icon('spark',17)} Produktbild erstellen</button>`:''}<div class="twin"><button class="secondary" data-act="sale-start">${icon('tag',17)} Verkaufen</button><button class="secondary" data-act="garment-sort">Aussortieren</button></div>`)]},
look:()=>{const l=outfitsView().looks.find(x=>x.id===state.id);if(!l)return['Look','',empty('Diesen Look gibt es nicht mehr.')]
  return[l.title,l.waiting?'wartet auf den Mac':'Gespeichert am '+fmt(l.saved,{day:'numeric',month:'long'}),board(l)+(l.own?'<p class="note">Dein Tragefoto bleibt auf dem Mac.</p>':'')+(can('wardrobe')&&!l.waiting?'<button class="danger" data-act="look-drop">Look löschen</button>':'')]},
scent:()=>{const x=outfitsView().scents.find(y=>y.id===state.id);if(!x)return['Duft','',empty('Diesen Duft gibt es nicht mehr.')]
  const g=x.guide||{},list=facts=>facts.filter(f=>f[1]).map(([a,b])=>`<div><small>${a}</small><p>${esc(b)}</p></div>`).join('')
  const more=list([['Charakter',g.character||x.profile],['Ideal für',g.purpose],['Wann',(x.times||[]).join(', ')||g.timing],['Duftnoten',x.notes],['Styling',x.pairing],['Größe',x.ml?x.ml+' ml':'']])
  return[x.name,x.waiting?'wartet auf den Mac':x.brand,`<div class="gpic big">${scentImage(x)}</div>`+(x.waiting?'<p class="note">Die Angaben sucht der Mac nach dem nächsten Abgleich.</p>':`<div class="card facts">${list([['Anlass',x.occasions.join(', ')],['Jahreszeit',x.seasons.length===4?'Ganzjährig':x.seasons.join(', ')],['Intensität',g.intensity]])}</div>`+(more?card([fold('scent:'+x.id,'Mehr zum Duft','',`<div class="facts inset">${more}</div>`)]):''))
    +(can('wardrobe')&&!x.waiting?`<div class="twin"><button class="danger" data-act="scent-drop">Löschen</button><button class="secondary" data-sheet="scent:${esc(x.id)}">${icon('edit',17)} Bearbeiten</button></div>`:'')]},
sale:()=>{const x=outfitsView().sales.find(y=>y.id===state.id);if(!x)return['Verkauf','',empty('Dieses Teil steht nicht mehr zum Verkauf.')]
  const hero=`<div class="gpic big">${garmentImage(x)}</div>`
  if(x.state==='sold')return[x.name,'Verkauft'+(x.sold?' am '+fmt(x.sold,{day:'numeric',month:'long'}):''),hero+stats([['Preis',x.asking?euro(x.asking):'nicht erfasst'],['Neupreis',x.original?euros(x.original):'–']])]
  return[x.name,x.waiting?'wartet auf den Mac':'Zum Verkauf seit '+fmt(x.created,{day:'numeric',month:'long'}),hero
    +`<div class="card price"><small>${x.asking?'Dein Preis':'Preisvorschlag'}</small><b>${esc(salePrice(x))}</b>${x.to?`<small>Üblich sind ${esc(euros(x.from))} bis ${esc(euros(x.to))}</small>`:''}${can('wardrobe')?`<button class="secondary" data-sheet="sale:${esc(x.id)}">${icon('edit',17)} Zustand und Preis</button>`:''}</div>`
    +(x.text?section('Inserat',`<div class="card listing"><b>${esc(x.title)}</b><p>${esc(x.text)}</p><button class="secondary" data-act="sale-copy">${icon('clip',17)} Text kopieren</button></div>`)+`<div class="twin"><a class="primary" href="https://www.vinted.de/items/new" target="_blank" rel="noopener noreferrer">Vinted öffnen</a><a class="secondary" href="https://www.kleinanzeigen.de/p-anzeige-aufgeben.html" target="_blank" rel="noopener noreferrer">Kleinanzeigen</a></div>`:empty('Den Inseratstext schreibt der Mac beim nächsten Abgleich.'))
    +(can('wardrobe')?`<div class="twin"><button class="secondary" data-act="sale-sold">Verkauft</button><button class="secondary" data-act="sale-stop">Doch behalten</button></div>`:'')]},
pilot:()=>{const asks=data.pilot||[],waitingAsks=ops.filter(o=>o.type==='pilot.ask'||o.type==='event.add')
  const form=can('pilot')?`<form class="ask" data-form="ask"><textarea name="text" rows="3" maxlength="600" placeholder="Zum Beispiel: Verschieb den Zahnarzt auf Freitag" aria-label="Auftrag an Pilot"></textarea><button class="primary">An Pilot senden</button></form><p class="note">Pilot bearbeitet den Auftrag am Mac. Änderungen bestätigst du dort unter „Wartet auf dein OK“.</p>`:''
  const pending=waitingAsks.map(o=>row(o.type==='event.add'?`Termin: ${o.title}`:o.text,'Wird beim nächsten Abgleich an den Mac geschickt',pill('wartet','warn')))
  return['Pilot','Aufträge vom iPhone',form+(pending.length?section('Noch nicht gesendet',card(pending)):'')+section('Aufträge',card(asks.map((a,n)=>fold('ask:'+n,a.text,`${new Date(a.at).toLocaleString('de-DE',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})} · ${a.state}`,`<p>${esc(a.answer||'Noch keine Antwort.')}</p>`,pill(a.state==='Erledigt'?'erledigt':a.state==='Wartet auf dein OK am Mac'?'dein OK':'',a.state==='Erledigt'?'good':'warn'))),'Noch keine Aufträge.'))]},
inbox:()=>['Posteingang','Wichtige Nachrichten',(data.inbox||[]).length?card((data.inbox||[]).map((m,n)=>`<button class="row" data-sheet="mail:${n}"><span class="kind">${icon(mailIcon(m),18)}</span>${inner(m.subject,m.from||m.preview,esc(short(m.day)))}<span class="next">${icon('chevron',16)}</span></button>`)):emptyNext('Alles gelesen','Neue Mails prüft der Mac von selbst.')],

money:()=>{const m=data.money?moneyView():null;if(!m)return['Finanzen','',empty('Finanzen sind am Mac nicht für das iPhone ausgewählt.')]
  const tab=at('money'),tabs_=seg(['Übersicht','Ausgaben','Depot'],'money')+waiting()
  if(tab===2)return['Finanzen','Depot',tabs_+depot(m.depot)]
  const pick=at('month'),month=m.months[pick]||m.months[0]
  const flip=(i,name,cls)=>`<button class="iconbtn ${cls}" data-seg="${i}" data-seg-name="month" aria-label="${name}"${m.months[i]?'':' disabled'}>${icon('chevron',18)}</button>`,chooser=`<div class="calnav">${flip(pick+1,'Vorheriger Monat','prev')}<b>${esc(monthName(month.month))}</b>${flip(pick-1,'Nächster Monat','')}</div>`
  const of=kind=>month.entries.filter(e=>e.kind===kind)
  const entry=e=>can('money')&&e.id&&e.kind!=='income'?`<button class="row" data-sheet="money:${esc(e.id)}|${esc(e.month)}">${inner(e.title,[e.category,e.date?short(e.date):e.day?`am ${e.day}.`:''].filter(Boolean).join(' · '),`<b class="amount">${euro(e.cents)}</b>`)}</button>`:row(e.title,[e.category,e.date?short(e.date):e.day?`am ${e.day}.`:'',e.yearly?'anteilig, jährlich':''].filter(Boolean).join(' · '),`<b class="amount">${euro(e.cents)}</b>`)
  const block=(id,name,list,total)=>list.length?fold(id,name,plural(list.length,'Posten','Posten'),list.map(entry).join(''),`<b class="amount">${euro(total)}</b>`):''
  if(tab===0){
    const parts=[['Fixkosten',month.fixed],['Abos',month.subscriptions],['Ausgaben',month.variable],['Sparplan',month.savings]].filter(x=>x[1])
    return['Finanzen',monthName(month.month),tabs_+shotCard('receipt')+chooser+stats([['Einnahmen',euro(month.income)],['Verplant',euro(month.spending)],['Übrig',euro(month.balance)]])+
      (pick===0&&m.perDay!=null?month.balance<0?`<div class="hero over"><span>Diesen Monat</span><b>${euro(-month.balance)} über den Einnahmen</b><span>Schau unter „Ausgaben“, was du verschieben kannst.</span></div>`:`<div class="hero"><span>Bis Monatsende</span><b>${euro(m.perDay)} pro Tag</b>${m.investable?`<span>${euro(m.investable)} frei zum Anlegen</span>`:''}</div>`:'')+
      section('Verteilung',card(parts.map(([n,v])=>`<div class="row meter"><span class="t"><span class="head"><b>${n}</b><span>${euro(v)}</span></span>${bars(v,Math.max(month.income,month.spending))}</span></div>`),'Noch keine Einträge.'))+
      section('Letzte Monate',`<div class="card pad">${columns(m.history)}</div>`)+
      (m.goals.length?section('Sparziele',card(m.goals.map(g=>`<div class="row meter"><span class="t"><span class="head"><b>${esc(g.name)}</b><span>${Math.round(100*g.saved/Math.max(1,g.target))} %</span></span>${bars(g.saved,g.target)}<small>${euro(g.saved)} von ${euro(g.target)}${g.due?' · bis '+esc(fmt(g.due+'-01',{month:'short',year:'numeric'})):''}</small></span></div>`))):'')+
      section('Regelmäßig',card([block('m:income','Einnahmen',of('income'),month.income),block('m:fixed','Fixkosten',of('fixed'),month.fixed),block('m:subs','Abos',of('subscription'),month.subscriptions)].filter(Boolean),'Noch keine Einträge.'))]
  }
  const spent=month.entries.filter(e=>e.kind!=='income'),sums={};for(const e of spent)sums[e.category]=(sums[e.category]||0)+e.cents
  const ranked=Object.entries(sums).sort((a,b)=>b[1]-a[1]),top=ranked[0]?.[1]||1
  const single=of('expense').slice().sort((a,b)=>b.date.localeCompare(a.date))
  return['Finanzen','Ausgaben im '+monthName(month.month),tabs_+chooser+stats([['Gesamt',euro(spent.reduce((n,e)=>n+e.cents,0))],['Einzeln',euro(month.variable)],['Fest & Abos',euro(month.fixed+month.subscriptions)]])+
    section('Nach Kategorie',card(ranked.map(([name,v])=>{const limit=m.limits[name];return fold('cat:'+name,name,limit?`Limit ${euro(limit)}${v>limit?' überschritten':''}`:'',bars(v,limit||top)+spent.filter(e=>e.category===name).map(entry).join(''),`<b class="amount">${euro(v)}</b>`)}),'Keine Ausgaben.'))+
    section('Einzelne Ausgaben',card(single.map(entry),'Keine einzelnen Ausgaben.'))]}
}
/** Schnitt je Semester: höher ist besser, das neueste Semester hervorgehoben. */
function trendBars(list){
  const w=52,num=v=>v.toFixed(2).replace('.',','),h=v=>Math.max(5,Math.round((4.2-v)/3.2*70))
  return`<svg class="chart trend" viewBox="0 0 ${Math.max(5,list.length)*w} 112" role="img" aria-label="Schnitt je Semester: ${list.map(p=>`${p.semester}. Semester ${num(p.average)}`).join(', ')}">${list.map((p,i)=>`<text class="val" x="${i*w+26}" y="12" text-anchor="middle">${num(p.average)}</text><rect class="${i===list.length-1?'in':'soft'}" x="${i*w+12}" y="${92-h(p.average)}" width="28" height="${h(p.average)}" rx="4"/><text x="${i*w+26}" y="108" text-anchor="middle">${p.semester}. Sem.</text>`).join('')}</svg>`
}
function columns(history){
  const max=Math.max(1,...history.flatMap(h=>[h.income,h.spending])),h_=v=>Math.round(Math.max(0,v)/max*80)
  return`<svg class="chart" viewBox="0 0 ${history.length*52} 100" role="img" aria-label="Einnahmen und Ausgaben je Monat">${history.map((h,i)=>`<rect class="in" x="${i*52+10}" y="${82-h_(h.income)}" width="14" height="${h_(h.income)}" rx="3"/><rect class="out" x="${i*52+28}" y="${82-h_(h.spending)}" width="14" height="${h_(h.spending)}" rx="3"/><text x="${i*52+26}" y="97" text-anchor="middle">${esc(fmt(h.month+'-01',{month:'short'}))}</text>`).join('')}</svg><p class="legend"><i class="in"></i>Einnahmen <i class="out"></i>Verplant</p>`
}
function depot(d){
  if(!d.holdings.length)return emptyNext('Noch kein Depot','Positionen trägst du am Mac unter Finanzen ein.')
  const total=d.holdings.reduce((n,h)=>n+h.value,0)
  const cost=h=>h.quantity!=null&&h.buyPrice!=null?Math.round(h.quantity*h.buyPrice*100):null
  const known=d.holdings.filter(h=>cost(h)!=null),invested=known.reduce((n,h)=>n+cost(h),0),gain=known.reduce((n,h)=>n+h.value,0)-invested
  const percent=(g,base)=>base?`${g>=0?'+':''}${(g/base*100).toLocaleString('de-DE',{maximumFractionDigits:1})} %`:''
  const line=()=>{const v=d.history.map(h=>h.total);if(v.length<2)return'';const lo=Math.min(...v),hi=Math.max(...v),pts=v.map((x,i)=>`${(i/(v.length-1)*300).toFixed(1)},${(76-(x-lo)/Math.max(1,hi-lo)*68).toFixed(1)}`).join(' ')
    return section('Verlauf',`<div class="card pad"><svg class="chart line" viewBox="-2 0 304 82" preserveAspectRatio="none" role="img" aria-label="Wertverlauf"><polyline points="${pts}"/></svg><p class="legend">${esc(short(d.history[0].date))} – ${esc(short(d.history.at(-1).date))}</p></div>`)}
  const split={};for(const h of d.holdings)split[h.category]=(split[h.category]||0)+h.value
  return`<div class="hero"><span>Depotwert</span><b class="big">${euro(total)}</b>${known.length?`<span>${gain>=0?'+':''}${euro(gain)} · ${percent(gain,invested)} seit Kauf</span>`:''}</div>`+line()+
    section('Aufteilung',card(Object.entries(split).sort((a,b)=>b[1]-a[1]).map(([n,v])=>`<div class="row meter"><span class="t"><span class="head"><b>${esc(n)}</b><span>${Math.round(100*v/Math.max(1,total))} %</span></span>${bars(v,total)}</span></div>`)))+
    section('Positionen',card(d.holdings.slice().sort((a,b)=>b.value-a.value).map(h=>{const base=cost(h);return fold('pos:'+h.name,h.name,`${h.category}${base!=null?' · '+percent(h.value-base,base):''}`,`<dl>${[['Stück',h.quantity?.toLocaleString('de-DE')],['Kurs',h.price!=null?euro(Math.round(h.price*100)):''],['Kaufkurs',h.buyPrice!=null?euro(Math.round(h.buyPrice*100)):''],['Gewinn/Verlust',base!=null?euro(h.value-base):''],['Branche',h.sector]].filter(x=>x[1]).map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`,`<b class="amount">${euro(h.value)}</b>`)})))+
    (d.news.length?section('Nachrichten zum Depot',card(d.news.map((n,i)=>fold('dn:'+i,n.headline,[n.position,n.source].filter(Boolean).join(' · '),`<p>${esc(n.summary)}</p>${n.url?`<p><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">Quelle öffnen</a></p>`:''}`))))  :'')
}

// Eingabeblatt von unten: Artikel ändern oder ein Rezept anlegen.
// Ort & Weg eines eigenen Termins: aus dem Kalender übernehmen oder suchen (Name, Adresse, Google-Maps-Link), Startpunkt und Verkehrsmittel.
const origins={home:'Zuhause',work:'Arbeit',university:'Hochschule',leisure:'Sport',other:'Anderer Ort'},travelModes={transit:'Bus und Bahn',car:'Auto',bike:'Fahrrad',foot:'Zu Fuß'}
let placeHits=[],placeFor='',placeTarget='place',placeOther='',apptDraft={values:{},place:null,other:null}
const placeOf=e=>{const o=ops.findLast(x=>x.type==='place.set'&&x.ref===e.id);if(!o)return e.place||null;if(o.place===null)return null
  const base=e.place||{};return{...base,label:o.place?.label||base.label,origin:o.origin||base.origin||'home',mode:o.mode||base.mode||'transit',other:o.originPlace?.label||base.other||'',minutes:o.place?null:base.minutes,from:origins[o.origin||base.origin||'home']}}
function placeBox(e){
  const p=placeOf(e),hits=placeFor===e.id&&placeHits.length?`<div class="hits">${placeHits.map((h,n)=>`<button type="button" class="row" data-place-hit="${n}"><span class="t"><b>${esc(h.label)}</b><small>${esc(h.detail)}</small></span></button>`).join('')}</div>`:''
  const search=(target,label)=>`<form data-form="place-search" data-id="${esc(e.id)}" data-target="${target}" class="placesearch"><input name="q" type="search" enterkeyhint="search" placeholder="${label}" aria-label="${label}" autocomplete="off"><button class="secondary">Suchen</button></form>${placeFor===e.id&&placeTarget===target?hits:''}`
  const maps=p?`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.label)}&travelmode=${({transit:'transit',car:'driving',bike:'bicycling',foot:'walking'})[p.mode||'transit']}`:''
  return`<details class="more placebox"${p||e.calendarPlace?' open':''}><summary>${icon('pin',16)} Ort &amp; Weg${p?' · '+esc(p.label.split(',')[0]):''}</summary>
    ${p?`<p class="quote">${icon('pin',15)} ${esc(p.label)}</p><p class="note">${p.minutes?`ca. ${p.minutes} Min. ${esc(travelModes[p.mode]||'')} ab ${esc(p.from||origins[p.origin]||'Zuhause')}`:'Wegzeit kommt nach dem Abgleich mit dem Mac.'}</p>
      <form data-form="place-route" data-id="${esc(e.id)}"><div class="pair"><label>Von${`<select name="origin">${Object.entries(origins).map(([v,n])=>`<option value="${v}"${(p.origin||'home')===v?' selected':''}>${n}</option>`).join('')}</select>`}</label><label>Mit${`<select name="mode">${Object.entries(travelModes).map(([v,n])=>`<option value="${v}"${(p.mode||'transit')===v?' selected':''}>${n}</option>`).join('')}</select>`}</label></div>
      ${(p.origin==='other')?`<p class="note">Start: ${esc(p.other||'noch nicht gewählt')}</p>`:''}<button class="secondary">Weg übernehmen</button></form>
      ${p.origin==='other'||placeOther===e.id?search('origin','Startort suchen'):''}
      <div class="row2"><a class="secondary button" href="${esc(maps)}" target="_blank" rel="noopener noreferrer">Route in Maps</a><button type="button" class="danger" data-place-clear="${esc(e.id)}">Ort entfernen</button></div>`
    :`${e.calendarPlace?`<p class="note">Im Kalender steht: <b>${esc(e.calendarPlace)}</b></p><button type="button" class="secondary" data-place-take="${esc(e.id)}">Diesen Ort suchen</button>`:'<p class="note">Kein Ort hinterlegt. Suche ihn, damit LifePilot Weg und Losgehzeit kennt.</p>'}${search('place','Name oder Adresse')}`}</details>`}
async function findPlace(eventId,query,target){
  if(offline||!data?.write)return say('Die Ortssuche braucht die Verbindung zum Mac.')
  say('Suche …')
  try{const r=await fetch('/place-search',{method:'POST',signal:AbortSignal.timeout(15_000),headers:{'content-type':'application/json','x-lifepilot-write':data.write},body:JSON.stringify({query})})
    if(!r.ok){say((await r.json().catch(()=>({}))).error||'Die Suche ging gerade nicht.');return}
    placeHits=(await r.json()).hits||[];placeFor=eventId;placeTarget=target;say(placeHits.length?'':'Nichts gefunden. Versuch Straße und Ort oder einen Google-Maps-Link.');sheet()
  }catch{say('Mac nicht erreichbar. Die Ortssuche geht nur mit Verbindung.')}}
const garmentValues=()=>{const f=document.querySelector('form[data-form=garment]');if(!f)return{};const v=Object.fromEntries(new FormData(f)),[category,garmentType='']=String(v.kind||'').split('|');return{name:v.name,color:v.color,brand:v.brand,size:v.size,...(category&&{category,garmentType})}}
let shownSheet='',opener=null,prefill=''
function sheet(){
  // Beim Neuzeichnen desselben Blatts (etwa nach der Ortssuche) bleiben Eingaben stehen. Neuer Termin und Suche merken sich ihre Werte selbst.
  const again_=state.sheet&&shownSheet===state.sheet&&!/^(?:appt|find|garment|pieces)/.test(state.sheet)?keepForms($('sheet')):[]
  const [kind,id]=state.sheet?state.sheet.split(/:(.*)/):[]
  const view=kind&&data?shop():null
  const item=kind==='list'?view?.list.find(i=>i.id===id):kind==='stock'?view?.stock.find(i=>i.id===id):null
  let html=''
  const quantity=value=>`<label>Menge<input name="quantity" value="${esc(value)}" maxlength="50" autocomplete="off"></label>`
  if(kind==='list'&&item)html=`<form data-form="list-edit" data-id="${esc(id)}">${head('Artikel bearbeiten')}<label>Name<input name="name" value="${esc(item.name)}" maxlength="90" required></label>${qtyField(item.quantity,item.name)}${catSelect(item.category&&item.category!=='other'?item.category:'')}<div class="row2"><button type="button" class="danger" data-act="drop">Entfernen</button><button class="primary">Speichern</button></div></form>`
  if(kind==='stock'&&item)html=`<form data-form="stock-edit" data-id="${esc(id)}">${head('Vorrat bearbeiten')}<label>Name<input name="name" value="${esc(item.name)}" maxlength="90" required></label>${qtyField(item.quantity,item.name)}<fieldset><legend>Bestand</legend><div class="choice">${Object.entries(stockStates).map(([v,n])=>`<label><input type="radio" name="status" value="${v}"${item.status===v?' checked':''}><span>${n}</span></label>`).join('')}</div></fieldset><label>Lagerort<select name="location">${Object.entries(places).map(([v,n])=>`<option value="${v}"${item.location===v?' selected':''}>${n}</option>`).join('')}</select></label><details class="more"><summary>Weitere Angaben</summary>${catSelect(item.category&&item.category!=='other'?item.category:'')}<label>Haltbar bis (MHD)<input name="expiry" type="date" value="${esc(item.expiry||'')}"></label></details><div class="row2"><button type="button" class="danger" data-act="drop">Entfernen</button><button type="button" class="secondary" data-act="restock">Auf die Liste</button><button class="primary">Speichern</button></div></form>`
  if(kind==='newrecipe'){const x=id?view?.recipes.find(i=>i.id===id):null
    if(!id||x)html=`<form data-form="recipe" data-id="${esc(id||'')}">${head(x?'Rezept bearbeiten':'Neues Rezept')}<label>Name<input name="title" maxlength="120" required value="${esc(x?.title||'')}"></label><label>Portionen<input name="servings" type="number" min="1" max="24" value="${x?.servings||2}" inputmode="numeric" required></label><label>Zutaten, eine je Zeile<textarea name="ingredients" rows="6" placeholder="200 g Nudeln&#10;2 Eier" required>${esc((x?.ingredients||[]).map(i=>[i.quantity,i.name].filter(Boolean).join(' ')).join('\n'))}</textarea></label><label>Zubereitung, ein Schritt je Zeile<textarea name="steps" rows="5" required>${esc((x?.steps||[]).map(i=>i.text).join('\n'))}</textarea></label><p class="error" id="sheet-error" hidden></p><button class="primary">${x?'Speichern':'Rezept speichern'}</button></form>`}
  if(kind==='tripnew')html=`<form data-form="trip-new">${head('Neue Reise')}<label>Reiseziel<input name="destination" maxlength="100" required placeholder="Zum Beispiel Lissabon" autocomplete="off"></label><label>Start in<input name="departure" maxlength="100" value="${esc(data.profile?profileView().location:'')}" placeholder="Dein Wohnort" autocomplete="off" required></label><div class="pair"><label>Von<input name="start" type="date" min="${today()}" value="${shift(today(),14)}" required></label><label>Bis<input name="end" type="date" min="${today()}" value="${shift(today(),17)}" required></label></div><div class="pair"><label>Personen<input name="people" type="number" min="1" max="30" value="1" inputmode="numeric" required></label><label>Anreise<select name="transport">${[['open','Noch offen'],['rail','Bahn'],['flight','Flug'],['car','Auto'],['bus','Bus']].map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label></div><label>Gepäck<select name="luggage">${[['cabin','Handgepäck'],['checked','Koffer'],['backpack','Rucksack'],['open','Noch offen']].map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label><p class="error" id="sheet-error" hidden></p><button class="primary">Reise anlegen</button><p class="note">Packliste und Vorbereitung kommen sofort dazu. Den ausführlichen Reiseplan schreibt Pilot am Mac.</p></form>`
  if(kind==='projectnew')html=`<form data-form="project-new">${head('Neues Projekt')}<label>Name<input name="title" maxlength="160" required placeholder="Zum Beispiel Umzug" autocomplete="off"></label><fieldset><legend>Bereich</legend><div class="choice">${Object.entries(areaNames).map(([v,n])=>`<label><input type="radio" name="area" value="${v}"${v===(id||'uni')?' checked':''}><span>${n}</span></label>`).join('')}</div></fieldset><label>Zieldatum (optional)<input name="date" type="date" min="${today()}"></label><label>Schritte, einer je Zeile<textarea name="steps" rows="5" placeholder="Kartons besorgen&#10;Adresse ummelden"></textarea></label><p class="error" id="sheet-error" hidden></p><button class="primary">Projekt anlegen</button></form>`
  if(kind==='grade'&&data?.uni){const c=uniView().semesters.flatMap(s=>s.courses).find(x=>x.id===id)
    if(c)html=`<form data-form="grade" data-id="${esc(id)}">${head(c.name)}<label>Note<input name="grade" inputmode="decimal" maxlength="3" value="${esc(c.grade)}" placeholder="Zum Beispiel 1,7" autocomplete="off"></label><p class="note">Leer lassen, wenn noch keine Note da ist. Den neuen Schnitt rechnet der Mac beim nächsten Abgleich.</p><button class="primary">Speichern</button></form>`}
  if(kind==='mail'){const m=data.inbox?.[Number(id)]
    if(m)html=`<div class="form">${head(m.subject)}<p class="quote">${esc([m.from,fmt(m.day,{weekday:'long',day:'numeric',month:'long'})].filter(Boolean).join(' · '))}</p>${m.preview?`<p class="lead">${esc(m.preview)}</p>`:''}<div class="row2">${can('reminders')?`<button type="button" class="secondary" data-sheet="remnew:" data-prefill="${esc(m.subject)}">Daran erinnern</button>`:''}${can('tasks')?`<button type="button" class="primary" data-sheet="tasknew:" data-prefill="${esc(m.subject)}">Als Aufgabe</button>`:''}</div><p class="note">Die ganze Mail bleibt auf dem Mac.</p></div>`}
  const sel=(name,options,value)=>`<select name="${name}">${options.map(([v,n])=>`<option value="${esc(v)}"${v===value?' selected':''}>${esc(n)}</option>`).join('')}</select>`
  // Auswahl als Knöpfe (wie Segmente am Mac), passt auf eine Zeile.
  const pick_=(name,options,value)=>`<div class="choice">${options.map(([v,n])=>`<label><input type="radio" name="${name}" value="${esc(v)}"${v===value?' checked':''}><span>${esc(n)}</span></label>`).join('')}</div>`
  if(kind==='tasknew'&&data){
    const projects=(data.projects||[])
    html=`<form data-form="task-new">${head('Neue Aufgabe')}<label>Titel<input name="title" maxlength="120" required value="${esc(prefill)}" placeholder="Was ist zu tun?"></label>
      <fieldset><legend>Bereich</legend>${pick_('area',Object.entries(areaNames),id||Object.keys(areaNames)[state.seg.tasks||0])}</fieldset>
      <label>Frist<input name="due" type="date" value="${shift(today(),7)}" required></label>
      <fieldset><legend>Priorität</legend>${pick_('priority',[['low','Niedrig'],['medium','Mittel'],['high','Hoch']],'medium')}</fieldset>
      ${projects.length?`<label>Projekt${sel('project',[['','Kein Projekt'],...projects.map(p=>[p.id,p.title])],'')}</label><p class="note">Mit Projekt wird die Aufgabe ein Schritt dieses Projekts.</p>`:''}
      <details class="more"><summary>Beschreibung</summary><label>Notiz<textarea name="detail" rows="3" maxlength="500"></textarea></label></details>
      <button class="primary">Anlegen</button></form>`
  }
  if(kind==='task'&&data){
    const t=tasksView().find(x=>x.id===id)
    if(t&&!t.editable)html=`<div class="form">${head(t.title)}<p class="note">Projektschritte änderst du im Projekt am Mac.</p></div>`
    else if(t)html=`<form data-form="task-edit" data-id="${esc(id)}">${head('Aufgabe ändern')}<label>Titel<input name="title" value="${esc(t.title)}" maxlength="120" required></label><label>Frist<input name="due" type="date" value="${esc(t.due||shift(today(),7))}" required></label><fieldset><legend>Bereich</legend>${pick_('area',Object.entries(areaNames),t.area)}</fieldset><fieldset><legend>Priorität</legend>${pick_('priority',[['low','Niedrig'],['medium','Mittel'],['high','Hoch']],t.priority||'medium')}</fieldset><p class="note">Notizen stehen am Mac.</p><div class="row2"><button type="button" class="danger" data-act="task-drop">Entfernen</button><button class="primary">Speichern</button></div></form>`
  }
  // Erinnerung wie in Apple Erinnerungen: vorne Titel, Tag, Uhrzeit; Hinweise, Wiederholung und Weiteres aufklappbar.
  if((kind==='remnew'||kind==='rem')&&data?.reminders){
    const r=kind==='rem'?remindersView().find(x=>x.id===id):null
    if(kind==='remnew'||r){
      const alertSel=(name,v)=>sel(name,[['','Keiner'],...remAlerts.map(([m,n])=>[String(m),n])],v===null||v===undefined?'':String(v))
      const editable=can('reminders')
      html=`<form data-form="rem" data-id="${esc(r?.id||'')}">${head(r?'Erinnerung':'Neue Erinnerung')}
        <label>Titel<input name="title" maxlength="120" required value="${esc(r?.title||prefill)}" placeholder="Zum Beispiel Vitamine nehmen"${editable?'':' disabled'}></label>
        <div class="pair"><label>Tag<input name="due" type="date" required value="${esc(r?.due||today())}"></label><label>Uhrzeit<input name="time" type="time" value="${esc(r?.time||'')}"></label></div>
        <p class="note">Ohne Uhrzeit kommt die Mitteilung um 9 Uhr.</p>
        <details class="more"${r&&(r.alert1||r.alert2||r.repeat!=='none')?' open':''}><summary>Hinweise &amp; Wiederholung</summary>
          <div class="pair"><label>Hinweis 1${alertSel('alert1',r?r.alert1:null)}</label><label>Hinweis 2${alertSel('alert2',r?r.alert2:null)}</label></div>
          <label>Wiederholen${sel('repeat',Object.entries(remRepeats),r?.repeat||'none')}</label></details>
        <details class="more"${r?.note?' open':''}><summary>Weitere Angaben</summary>
          <label>Liste${sel('kind',[...(r?[]:[['','Automatisch erkennen']]),...Object.entries(remKinds).map(([k,[n]])=>[k,n])],r?.kind||id||'')}</label>
          <label class="tickline"><input type="checkbox" class="switch" name="deadline"${r?.deadline?' checked':''}><span>Frist (wichtig, nicht verpassen)</span></label>
          <label>Notiz<textarea name="note" rows="2" maxlength="500">${esc(r?.note||'')}</textarea></label>
          ${r?.from?`<p class="note">Verknüpft mit ${esc(r.from)}${r.from==='Bestellung'||r.from==='Abo'?'. Tag und Titel folgen dem Bereich.':'.'}</p>`:''}</details>
        ${editable?`<div class="row2">${r?`<button type="button" class="danger" data-act="rem-drop">Löschen</button><button type="button" class="secondary" data-act="rem-done">Erledigt</button>`:''}<button class="primary">${r?'Speichern':'Hinzufügen'}</button></div>`:'<p class="note">Erinnerungen änderst du am Mac.</p>'}</form>`
    }
  }
  // „+“ im Kalender: Termin oder Erinnerung, wie am Mac.
  if(kind==='addpick'){const start=state.page==='start',line=(ok,to,emoji,name,small)=>ok?`<button class="pickrow" data-sheet="${to}"><span aria-hidden="true">${icon(emoji)}</span><span><b>${name}</b><small>${small}</small></span></button>`:''
    html=`<div class="form">${head('Neu')}<div class="picks">${line(can('calendar'),'appt:'+esc(id||today()),'calendar','Termin','mit Zeit, Ort und Hinweisen')}${line(can('reminders'),'remnew:','bell','Erinnerung','meldet sich zur Uhrzeit')}${start?line(can('tasks'),'tasknew:','listtodo','Aufgabe','mit Frist und Priorität')+line(can('shop'),'shopnew:','basket','Artikel','auf die Einkaufsliste')+line(can('money'),'spend:','wallet','Ausgabe','eintragen oder Bon fotografieren'):''}</div></div>`}
  if(kind==='shopnew')html=`<form data-form="shop" class="grocery">${head('Auf die Einkaufsliste')}<label>Artikel<input name="name" maxlength="90" required placeholder="Zum Beispiel Milch" autocomplete="off"></label><div class="pair"><label>Menge<input name="amount" inputmode="decimal" maxlength="8" placeholder="–" autocomplete="off"></label><label>Einheit<select name="unit">${units.map(u=>`<option>${u}</option>`).join('')}</select></label></div><p class="error" id="sheet-error" hidden></p><button class="primary">Hinzufügen</button></form>`
  if(kind==='appt'&&data){
    const v=apptDraft.values,opt=(list,val)=>list.map(([k,n])=>`<option value="${esc(k)}"${String(val??'')===String(k)?' selected':''}>${esc(n)}</option>`).join('')
    const alertOpts=[['','Keiner'],['0','Zum Zeitpunkt'],...remAlerts.map(([m,n])=>[String(m),n])]
    const hits=target=>placeFor==='new'&&placeTarget===target&&placeHits.length?`<div class="hits">${placeHits.map((h,n)=>`<button type="button" class="row" data-place-hit="${n}"><span class="t"><b>${esc(h.label)}</b><small>${esc(h.detail)}</small></span></button>`).join('')}</div>`:''
    const searchRow=(target,label)=>`<div class="placesearch"><input data-appt-search="${target}" type="search" enterkeyhint="search" placeholder="${label}" aria-label="${label}" autocomplete="off"><button type="button" class="secondary" data-appt-find="${target}">Suchen</button></div>${hits(target)}`
    const allDay=v.allDay==='on',repeat=v.repeat||'none',origin=v.origin||'home'
    html=`<form data-form="appt">${head('Neuer Termin')}
      <label>Titel<input name="title" maxlength="120" required value="${esc(v.title||'')}" placeholder="Zum Beispiel Zahnarzt"></label>
      ${apptDraft.place?`<p class="quote">${icon('pin',15)} ${esc(apptDraft.place.label)} <button type="button" class="linkish inline" data-appt-clear="place">Ändern</button></p>`:`<p class="label">Ort (optional)</p>${searchRow('place','Name oder Adresse')}`}
      <label class="tickline"><input type="checkbox" class="switch" name="allDay"${allDay?' checked':''}><span>Ganztägig</span></label>
      <label>Tag<input name="date" type="date" required value="${esc(v.date||id||today())}"></label>
      ${allDay?'':`<div class="pair"><label>Beginn<input name="start" type="time" required value="${esc(v.start||'10:00')}"></label><label>Ende<input name="end" type="time" required value="${esc(v.end||'11:00')}"></label></div>`}
      <details class="more"${repeat!=='none'||v.alert1||v.alert2?' open':''}><summary>Wiederholen &amp; Hinweise</summary>
        <label>Wiederholen<select name="repeat">${opt([['none','Nie'],['daily','Täglich'],['weekdays','An Werktagen'],['weekly','Wöchentlich']],repeat)}</select></label>
        ${repeat!=='none'?`<label>Endet am<input name="until" type="date" required value="${esc(v.until||shift(v.date||id||today(),90))}"></label><p class="note">Arbeit und Uni fallen an Feiertagen automatisch aus.</p>`:''}
        <div class="pair"><label>Hinweis 1<select name="alert1">${opt(alertOpts,v.alert1)}</select></label><label>Hinweis 2<select name="alert2">${opt(alertOpts,v.alert2)}</select></label></div></details>
      ${apptDraft.place?`<details class="more" open><summary>Weg</summary><div class="pair"><label>Von<select name="origin">${opt(Object.entries(origins),origin)}</select></label><label>Mit<select name="mode">${opt(Object.entries(travelModes),v.mode||'transit')}</select></label></div>
        ${origin==='other'?(apptDraft.other?`<p class="note">Start: ${esc(apptDraft.other.label)} <button type="button" class="linkish inline" data-appt-clear="other">Ändern</button></p>`:searchRow('other','Startort suchen')):''}</details>`:''}
      <details class="more"${v.note?' open':''}><summary>Weitere Angaben</summary>
        <label>Kategorie<select name="category">${opt([['','Automatisch'],['work','Arbeit'],['university','Uni'],['leisure','Freizeit']],v.category)}</select></label>
        <label>Notiz<textarea name="note" rows="2" maxlength="360">${esc(v.note||'')}</textarea></label></details>
      <p class="error" id="sheet-error" hidden></p><button class="primary">Hinzufügen</button>
      <p class="note">Gilt sofort in LifePilot; ohne Verbindung geht er raus, sobald der Mac erreichbar ist.</p></form>`
  }
  if(kind==='job')html=`<form data-form="job-new">${head('Neue Bewerbung')}<label>Firma<input name="company" maxlength="120" required></label><label>Stelle<input name="role" maxlength="120" required></label><details class="more"><summary>Weitere Angaben</summary><label>Ort<input name="location" maxlength="120"></label><label>Beworben am<input name="applied" type="date" value="${today()}"></label></details><button class="primary">Anlegen</button></form>`
  if(kind==='money'&&data?.money){const [mid,month]=id.split('|'),e=moneyView().months.flatMap(x=>x.entries).find(x=>x.id===mid&&x.month===month)
    if(e)html=`<form data-form="money-edit" data-id="${esc(id)}">${head(e.title)}<label>Betrag in €<input name="amount" inputmode="decimal" value="${esc((e.cents/100).toFixed(2).replace('.',','))}" required></label><label>Bezeichnung<input name="title" maxlength="120" value="${esc(e.title)}"></label><details class="more"><summary>Weitere Angaben</summary>${e.kind==='expense'?`<label>Kategorie${sel('category',spendKinds.map(k=>[k,k]),spendKinds.includes(e.category)?e.category:'Sonstiges')}</label>`:''}${e.date?`<label>Datum<input name="date" type="date" value="${esc(e.date)}"></label>`:''}<p class="note">${esc(kinds[e.kind]||'')}${e.yearly?' · jährlich, anteilig je Monat':''}${e.kind!=='expense'?' · Löschen beendet den Eintrag ab diesem Monat.':''}</p></details><p class="error" id="sheet-error" hidden></p><div class="row2"><button type="button" class="danger" data-act="money-drop">Löschen</button><button class="primary">Speichern</button></div></form>`}
  if(kind==='pair')html=`<form data-form="pair">${head('Neu koppeln')}<p class="note">Kopiere am Mac unter Einstellungen → iPhone → „iPhone koppeln“ den Schlüssel und füge ihn hier ein. Die bisherigen Daten auf diesem iPhone werden ersetzt.</p><input class="key" name="code" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Schlüssel vom Mac" required><button class="primary">Koppeln</button></form>`
  if(kind==='weather'&&data)html=weatherSheet(id)
  if(kind==='ev'&&data){
    const e=evBy(id),series=e?.id&&calView().filter(x=>x.id===e.id).length>1
    const when=e?`${fmt(e.day,{weekday:'long',day:'numeric',month:'long'})}${e.start?' · '+e.start+(e.end?' bis '+e.end:''):' · ganztägig'}`:''
    const chatBtn=can('pilot')&&e?`<button type="button" class="secondary" data-act="ev-chat">${icon('leaf',16)} Mit Pilot ändern</button>`:''
    if(e&&e.id&&can('calendar'))html=`<form data-form="ev-edit" data-id="${esc(id)}">${head('Termin')}<label>Titel<input name="title" value="${esc(e.title)}" maxlength="120" required></label><label>Tag<input name="date" type="date" value="${esc(e.day)}" required></label><div class="pair"><label>Beginn<input name="start" type="time" value="${esc(e.start)}"${e.start?' required':''}></label><label>Ende<input name="end" type="time" value="${esc(e.end)}"${e.start?' required':''}></label></div>${e.start?'':'<p class="note">Ganztägig. Mit Beginn und Ende bekommt er eine Uhrzeit.</p>'}${series?'<p class="note">Teil einer Serie: Tag und Uhrzeit gelten nur für diesen Termin, Titel und Entfernen für alle.</p>':''}<p class="error" id="sheet-error" hidden></p><div class="row2"><button type="button" class="danger" data-act="ev-drop">Entfernen</button><button type="button" class="secondary" data-act="ev-done">Abschließen</button><button class="primary">Speichern</button></div></form>${e.pending?'':placeBox(e)}`
    else if(e)html=`<div class="form">${head(e.title)}<p class="quote">${esc(when)}</p>${chatBtn||''}<p class="note">${e.id?'Diesen Termin änderst du mit Pilot.':'Google-Termin: Verschieben, umbenennen oder löschen geht über Pilot.'}</p></div>`
  }
  if(kind==='event')html=`<form data-form="event">${head('Termin vorschlagen')}<label>Was<input name="title" maxlength="120" required></label><label>Tag<input name="day" type="date" value="${esc(id||today())}" required></label><div class="pair"><label>Von<input name="start" type="time"></label><label>Bis<input name="end" type="time"></label></div><p class="note">Pilot schlägt den Termin am Mac vor; eingetragen wird er erst nach deinem OK dort. Ohne Uhrzeit ganztägig.</p><button class="primary">Vorschlagen</button></form>`
  if(kind==='spend')html=`<form data-form="spend">${head('Ausgabe erfassen')}<label class="secondary file">${icon('camera',17)} Kassenbon fotografieren<input type="file" accept="image/*" capture="environment" data-receipt></label><label>Betrag in €<input name="amount" inputmode="decimal" placeholder="12,50" required></label><label>Wofür<input name="title" maxlength="120" placeholder="Mittagessen"></label><label>Kategorie${sel('category',spendKinds.map(k=>[k,k]),'Sonstiges')}</label><label>Datum<input name="date" type="date" value="${today()}" required></label><p class="error" id="sheet-error" hidden></p><button class="primary">Speichern</button></form>`
  if(kind==='sight'&&data){const [tripId,n]=id.split('|'),base=(data.travel||[]).find(x=>x.id===tripId),t=base&&tripView(base),s=t?.sights?.[Number(n)]
    if(s){const mid=t.days.length>2?t.days.slice(1,-1):t.days,best=[...mid].sort((a,b)=>a.activities.length-b.activities.length)[0]
      html=`<form data-form="sight" data-id="${esc(id)}">${head(s.name)}<label>Tag${sel('date',t.days.map(x=>[x.date,fmt(x.date)+(x.title&&x.title!=='Zeit vor Ort'?' · '+x.title:'')]),best.date)}</label><label>Tageszeit${sel('period',periods.map(x=>[x,x]),periods[0])}</label><button class="primary">Zum Reiseplan</button></form>`}}
  if((kind==='act'||kind==='dtitle')&&data){
    const [tripId,ref]=id.split('|'),base=(data.travel||[]).find(x=>x.id===tripId),t=base&&tripView(base)
    const a=kind==='act'&&t?.days.flatMap(d=>d.activities.map(x=>({...x,date:d.date}))).find(x=>x.id===ref)
    const d=kind==='dtitle'&&t?.days.find(x=>x.date===ref)
    if(a)html=`<form data-form="act-move" data-id="${esc(id)}">${head('Tagespunkt')}<p class="quote">${esc(a.text)}</p><label>Tag${sel('date',t.days.map(x=>[x.date,fmt(x.date)+(x.title?' · '+x.title:'')]),a.date)}</label><label>Tageszeit${sel('period',periods.map(x=>[x,x]),a.period)}</label><div class="row2"><button type="button" class="danger" data-act="act-drop">Entfernen</button><button class="primary">Verschieben</button></div></form>`
    if(d)html=`<form data-form="dtitle" data-id="${esc(id)}">${head('Tagestitel')}<label>Titel für ${esc(fmt(d.date))}<input name="title" value="${esc(d.title)}" maxlength="95" required></label><button class="primary">Speichern</button></form>`
  }
  if(kind==='garment'&&(!id||data.wardrobe)){
    const now=id?wardrobeView().find(i=>i.id===id):null,d=now?{name:now.title,category:now.category,garmentType:now.type,color:now.color,brand:now.brand,size:now.size}:garmentShot?.draft||{}
    if(!id||now){
      const value=d.category?d.category+'|'+(d.garmentType||''):'',known=Object.entries(garmentTypes).some(([c,[,t]])=>t.some(n=>c+'|'+n===value))
      const kinds=`<select name="kind" required><option value="">Bitte wählen</option>${value&&!known?`<option value="${esc(value)}" selected>${esc(d.garmentType||garmentTypes[d.category]?.[0]||'')}</option>`:''}${Object.entries(garmentTypes).map(([c,[label,types]])=>`<optgroup label="${esc(label)}">${types.map(n=>`<option value="${c}|${esc(n)}"${c+'|'+n===value?' selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select>`
      const shot=now||!garmentShot||!garmentShot.token&&!garmentShot.person?'':garmentShot.token?`<div class="gpic shot"><img src="${esc(garmentShot.picture)}" alt="Bild des Teils"></div>${paintChoice()}`:`<p class="note">Auf dem Foto ist eine Person zu sehen. Breite das Teil flach aus und fotografiere es noch einmal, oder lege es mit Symbolbild ab.</p>`
      html=`<form data-form="garment" data-id="${esc(id||'')}">${head(now?'Teil bearbeiten':'Neues Teil')}${shot}<label>Name<input name="name" value="${esc(d.name||'')}" maxlength="120" placeholder="Zum Beispiel: Blaues Leinenhemd" autocomplete="off" required></label><div class="pair"><label>Art${kinds}</label><label>Farbe<input name="color" value="${esc(d.color||'')}" maxlength="60" autocomplete="off"></label></div><div class="pair"><label>Marke<input name="brand" value="${esc(d.brand||'')}" maxlength="70" autocomplete="off"></label><label>Größe<input name="size" value="${esc(d.size||'')}" maxlength="40" autocomplete="off"></label></div><div class="row2">${!now&&garmentShot?shotButton(garmentShot.token?'Anderes Foto':'Foto aufnehmen'):''}<button class="primary">${now?'Speichern':'Ablegen'}</button></div></form>`
    }
  }
  if(kind==='garmentpic'&&garmentShot){
    html=garmentShot.token?`<form data-form="garmentpic" data-id="${esc(id)}">${head(garmentShot.saved?'Dein Produktbild':'Neues Foto')}${typeof garmentShot.saved==='string'?`<div class="garments"><figure class="before"><div class="gpic"><img src="${esc(garmentShot.saved)}" alt="Dein Foto"></div><figcaption>Dein Foto</figcaption></figure><figure class="before"><div class="gpic"><img src="${esc(garmentShot.picture)}" alt="Produktbild"></div><figcaption>Produktbild</figcaption></figure></div>`:''}<div class="gpic shot"${typeof garmentShot.saved==='string'?' hidden':''}><img src="${esc(garmentShot.picture)}" alt="Freigestelltes Foto"></div>${paintChoice()}<div class="row2">${garmentShot.saved?'<button type="button" class="secondary" data-act="close">Beim Foto bleiben</button>':shotButton('Neues Foto',id)}<button class="primary">Bild verwenden</button></div></form>`
      :`<div>${head('Neues Foto')}<p class="note">Auf dem Foto ist eine Person zu sehen. Breite das Teil flach aus und fotografiere es noch einmal.</p>${shotButton('Noch einmal fotografieren',id)}</div>`
  }
  if(kind==='painting')html=`<div class="form">${head('Produktbild')}<div class="gpic shot">${painting?`<img src="${esc(painting)}" alt="Dein Foto">`:icon('shirt',44)}</div><div class="thinking" role="status"><i class="spin"></i><b>Dein Produktbild entsteht …</b><small>Das dauert etwa 40 Sekunden. Lass die App solange offen.</small></div></div>`
  if(kind==='pieces')html=piecesSheet()
  if(kind==='find'&&data.wardrobe){
    const link=id==='link',hits=found?.kind==='garments'?found.list:[]
    html=`<form data-form="find" data-id="${esc(id)}">${head(link?'Link einfügen':'Nach Name suchen')}${link?`<label>Produktlink<input name="address" type="url" inputmode="url" placeholder="https://" maxlength="2000" autocomplete="off" required></label>`
      :`<label>Was ist es?<input name="name" value="${esc(found?.name||'')}" maxlength="120" placeholder="Zum Beispiel: Weißes T-Shirt" autocomplete="off" required></label><label>Marke (optional)<input name="brand" value="${esc(found?.brand||'')}" maxlength="70" placeholder="Findet eher das Original" autocomplete="off"></label>`}
      ${working?`<div class="thinking"><i class="spin"></i><b>${esc(working)}</b></div>`:`<button class="primary">${icon(link?'link':'search',17)} ${link?'Produkt laden':'Bilder suchen'}</button>`}
      ${found?.note?`<p class="note">${esc(found.note)}</p>`:''}${hits.length&&!working?`<p class="hint">Welches Bild passt?</p><div class="garments small">${hits.map((h,n)=>`<button type="button" class="garment" data-hit="${n}"><span class="gpic">${h.picture?`<img src="${esc(h.picture)}" alt="">`:icon('shirt',40)}</span><b>${esc(h.name)}</b><small>${esc(h.brand||h.detail)}</small></button>`).join('')}</div>`:''}
      ${working?'':'<button type="button" class="link" data-act="garment-plain">Ohne Bild ablegen</button>'}</form>`
  }
  if(kind==='sellpick'&&data.wardrobe){const list=wardrobeView().filter(i=>!String(i.id).startsWith('new-'));html=`<div>${head('Was möchtest du verkaufen?')}${garmentGroups(list,i=>garmentCell(i,`data-sell="${esc(i.id)}"`)).replaceAll('class="garments"','class="garments small"')||empty('Dein Schrank ist leer.')}</div>`}
  if(kind==='sale'&&data.wardrobe){const x=outfitsView().sales.find(y=>y.id===id),list=a=>a.map(n=>[n,n])
    if(x)html=`<form data-form="sale" data-id="${esc(id)}">${head('Zustand und Preis')}<label>Zustand${sel('condition',list(['Neu mit Etikett','Neu ohne Etikett','Sehr gut','Gut','Mit Gebrauchsspuren']),x.condition||'Gut')}</label><label>Preisklasse${sel('priceClass',list(['Basic / Fast Fashion','Marke','Premium / Designer','Sneaker / Sammlerstück','Vintage']),x.priceClass)}</label><div class="pair"><label>Neupreis in €<input name="original" inputmode="numeric" value="${x.original||''}" placeholder="Optional" maxlength="6"></label><label>Anzahl<input name="quantity" inputmode="numeric" value="${x.quantity||1}" maxlength="2"></label></div><label>Mängel<input name="flaws" value="${esc(x.flaws)}" maxlength="350" placeholder="Zum Beispiel: kleiner Fleck" autocomplete="off"></label><label>Dein Preis in €<input name="asking" inputmode="decimal" value="${x.asking?esc((x.asking/100).toFixed(2).replace('.',',')):''}" placeholder="Leer lassen für den Vorschlag" maxlength="9"></label><p class="error" id="sheet-error" hidden></p><button class="primary">Speichern</button></form>`}
  if(kind==='scent'&&data.wardrobe){const x=outfitsView().scents.find(y=>y.id===id),group=(name,title,all,on)=>`<fieldset><legend>${title}</legend><div class="chips">${all.map(o=>`<label class="chipbox"><input type="checkbox" name="${name}" value="${esc(o)}"${on.includes(o)?' checked':''}><span>${esc(o)}</span></label>`).join('')}</div></fieldset>`
    if(x)html=`<form data-form="scent" data-id="${esc(id)}">${head(x.name)}${group('occasions','Anlässe',['Alltag','Büro','Sport & Freizeit','Date','Feier'],x.occasions)}${group('seasons','Jahreszeiten',['Frühling','Sommer','Herbst','Winter'],x.seasons)}${group('times','Tageszeit',['Tagsüber','Abends'],x.times||[])}<label>Intensität<select name="intensity">${['Dezent · 3–4 Sprühstöße','Mittel · 2–3 Sprühstöße','Kräftig · 2 Sprühstöße','Sehr kräftig · 1–2 Sprühstöße'].map(o=>`<option${o===x.guide?.intensity?' selected':''}>${o}</option>`).join('')}</select></label><details class="more"><summary>Mehr zum Duft</summary><label>Charakter<input name="character" maxlength="60" value="${esc(x.guide?.character||'')}"></label><label>Ideal für<input name="purpose" maxlength="90" value="${esc(x.guide?.purpose||'')}"></label><label>Duftnoten<input name="notes" maxlength="180" value="${esc(x.notes||'')}"></label><label>Styling<input name="pairing" maxlength="220" value="${esc(x.pairing||'')}"></label></details><p class="error" id="sheet-error" hidden></p><button class="primary">Speichern</button></form>`}
  if(kind==='receipt'&&receipt){
    const r=receipt,stock=can('shop')
    html=`<form data-form="receipt">${head('Kassenbon prüfen')}<label>Betrag in €<input name="amount" inputmode="decimal" value="${r.cents?esc((r.cents/100).toFixed(2).replace('.',',')):''}" placeholder="Summe vom Bon" required></label><label>Bezeichnung<input name="title" maxlength="120" value="Einkauf"></label><label>Datum<input name="date" type="date" value="${esc(r.date||today())}" required></label>${r.rows.length&&stock?`<fieldset><legend>In den Vorrat</legend>${r.rows.map((name,n)=>`<label class="tickline"><input type="checkbox" name="row" value="${n}" checked><span>${esc(name)}</span></label>`).join('')}</fieldset>`:''}<p class="note">Das Foto wurde auf dem Mac nur gelesen, nicht gespeichert. Gebucht wird als Ausgabe unter „Lebensmittel & Einkauf“.</p><p class="error" id="sheet-error" hidden></p><button class="primary">Buchen</button></form>`
  }
  if(!html)state.sheet=null
  const box=$('sheet'),open=!html?false:shownSheet!==state.sheet,left=!html&&!box.hidden
  const rising=open&&box.hidden,gone=left&&!calm.matches?box.firstChild:null
  if(rising)opener=document.activeElement
  if(gone)sheetAway(gone)
  box.hidden=!html;box.innerHTML=html?`<div class="panel" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`:''
  shownSheet=state.sheet||''
  for(const el of [document.querySelector('header'),$('view'),$('nav')])el.inert=Boolean(html)
  if(html){backForms(box,again_);const panel=box.firstChild;panel.setAttribute('aria-label',panel.querySelector('.head b')?.textContent||'Eingabe');if(open)panel.focus({preventScroll:true});if(rising){move(panel,[{transform:'translateY(100%)'},{transform:'none'}],420);move(box,[{backgroundColor:'transparent'},{}],260)}}
  else if(left){prefill='';if(opener?.isConnected)opener.focus({preventScroll:true});opener=null}
}
/** Geschlossenes Blatt gleitet von seiner jetzigen Stelle nach unten weg; bedienbar ist es dabei nicht mehr. */
function sheetAway(panel){
  const ghost=document.createElement('div'),from=panel.style.transform||'none';ghost.className='sheet-ghost';ghost.inert=true;ghost.ariaHidden='true'
  for(const form of panel.querySelectorAll('form'))delete form.dataset.form
  for(const el of panel.querySelectorAll('[id]'))el.removeAttribute('id')
  ghost.append(panel);document.querySelector('.phone').append(ghost);move(ghost,[{},{backgroundColor:'transparent'}],240)
  const run=move(panel,[{transform:from},{transform:'translateY(100%)'}],240);if(run){run.onfinish=run.oncancel=()=>ghost.remove()}else ghost.remove()
}
/** Ungespeicherte Eingaben eines Formulars merken und nach dem Neuzeichnen zurücklegen. */
const altered=el=>el.type==='checkbox'||el.type==='radio'?el.checked!==el.defaultChecked:el.tagName==='SELECT'?[...el.options].some(o=>o.selected!==o.defaultSelected)&&!(el.selectedIndex===0&&![...el.options].some(o=>o.defaultSelected)):el.type!=='file'&&el.value!==el.defaultValue
const fieldKey=el=>[el.form?.dataset.form,el.form?.dataset.id,el.name,/checkbox|radio/.test(el.type)?el.value:''].join('|')
const fieldsOf=root=>[...root.querySelectorAll('form:not([data-sent]):not([data-form=studio]) :is(input,select,textarea)[name]')]
const keepForms=root=>fieldsOf(root).filter(altered).map(el=>[fieldKey(el),/checkbox|radio/.test(el.type)?el.checked:el.value])
const backForms=(root,kept)=>{if(!kept.length)return;const all=new Map(fieldsOf(root).map(el=>[fieldKey(el),el]));for(const[k,v]of kept){const el=all.get(k);if(el)typeof v==='boolean'?el.checked=v:el.value=v}}
const APP_VERSION='1.18.2 · App 59'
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
