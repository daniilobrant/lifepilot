import {reach} from './reach.ts'
import {ask,FormWindow,removal} from './dialog.tsx'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { fragranceProfiles, fragranceOccasions, fragranceSeasons, fragranceTimes, scentIntensities, seasonText, saleConditions, priceClasses,
  type Fragrance, type FragranceDraft, type ResaleDraft } from '../runtime/wardrobe-extras-types.ts'
import { outfitSlot, outfitSlotOrder, outfitSlots, outfitDayparts, type OutfitDaypart, type Outfit, type OutfitChoice, type WardrobeItem } from '../runtime/outfit-types.ts'
import type { FoundScent } from '../runtime/fragrance-facts.ts'
import type { TripSummary } from '../runtime/trip-types.ts'

type Api=<T>(path:string,payload?:object,timeout?:number)=>Promise<T>
type Candidate={draft:FragranceDraft,photoToken:string}
const imagePath=(token:string)=>'/api/outfits/prepared-photo?token='+encodeURIComponent(token)
export const scentPhotoPath=(id:string)=>'/api/outfits/fragrance-photo?scent='+encodeURIComponent(id)
const errorMessage=(error:unknown)=>error instanceof Error?error.message:'Die Aktion konnte nicht abgeschlossen werden.'
const formatDay=(value:string)=>value.split('-').reverse().join('.')

const euros=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'})

const travelOccasionGroups:[string,string[]][]=[
  ['Tagsüber',['Stadtbummel','Sightseeing','Museum & Ausstellung','Café & Brunch','Markt & Shopping','Ausflug']],
  ['Strand & Natur',['Strandtag','Pool & Entspannen','Bootstour','Wandern','Radtour']],
  ['Abends',['Abendessen im Restaurant','Bar & Ausgehen','Strandbar am Abend','Konzert & Show']],
  ['Unterwegs',['Anreise & Flug','Zug- oder Autofahrt']],
]
const travelOccasions=travelOccasionGroups.flatMap(([,options])=>options)

