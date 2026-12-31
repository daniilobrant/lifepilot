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

