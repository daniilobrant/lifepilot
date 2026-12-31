import {reach} from './reach.ts'
import {ask,FilePick,FormWindow} from './dialog.tsx'
import {SettingsButton,SettingsDrawer} from './settings-button.tsx'
import {outfitCalendarContext} from '../runtime/outfit-calendar.ts'
import type {Week} from '../runtime/workspace.ts'
import type {GoogleEvent} from '../connectors/google.ts'
import {displayColor} from '../runtime/garment-color.ts'
import {GarmentArt} from './garment-art.tsx'
import {garmentTitle} from '../runtime/garment-title.ts'
import {DateInput} from './presentation.tsx'
import { GarmentImage, WardrobeAdd } from './wardrobe-add.tsx'
import { FragrancePanel, ResalePanel, TravelOutfits, scentPhotoPath } from './wardrobe-extras.tsx'
import { dateInBerlin, shiftDay } from '../runtime/values.ts'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { bodyProportions, bodyShapes, itemOccasion, outfitDayparts, outfitSlot, outfitSlotOrder, outfitSlots, outfitStyles, preferredCuts, wardrobeCategories, type Outfit, type OutfitChoice, type OutfitOverview,
  type OutfitChatPlan, type OutfitQuery, type OutfitSlot, type StyleProfile, type WardrobeItem } from '../runtime/outfit-types.ts'

type Api = <T>(path: string, payload?: object, timeout?: number) => Promise<T>
type Tab = 'Styling-Studio' | 'Kleiderschrank' | 'Meine Looks' | 'Verkaufen' | 'Parfüm' | 'Urlaubsgarderobe'
type Overview = OutfitOverview & { weatherPlace: string, canPaint?: boolean }
const tabs: Tab[] = ['Styling-Studio', 'Kleiderschrank', 'Meine Looks', 'Urlaubsgarderobe', 'Parfüm', 'Verkaufen']
/** Kurze Reiter, damit alle sechs auch neben dem Pilot-Chat Platz haben. */
const tabNames: Record<Tab,string> = {'Styling-Studio':'Studio','Kleiderschrank':'Schrank','Meine Looks':'Looks','Urlaubsgarderobe':'Urlaub','Parfüm':'Parfüm','Verkaufen':'Verkaufen'}
const series = (from: number, to: number, step = 1) =>
  Array.from({length:Math.floor((to-from)/step)+1},(_,i)=>from+i*step)
const fitFields = [
  ['height', 'Körpergröße', series(120,230).map(value=>value+' cm')],
  ['topSize', 'Oberteilgröße', ['XXS','XS','S','M','L','XL','XXL','3XL','4XL','5XL',...series(30,68,2).map(value=>'EU '+value)]],
  ['bottomSize', 'Hosengröße', [...series(30,68,2).map(value=>'EU '+value),...series(22,48).map(value=>'W'+value)]],
  ['shoeSize', 'Schuhgröße', series(32,54,.5).map(value=>'EU '+String(value).replace('.',','))],
  ['shape', 'Statur', bodyShapes],
  ['proportions', 'Proportionen', bodyProportions],
] as const
const styleFields = [
  ['preferredStyle', 'Bevorzugter Stil', outfitStyles],
  ['preferredCut', 'Bevorzugter Schnitt', preferredCuts],
] as const

function photoPath(id: string) { return '/api/outfits/photo?item=' + encodeURIComponent(id) }
function message(error: unknown) { return error instanceof Error ? error.message : 'Die Aktion konnte nicht abgeschlossen werden.' }