export function ResalePanel({api,item,wardrobe,onDone}:{api:Api,item?:WardrobeItem,wardrobe:WardrobeItem[],onDone:()=>Promise<void>}) {
  const panel=useRef<HTMLElement>(null)
  const [rows,setRows]=useState<ResaleDraft[]>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [editing,setEditing]=useState<string>()
  const [adding,setAdding]=useState(false)
  const [selectedItem,setSelectedItem]=useState('')
  useEffect(()=>{
    let active=true
    void api<ResaleDraft[]>('/outfits/resale').then(rows=>{if(active)setRows(rows)}).catch(error=>{if(active)setError(errorMessage(error))})
    return ()=>{active=false}
  },[api])
  useEffect(()=>{
    if(item)panel.current?.scrollIntoView({block:'start'})
  },[item?.id])
  async function perform(action:()=>Promise<void>) {
    setBusy(true);setError('');setNotice('')
    try {await action()} catch(error) {setError(errorMessage(error))} finally {setBusy(false)}
  }
  async function change(id:string,action:string,details?:object) {
    setRows(await api('/outfits/resale',{item:id,action,details,confirm:true}))
    setEditing(undefined)
    await onDone()
  }
  function startSale(id:string) {
    void perform(async()=>{
      await change(id,'start')
      setEditing(id)
      setSelectedItem('')
      setAdding(false)
    })
  }
  function editor(row:ResaleDraft) {
    const submit=(form:HTMLFormElement,estimate:boolean)=>{
      const fields=new FormData(form)
      const asking=fields.get('asking')
      void perform(async()=>{
        await change(row.id,'selling',{condition:fields.get('condition'),flaws:fields.get('flaws'),
          originalPrice:fields.get('price') ? Number(fields.get('price')) : null,priceClass:fields.get('priceClass'),
          quantity:Number(fields.get('quantity')||1),estimate,askingPriceCents:asking ? Math.round(Number(asking)*100) : null})
        if (estimate) {setEditing(row.id);setNotice('Verkaufspreis ermittelt. Du kannst ihn anpassen und speichern.')}
      })
    }
    return <form className="resale-editor" onSubmit={event=>{event.preventDefault();submit(event.currentTarget,false)}}>
      <label>Zustand<select name="condition" defaultValue={row.condition} required>
        <option value="" disabled>Zustand auswählen</option>{saleConditions.map(value=><option key={value}>{value}</option>)}
      </select></label>
      <label>Gebrauchsspuren oder Mängel<input name="flaws" maxLength={350} defaultValue={row.flaws} placeholder="z. B. kleiner Fleck am Ärmel"/></label>
      <div className="resale-prices">
        <label>Preisklasse<select name="priceClass" defaultValue={row.priceClass}>{priceClasses.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Anzahl<input name="quantity" type="number" min={1} max={20} step={1} defaultValue={row.quantity}/></label>
      </div>
      <div className="resale-prices">
        <label>Ungefährer Neupreis (€)<input name="price" type="number" min={1} max={100000} step={1} defaultValue={row.originalPrice??''}/></label>
        <label>Verkaufspreis (€)<input name="asking" type="number" min={0.01} max={100000} step={0.01}
          defaultValue={row.askingPriceCents===null?'':row.askingPriceCents/100}/></label>
      </div>
      <small className="resale-note">{row.estimateNote}</small>
      <div className="resale-actions">
        <button type="button" disabled={busy} onClick={event=>{const form=event.currentTarget.form;if(form&&form.reportValidity())submit(form,true)}}>Verkaufspreis ermitteln</button>
        <button type="submit" className="outfit-primary" disabled={busy}>Anzeige speichern</button>
        {row.condition?<button type="button" disabled={busy} onClick={()=>setEditing(undefined)}>Abbrechen</button>:null}
      </div>
    </form>
  }
  function card(row:ResaleDraft) {
      const price=euros.format(row.askingPriceCents===null?row.listing.start:row.askingPriceCents/100)
      const preparing=row.state==='selling' && (editing===row.id || !row.condition)
      // Im Inserat zählt das echte Foto, nicht das gezeichnete Produktbild.
      const photo='/api/outfits/photo?original=1&item='+encodeURIComponent(row.id)
      return <article key={row.id} className="outfit-inventory resale-card">
        {row.hasPhoto?<img className="resale-photo" src={photo} alt={row.name} loading="lazy"/>:
          <div className="outfit-piece-placeholder resale-photo">Kleidungsstück</div>}
        <header><h3>{row.name}</h3>
          <small>{row.state==='sold'?'Verkauft am '+formatDay(row.sold??row.created):'Zum Verkauf seit '+formatDay(row.created)}</small>
        </header>
        {row.state==='selling' ? <>
          {preparing ? editor(row) : <>
            <p className="resale-price">{row.askingPriceCents===null?'Preisvorschlag':'Verkaufspreis'} <strong>{price}</strong>
              <small>Spanne {euros.format(row.listing.minimum)} – {euros.format(row.listing.maximum)}</small></p>
            <div className="resale-summary">
              <p className="resale-listing"><strong>{row.listing.title}</strong>{row.listing.description}</p>
              <button type="button" disabled={busy} onClick={()=>void perform(async()=>{
                await navigator.clipboard.writeText([row.listing.title,row.listing.description,'Preis: '+price].join('\n\n'))
                setNotice('Inseratstext kopiert.')
              })}>Text kopieren</button>
            </div>
            <div className="resale-links">
              <a href="https://www.kleinanzeigen.de/p-anzeige-aufgeben.html" target="_blank" rel="noreferrer">Kleinanzeigen öffnen</a>
              <a href="https://www.vinted.de/items/new" target="_blank" rel="noreferrer">Vinted öffnen</a>
            </div>
          </>}
        </> : null}
        <div className="resale-actions">
          {row.state==='selling' ? <>
            {!preparing ? <button type="button" disabled={busy} onClick={()=>setEditing(row.id)}>Zustand bearbeiten</button> : null}
            <button type="button" disabled={busy} onClick={()=>{
              void ask({title:'„'+row.name+'“ als verkauft markieren?',text:'Das Teil verschwindet aus deinen Outfit-Vorschlägen.',action:'Verkauft'}).then(yes=>{if(yes)void perform(()=>change(row.id,'sold'))})
            }}>Als verkauft markieren</button>
          </> : null}
          {row.state==='selling' ? <button type="button" disabled={busy} onClick={()=>void perform(()=>change(row.id,'restore'))}>Verkauf stoppen</button> :
            <button type="button" className="danger" disabled={busy} onClick={()=>{
              void ask(removal(row.name)).then(yes=>{if(yes)void perform(()=>change(row.id,'delete'))})
            }}>Löschen</button>}
        </div>
      </article>
  }
  return <section ref={panel} className="resale-panel">
    <header className="outfit-actions wardrobe-extra-header"><h2>Verkaufen</h2>
      <button type="button" className="icon-button" aria-label="Teil zum Verkauf hinzufügen" aria-expanded={adding}
        onClick={()=>setAdding(!adding)}>+</button>
    </header>
    {adding ? <div className="outfit-actions resale-chooser">
      <label>Kleidungsstück<select value={selectedItem} onChange={event=>setSelectedItem(event.currentTarget.value)}>
        <option value="">Teil auswählen</option>{wardrobe.filter(piece=>!piece.orderState&&!piece.saleState).map(piece=>
          <option value={piece.id} key={piece.id}>{piece.name}</option>)}
      </select></label>
      <button type="button" className="outfit-primary" disabled={busy||!selectedItem} onClick={()=>startSale(selectedItem)}>Übernehmen</button>
    </div> : null}
    {error ? <p role="alert">{error}</p> : null}
    {notice ? <p role="status">{notice}</p> : null}
    {!rows && !error ? <p role="status">Verkaufsartikel werden geladen …</p> : null}
    {rows?.length===0 ? <p>Wähle ein Kleidungsstück für den Verkauf aus.</p> : null}
    {([['selling','Wird verkauft'],['sold','Verkauft']] as const).map(([state,title])=>{
      const items=rows?.filter(row=>row.state===state)
      return items?.length ? <section key={state} className="wardrobe-section">
        <h3>{title}</h3>
        <div className="resale-grid">{items.map(card)}</div>
      </section> : null
    })}
  </section>
}

export function FragrancePanel({api,names=[],ai}:{api:Api,names?:string[],ai:boolean}) {
  const [rows,setRows]=useState<Fragrance[]>([])
  const [pendingNames,setPendingNames]=useState(names)
  const [selectedName,setSelectedName]=useState(names[0]??'')
  const [query,setQuery]=useState(names[0]??'')
  const [editing,setEditing]=useState<Fragrance>()
  const [candidates,setCandidates]=useState<Candidate[]>([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    let active=true
    void api<Fragrance[]>('/outfits/fragrances').then(rows=>{if(active)setRows(rows)}).catch(error=>{if(active)setError(errorMessage(error))})
    return ()=>{active=false}
  },[api])
  const searching=rows.some(row=>row.searching)
  useEffect(()=>{
    if (!searching) return
    // Die KI sucht im Hintergrund; die Karte füllt sich, sobald sie fertig ist.
    const timer=setInterval(()=>void api<Fragrance[]>('/outfits/fragrances').then(setRows,()=>{}),4000)
    return ()=>clearInterval(timer)
  },[api,searching])
  async function perform(action:()=>Promise<void>) {
    setBusy(true);setError('');setNotice('')
    try {await action()} catch(error) {setError(errorMessage(error))} finally {setBusy(false)}
  }
  async function search(value:string) {
    setCandidates([])
    const found=await api<{candidates:Candidate[],query:string}>('/outfits/fragrance-search',{query:value,confirm:true},76000)
    setQuery(found.query)
    setCandidates(found.candidates)
    if (!found.candidates.length) setNotice('Für diesen Namen fehlt ein verlässlicher Bildtreffer. Du kannst einen Produktlink einfügen.')
  }
  const initialSearch=useEffectEvent((value:string)=>void perform(()=>search(value)))
  const started=useRef(false)
  const firstName=names[0]
  useEffect(()=>{
    if (firstName && !started.current) {
      started.current=true
      initialSearch(firstName)
    }
  },[firstName])
  async function nextName() {
    const next=pendingNames.filter(name=>name!==selectedName)
    setPendingNames(next);setSelectedName(next[0]??'');setQuery(next[0]??'')
    setCandidates([])
    if (next[0]) await search(next[0])
  }
  function saveCandidate(candidate:Candidate) {
    void perform(async()=>{
      const saved=await api<Fragrance>('/outfits/fragrances',{...candidate,confirm:true})
      setRows(current=>[saved,...current])
      setNotice(saved.name+' wurde gespeichert.'+(saved.searching?' Die KI trägt die Angaben gleich ein.':''))
      await nextName()
    })
  }
  const closeEditor=()=>{setEditing(undefined);setNotice('');setError('')}
  const change=(values:Partial<Fragrance>)=>setEditing(current=>current && {...current,...values})
  const describe=(values:Partial<NonNullable<Fragrance['guide']>>)=>setEditing(current=>current && {...current,guide:{...current.guide!,...values}})
  const chips=(title:string,key:'occasions'|'seasons'|'times',options:readonly string[])=>editing && <fieldset><legend>{title}</legend><div className="outfit-chips">{options.map(value=>
    <label key={value} className="outfit-check"><input type="checkbox" checked={editing[key].includes(value)}
      onChange={()=>change({[key]:options.filter(option=>option===value?!editing[key].includes(value):editing[key].includes(option))})}/>{value}</label>)}</div></fieldset>
  return <section className="outfit-form wardrobe-extras fragrance-panel">
    <h2>Parfüm &amp; Düfte</h2>
    {pendingNames.length>0 ? <section className="wardrobe-extra-card" aria-label="Aus Pilot übernehmen">
      <h3>Aus Pilot übernehmen</h3>
      <div className="outfit-chips">{pendingNames.map(name=><button type="button" key={name} disabled={busy}
        aria-pressed={name===selectedName} onClick={()=>{
          setSelectedName(name);setQuery(name);void perform(()=>search(name))
        }}>{name}</button>)}</div>
      {selectedName ? <button type="button" className="quiet" disabled={busy} onClick={()=>void perform(nextName)}>Diesen Namen überspringen</button>:null}
    </section>:null}
    {error && !editing ? <p role="alert">{error}</p>:null}{notice ? <p role="status">{notice}</p>:null}
    <form className="ward-search fragrance-search-form" onSubmit={event=>{
      event.preventDefault();if (query.trim()) void perform(()=>search(query.trim()))
    }}>
      <label>Duft hinzufügen<input type="search" aria-label="Name oder Produktlink des Dufts" value={query} maxLength={500} required disabled={busy}
        placeholder="Name oder Produktlink" onChange={event=>{setQuery(event.target.value);setCandidates([])}}/></label>
      <button type="submit" className="outfit-primary" disabled={busy||query.trim().length<3}>Suchen</button>
    <label className="ward-file">Flakon fotografiert<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,.heic,.heif" disabled={busy}
      onChange={event=>{
        const file=event.target.files?.[0]
        if (!file) return
        void perform(async()=>{
          if (file.size>16*1024*1024) throw Error('Das Bild darf bis zu 16 MB groß sein.')
          const response=await reach('/api/outfits/fragrance-label',{method:'POST',
            headers:{'Content-Type':'application/octet-stream','X-LifePilot-Confirm':'image'},body:file})
          const result=await response.json()
          if (!response.ok) throw Error(result.error)
          if (result.query) {setQuery(result.query);await search(result.query)}
          else setNotice('Am Flakon war kein Name lesbar. Gib den Namen oder die Artikelnummer ein.')
        })
      }}/></label></form>
    {busy ? <progress aria-label="Duftdaten werden geladen"/>:null}
    {candidates.length ? <div className="fragrance-results">{candidates.map(candidate=><article className="wardrobe-extra-card fragrance-result" key={candidate.photoToken}>
      <img className="wardrobe-extra-image" src={imagePath(candidate.photoToken)} alt={'Flakon von '+candidate.draft.name}/>
      <div>
        {candidate.draft.brand ? <small>{candidate.draft.brand}</small>:null}
        <h3>{candidate.draft.name}</h3>
        {candidate.draft.notes ? <p><strong>Duftnoten</strong> · {candidate.draft.notes}</p>:null}
        <div className="outfit-actions">
          <button type="button" className="outfit-primary" disabled={busy} onClick={()=>saveCandidate(candidate)}>Zur Sammlung hinzufügen</button>
        </div>
      </div>
    </article>)}</div>:null}
    <div className="outfit-wardrobe-grid fragrance-grid">{rows.map(item=><article className="wardrobe-extra-card fragrance-card" key={item.id}>
      <h3>{item.name}</h3>
      <img className="wardrobe-extra-image" src={scentPhotoPath(item.id)} alt={item.name} loading="lazy"/>
      <small>{[item.brand,item.containerMl && item.containerMl+' ml'].filter(Boolean).join(' · ') || 'Marke fehlt'}</small>
      {item.searching ? <p className="scent-search" role="status">Die KI sucht die Angaben …</p> : <>
        <dl className="scent-usage">
          <div><dt>Anlass</dt><dd>{item.occasions.join(', ')}</dd></div>
          <div><dt>Jahreszeit</dt><dd>{seasonText(item.seasons)}</dd></div>
          <div><dt>Intensität</dt><dd>{item.guide?.intensity}</dd></div>
        </dl>
        <details><summary>Mehr zum Duft</summary><dl className="scent-usage">
          {([['Charakter',item.guide?.character],['Ideal für',item.guide?.purpose],['Wann',item.guide?.timing],['Duftnoten',item.notes||'Noch nicht bekannt'],['Styling',item.pairing]] as const)
            .map(([title,value])=>value ? <div key={title}><dt>{title}</dt><dd>{value}</dd></div> : null)}
        </dl></details>
      </>}
      <div className="outfit-actions">
        <button type="button" disabled={busy||item.searching} onClick={()=>{setError('');setEditing(item)}}>Bearbeiten</button>
        <button type="button" className="danger" disabled={busy} onClick={()=>void ask(removal(item.name)).then(yes=>{if(yes)void perform(async()=>{
          await api('/outfits/fragrances',{remove:item.id,confirm:true});setRows(rows=>rows.filter(row=>row.id!==item.id))
        })})}>Löschen</button>
      </div>
    </article>)}</div>
    {editing ? <FormWindow title="Duft bearbeiten" onClose={closeEditor} busy={busy}><form className="outfit-form scent-form" onSubmit={event=>{
      event.preventDefault()
      void perform(async()=>{
        const {id:scent,name,brand,containerMl,profile,notes,pairing='',occasions,seasons,times}=editing, {character,purpose,intensity}=editing.guide!
        const updated=await api<Fragrance>('/outfits/fragrance-edit',{scent,name,brand,containerMl,profile,notes,pairing,occasions,seasons,times,character,purpose,intensity,confirm:true})
        setRows(rows=>rows.map(row=>row.id===updated.id?updated:row));setEditing(undefined)
      })
    }}>
      <div className="outfit-form-grid">
        <label>Name<input value={editing.name} required maxLength={120} onChange={event=>change({name:event.target.value})}/></label>
        <label>Marke<input value={editing.brand} maxLength={75} onChange={event=>change({brand:event.target.value})}/></label>
        <label>Intensität<select value={editing.guide?.intensity} onChange={event=>describe({intensity:event.target.value})}>{scentIntensities.map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Grundrichtung<select value={editing.profile} onChange={event=>change({profile:event.target.value as FragranceDraft['profile']})}>{fragranceProfiles.map(value=><option key={value}>{value}</option>)}</select></label>
      </div>
      {chips('Anlass','occasions',fragranceOccasions)}{chips('Jahreszeit','seasons',fragranceSeasons)}{chips('Tageszeit','times',fragranceTimes)}
      <div className="outfit-form-grid">
        <label>Charakter<input value={editing.guide?.character} required maxLength={60} onChange={event=>describe({character:event.target.value})}/></label>
        <label>Ideal für<input value={editing.guide?.purpose} required maxLength={90} onChange={event=>describe({purpose:event.target.value})}/></label>
      </div>
      <label>Duftnoten<textarea rows={2} value={editing.notes} maxLength={180} placeholder="Mit Komma getrennt" onChange={event=>change({notes:event.target.value.replace(/\s*\n/gu,' ')})}/></label>
      <label>Styling<input value={editing.pairing??''} maxLength={220} onChange={event=>change({pairing:event.target.value})}/></label>
      <label>Flakongröße in ml<input type="number" min={1} max={2000} value={editing.containerMl??''} onChange={event=>change({containerMl:event.target.value?Number(event.target.value):null})}/></label>
      {error ? <p role="alert">{error}</p> : null}{notice ? <p role="status">{notice}</p> : null}{busy ? <progress aria-label="Wird bearbeitet"/> : null}
      <div className="actions">
        {ai ? <button type="button" disabled={busy} onClick={()=>void perform(async()=>{
          const {facts,...found}=await api<FoundScent>('/outfits/fragrance-fill',{name:editing.name,brand:editing.brand,confirm:true},105_000)
          setEditing(current=>current && {...current,...found,name:current.name,brand:current.brand||found.brand,guide:{...current.guide!,...facts}})
          setNotice('Ausgefüllt. Prüfe die Angaben und speichere sie.')
        })}>Mit KI ausfüllen</button> : null}
        <span className="spacer"/>
        <button type="button" disabled={busy} onClick={closeEditor}>Abbrechen</button>
        <button type="submit" className="primary" disabled={busy}>Speichern</button></div>
    </form></FormWindow> : null}
  </section>
}

export function TravelOutfits({api,wardrobe,renderOutfit,renderPiece,requestedItem,onOpenPlanner}:{api:Api,wardrobe:WardrobeItem[],renderPiece:(item:WardrobeItem)=>ReactNode,renderOutfit:(look:Outfit)=>ReactNode,requestedItem?:string,onOpenPlanner?:()=>void}) {
  const panel=useRef<HTMLElement>(null)
  const [trips,setTrips]=useState<TripSummary[]>()
  const [selected,setSelected]=useState('')
  const [picked,setPicked]=useState<string[]>([])
  const [pendingItem,setPendingItem]=useState(requestedItem)
  const [notice,setNotice]=useState('')
  const [ready,setReady]=useState('')
  const [occasion,setOccasion]=useState('')
  const [daypart,setDaypart]=useState<OutfitDaypart>()
  const [look,setLook]=useState<OutfitChoice>()
  const [variant,setVariant]=useState(0)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    if(requestedItem)panel.current?.scrollIntoView({block:'start'})
  },[requestedItem])
  useEffect(()=>{
    let active=true
    void api<TripSummary[]>('/trips').then(async rows=>{
      if(!active)return
      setTrips(rows)
      if(!requestedItem)setSelected(rows[0]?.id??'')
      if(requestedItem && rows.length===1){
        setBusy(true)
        try {
          const items=await api<string[]>('/outfits/travel',{tripId:rows[0].id,item:requestedItem,confirm:true})
          if(active)finishAddition(items)
        } finally {if(active){setSelected(rows[0].id);setBusy(false)}}
      }
    }).catch(error=>{if(active)setError(errorMessage(error))})
    return ()=>{active=false}
  },[api,requestedItem])
  useEffect(()=>{
    let active=true
    if (selected) void api<string[]>('/outfits/travel?trip='+encodeURIComponent(selected)).then(items=>{
      if(active){
        setPicked(items)
        setReady(selected)
      }
    }).catch(error=>{if(active)setError(errorMessage(error))})
    return ()=>{active=false}
  },[api,selected])
  const trip=trips?.find(row=>row.id===selected)
  const requested=wardrobe.find(item=>item.id===requestedItem)
  const packed=wardrobe.filter(item=>picked.includes(item.id) && !item.saleState && !item.orderState)
  function finishAddition(items:string[]) {
    setPicked(items);setPendingItem(undefined)
    setNotice(requested ? `„${requested.name}“ ist auf der Urlaubspackliste.` : 'Kleidungsstück zur Urlaubspackliste hinzugefügt.')
  }
  async function addPendingItem() {
    if(!trip || !pendingItem || busy)return
    setBusy(true);setError('');setNotice('')
    try {
      finishAddition(await api<string[]>('/outfits/travel',{tripId:trip.id,item:pendingItem,confirm:true}))
    } catch(error) {setError(errorMessage(error))} finally {setBusy(false)}
  }
  async function perform(removeItem?:string) {
    if (!trip) return
    setBusy(true);setError('')
    try {
      if (removeItem) {
        setPicked(await api<string[]>('/outfits/travel',{tripId:trip.id,removeItem,confirm:true}))
        setLook(undefined);setNotice('')
      } else {
        setLook(await api<OutfitChoice>('/outfits/generate',{query:{
        tripId:trip.id,required:[],mode:occasion.trim()?'occasion':'inspiration',occasion:occasion.trim(),daypart,
        date:trip.start,variant,
        },confirm:true},24000))
        setVariant((variant+1)%10001)
      }
    } catch(error) {setError(errorMessage(error))} finally {setBusy(false)}
  }
  return <section ref={panel} className="outfit-form wardrobe-extras travel-wardrobe"><h2>Urlaubsgarderobe</h2>
    {error?<p role="alert">{error}</p>:null}
    {notice?<p role="status">{notice}</p>:null}
    {!trips && !error ? <p role="status">Reisen werden geladen …</p> : null}
    {pendingItem && requested ? <section className="travel-request" aria-label="Ausgewähltes Kleidungsstück">
      {renderPiece(requested)}
      {trips && trips.length>1 && !selected ? <p>Wähle die Reise für dieses Teil aus.</p> : null}
    </section> : null}
    {trips?.length===0 ? <div className="travel-empty">
      <p>Für die Packliste brauchst du eine gespeicherte Reise.</p>
      {onOpenPlanner?<button type="button" onClick={onOpenPlanner}>Urlaubsplaner öffnen</button>:null}
    </div> : null}
    {trips && trips.length>0 ? <label>Reise<select value={selected} disabled={busy}
      onChange={event=>{
        const next=event.target.value
        if (next===selected) return
        setReady('');setLook(undefined);setVariant(0);setError('');setNotice('');setSelected(next)
      }}>
      {!selected ? <option value="" disabled>Reise auswählen</option> : null}
      {trips.map(trip=><option key={trip.id} value={trip.id}>{trip.destination} · {formatDay(trip.start)}</option>)}</select></label> : null}
    {trip && ready===trip.id ? <>
      {pendingItem ? <div className="outfit-actions">
        <button type="button" className="outfit-primary" disabled={busy} onClick={()=>void addPendingItem()}>Zur Packliste hinzufügen</button>
      </div> : null}
      {packed.length===0 ? <p>Noch nichts eingepackt. Wähle im Kleiderschrank am Teil „Für eine Reise einpacken“.</p> : null}
      {outfitSlotOrder.map(slot=>{
        const items=packed.filter(item=>outfitSlot(item)===slot)
        return items.length ? <section key={slot} className="wardrobe-section"><h3>{outfitSlots[slot]}</h3>
          <div className="outfit-wardrobe-grid travel-wardrobe-grid">{items.map(item=><div className="travel-piece" key={item.id}>
            {renderPiece(item)}<button type="button" disabled={busy || Boolean(pendingItem)} aria-label={item.name+' auspacken'} onClick={()=>void perform(item.id)}>Auspacken</button>
          </div>)}</div></section> : null
      })}
      <div className="outfit-form-grid"><label>Anlass<select value={travelOccasions.includes(occasion)||!occasion?occasion:'eigener'}
          onChange={event=>setOccasion(event.target.value==='eigener'?' ':event.target.value)}>
          <option value="">Egal</option>
          {travelOccasionGroups.map(([group,options])=><optgroup key={group} label={group}>{options.map(option=><option key={option}>{option}</option>)}</optgroup>)}
          <option value="eigener">Eigener Anlass …</option>
        </select></label>
        {occasion && !travelOccasions.includes(occasion) ? <label>Eigener Anlass<input autoFocus data-autofocus maxLength={110} value={occasion.trimStart()}
          placeholder="z. B. Weinprobe" onChange={event=>setOccasion(event.target.value||' ')}/></label> : null}
        <label>Tageszeit<select value={daypart??''} onChange={event=>setDaypart(event.target.value as OutfitDaypart || undefined)}>
          <option value="">Egal</option>{outfitDayparts.map(part=><option key={part}>{part}</option>)}
        </select></label></div>
      <div className="outfit-actions">
        <button type="button" className="outfit-primary" disabled={busy || Boolean(pendingItem) || !packed.length} onClick={()=>void perform()}>Urlaubsoutfit erstellen</button></div>
      {look?renderOutfit(look.look):null}
    </>:null}
  </section>
}
