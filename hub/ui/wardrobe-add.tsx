import {reach} from './reach.ts'
import { CloseButton } from './dialog.tsx'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { confirmImageTransfer, confirmPainting } from './image-consent.ts'
import { WardrobePieces } from './wardrobe-pieces.tsx'
import { productDisplayName } from './presentation.tsx'
import { GarmentArt } from './garment-art.tsx'
import { garmentTitle } from '../runtime/garment-title.ts'
import { outfitGarment, productColorName, productWardrobeFields } from '../runtime/outfit-fields.ts'
import { emptyWardrobe, outfitSlot, outfitSlots, preferredCuts, wardrobeCategories, wardrobeTypes, type StyleProfile, type WardrobeDraft, type WardrobeItem } from '../runtime/outfit-types.ts'

type Api = <T>(path: string, payload?: object, timeout?: number) => Promise<T>
type Shot = { photoToken: string, name: string, source: string, draft: Partial<WardrobeDraft>, exact?: boolean, branded?: boolean, colors?: string[], sizes?: string[] }
type Analysis = { draft: Partial<WardrobeDraft>, photoToken?: string, usable?: boolean, modelFailed?: boolean }
type Job = { key: string, label: string, state: 'wait'|'read'|'search'|'ready'|'failed', draft: WardrobeDraft, own?: string, painted?: string, painting?: boolean, usable: boolean,
  shots: Shot[], picked: string, problem?: string, file?: File, sizeSet?: boolean, colors: string[], sizes: string[], item?: WardrobeItem, shared?: boolean, typed?: boolean, open?: boolean, slow?: boolean }

const formats = 'image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif'
const series = (from: number, to: number, step = 1) => Array.from({length:Math.floor((to-from)/step)+1},(_,i) => from+i*step)
const letters = ['XS','S','M','L','XL','XXL','3XL']
const sizeOptions: Record<WardrobeDraft['category'],string[]> = {
  top:letters, outer:[...letters,...series(44,60,2).map(value => 'EU '+value)], bottom:[...series(26,40).map(value => 'W'+value),...letters],
  shoes:series(36,49,.5).map(value => 'EU '+String(value).replace('.',',')), accessory:['One Size',...letters],
}
const colorOptions = ['Schwarz','Anthrazit','Grau','Hellgrau','Weiß','Creme','Beige','Camel','Braun','Dunkelbraun','Marineblau','Blau','Hellblau','Weinrot','Rot','Rosa','Orange','Gelb','Olivgrün','Grün','Violett','Mehrfarbig']
export const preparedPath = (token: string) => '/api/outfits/prepared-photo?token='+encodeURIComponent(token)
export const garmentPhoto = (id: string, version: number) => '/api/outfits/photo?item='+encodeURIComponent(id)+'&v='+version
const explain = (reason: unknown) => reason instanceof TypeError ? 'Das Foto ließ sich nicht laden. Versuch es noch einmal.' :
  reason instanceof DOMException ? 'Das hat zu lange gedauert. Versuch es noch einmal.' : reason instanceof Error ? reason.message : 'Das hat nicht geklappt.'