async function upload(item: string, file: File) {
  if (file.size > 4 * 1024 * 1024) throw Error('Das Foto darf höchstens 4 MB groß sein.')
  const response = await reach(photoPath(item), {
    method:'POST', headers:{ 'Content-Type':'application/octet-stream', 'X-LifePilot-Confirm':'image' },
    body:file, signal:AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error((await response.json()).error)
}

function Piece({ item, imageVersion, onOpen }: { item: WardrobeItem, imageVersion: number, onOpen?: () => void }) {
  const title=garmentTitle(item)
  const color=displayColor(item.color)
  const slotLabel=outfitSlots[outfitSlot(item)]
  const attributes=[color.label,item.brand||item.fit||item.material].filter(Boolean).join(' · ')
  const image=<GarmentImage src={item.hasPhoto ? photoPath(item.id)+'&v='+imageVersion : undefined} alt={onOpen?'':title} item={item}/>
  return <article className="outfit-piece">
    {onOpen ? <button type="button" className="ward-open" aria-label={title+' bearbeiten'} onClick={onOpen}>{image}</button> : image}
    <div className="outfit-piece-info"><h3 title={item.name}>{title}</h3>
      <p className="outfit-piece-attributes" title={attributes}>{item.orderState ? (item.orderState==='ordered'?'Bestellt':'Behalten oder zurückgeben?') : <>
        {color.swatch&&<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" stroke="currentColor" strokeOpacity=".3" fill={color.swatch}/></svg>}
        <span>{attributes || slotLabel}</span>
      </>}</p>
      <p className="outfit-piece-occasion" title={'Anlass: '+itemOccasion(item)}>{itemOccasion(item)}</p>
    </div>
  </article>
}

function WardrobeMenu({title,children}:{title:string,children:ReactNode}){
  const menu=useRef<HTMLDetailsElement>(null)
  const [open,setOpen]=useState(false)
  useEffect(()=>{
    if(!open)return
    function dismiss(event:PointerEvent){
      const details=menu.current
      if(details && event.target instanceof Node && !details.contains(event.target)) details.open=false
    }
    document.addEventListener('pointerdown',dismiss,true)
    return ()=>document.removeEventListener('pointerdown',dismiss,true)
  },[open])
  return <details ref={menu} className="wardrobe-menu" name="wardrobe-actions"
    onToggle={event=>setOpen(event.currentTarget.open)}
    onKeyDown={event=>{
      if(event.key!=='Escape'||!event.currentTarget.open)return
      event.preventDefault()
      event.currentTarget.open=false
      event.currentTarget.querySelector('summary')?.focus()
    }}>
    <summary className="icon-button" aria-label={'Aktionen für '+title}><span aria-hidden="true">⋯</span></summary>
    <div className="wardrobe-menu-actions" onClick={event=>{
      if(event.target instanceof HTMLElement && event.target.closest('button')){
        const details=menu.current
        if(details){details.open=false;details.querySelector('summary')?.focus()}
      }
    }}>{children}</div>
  </details>
}

const lookTitle=(look:Outfit)=>/^rund um /iu.test(look.title)?'':look.title.replace(/\s+·\s+(?:Schlicht|Auffällig|Eleganz|Streetwear)$/u,'')

function Board({ look, wardrobe, imageVersion, actions, onSwap }: { look: Outfit, wardrobe: WardrobeItem[], imageVersion: number, actions?: ReactNode, onSwap?: (item: WardrobeItem) => void }) {
  const pieces = look.itemIds.map(id => wardrobe.find(item => item.id === id)).filter((item): item is WardrobeItem => Boolean(item))
  if (!pieces.length && !look.rationale) return <div className="outfit-actions">{actions}</div>
  return <article className="outfit-board">
    <header className="outfit-board-head">{look.trip ? <span className="outfit-vacation-tag">Urlaub · {look.trip.destination.split(',')[0]}</span> : null}{look.occasion && !/^(?:rund um |freie inspiration)/iu.test(look.occasion) ? <small>{look.occasion}</small> : null}
      <h2>{/^rund um /iu.test(look.title) ? 'Dein Outfit' : lookTitle(look)}</h2>{look.rationale ? <p>{look.rationale}</p> : null}</header>
    {look.date ? <div className="outfit-weather">
      <strong>{new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'}).format(new Date(look.date+'T12:00Z'))}</strong>
      {look.weather ? <>
        <span title={look.weather.place}>{look.weather.place.split(',')[0]}</span>
        {look.weather.current!==undefined ? <span>Jetzt {Math.round(look.weather.current)} °C</span> : null}
        <span>{Math.round(look.weather.min)} bis {Math.round(look.weather.max)} °C</span>
        {look.weather.rain!==undefined ? <span>Niederschlag bis {Math.round(look.weather.rain)} %</span> : null}
        {look.weather.wind!==undefined ? <span>Wind bis {Math.round(look.weather.wind)} km/h</span> : null}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
      </> : <span>Ohne Wetterdaten</span>}
    </div> : null}
    {look.fragrance ? <section className="outfit-scent"><img src={scentPhotoPath(look.fragrance.id)} alt="" loading="lazy"/>
      <div><h3>{[look.fragrance.brand,look.fragrance.name].filter(Boolean).join(' · ')}</h3>
        {look.fragrance.usage ? <dl className="scent-usage">
          <div><dt>Wofür</dt><dd>{look.fragrance.usage.purpose}</dd></div>
          <div><dt>Intensität</dt><dd>{look.fragrance.usage.intensity}</dd></div>
          <div><dt>Wann</dt><dd>{look.fragrance.usage.timing}</dd></div>
          <div><dt>Jahreszeit</dt><dd>{look.fragrance.usage.seasonText}</dd></div>
        </dl> : <p>{look.fragrance.reason}</p>}</div>
    </section>:null}
    <div className="outfit-look-grid" data-count={pieces.length}>{outfitSlotOrder.flatMap(slot=>pieces.filter(item=>outfitSlot(item)===slot))
      .map(item=>onSwap ? <div key={item.id} className="outfit-swap"><Piece item={item} imageVersion={imageVersion}/>
        {wardrobe.some(other=>!look.itemIds.includes(other.id)&&!other.orderState&&!other.saleState&&outfitSlot(other)===slotOf(item)) ? <button type="button" aria-label={garmentTitle(item)+' tauschen'} title="Tauschen" onClick={()=>onSwap(item)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/></svg></button> : null}</div>
        : <Piece key={item.id} item={item} imageVersion={imageVersion}/>)}</div>
    {look.tips.length ? <details className="outfit-tips"><summary>Styling-Tipps<span>{look.tips.length}</span></summary><ul>{look.tips.map(tip => <li key={tip}>{tip}</li>)}</ul></details> : null}
    {actions ? <div className="outfit-actions">{actions}</div> : null}
  </article>
}

const slotOf = outfitSlot
const thumb = <path d="M7 11v9H4v-9zM7 11l4-7.5c1.6 0 2.6 1.2 2.3 2.8L12.8 9H18a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 16.6 20H7"/>
const importFormats = 'image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif'

async function sendOutfitImage<T>(path: string, file: File, codex=false): Promise<T> {
  if (file.size > 16 * 1024 * 1024) throw Error('Das Foto darf höchstens 16 MB groß sein.')
  const response = await reach(path, {
    method:'POST', headers:{ 'Content-Type':'application/octet-stream','X-LifePilot-Confirm':codex?'codex-image':'image' },
    body:file, signal:AbortSignal.timeout(codex?105000:50000),
  })
  const value = await response.json()
  if (!response.ok) throw Error(value.error)
  return value
}
const lookPhotoPath = (id: string) => '/api/outfits/look-photo?photo='+encodeURIComponent(id)

function LookPhotos({look,reload}:{look?:Overview['looks'][number],reload:()=>Promise<void>}) {
  const [file,setFile]=useState<File>()
  const [title,setTitle]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  return <form className="outfit-form look-upload" onSubmit={async event=>{
    event.preventDefault()
    if (!file || busy) return
    const form=event.currentTarget
    const query=new URLSearchParams(look?{look:look.id}:{name:title.trim()})
    if (look?.photoIds[0]) query.set('replace',look.photoIds[0])
    setBusy(true);setError('')
    try {
      await sendOutfitImage('/api/outfits/look-photo?'+query,file)
      setFile(undefined);setTitle('');form.reset();await reload()
    } catch (reason) {setError(message(reason))} finally {setBusy(false)}
  }}>
    {!look && <label>Name <input maxLength={120} value={title} onChange={event=>setTitle(event.target.value)} placeholder="Optional"/></label>}
    <FilePick label={look?.photoIds.length?'Tragefoto ersetzen':'Tragefoto auswählen'} accept={importFormats} disabled={busy} onPick={files=>setFile(files[0])} keepName/>
    <div className="outfit-actions"><button type="submit" className="outfit-primary" disabled={busy||!file}>
      {look?'Foto speichern':'Eigenen Look speichern'}</button></div>
    {busy && <progress aria-label="Tragefoto wird gespeichert"/>}
    {error && <p role="alert">{error}</p>}
  </form>
}

function LookPieces({look,wardrobe,api,reload,cloudImages}:{
  look:Overview['looks'][number],wardrobe:WardrobeItem[],api:Api,reload:()=>Promise<void>,cloudImages:boolean
}) {
  const [picked,setPicked]=useState(look.itemIds)
  const [suggested,setSuggested]=useState<string[]>([])
  const [busy,setBusy]=useState(false)
  const [feedback,setFeedback]=useState('')
  async function perform(action:()=>Promise<void>) {
    setBusy(true);setFeedback('')
    try {await action()} catch (reason) {setFeedback(message(reason))} finally {setBusy(false)}
  }
  return <div className="outfit-form">
    {look.photoIds[0] && <button type="button" disabled={busy} onClick={()=>void perform(async()=>{
      const result=await api<{pieces:{name:string,suggestions:string[]}[]}>('/outfits/look-analyze',{photo:look.photoIds[0],confirm:true,codex:cloudImages},105000)
      setSuggested(result.pieces.flatMap(piece=>piece.suggestions))
      setFeedback(result.pieces.some(piece=>piece.suggestions.length)?'Passende Teile sind in der Auswahl markiert.':'Keine passenden Teile erkannt. Wähle sie unten aus.')
    })}>Teilvorschläge aus dem Foto</button>}
    <div className="outfit-form-grid">{Object.entries(wardrobeCategories).flatMap(([category,label])=>{
      const available=wardrobe.filter(item=>item.category===category)
      const types=[...new Set(available.map(item=>item.garmentType||label))]
      if (!types.length) types.push(label)
      return types.flatMap(type=>{
        const options=available.filter(item=>(item.garmentType||label)===type)
        const selected=picked.filter(id=>options.some(item=>item.id===id))
        return (selected.length?selected:['']).map((id,index)=><label key={category+type+index}>
          {type}<select value={id} disabled={busy} onChange={event=>{
            const value=event.currentTarget.value
            setPicked(current=>[...current.filter(entry=>entry!==id),...(value?[value]:[])])
          }}><option value="">Nicht angehabt</option>{options.filter(item=>!selected.includes(item.id)||item.id===id)
            .map(item=><option key={item.id} value={item.id}>{suggested.includes(item.id)?'Vorschlag · ':''}{item.name}</option>)}
          </select>
        </label>)
      })
    })}</div>
    <div className="outfit-actions"><button type="button" disabled={busy || picked.join(',')===look.itemIds.join(',')} onClick={()=>void perform(async()=>{
      await api('/outfits/look-pieces',{look:look.id,items:picked.filter(id=>wardrobe.some(item=>item.id===id)),confirm:true})
      await reload();setFeedback('Zuordnung gespeichert.')
    })}>Zuordnung speichern</button></div>
    {feedback && <p role="status">{feedback}</p>}
  </div>
}

function FitEditor({ api, overview, imageVersion, reload }: { api: Api, overview: Overview, imageVersion: number, reload: () => Promise<void> }) {
  const [section,setSection] = useState<'Passform'|'Stil'|'Referenzfoto'>('Passform')
  const [profile,setProfile] = useState(overview.profile)
  const [file,setFile] = useState<File>()
  const [busy,setBusy] = useState(false)
  const [feedback,setFeedback] = useState('')
  const [failed,setFailed] = useState(false)

  async function apply(action: () => Promise<void>, success: string) {
    if (busy) return
    setBusy(true); setFeedback(''); setFailed(false)
    try { await action(); await reload(); setFeedback(success) }
    catch (error) { setFailed(true); setFeedback(message(error)) }
    finally { setBusy(false) }
  }
  function field([key,label,options]: readonly [keyof StyleProfile,string,readonly string[]]) {
    const value = profile[key]
    return <label key={key}>{label}
      <select value={value} onChange={event=>setProfile(current=>({...current,[key]:event.target.value}))}>
        <option value="">Keine Angabe</option>
        {value && !options.includes(value) ? <option value={value}>{value} · bisher gespeichert</option> : null}
        {options.map(option=><option key={option}>{option}</option>)}
      </select>
    </label>
  }
  return <section className="outfit-form outfit-settings">
    <nav className="segmented" aria-label="Outfit-Einstellungen">
      {(['Passform','Stil','Referenzfoto'] as const).map(item=><button type="button" key={item}
        disabled={busy} aria-pressed={section===item} onClick={()=>{setSection(item);setFeedback('')}}>{item}</button>)}
    </nav>
    {section==='Referenzfoto' ? <div className="outfit-photo-settings">
      {overview.profilePhoto ? <div className="outfit-profile-photo">
        <img src={photoPath('profile') + '&v=' + imageVersion} alt="Persönliches Referenzfoto" />
        <button type="button" disabled={busy} onClick={()=>void apply(async()=>{
          await api('/outfits/remove',{target:'profile-photo',confirm:true})
          setFile(undefined)
        },'Referenzfoto entfernt.')}>Foto entfernen</button>
      </div> : null}
      <FilePick label={overview.profilePhoto?'Neues Foto auswählen':'Foto auswählen'} accept="image/png,image/jpeg,image/webp" disabled={busy} onPick={files=>setFile(files[0])} keepName/>
      {file ? <small>{file.name}</small> : null}
      <button type="button" className="outfit-primary" disabled={busy || !file} onClick={()=>file && void apply(async()=>{
        await upload('profile',file)
        setFile(undefined)
      },'Referenzfoto gespeichert.')}>Foto speichern</button>
      <small>Das Referenzfoto bleibt auf diesem Mac.</small>
    </div> : <form onSubmit={event=>{
      event.preventDefault()
      void apply(async()=>{ await api('/outfits/profile',{profile,confirm:true}) },'Einstellungen gespeichert.')
    }}>
      <fieldset disabled={busy}>
        <div className="outfit-form-grid">{(section==='Passform'?fitFields:styleFields).map(field)}</div>
        <div className="actions"><button type="button" onClick={event=>event.currentTarget.closest('dialog')?.querySelector<HTMLButtonElement>('.form-window-head button')?.click()}>Abbrechen</button><button className="primary" type="submit">Speichern</button></div>
      </fieldset>
    </form>}
    {feedback ? <p role={failed?'alert':'status'}>{feedback}</p> : null}
  </section>
}

export function OutfitAssistant({ api, initialPlan, initialChoice, initialError, fragranceNames, initialRequired, cloudImages, onOpenPlanner, initialTab }: {
  initialTab?:string,
  api:Api, initialPlan?:OutfitChatPlan, initialChoice?:OutfitChoice, initialError?:string, fragranceNames?:string[], initialRequired?:string[], cloudImages:boolean, onOpenPlanner?:()=>void,
}) {
  const [tab,setTab] = useState<Tab>(fragranceNames?.length?'Parfüm':tabs.find(name=>name===initialTab)??'Styling-Studio')
  const [settingsOpen,setSettingsOpen] = useState(false)
  const [overview,setOverview] = useState<Overview>()
  const [imageVersion,setImageVersion] = useState(0)
  const [loading,setLoading] = useState(true)
  const [busy,setBusy] = useState(false)
  const [generating,setGenerating] = useState(false)
  const [notice,setNotice] = useState('')
  const [error,setError] = useState(initialError ?? '')
  const [query,setQuery] = useState<Omit<OutfitQuery,'mode'|'style'> & {style?:OutfitQuery['style']}>({
    occasion:initialPlan?.occasion ?? '', daypart:initialPlan?.daypart??undefined, vacation:initialPlan?.vacation, required:initialRequired??[],
    style:initialChoice?.look.style,variant:0 })
  const today=dateInBerlin()
  const [weatherInput,setPlace] = useState(initialPlan?.place ?? undefined)
  const place=weatherInput??overview?.weatherPlace??''
  const [day,setDay] = useState(initialPlan?.date ?? today)
  const [calendarEvents,setCalendarEvents]=useState<{id:string,title:string,at?:string,category?:string|null}[]>([])
  const [eventId,setEventId]=useState('')
  const [calendarStatus,setCalendarStatus]=useState('')
  const selectedEvent=calendarEvents.find(item=>item.id===eventId)
  const eventContext=selectedEvent?outfitCalendarContext(selectedEvent.title,selectedEvent.at,selectedEvent.category):undefined
  const selectedStyle = query.style || eventContext?.style || overview?.profile.preferredStyle || 'Schlicht'
  useEffect(()=>{
    if(tab!=='Styling-Studio'||!day)return
    let current=true
    setCalendarStatus('Kalendertermine werden geladen …')
    setCalendarEvents([]);setEventId('')
    void api<Week&{external?:GoogleEvent[],calendarIncomplete?:boolean}>('/calendar-grid?'+new URLSearchParams({start:day,days:'1'}))
      .then(result=>{
        if(!current)return
        const local=result.entries.filter(item=>item.day===day&&['slot','appointment'].includes(item.kind))
          .map(item=>({id:'local:'+item.id,title:item.title,at:item.at??undefined,category:item.category}))
        const remote=(result.external??[]).map(item=>({id:'google:'+item.id,title:item.title,at:item.allDay?undefined:item.start}))
        setCalendarEvents([...local,...remote])
        setCalendarStatus(result.calendarIncomplete?'Google-Termine sind teilweise nicht verfügbar.':'')
      },()=>{if(current)setCalendarStatus('Kalendertermine sind gerade nicht verfügbar.')})
    return ()=>{current=false}
  },[api,day,tab])
  const [choice,setChoice] = useState<OutfitChoice | undefined>(initialChoice)
  const [deck,setDeck] = useState<OutfitChoice[]>(initialChoice?[initialChoice]:[])
  const [votes,setVotes] = useState<Record<string,number>>({})
  // Outfit des Tages: steht schon da, bis du selbst etwas zusammenstellst.
  useEffect(()=>{
    if(initialChoice||initialPlan)return
    let active=true
    void api<Partial<OutfitChoice>>('/outfits/today').then(result=>{ if(active&&result.look&&result.proposal){ const day={look:result.look,proposal:result.proposal}; setChoice(old=>old??day); setDeck(old=>old.length?old:[day]) } }).catch(()=>undefined)
    return ()=>{active=false}
  },[api])
  function replaceChoice(next: OutfitChoice) { setDeck(list=>list.map(entry=>entry===choice?next:entry)); setChoice(next) }
  function vote(value: 1|-1) {
    if(!choice)return
    const current=choice, next=votes[current.proposal]===value?0:value
    void perform(async()=>{
      await api('/outfits/vote',{items:current.look.itemIds,vote:next,confirm:true})
      setVotes(list=>({...list,[current.proposal]:next}))
      setNotice(next===1?'Gemerkt. Solche Teile kommen öfter dran.':next===-1?'Gemerkt. Diese Kombination kommt nicht wieder.':'')
      if(next===-1&&deck.length>1){ const left=deck.filter(entry=>entry!==current); setDeck(left); setChoice(left[Math.min(deck.indexOf(current),left.length-1)]) }
    })
  }
  const board=useRef<HTMLDivElement>(null)
  const [savedLooks,setSavedLooks] = useState<string[]>([])
  const saved=Boolean(choice&&savedLooks.includes(choice.proposal))
  const [editor,setEditor] = useState<WardrobeItem | null>()
  const [searching,setSearching] = useState<WardrobeItem[]>()
  const [packingItem,setPackingItem]=useState<string>()
  const [resaleItem,setResaleItem]=useState<WardrobeItem>()
  const [find,setFind] = useState('')
  const [area,setArea] = useState<OutfitSlot>()
  const [editLook,setEditLook] = useState<string>()
  const [lookFilter,setLookFilter] = useState('')
  useEffect(() => {
    let active = true
    void api<Overview>('/outfits').then(result => { if(active) setOverview(result) })
      .catch(cause => { if(active) setError(message(cause)) }).finally(() => { if(active) setLoading(false) })
    return () => { active = false }
  },[api])
  async function reload() {
    setOverview(await api<Overview>('/outfits'))
    setImageVersion(version => version+1)
  }
  async function perform(action: () => Promise<void>) {
    setBusy(true); setError(''); setNotice('')
    try { await action() } catch (cause) { setError(message(cause)) } finally { setBusy(false) }
  }
  function change<K extends keyof typeof query>(key: K, value: typeof query[K]) {
    setQuery(current=>({...current,[key]:value,variant:0}))
  }
  function generate() {
    setGenerating(true)
    void perform(async () => {
      const next: OutfitQuery = {...query, style:selectedStyle, mode, variant:0,
        occasion:query.occasion.trim()||eventContext?.occasion||'',daypart:query.daypart??eventContext?.daypart,time:eventContext?.time,
        place:day<=lastWeatherDay?place.trim()||undefined:undefined, date:day}
      const result = await api<OutfitChoice>('/outfits/generate',{ query:next,stylist:true,confirm:true },70000)
      setDeck([result,...(result.more??[])]); setChoice(result)
      requestAnimationFrame(()=>board.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}))
    }).finally(()=>setGenerating(false))
  }
  const inLooks = (item: string) => {
    const count = overview?.looks.filter(look=>look.itemIds.includes(item)).length ?? 0
    return count ? ' und aus '+(count===1?'einem gespeicherten Look':count+' gespeicherten Looks') : ''
  }
  function remove(target: 'item' | 'look', item: string) {
    void perform(async () => {
      await api('/outfits/remove',{target,item,confirm:true})
      await reload()
    })
  }
  function toggleWardrobeSorting(item:WardrobeItem) {
    const restore=item.saleState==='sorted'
    void perform(async()=>{
      await api('/outfits/resale',{item:item.id,action:restore?'restore':'sorted',confirm:true})
      await reload()
      setNotice(restore?'Zurück im Kleiderschrank.':'Teil aussortiert.')
    })
  }
  function wardrobeGrid(items:WardrobeItem[]) {
    return <div className="outfit-wardrobe-grid">{items.map(item=>(
      <div key={item.id} className={item.saleState?'outfit-inventory wardrobe-inactive':'outfit-inventory'}>
        <Piece item={item} imageVersion={imageVersion} onOpen={()=>setEditor(item)} />
        <WardrobeMenu title={garmentTitle(item)}>
          <button type="button" onClick={()=>setEditor(item)}>Bearbeiten</button>
          <button type="button" disabled={busy || Boolean(item.orderState || item.saleState)}
            onClick={()=>{setPackingItem(item.id);setTab('Urlaubsgarderobe')}}>Für Reise packen</button>
          <button type="button" disabled={busy || Boolean(item.orderState)} onClick={()=>void perform(async()=>{
            await api('/outfits/resale',{item:item.id,action:'start',confirm:true})
            await reload();setResaleItem(item);setTab('Verkaufen')
          })}>Verkaufen</button>
          <button type="button" disabled={busy || Boolean(item.orderState)}
            onClick={()=>toggleWardrobeSorting(item)}>{item.saleState==='sorted'?'Einsortieren':'Aussortieren'}</button>
          <button type="button" className="wardrobe-remove-action" disabled={busy || Boolean(item.orderState)}
            onClick={()=>void ask({title:'„'+garmentTitle(item)+'“ löschen?',text:'Das Teil verschwindet dauerhaft aus deinem Kleiderschrank'+inLooks(item.id)+'.',action:'Löschen',danger:true}).then(yes=>{if(yes)remove('item',item.id)})}>Löschen</button>
        </WardrobeMenu>
        {item.saleState==='sorted' ? <div className="outfit-actions">
          <button type="button" disabled={busy} onClick={()=>toggleWardrobeSorting(item)}>Zurücklegen</button>
        </div> : null}
      </div>
    ))}</div>
  }
  const active=overview?.wardrobe.filter(item=>!item.saleState) ?? []
  const missing=active.filter(item=>!item.hasPhoto)
  const wanted=find.trim().toLocaleLowerCase('de-DE').split(/\s+/u).filter(Boolean)
  const shown=active.filter(item=>{
    const text=[item.name,item.brand,item.color,item.garmentType,item.material,item.model].join(' ').toLocaleLowerCase('de-DE')
    return wanted.every(word=>text.includes(word))
  })
  const sortedItems=overview?.wardrobe.filter(item=>item.saleState==='sorted') ?? []
  const looks = overview?.looks.filter(look => [look.title,look.occasion,look.style].join(' ').toLocaleLowerCase('de-DE')
    .includes(overview.looks.length > 1 ? lookFilter.trim().toLocaleLowerCase('de-DE') : '')) ?? []
  const mode = query.required.length ? 'anchor' : query.occasion.trim() || eventContext ? 'occasion' : 'inspiration'
  const lastWeatherDay = shiftDay(today,15)
  const validDay = day >= today
  const ready = Boolean(overview?.wardrobe.some(item=>!item.orderState && !item.saleState) && validDay)

  // Erst das Outfit, darunter das Formular für ein anderes; ohne Vorschlag steht das Formular gleich offen da.
  const studioForm = overview ? (
        <form className="outfit-form" onSubmit={event=>{event.preventDefault(); generate()}}>
          <fieldset disabled={busy}>
            <div className="studio-grid">
              <label className="studio-wide">Wofür?<input maxLength={110} placeholder="z. B. Abendessen mit Freunden, Uni, Büro" value={query.occasion}
                onChange={event=>change('occasion',event.target.value)} /></label>
              <label>Wann<DateInput aria-label="Wann" min={today} value={day}
                onChange={event=>{setEventId('');setDay(event.target.value||today);change('variant',0)}}/></label>
              <label>Tageszeit<select value={query.daypart??eventContext?.daypart??''}
                onChange={event=>change('daypart',event.target.value as OutfitQuery['daypart'] || undefined)}>
                <option value="">Egal</option>{outfitDayparts.map(part=><option key={part}>{part}</option>)}
              </select></label>
              {calendarEvents.length ? <label className="studio-wide">Termin aus dem Kalender<select value={eventId}
                onChange={event=>{setEventId(event.target.value);change('variant',0)}}>
                <option value="">Keiner</option>
                {calendarEvents.map(item=><option key={item.id} value={item.id}>
                  {outfitCalendarContext(item.title,item.at).time??'Ganztägig'} · {item.title}</option>)}
              </select></label> : null}
            </div>
            {calendarStatus&&!/geladen/u.test(calendarStatus)?<p role="status">{calendarStatus}</p>:null}
            {eventContext?<p>{eventContext.occasion}{eventContext.daypart?' · '+eventContext.daypart:''}</p>:null}
            {overview.wardrobe.length ? <>
              <details className="outfit-options" open={Boolean(initialPlan?.anchor && !initialRequired?.length) || undefined}><summary>Stil, Wetter und Kleidungsstücke{query.required.length ? ' · ' + query.required.length + ' gewählt' : ''}</summary>
                <div className="outfit-form-grid">
                  <label>Stil<select value={selectedStyle} onChange={event=>change('style',event.target.value as OutfitQuery['style'])}>
                    {outfitStyles.map(style=><option key={style}>{style}</option>)}</select></label>
                  <label>Ort für das Wetter<input maxLength={80} value={place} placeholder="z. B. Stuttgart"
                    onChange={event=>{setPlace(event.target.value);change('variant',0)}} /></label>
                </div>
                {place.trim()&&day>lastWeatherDay&&<small>Die Wettervorhersage reicht bis zu 15 Tage im Voraus.</small>}
                <fieldset className="outfit-anchors"><legend>Teile, die dabei sein sollen</legend>
                  <p className="outfit-anchor-hint">Optional. Wähle pro Kategorie höchstens ein Teil, den Rest ergänzt der Assistent passend dazu.</p>
                  {outfitSlotOrder.map(slot=>{
                    const items=overview.wardrobe.filter(item=>!item.orderState && !item.saleState && outfitSlot(item)===slot)
                    if (!items.length) return null
                    const selected=items.find(item=>query.required.includes(item.id))
                    return <section key={slot} className="outfit-anchor-group" aria-label={outfitSlots[slot]}>
                      <header><strong>{outfitSlots[slot]}</strong><span>{selected ? 'Gewählt: '+garmentTitle(selected) : 'Frei – der Assistent wählt'}</span></header>
                      <div className="outfit-anchor-list">
                        {items.map(item=>{
                          const checked=selected?.id===item.id
                          const color=displayColor(item.color)
                          const meta=[color.label,item.fit||item.material,item.brand].filter(Boolean).join(' · ')
                          return <label key={item.id} className="outfit-pick" data-checked={checked||undefined} title={item.name}>
                            <input type="checkbox" checked={checked}
                              onChange={event=>{
                                const others=query.required.filter(id=>{
                                  const found=overview.wardrobe.find(entry=>entry.id===id)
                                  return found && outfitSlot(found)!==slot
                                })
                                change('required',event.target.checked ? [...others,item.id] : others)
                              }} />
                            <span className="outfit-pick-media">{item.hasPhoto ? <img src={photoPath(item.id)+'&v='+imageVersion} alt="" loading="lazy"/> :
                              <GarmentArt item={item}/>}</span>
                            <span className="outfit-pick-text"><span className="outfit-pick-name">{garmentTitle(item)}</span>
                              {meta ? <small>{meta}</small> : null}</span>
                          </label>
                        })}
                      </div>
                    </section>
                  })}
                </fieldset>
              </details>
              {!validDay ? <p role="alert">Wähle heute oder ein späteres Datum.</p> : null}
            </> : null}
            {overview.wardrobe.length ? <button type="submit" className="outfit-primary studio-submit" disabled={!ready}>
              {generating?'Wird erstellt …':'Outfit erstellen'}</button> :
              <button type="button" className="outfit-primary" onClick={()=>{setTab('Kleiderschrank');setEditor(null)}}>Erstes Teil hinzufügen</button>}
          </fieldset>
        </form>
  ) : null

  return <div className="outfit-space">
    <div className="outfit-navigation tab-row">
      <nav className="segmented" aria-label="Outfit-Assistent">
        {tabs.map(name=><button key={name} type="button" aria-current={tab===name?'page':undefined} onClick={()=>{
          setPackingItem(undefined);setTab(name); if (name==='Verkaufen') setResaleItem(undefined); setError(''); setNotice('');
        }}>{tabNames[name]}</button>)}
      </nav>
      <SettingsButton open={settingsOpen} onClick={()=>{setSettingsOpen(open=>!open);setError('');setNotice('')}}/>
    </div>
    <div className="outfit-body">
      {loading ? <div className="loading" role="status"><span>Kleiderschrank wird geladen …</span><progress aria-label="Kleiderschrank wird geladen" /></div> : null}
      {generating ? <div className="loading" role="status"><span>{cloudImages?'Der Stylist stellt deine Looks zusammen …':'Outfit wird erstellt …'}</span><progress aria-label="Outfit wird erstellt" /></div> : null}
      {error ? <p className="outfit-feedback" role="alert">{error}</p> : null}
      {notice ? <p className="outfit-feedback" role="status">{notice}</p> : null}
      {!loading && !overview ? <button type="button" disabled={busy} onClick={()=>void perform(reload)}>Erneut laden</button> : null}
      {overview && tab==='Styling-Studio' ? <>
        {choice ? null : studioForm}
        {choice ? <div ref={board} className="outfit-result">
          {deck.length>1 ? <nav className="outfit-deck" aria-label="Vorgeschlagene Looks">{deck.map((entry,index)=>
            <button type="button" key={entry.proposal} aria-pressed={entry===choice} onClick={()=>setChoice(entry)}>
              <span className="outfit-deck-pieces">{entry.look.itemIds.flatMap(key=>overview.wardrobe.filter(item=>item.id===key&&item.category!=='accessory')).slice(0,4)
                .map(item=>item.hasPhoto ? <img key={item.id} src={photoPath(item.id)+'&v='+imageVersion} alt=""/> : <GarmentArt key={item.id} item={item}/>)}</span>
              <span className="outfit-deck-title">{lookTitle(entry.look)||'Look '+(index+1)}</span></button>)}</nav> : null}
          <Board look={choice.look} wardrobe={overview.wardrobe} imageVersion={imageVersion} onSwap={busy?undefined:item=>void perform(async()=>replaceChoice(await api<OutfitChoice>('/outfits/swap',{proposal:choice.proposal,item:item.id,confirm:true})))} actions={<>
          <span className="outfit-votes" role="group" aria-label="Gefällt dir der Look?">{([[1,'Gefällt mir'],[-1,'Gefällt mir nicht']] as const).map(([value,label])=>
            <button key={value} type="button" aria-label={label} title={label} aria-pressed={votes[choice.proposal]===value} disabled={busy} onClick={()=>vote(value)}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" style={value<0?{transform:'rotate(180deg)'}:undefined}>{thumb}</svg></button>)}</span>
          <button type="button" disabled={busy || !ready} onClick={generate}>Neue Looks</button>
          <button type="button" className="outfit-primary" disabled={busy || saved} onClick={()=>void perform(async ()=>{
            await api('/outfits/save',{proposal:choice.proposal,confirm:true})
            await reload(); setSavedLooks(list=>[...list,choice.proposal]); setNotice(choice.look.trip?'Outfit gespeichert, du findest es unter „Looks“ im Bereich „Urlaub“.':'Outfit gespeichert.')
          })}>{saved?'Gespeichert':'Outfit speichern'}</button>
        </>} /></div> : null}
      </> : null}
      {overview && tab==='Verkaufen' ? <ResalePanel key={resaleItem?.id??'sales'} api={api} item={resaleItem} wardrobe={overview.wardrobe} onDone={reload}/>:null}
      {overview && tab==='Parfüm' ? <FragrancePanel api={api} names={fragranceNames} ai={cloudImages}/>:null}
      {overview && tab==='Urlaubsgarderobe' ? <TravelOutfits key={packingItem??'pack'} api={api} wardrobe={overview.wardrobe} requestedItem={packingItem} onOpenPlanner={onOpenPlanner}
        renderPiece={item=><Piece item={item} imageVersion={imageVersion}/> } renderOutfit={look=><Board look={look} wardrobe={overview.wardrobe} imageVersion={imageVersion}/>}/>:null}
      {overview && tab==='Kleiderschrank' ? <>
        <div className="ward-bar">
          <label className="ward-find"><span className="visually-hidden">Kleiderschrank durchsuchen</span>
            <input type="search" value={find} placeholder="Suchen" onChange={event=>setFind(event.target.value)}/></label>
          <button type="button" className="outfit-primary" onClick={()=>setEditor(null)}>Teile hinzufügen</button>
        </div>
        {missing.length ? <div className="ward-missing"><span>{missing.length===1 ? 'Ein Teil zeigt' : missing.length+' Teile zeigen'} noch ein Symbolbild.</span>
          <button type="button" onClick={()=>setSearching(missing)}>Produktfotos suchen</button></div> : null}
        <div className="outfit-chips ward-filter" role="group" aria-label="Bereich">
          <button type="button" aria-pressed={!area} onClick={()=>setArea(undefined)}>Alle <span>{active.length}</span></button>
          {outfitSlotOrder.map(slot=>{const count=active.filter(item=>outfitSlot(item)===slot).length
            return count ? <button key={slot} type="button" aria-pressed={area===slot} onClick={()=>setArea(area===slot?undefined:slot)}>{outfitSlots[slot]} <span>{count}</span></button> : null})}
        </div>
        {outfitSlotOrder.filter(slot=>!area||area===slot).map(slot=>{
          const items=shown.filter(item=>outfitSlot(item)===slot)
          return items.length ? <section key={slot} className="wardrobe-section">
            <h2>{outfitSlots[slot]} <span>{items.length}</span></h2>{wardrobeGrid(items)}
          </section> : null
        })}
        {!shown.length ? <p className="wardrobe-empty">{active.length?'Dazu gibt es kein Teil in deinem Kleiderschrank.':'Noch leer. Fotografiere deine Sachen, LifePilot schneidet sie frei und sortiert sie ein.'}</p> : null}
        {sortedItems.length && !area && !find.trim() ? <section className="wardrobe-section">
          <h2>Aussortierte Sachen <span>{sortedItems.length}</span></h2>{wardrobeGrid(sortedItems)}
        </section> : null}
      </> : null}
      {overview && searching ? <WardrobeAdd key="search" api={api} cloudImages={cloudImages} canPaint={Boolean(overview.canPaint)} imageVersion={imageVersion} profile={overview.profile} items={searching}
        onSaved={reload} onClose={()=>setSearching(undefined)}/> : null}
      {overview && editor !== undefined ? <WardrobeAdd key={editor?.id ?? 'new'} api={api} cloudImages={cloudImages} canPaint={Boolean(overview.canPaint)} imageVersion={imageVersion}
        profile={overview.profile} items={editor ? [editor] : []} onSaved={reload} onClose={()=>setEditor(undefined)}/> : null}
      {overview && settingsOpen ? <SettingsDrawer title="Einstellungen · Outfit" onClose={()=>setSettingsOpen(false)}><FitEditor api={api} overview={overview} imageVersion={imageVersion} reload={reload} /></SettingsDrawer> : null}
      {overview && tab==='Meine Looks' ? <>
        <details className="outfit-saved"><summary>Eigenen Look als Foto speichern</summary><LookPhotos reload={reload}/></details>
        {overview.looks.length > 1 ? <div className="outfit-bar">
          <label>Looks suchen<input type="search" value={lookFilter} onChange={event=>setLookFilter(event.target.value)}
            placeholder="Name, Anlass oder Stil" /></label>
        </div> : null}
        {choice ? <details className="card settings outfit-again"><summary>Anderes Outfit zusammenstellen</summary>{studioForm}</details> : null}
        {editLook && looks.find(look=>look.id===editLook) ? <FormWindow title={looks.find(look=>look.id===editLook)!.title} onClose={()=>setEditLook(undefined)} guard={false}><section className="look-editor">
          {looks.filter(look=>look.id===editLook).map(look=><div key={look.id}>
                        <LookPhotos look={look} reload={reload}/>
            <LookPieces cloudImages={cloudImages} look={look} wardrobe={overview.wardrobe.filter(item=>!item.orderState&&!item.saleState)} api={api} reload={reload}/>
            <div className="outfit-actions"><button type="button" className="danger" disabled={busy} onClick={()=>void ask({title:'„'+look.title+'“ löschen?',text:'Deine Kleidungsstücke bleiben erhalten.',action:'Löschen',danger:true}).then(yes=>{if(yes){remove('look',look.id);setEditLook(undefined)}})}>Look löschen</button></div>
          </div>)}
        </section></FormWindow> : null}
        {looks.length ? (()=>{
          const tile=(look:typeof looks[number])=>{
            const items=look.itemIds.flatMap(id=>overview.wardrobe.filter(item=>item.id===id))
            const ordered=outfitSlotOrder.map(slot=>({slot,item:items.find(item=>outfitSlot(item)===slot)}))
            const thumb=(item:WardrobeItem|undefined,slot:string)=>item?.hasPhoto ?
              <img src={photoPath(item.id)+'&v='+imageVersion} alt={garmentTitle(item)} title={garmentTitle(item)} loading="lazy"/> :
              item ? <GarmentArt item={item} alt={garmentTitle(item)}/> : <span className="look-thumb-empty" title={outfitSlots[slot as keyof typeof outfitSlots]}/>
            const cover=look.photoIds[0]?lookPhotoPath(look.photoIds[0]):''
            return <article key={look.id} className="look-tile">
              <div className="look-media">{cover ? <img className="look-cover" src={cover+(cover.includes('?')?'&':'?')+'v='+imageVersion} alt={look.title} loading="lazy"/> :
                <div className="look-collage" aria-label="Teile des Looks">{ordered.map(({slot,item})=><div key={slot}>{thumb(item,slot)}</div>)}</div>}</div>
              {cover && items.length ? <div className="look-strip">{ordered.filter(entry=>entry.item).map(({slot,item})=><div key={slot}>{thumb(item,slot)}</div>)}</div> : null}
              <div className="look-body">
                <h3>{look.title}</h3>
                {look.occasion ? <span className="look-meta">{look.occasion}{look.style?' · '+look.style:''}</span> : null}
                {items.length>0 ? <ul>{items.map(item=><li key={item.id}>{garmentTitle(item)}</li>)}</ul> : <p className="look-empty">Noch keine Teile zugeordnet.</p>}
                <button type="button" className="travel-small-button" aria-expanded={editLook===look.id} onClick={()=>{setEditLook(editLook===look.id?undefined:look.id)}}>Bearbeiten</button>
              </div>
            </article>
          }
          // Vom Styling-Studio erzeugte Looks haben eine Begründung oder einen Auftrag; eigene Looks entstehen aus Fotos.
          const vacation=looks.filter(look=>Boolean(look.trip))
          const generated=looks.filter(look=>!look.trip&&Boolean(look.rationale||look.prompt))
          const own=looks.filter(look=>!look.trip&&!(look.rationale||look.prompt))
          return <>{[['Urlaub','Für eine Reise aus dem Styling-Studio gespeichert',vacation],['Vorgeschlagene Looks','Aus dem Styling-Studio gespeichert',generated],['Eigene Looks','Von dir mit Foto hinzugefügt',own]].map(([title,hint,list])=>
            (list as typeof looks).length ? <section key={title as string} className="look-section">
              <header><h2>{title as string}</h2><span>{hint as string} · {(list as typeof looks).length}</span></header>
              <div className="look-grid">{(list as typeof looks).map(tile)}</div>
            </section> : null)}</>
        })() : <p>{overview.looks.length?'Keine Looks für diesen Filter.':'Du hast noch keine Looks gespeichert.'}</p>}
      </> : null}
    </div>
  </div>
}