const basics = ['Weißes T-Shirt','Schwarzes T-Shirt','Graues Sweatshirt','Schwarzer Hoodie','Blaue Jeans','Schwarze Anzughose','Weiße Sneaker','Schwarzer Gürtel']
const ways = [
  { key:'photo', label:'Foto', hint:'Eigenes Bild', icon:<><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.4"/></> },
  { key:'link', label:'Link', hint:'Aus dem Shop', icon:<><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></> },
  { key:'name', label:'Name', hint:'Einfache Suche', icon:<><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4.5 4.5"/></> },
] as const
const plainNames = { top:'Oberteil', outer:'Jacke', bottom:'Hose', shoes:'Schuhe', accessory:'Accessoire' }

async function analyze(file: File, model: boolean): Promise<Analysis> {
  if (file.size > 16*1024*1024) throw Error('Das Foto darf höchstens 16 MB groß sein.')
  const response = await reach('/api/outfits/analyze-photo',{ method:'POST', body:file, signal:AbortSignal.timeout(model ? 110_000 : 60_000),
    headers:{ 'Content-Type':'application/octet-stream', 'X-LifePilot-Confirm':model ? 'codex-image' : 'image' } })
  const value = await response.json()
  if (!response.ok) throw Error(value.error)
  return value
}

/** Kachel mit einheitlichem Format und Hintergrund, der sich nach hellem oder dunklem Design richtet. */
export function GarmentImage({ src, alt, item }: { src?: string, alt: string, item: Partial<WardrobeDraft> }) {
  return <span className="garment">{src ? <img src={src} alt={alt} loading="lazy" width={320} height={400}/> : <GarmentArt item={item} alt={alt}/>}</span>
}

function Choice({ label, value, options, limit, onChange }: { label: string, value: string, options: readonly string[], limit: number, onChange: (value: string) => void }) {
  const [free,setFree] = useState(false)
  const list = [...new Set([...options,...(value ? [value] : [])])]
  return <label>{label}{free ? <input autoFocus data-autofocus maxLength={limit} value={value} onChange={event => onChange(event.target.value)} onBlur={() => setFree(false)}/> :
    <select value={value} onChange={event => event.target.value==='__free' ? setFree(true) : onChange(event.target.value)}>
      <option value="">Offen</option>{list.map(entry => <option key={entry}>{entry}</option>)}<option value="__free">Andere Angabe …</option>
    </select>}</label>
}

/** items: vorhandene Teile bearbeiten. Mehrere auf einmal heißt: nacheinander ein Produktfoto suchen und nachfragen. */
export function WardrobeAdd({ api, items, profile, cloudImages, canPaint, imageVersion, onSaved, onClose }: {
  api: Api, items: WardrobeItem[], profile: StyleProfile, cloudImages: boolean, canPaint: boolean, imageVersion: number, onSaved: () => Promise<void>, onClose: () => void,
}) {
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null)
  const batch = items.length>1
  const [jobs,setJobs] = useState<Job[]>(() => items.map(item => ({ key:item.id, label:item.name, state:batch ? 'wait' : 'ready', draft:{...item,color:productColorName(item.color)},
    usable:true, shots:[], picked:'keep', sizeSet:true, colors:[], sizes:[], item })))
  const [term,setTerm] = useState('')
  const [group,setGroup] = useState<File[]>()
  const [brand,setBrand] = useState('')
  const [way,setWay] = useState<typeof ways[number]['key']>('photo')
  const [refine,setRefine] = useState('')
  const [saving,setSaving] = useState(false)
  const [error,setError] = useState('')
  const [stored,setStored] = useState(0)
  const [over,setOver] = useState(false)
  const alive = useRef(true), working = useRef(new Set<string>())
  useEffect(() => { alive.current = true; if (!dialog.current?.open) dialog.current?.showModal(); return () => { alive.current = false } },[])
  const job = jobs[0], item = (jobs[0] as Job|undefined)?.item
  const patch = (key: string, change: Partial<Job>|((job: Job) => Partial<Job>)) => {
    if (alive.current) setJobs(list => list.map(entry => entry.key===key ? {...entry,...(typeof change==='function' ? change(entry) : change)} : entry))
  }
  function withSize(draft: WardrobeDraft, set?: boolean): WardrobeDraft {
    if (set) return draft
    const own = draft.category==='bottom' ? profile.bottomSize : draft.category==='shoes' ? profile.shoeSize : draft.category==='accessory' ? '' : profile.topSize
    return {...draft,size:draft.size || own}
  }

  async function searchShots(key: string, draft: WardrobeDraft, own?: string, shared?: boolean, stored = item?.id) {
    patch(key,{ state:'search', problem:undefined })
    try {
      const found = await api<{candidates: Shot[]}>('/outfits/find-photos',{ draft, ...(own && { photoToken:own, compare:shared===true }), ...(stored && !own && { item:stored }), confirm:true },150_000)
      patch(key,entry => ({ state:'ready', shots:found.candidates, problem:found.candidates.length ? undefined : entry.slow ? 'Der Suchdienst lässt gerade keine weitere Suche zu. Versuch es in ein paar Minuten noch mal oder nimm ein eigenes Foto.' :
          'Kein passendes Produktfoto gefunden. Ergänze Marke oder Farbe oder nimm ein eigenes Foto.',
        // Wer schon das Symbolbild gewählt hat, behält es.
        picked:found.candidates[0]?.exact && entry.picked!=='none' ? found.candidates[0].photoToken : entry.picked }))
    } catch (reason) { patch(key,{ state:'ready', problem:explain(reason) }) }
  }

  // Zwei Fotos gleichzeitig vorbereiten: Während du das erste bestätigst, ist das nächste schon erkannt.
  useEffect(() => {
    for (const next of jobs.slice(0,3)) {
      if (next.state!=='wait' || working.current.size>=2 || working.current.has(next.key)) continue
      working.current.add(next.key)
      patch(next.key,{ state:next.file ? 'read' : 'search' })
      void (async () => {
        try {
          if (!next.file) return await searchShots(next.key,next.draft,undefined,false,next.item?.id)
          const seen = await analyze(next.file,Boolean(next.shared))
          const draft = withSize({...emptyWardrobe,...seen.draft,...outfitGarment(seen.draft.name ?? ''),color:productColorName(seen.draft.color ?? '')})
          // Ohne lesbaren Namen reicht ein schlichter Vorschlag, damit das Teil mit einem Klick abgelegt werden kann.
          const known = Boolean(draft.name)
          if (!known) draft.name = plainNames[draft.category]+(draft.color ? ' in '+draft.color : '')
          const problem = seen.modelFailed ? 'Dein KI-Modell antwortet gerade nicht. Farbe und Form sind lokal erkannt, ergänze den Namen.' :
            seen.usable===false ? 'Auf dem Foto ist eine Person. Such ein Produktfoto oder leg das Teil flach hin.' : undefined
          patch(next.key,{ draft, own:seen.photoToken, usable:seen.usable!==false, picked:seen.usable===false ? '' : 'own', problem })
          if (known && !/^(?:Oberteil|Kleidungsstück|Schuhe|Hose|Jacke)$/u.test(draft.name)) await searchShots(next.key,draft,seen.photoToken,next.shared)
          else patch(next.key,{ state:'ready', problem })
        } catch (reason) { patch(next.key,{ state:'failed', problem:explain(reason) }) }
        finally { working.current.delete(next.key); if (alive.current) setJobs(list => [...list]) }
      })()
    }
  },[jobs])

  async function addFiles(list: FileList|File[]|null) {
    const files = Array.from(list ?? []).filter(file => file.type.startsWith('image/') || /\.hei[cf]$/iu.test(file.name)).slice(0,40)
    if (!files.length) return
    const shared = cloudImages && await confirmImageTransfer(files.length)
    setError('')
    setJobs(current => [...current,...files.map(file => ({ key:crypto.randomUUID(), label:file.name, state:'wait' as const, draft:emptyWardrobe, usable:true, shots:[], picked:'', file, shared, colors:[], sizes:[] }))])
  }
  async function lookUp(text: string, maker = '') {
    if (text.length<3) return
    const key = crypto.randomUUID(), base: Job = { key, label:text, state:'search', draft:{...emptyWardrobe}, usable:false, shots:[], picked:'', colors:[], sizes:[] }
    setError(''); setJobs([base])
    try {
      if (/^https:\/\//iu.test(text)) {
        const page = await api<Analysis & {name?: string, note?: string, colors?: string[], sizes?: string[]}>('/outfits/product',{ address:text, prepareImage:true, confirm:true },60_000)
        const draft = withSize({...emptyWardrobe,...page.draft,color:productColorName(page.draft.color ?? '')})
        const shots = page.photoToken ? [{ photoToken:page.photoToken, name:draft.name, source:draft.source, draft:{}, exact:true }] : []
        patch(key,{ state:'ready', draft, shots, picked:page.photoToken ?? '', problem:page.photoToken ? undefined : page.note, colors:page.colors ?? [], sizes:page.sizes ?? [] })
      } else {
        const fields = productWardrobeFields(text,'',text,{})
        const typed = withSize({...emptyWardrobe,...fields,name:text,source:'',brand:maker || fields.brand || ''})
        patch(key,{ draft:typed, typed:true })
        const found = await api<{candidates: Shot[]}>('/outfits/product-search',{ query:text, ...(maker && { brand:maker }), confirm:true },40_000).catch(() => undefined)
        // Ruht die Bildersuche oder findet sie nichts, übernimmt der zweite Weg.
        if (!found) patch(key,{ slow:true })
        if (!found?.candidates.length) return await searchShots(key,typed,undefined,false,undefined)
        patch(key,{ state:'ready', shots:found.candidates, problem:maker && !found.candidates.some(shot => shot.branded) ? `Von ${maker} war kein Bild ohne Person dabei. Das sind ähnliche Teile.` : undefined })
      }
    } catch (reason) { patch(key,{ state:'ready', problem:explain(reason) }) }
  }
  /** Bei Teilen aus der Namenssuche bleibt es beim schnellen Weg, sonst sucht der gründliche mit Foto oder Bestellung. */
  function searchAgain() {
    const text = (refine.trim() || job.draft.name).slice(0,120)
    if (job.typed && !job.own) return void lookUp(text,job.draft.brand ?? '')
    void searchShots(job.key,{...job.draft,name:text},job.own,job.shared)
  }
  function choose(value: string) {
    const shot = job.shots.find(entry => entry.photoToken===value)
    patch(job.key,entry => {
      if (!shot || item) return { picked:value }
      // Name und Shop kommen vom gewählten Produkt, eigene Angaben wie Größe bleiben.
      const known = Object.fromEntries(Object.entries(shot.draft).filter(([,entryValue]) => entryValue)) as Partial<WardrobeDraft>
      const color = known.color && !known.color.includes('#') ? productColorName(known.color) : entry.draft.color || productColorName(known.color ?? '')
      return { picked:value, colors:shot.colors ?? entry.colors, sizes:shot.sizes ?? entry.sizes,
        draft:withSize({...entry.draft,...known,name:entry.typed ? entry.draft.name : productDisplayName(shot.name).slice(0,120),
          // Eine selbst eingetragene Marke bleibt, auch wenn das Bild aus einem anderen Shop stammt.
          brand:entry.typed && entry.draft.brand || known.brand || '',size:entry.draft.size,color,source:shot.source},entry.sizeSet) }
    })
  }
  const change = (part: Partial<WardrobeDraft>) => patch(job.key,entry => ({ draft:{...entry.draft,...part,...(part.category && { garmentType:'' })}, ...('size' in part && { sizeSet:true }) }))
  async function replaceOwn(file?: File) {
    if (!file) return
    patch(job.key,{ state:'read', problem:undefined })
    try {
      const seen = await analyze(file,false)
      patch(job.key,{ state:'ready', own:seen.photoToken, shared:false, usable:seen.usable!==false, picked:seen.usable===false ? job.picked : 'own', problem:seen.usable===false ? 'Auf dem Foto ist eine Person. Leg das Teil flach hin oder häng es auf.' : undefined })
    } catch (reason) { patch(job.key,{ state:'ready', problem:explain(reason) }) }
  }
  async function paint() {
    if (!await confirmPainting()) return
    const { key, own, draft } = job
    patch(key,{ painting:true, problem:undefined })
    try {
      const made = await api<{photoToken: string}>('/outfits/paint',{ ...(own ? { photoToken:own, part:draft.name.slice(0,160) } : { item:item!.id }), confirm:true },130_000)
      patch(key,{ painted:made.photoToken, picked:'painted', painting:false })
    } catch (reason) { patch(key,{ painting:false, problem:explain(reason) }) }
  }
  async function restore() {
    setError('')
    try { await api('/outfits/original',{ item:item!.id, confirm:true }); await onSaved(); onClose() } catch (reason) { setError(explain(reason)) }
  }
  async function next(save: boolean) {
    setError('')
    if (save) {
      setSaving(true)
      const token = job.picked==='own' ? job.own : job.picked==='painted' ? job.painted : job.picked==='keep' || job.picked==='none' ? undefined : job.picked || undefined
      try { await api('/outfits/item',{ draft:job.draft, item:item?.id, photoToken:token, ...(item?.hasPhoto && job.picked==='none' && { removePhoto:true }), confirm:true }) }
      catch (reason) { setError(explain(reason)); setSaving(false); return }
      setSaving(false); setStored(count => count+1)
      void onSaved()
    }
    setRefine('')
    if (items.length && jobs.length===1) return onClose()
    setJobs(list => list.slice(1)); setTerm('')
    dialog.current?.scrollTo({ top:0 }); title.current?.focus()
  }

  const busy = job && (job.state==='read' || job.state==='wait')
  const sure = job?.shots[0]?.exact
  const heading = group ? 'Mehrere Teile' : item && !batch ? 'Teil bearbeiten' : !job ? 'Teile hinzufügen' : busy ? 'Foto wird erkannt' : job.shots.length ? sure ? 'Ist es dieses Teil?' : 'Welches Teil ist es?' : 'Neues Teil'
  const tiles = job ? [
    ...(item && job.picked!==undefined ? [{ value:'keep', src:item.hasPhoto ? garmentPhoto(item.id,imageVersion) : undefined, caption:item.painted ? 'Produktbild' : item.hasPhoto ? 'Aktuelles Foto' : 'Symbolbild' }] : []),
    ...(job.own && job.usable ? [{ value:'own', src:preparedPath(job.own), caption:'Mein Foto' }] : []),
    ...(job.painted ? [{ value:'painted', src:preparedPath(job.painted), caption:'Produktbild' }] : []),
    ...job.shots.map((shot,index) => ({ value:shot.photoToken, src:preparedPath(shot.photoToken), caption:shot.exact && index===0 ? 'Bester Treffer' : productDisplayName(shot.name) })),
    ...(!item || item.hasPhoto ? [{ value:'none', src:undefined, caption:'Symbolbild' }] : []),
  ] : []
  // Angaben bleiben zugeklappt, solange es um das Bild geht. Ohne Treffer oder beim Bearbeiten stehen sie offen.
  const open = job?.open ?? (Boolean(item && !batch) || (job?.state==='ready' && !job.shots.length && !job.own))
  const facts = job ? [job.draft.garmentType,productColorName(job.draft.color),job.draft.size,job.draft.brand].filter(Boolean).join(' · ') : ''
  return <dialog ref={dialog} className="ward-dialog" aria-labelledby="ward-title" onCancel={event => { event.preventDefault(); if (!saving) onClose() }}>
    <header className="ward-dialog-head">
      <div><h2 id="ward-title" ref={title} tabIndex={-1}>{heading}</h2>
        {(!item || batch) && (jobs.length>1 || stored>0) ? <small>{[jobs.length ? `Noch ${jobs.length}` : '',stored ? `${stored} abgelegt` : ''].filter(Boolean).join(' · ')}</small> : null}</div>
      <CloseButton onClick={onClose} disabled={saving}/>
    </header>
    {group ? <WardrobePieces api={api} files={group} canPaint={canPaint} onSaved={onSaved} onClose={onClose} onBack={() => setGroup(undefined)}/> : !job ? <div className="ward-dialog-body">
      {stored ? <p className="ward-note" role="status">{stored===1 ? 'Teil liegt im Kleiderschrank.' : stored+' Teile liegen im Kleiderschrank.'}</p> : null}
      <div className="ward-ways" role="group" aria-label="Wie willst du das Teil hinzufügen?">{ways.map(entry =>
        <button type="button" key={entry.key} aria-pressed={way===entry.key} onClick={() => { setWay(entry.key); setTerm('') }}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{entry.icon}</svg>
          <strong>{entry.label}</strong><span>{entry.hint}</span></button>)}</div>
      {way==='photo' ? <label className="ward-drop" data-over={over||undefined} onDragOver={event => { event.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={event => { event.preventDefault(); setOver(false); addFiles(event.dataTransfer.files) }}>
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>
        <strong>Fotos auswählen</strong><span>Bis zu 40 auf einmal, ein Teil pro Foto. Flach hingelegt oder am Bügel klappt es am besten, auch das Etikett oder ein Screenshot hilft.</span>
        <input type="file" accept={formats} multiple onChange={event => { addFiles(event.currentTarget.files); event.currentTarget.value = '' }}/>
      </label> : null}
      {way==='photo' ? cloudImages ? <label className="ward-file ward-many">Ein Foto mit mehreren Teilen
        <input type="file" accept={formats} multiple onChange={event => { const list = Array.from(event.currentTarget.files ?? []).slice(0,8); event.currentTarget.value = ''; if (list.length) setGroup(list) }}/></label> : null
        : <form className="ward-search" data-way={way} onSubmit={event => { event.preventDefault(); void lookUp(term.trim(),way==='name' ? brand.trim() : '') }}>
        {way==='link' ? <label>Produktlink<input key="link" type="url" autoFocus data-autofocus required pattern="https://.*" title="Der Link beginnt mit https://" maxLength={2000} value={term} onChange={event => setTerm(event.target.value)} placeholder="https://"/></label> :
          <label>Was ist es?<input key="name" type="search" autoFocus data-autofocus maxLength={420} value={term} onChange={event => setTerm(event.target.value)} placeholder="z. B. weißes T-Shirt oder 501"/></label>}
        {way==='name' ? <label>Marke (optional)<input type="text" autoComplete="off" maxLength={70} value={brand} onChange={event => setBrand(event.target.value)} placeholder="z. B. Levi’s"/></label> : null}
        <button type="submit" className="outfit-primary" disabled={term.trim().length<3}>{way==='link' ? 'Einlesen' : 'Suchen'}</button>
        {way==='name' ? <div className="ward-basics" role="group" aria-label="Häufige Basics">{basics.map(name => <button type="button" key={name} onClick={() => void lookUp(name)}>{name}</button>)}</div> : null}
      </form>}
    </div> : <>
      <div className="ward-dialog-body">
        {busy ? <div className="ward-working" role="status"><progress aria-label="Foto wird erkannt"/><span>Ausschneiden, Farbe und Art erkennen …</span></div> : <>
          {tiles.length ? <div className="ward-shots" role="radiogroup" aria-label="Foto für den Kleiderschrank">{tiles.map(tile =>
            <button type="button" role="radio" key={tile.value} aria-checked={job.picked===tile.value} className="ward-shot" onClick={() => choose(tile.value)}>
              <GarmentImage src={tile.src} alt="" item={job.draft}/><span>{tile.caption}</span></button>)}</div> : null}
          {job.state==='search' ? <div className="ward-working" role="status"><progress aria-label="Produktfotos werden gesucht"/><span>{job.slow ? 'Der schnelle Suchdienst macht kurz Pause. Eine gründlichere Suche läuft, das dauert etwa 30 Sekunden.' : 'Produktfotos ohne Person werden gesucht …'}</span></div> : null}
          {job.painting ? <div className="ward-working" role="status"><progress aria-label="Produktbild entsteht"/><span>Dein Produktbild entsteht, das dauert etwa 40 Sekunden …</span></div> : null}
          {job.problem ? <p className="ward-note" role="status">{job.problem}</p> : null}
          {job.state!=='failed' ? <>
            <div className="ward-tools">
              <button type="button" disabled={job.state==='search' || job.draft.name.trim().length<3} onClick={searchAgain}>{job.shots.length ? 'Nochmal suchen' : 'Produktfoto suchen'}</button>
              <label className="ward-file">{job.own || item?.hasPhoto ? 'Anderes Foto' : 'Eigenes Foto'}<input type="file" accept={formats} onChange={event => { void replaceOwn(event.currentTarget.files?.[0]); event.currentTarget.value = '' }}/></label>
              {canPaint && !job.painted && (job.own ? job.usable : item?.hasPhoto && !item.painted) ? <button type="button" disabled={job.painting} onClick={() => void paint()}>Produktbild erstellen</button> : null}
              {item?.painted && !batch ? <button type="button" onClick={() => void restore()}>Original zurückholen</button> : null}
            </div>
            {job.shots.length || job.problem ? <label className="ward-refine">Nicht dabei? Genauer suchen<input type="search" maxLength={120} value={refine} onChange={event => setRefine(event.target.value)}
              placeholder="Marke, Modell oder Merkmal" onKeyDown={event => { if (event.key==='Enter' && refine.trim().length>=3) { event.preventDefault(); searchAgain() } }}/></label> : null}
            <form id="ward-form" onSubmit={event => { event.preventDefault(); void next(true) }}><details className="ward-facts" open={open}>
              <summary onClick={event => { event.preventDefault(); patch(job.key,{ open:!open }) }}><span><strong>{garmentTitle(job.draft)}</strong><small>{facts || 'Art, Farbe und Größe'}</small></span><em>{open ? 'Zuklappen' : 'Ändern'}</em></summary>
              <div className="ward-fields">
              <label className="ward-wide">Name<input required maxLength={120} value={job.draft.name} onChange={event => change({ name:event.target.value })}/></label>
              <label>Bereich<select value={job.draft.category} onChange={event => change({ category:event.target.value as WardrobeDraft['category'] })}>{Object.entries(wardrobeCategories).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label>Art<select value={job.draft.garmentType ?? ''} onChange={event => change({ garmentType:event.target.value })}><option value="">Allgemein</option>
                {[...new Set([...wardrobeTypes[job.draft.category],...(job.draft.garmentType ? [job.draft.garmentType] : [])])].map(value => <option key={value}>{value}</option>)}</select></label>
              <Choice label="Farbe" value={job.draft.color} options={[...job.colors.map(productColorName).filter(Boolean),...colorOptions]} limit={100} onChange={color => change({ color })}/>
              <Choice label="Größe" value={job.draft.size ?? ''} options={[...job.sizes,...sizeOptions[job.draft.category]]} limit={40} onChange={size => change({ size })}/>
              <details className="ward-more"><summary>Marke, Material, Passform, Saison</summary><div className="ward-fields">
                <label>Marke<input maxLength={70} value={job.draft.brand ?? ''} onChange={event => change({ brand:event.target.value })}/></label>
                <Choice label="Material" value={job.draft.material} options={['Baumwolle','Leinen','Wolle','Kaschmir','Seide','Viskose','Polyester','Denim','Leder','Lederoptik','Daunen']} limit={120} onChange={material => change({ material })}/>
                <Choice label="Passform" value={job.draft.fit} options={preferredCuts} limit={70} onChange={fit => change({ fit })}/>
                <Choice label="Saison" value={job.draft.season} options={['Ganzjährig','Frühling, Sommer','Herbst, Winter','Sommer','Winter']} limit={70} onChange={season => change({ season })}/>
              </div></details></div></details>
            </form></> : null}
        </>}
        {error ? <p className="ward-note" role="alert">{error}</p> : null}
      </div>
      <footer className="ward-dialog-foot">
        <span>{busy || !job.draft.name ? '' : !job.picked ? 'Wähl ein Bild oder das Symbolbild.' : 'Kommt zu „'+outfitSlots[outfitSlot(job.draft)]+'“'}</span>
        <button type="button" disabled={saving} onClick={() => item && !batch ? onClose() : void next(false)}>{item && !batch ? 'Abbrechen' : jobs.length>1 ? 'Überspringen' : 'Zurück'}</button>
        {job.state!=='failed' ? <button type="submit" form="ward-form" className="outfit-primary" disabled={Boolean(busy) || saving || job.painting || !job.draft.name.trim() || !job.picked}>{saving ? 'Speichert …' : item ? 'Speichern' : 'Ablegen'}</button> : null}
      </footer>
    </>}
  </dialog>
}
