import {reach} from './reach.ts'
import {useCallback,useEffect,useMemo,useState,type FormEvent} from 'react'
import {Icon,type IconName} from './icon.tsx'
import {ask,FilePick,FormWindow} from './dialog.tsx'
import {DateInput,TimeInput} from './presentation.tsx'
import {TripAddressField} from './travel-fields.tsx'
import {bookingKinds,bookingOutsideTrip,tripPeriods,type TripBooking,type TripPlan,type TripTip} from '../runtime/trip-types.ts'
import {phraseCategories,phraseLines,plannedOn,sightKinds,translatedCategory,type PictureCredit,type TripExtras,type TripPhrase,type TripSight} from '../runtime/trip-extra-types.ts'
import {firstSentence,bookingSymbols,bookingTones,emergencyNumber,isEmergency,phraseSymbols,shortTitle,sightSymbols,sightTones,tipFact,tipSymbol,topicOrder,topicSymbols,tripLanguage,type Tone} from '../runtime/trip-symbols.ts'
import {mapRoute} from '../runtime/trip-routes.ts'

type Api=<T>(path:string,payload?:object,timeout?:number)=>Promise<T>
type Patch=(value:object)=>Promise<void>
const message=(reason:unknown)=>reason instanceof Error ? reason.message : 'Das hat gerade nicht geklappt.'
const shortDay=(value:string)=>new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(value+'T12:00Z'))
export const pictureUrl=(picture?:PictureCredit)=>picture ? '/api/trips/picture?id='+picture.id : undefined

/** Bilder, Sehenswürdigkeiten, Sätze und Unterlagen einer Reise. Fehlt etwas, lädt der Hub es im Hintergrund nach. */
export function useTripExtras(api:Api|undefined,trip:string|undefined) {
  const [extras,setExtras]=useState<TripExtras>()
  const [error,setError]=useState('')
  const load=useCallback(async(refresh=false)=>{
    if (!api || !trip) return
    try {
      let next=await api<TripExtras>('/trips/extras?trip='+trip)
      if (next.state==='missing' || refresh) next=await api<TripExtras>('/trips/media',{tripId:trip,refresh,confirm:true})
      setExtras(next);setError('')
    } catch (reason) {setError(message(reason))}
  },[api,trip])
  useEffect(()=>{void load()},[load])
  const loading=extras?.state==='loading'
  useEffect(()=>{
    if (!loading || !api || !trip) return
    const timer=setInterval(()=>void api<TripExtras>('/trips/extras?trip='+trip).then(setExtras).catch(()=>{}),2500)
    return ()=>clearInterval(timer)
  },[loading,api,trip])
  return {extras,setExtras,reload:load,error}
}

/** Farbiges Zeichen: gleiche Form überall, Farbe je Thema. */
export function Badge({icon,tone='plain'}:{icon:IconName,tone?:Tone}) {return <span className="trip-symbol" data-tone={tone}><Icon name={icon}/></span>}
function Photo({picture,icon,alt,tone}:{picture?:PictureCredit,icon:IconName,alt:string,tone:Tone}) {
  return picture ? <img className="trip-photo" src={pictureUrl(picture)} alt={alt} loading="lazy" title={'Foto: '+[picture.author,picture.license].filter(Boolean).join(', ')}/>
    : <span className="trip-photo" data-tone={tone} aria-hidden="true"><Icon name={icon}/></span>
}
function Credits({pictures}:{pictures:PictureCredit[]}) {
  if (!pictures.length) return null
  return <details className="trip-credits"><summary>Bildnachweise</summary><ul>{pictures.map(entry=><li key={entry.id}>
    <a href={entry.page} target="_blank" rel="noreferrer">{entry.title.replace(/\.\w+$/u,'')}</a> · {entry.author||'Wikimedia Commons'} · {entry.licenseUrl ? <a href={entry.licenseUrl} target="_blank" rel="noreferrer">{entry.license}</a> : entry.license}</li>)}</ul></details>
}

function PlanWindow({sight,plan,busy,onClose,onSave}:{sight:TripSight,plan:TripPlan,busy?:boolean,onClose:()=>void,onSave:(date:string,period:string)=>void}) {
  // Vorschlag: der Tag mit den wenigsten Punkten, An- und Abreisetag zuletzt.
  const days=plan.days, inner=days.slice(1,-1)
  const best=[...(inner.length ? inner : days)].sort((a,b)=>a.activities.length-b.activities.length)[0]
  return <FormWindow title={sight.name+' einplanen'} onClose={onClose} busy={busy} guard={false}>
    <form className="travel-stack" onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);onSave(String(data.get('date')),String(data.get('period')))}}>
      <label>Tag<select name="date" defaultValue={best?.date}>{days.map(day=><option key={day.date} value={day.date}>{shortDay(day.date)}{day.title && day.title!=='Zeit vor Ort' ? ' · '+day.title : ''}</option>)}</select></label>
      <label>Tageszeit<select name="period">{tripPeriods.map(value=><option key={value}>{value}</option>)}</select></label>
      <div className="actions"><button type="button" onClick={onClose}>Abbrechen</button><button className="primary" disabled={busy}>Hinzufügen</button></div>
    </form>
  </FormWindow>
}
const duration=(minutes:number)=>minutes>=60 ? (minutes/60).toLocaleString('de-DE',{maximumFractionDigits:1})+' Std.' : minutes+' Min.'

function Sights({plan,extras,mutate,busy,onRefresh}:{plan:TripPlan,extras?:TripExtras,mutate?:Patch,busy?:boolean,onRefresh:()=>void}) {
  const [kind,setKind]=useState('')
  const [adding,setAdding]=useState<TripSight>()
  const list=useMemo<TripSight[]>(()=>extras?.sights.length ? extras.sights : plan.tips.find(tip=>tip.topic==='Sehenswürdigkeiten')!.content.sections
    .flatMap(section=>section.items).map(item=>({name:item.title,text:item.detail??'',kind:'Wahrzeichen',minutes:0,area:'',top:false})),[extras,plan])
  const kinds=sightKinds.filter(entry=>list.some(sight=>sight.kind===entry)), shown=kind ? list.filter(sight=>sight.kind===kind) : list
  return <>
    {kinds.length>1 && list.length>6 ? <div className="inbox-filter" role="group" aria-label="Art der Sehenswürdigkeit">
      <button type="button" aria-pressed={!kind} onClick={()=>setKind('')}>Alle <small>{list.length}</small></button>
      {kinds.map(entry=><button type="button" key={entry} aria-pressed={kind===entry} onClick={()=>setKind(entry)}><Icon name={sightSymbols[entry]}/>{entry} <small>{list.filter(sight=>sight.kind===entry).length}</small></button>)}
    </div>:null}
    {extras?.state==='loading' ? <p className="trip-loading" role="status">{extras.complete ? 'Fotos werden geladen …' : 'Weitere Sehenswürdigkeiten werden gesucht …'}</p>:null}
    <ul className="trip-cards">{shown.map(sight=>{
      const planned=plannedOn(plan.days,sight.name)
      return <li key={sight.name} className="trip-card">
        <Photo picture={sight.picture} icon={sightSymbols[sight.kind]} tone={sightTones[sight.kind]} alt={sight.name}/>
        <div className="trip-card-body">
          <strong>{sight.name}</strong>
          <p>{sight.text}</p>
          <small><Icon name={sightSymbols[sight.kind]}/>{[sight.top ? 'Highlight' : sight.kind,sight.minutes ? duration(sight.minutes) : '',sight.area].filter(Boolean).join(' · ')}</small>
          <div className="actions">
            <a className="icon-button" href={mapRoute('google',sight.name+', '+plan.draft.destination)} target="_blank" rel="noreferrer" aria-label={'Route zu '+sight.name} title="Route"><Icon name="map"/></a>
            {mutate ? planned ? <span className="trip-planned"><Icon name="check"/>{shortDay(planned)}</span>
              : <button type="button" disabled={busy} onClick={()=>setAdding(sight)} aria-label={sight.name+' zum Reiseplan hinzufügen'}><Icon name="plus"/>Reiseplan</button> : null}
          </div>
        </div>
      </li>})}</ul>
    {extras?.model && extras.state!=='loading' ? <button type="button" className="quiet" onClick={onRefresh}><Icon name="refresh"/>{extras.complete ? 'Liste neu zusammenstellen' : 'Alle Sehenswürdigkeiten suchen'}</button>:null}
    {adding ? <PlanWindow sight={adding} plan={plan} busy={busy} onClose={()=>setAdding(undefined)} onSave={(date,period)=>{
      void mutate?.({kind:'activity',date,period,text:adding.name,place:adding.name+', '+plan.draft.destination.split(',')[0]}).then(()=>setAdding(undefined)).catch(()=>{})}}/>:null}
  </>
}

function Dishes({tip,extras}:{tip:TripTip,extras?:TripExtras}) {
  return <ul className="trip-dishes">{tip.content.sections.flatMap(section=>section.items).map(item=><li key={item.title}>
    <Photo picture={extras?.dishes[item.title]} icon="food" tone="orange" alt={item.title}/>
    <div><strong>{item.title.replace(/\s*\(.*\)$/u,'')}</strong>{/\((.+)\)$/u.exec(item.title)?.[1] ? <small>{/\((.+)\)$/u.exec(item.title)![1]}</small>:null}{item.detail ? <p title={item.detail}>{firstSentence(item.detail)}</p>:null}</div></li>)}</ul>
}

/** Ein Tipp ist eine Zeile mit Zeichen. Die Erklärung klappt erst beim Antippen auf. */
function TipRow({topic,title,detail,icon}:{topic:TripTip['topic'],title:string,detail?:string,icon?:IconName}) {
  const label=<><Badge icon={icon??tipSymbol(topic,title)} tone={icon==='ban' ? 'red' : icon==='check' ? 'green' : topicSymbols[topic].tone}/><strong>{shortTitle(title)}</strong></>
  return <li>{detail ? <details><summary>{label}</summary><p>{detail}</p></details> : <span className="trip-row">{label}</span>}</li>
}
function TopicTips({tip}:{tip:TripTip}) {
  const items=tip.content.sections.flatMap(section=>section.items.map(item=>({...item,section:section.title})))
  const facts=items.filter(item=>tipFact(item.title)), rest=items.filter(item=>!facts.includes(item))
  const groups=tip.topic==='Kultur' ? [...new Set(rest.map(item=>item.section))] : ['']
  return <>
    {facts.length ? <div className="trip-facts">{facts.map(item=>{const fact=tipFact(item.title)!;return <div key={item.title} className="trip-fact" data-emergency={isEmergency(fact.label)||undefined}>
      <Badge icon={tipSymbol(tip.topic,fact.label)} tone={isEmergency(fact.label) ? 'red' : /wasser/iu.test(fact.label) ? 'blue' : 'yellow'}/><div><small>{fact.label}</small><strong>{fact.value}</strong>{item.detail ? <details><summary>Mehr</summary><p>{item.detail}</p></details>:null}</div></div>})}</div>:null}
    <div className={tip.topic==='Kultur' ? 'trip-columns' : undefined}>{groups.map(group=><div key={group}>{group ? <h3>{group}</h3>:null}
      <ul className="trip-rows">{rest.filter(item=>!group||item.section===group).map(item=><TipRow key={item.title} topic={tip.topic} title={item.title} detail={item.detail}
        icon={tip.topic==='Kultur' ? /vermeid/iu.test(group) ? 'ban' : /mach/iu.test(group) ? 'check' : undefined : undefined}/>)}</ul></div>)}</div>
  </>
}

/** Vorlesen nutzt nur Stimmen, die auf diesem Gerät liegen; es geht kein Text ins Netz. */
function useVoice(destination:string) {
  const language=tripLanguage(destination)
  const [voice,setVoice]=useState<SpeechSynthesisVoice>()
  useEffect(()=>{
    if (!language || typeof speechSynthesis==='undefined') return
    const pick=()=>setVoice(speechSynthesis.getVoices().find(entry=>entry.localService && entry.lang.replace('_','-').slice(0,2)===language.slice(0,2)))
    pick();speechSynthesis.addEventListener?.('voiceschanged',pick)
    return ()=>speechSynthesis.removeEventListener?.('voiceschanged',pick)
  },[language])
  return voice ? (text:string)=>{speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(text);speech.voice=voice;speech.lang=voice.lang;speech.rate=.85;speechSynthesis.speak(speech)} : undefined
}
export function PhraseRows({phrases,speak,onRemove}:{phrases:{german:string,original:string,pronunciation:string,id?:string}[],speak?:(text:string)=>void,onRemove?:(id:string)=>void}) {
  return <ul className="trip-phrases">{phrases.map(entry=><li key={(entry.id??'')+entry.original+entry.german}>
    <span className="trip-phrase"><strong>{entry.original}</strong>{entry.pronunciation ? <small>[{entry.pronunciation}]</small>:null}</span><span className="trip-german">{entry.german}</span>
    {speak ? <button type="button" className="icon-button" aria-label={entry.original+' vorlesen'} onClick={()=>speak(entry.original)}><Icon name="sound"/></button>:null}
    {onRemove && entry.id ? <button type="button" className="icon-button" aria-label={entry.german+' entfernen'} onClick={()=>onRemove(entry.id!)}><Icon name="trash"/></button>:null}</li>)}</ul>
}
/** Übersetzung oder Sätze aus dem Pilot-Chat, mit einem Klick in die passende Reise übernommen. */
export function ChatPhrases({api,run,plan}:{api:Api,run:string,plan:{destination:string|null,brief?:string|null}}) {
  const [choices,setChoices]=useState<{id:string,destination:string}[]>()
  const [done,setDone]=useState('')
  const [busy,setBusy]=useState(false)
  const speak=useVoice(plan.destination??'')
  async function keep(tripId?:string) {
    setBusy(true)
    try {
      const result=await api<{destination?:string,added?:number,choices?:{id:string,destination:string}[]}>('/trips/chat-phrases',{run,tripId,confirm:true})
      if (result.choices) {setChoices(result.choices);if(!result.choices.length)setDone('Lege zuerst eine Reise an, dann kannst du die Sätze dort merken.')}
      else {setChoices(undefined);setDone('In der Reise nach '+result.destination+' gespeichert.')}
    } catch (reason) {setDone(message(reason))} finally {setBusy(false)}
  }
  return <div className="card chat-phrases"><PhraseRows phrases={phraseLines(plan.brief)} speak={speak}/>
    {done ? <p role="status">{done}</p> : choices?.length ? <><p>In welcher Reise merken?</p><div className="actions">{choices.slice(0,3).map(entry=><button type="button" key={entry.id} disabled={busy} onClick={()=>void keep(entry.id)}>{entry.destination.split(',')[0]}</button>)}</div></>
      : <button type="button" className="quiet" disabled={busy} onClick={()=>void keep()}>In der Reise merken</button>}</div>
}
function Phrases({plan,tip,extras,api,trip,onChange}:{plan:TripPlan,tip:TripTip,extras?:TripExtras,api?:Api,trip?:string,onChange:(phrases:TripPhrase[])=>void}) {
  const [category,setCategory]=useState('Grundlagen')
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const [text,setText]=useState('')
  const [answer,setAnswer]=useState<TripPhrase>()
  const speak=useVoice(plan.draft.destination)
  const basics=tip.content.sections.filter(section=>section.style==='phrases').flatMap(section=>section.items).map(item=>({original:item.translation ? item.title : '',german:item.translation??item.title,pronunciation:(item.pronunciation??'').replace(/^\[|\]$/gu,'')})).filter(item=>item.original)
  const own=extras?.phrases??[], translated=own.filter(entry=>entry.category===translatedCategory)
  const names=['Grundlagen',...(translated.length ? [translatedCategory] : []),...phraseCategories], rows=category==='Grundlagen' ? basics : own.filter(entry=>entry.category===category)
  async function request(payload:object,label:string) {
    if (!api || !trip || busy) return
    setBusy(label);setError('')
    try { const result=await api<{added:TripPhrase[],phrases:TripPhrase[]}>('/trips/phrases',{tripId:trip,...payload,confirm:true},65000);onChange(result.phrases);return result.added }
    catch (reason) {setError(message(reason))} finally {setBusy('')}
  }
  const translate=(event:FormEvent)=>{event.preventDefault();if(!text.trim())return;void request({text:text.trim()},'text').then(added=>{if(added?.[0]){setAnswer(added[0]);setText('')}})}
  return <>
    {trip && extras?.model ? <form className="trip-translator" onSubmit={translate}>
      <label><Badge icon="translate" tone="purple"/><input value={text} onChange={event=>setText(event.target.value)} maxLength={300} placeholder="Satz eingeben, z. B. Haben Sie glutenfreies Brot?" aria-label="Satz übersetzen"/></label>
      <button className="primary" disabled={Boolean(busy)||!text.trim()}>{busy==='text' ? 'Übersetzt …' : 'Übersetzen'}</button>
      {answer ? <output aria-live="polite"><strong>{answer.original}</strong>{answer.pronunciation ? <span>[{answer.pronunciation}]</span>:null}<small>{answer.german}</small>
        {speak ? <button type="button" className="icon-button" aria-label="Übersetzung vorlesen" onClick={()=>speak(answer.original)}><Icon name="sound"/></button>:null}</output>:null}
    </form>:null}
    {error ? <p role="alert" className="banner">{error}</p>:null}
    {trip ? <div className="inbox-filter" role="group" aria-label="Kategorie">{names.map(name=>{const count=name==='Grundlagen' ? basics.length : own.filter(entry=>entry.category===name).length
      return <button type="button" key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}><Icon name={phraseSymbols[name]??'chat'}/>{name}{count ? <small>{count}</small>:null}</button>})}</div>:null}
    {rows.length ? <PhraseRows phrases={rows} speak={speak} onRemove={category==='Grundlagen' ? undefined : id=>void request({remove:id},'remove')}/>
      : <p>{category==='Grundlagen' ? 'Für dieses Ziel sind noch keine Sätze hinterlegt.' : `Noch keine Sätze für „${category}“.`}</p>}
    {trip && extras?.model && category!=='Grundlagen' && category!==translatedCategory ? <button type="button" className="quiet" disabled={Boolean(busy)} onClick={()=>void request({category},'more')}><Icon name="plus"/>{busy==='more' ? 'Sätze werden geholt …' : rows.length ? 'Mehr Sätze' : 'Sätze holen'}</button>:null}
  </>
}

export function TripTips({plan,extras,api,trip,mutate,busy,onRefresh,onPhrases}:{plan:TripPlan,extras?:TripExtras,api?:Api,trip?:string,mutate?:Patch,busy?:boolean,onRefresh:()=>void,onPhrases:(phrases:TripPhrase[])=>void}) {
  const [topic,setTopic]=useState<TripTip['topic']>('Sehenswürdigkeiten')
  const tip=plan.tips.find(entry=>entry.topic===topic)
  const credits=topic==='Sehenswürdigkeiten' ? extras?.sights.flatMap(sight=>sight.picture ? [sight.picture] : []) : topic==='Lokales Essen' ? Object.values(extras?.dishes??{}) : []
  // Notruf nur unter Sicherheit, der Rettungsdienst unter Gesundheit. Fehlt er unter Sicherheit, kommt die Nummer aus den übrigen Tipps.
  const own=tip?.content.sections.some(section=>section.items.some(item=>isEmergency(tipFact(item.title)?.label??'')))
  const emergency=topic!=='Sicherheit' || own ? '' : emergencyNumber(plan.tips)
  return <>
    <div className="trip-topics" role="group" aria-label="Tipp-Themen">{topicOrder.map(name=><button type="button" key={name} aria-pressed={topic===name} onClick={()=>setTopic(name)}>
      <Badge icon={topicSymbols[name].icon} tone={topicSymbols[name].tone}/><span>{topicSymbols[name].label}</span></button>)}</div>
    {emergency ? <div className="trip-fact" data-emergency><Badge icon="phone" tone="red"/><span><small>Notruf</small><strong>{emergency}</strong></span></div>:null}
    <section className="card travel-stack" aria-label={topicSymbols[topic].label}><h2>{topicSymbols[topic].label}</h2>
      {!tip ? null : topic==='Sehenswürdigkeiten' ? <Sights plan={plan} extras={extras} mutate={mutate} busy={busy} onRefresh={onRefresh}/>
        : topic==='Lokales Essen' ? <Dishes tip={tip} extras={extras}/>
        : topic==='Nützliche Sätze' ? <Phrases plan={plan} tip={tip} extras={extras} api={api} trip={trip} onChange={onPhrases}/> : <TopicTips tip={tip}/>}
      <Credits pictures={credits??[]}/>
    </section>
  </>
}

const statuses={confirmed:'Bestätigt',pending:'Offen',cancelled:'Storniert'} as const
function BookingForm({plan,entry,busy,onClose,onSave,onRemove}:{plan:TripPlan,entry?:TripBooking,busy?:boolean,onClose:()=>void,onSave:(booking:object)=>void,onRemove?:()=>void}) {
  const [kind,setKind]=useState<TripBooking['kind']>(entry?.kind??'stay')
  const {start,end,destination}=plan.draft
  return <FormWindow title={entry ? 'Buchung bearbeiten' : 'Neue Buchung'} onClose={onClose} busy={busy} wide>
    <form onSubmit={event=>{event.preventDefault();onSave(Object.fromEntries(new FormData(event.currentTarget)))}}><fieldset disabled={busy} className="travel-grid">
      <label>Art<select name="kind" value={kind} onChange={event=>setKind(event.target.value as TripBooking['kind'])}>{Object.entries(bookingKinds).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label>Name<input name="name" required maxLength={120} defaultValue={entry?.name} placeholder={kind==='stay' ? 'z. B. Hotel Central' : kind==='transport' ? 'z. B. Flug nach Lissabon' : 'z. B. Bootstour'}/></label>
      <label>{kind==='stay' ? 'Check-in' : 'Tag'}<DateInput required name="date" min={start} max={end} defaultValue={entry?.date??start}/></label>
      {kind==='stay' ? <label>Check-out<DateInput name="until" min={start} max={end} defaultValue={entry?.until??end}/></label>:null}
      <label>Uhrzeit vor Ort<TimeInput name="time" defaultValue={entry?.time}/></label>
      <label>Status<select name="status" defaultValue={entry?.status??'confirmed'}>{Object.entries(statuses).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      {kind==='transport' ? <TripAddressField name="origin" label="Von" initial={entry?.origin??''} destination=""/>:null}
      <TripAddressField name="location" label={kind==='transport' ? 'Nach' : 'Adresse'} initial={entry?.location??''} destination={destination}/>
      <label>Buchungsnummer<input name="reference" maxLength={100} defaultValue={entry?.reference}/></label>
      <input type="hidden" name="timezone" value={entry?.timezone??''}/>
    </fieldset>
    <div className="actions">{onRemove ? <button type="button" className="danger" disabled={busy} onClick={onRemove}>Löschen</button>:null}<button type="button" onClick={onClose}>Abbrechen</button><button className="primary" disabled={busy}>{entry ? 'Speichern' : 'Anlegen'}</button></div></form>
  </FormWindow>
}
const when=(entry:{date:string,until?:string,time:string})=>shortDay(entry.date)+(entry.until ? ' – '+shortDay(entry.until) : '')+(entry.time ? ' · '+(entry.until ? 'ab ' : '')+entry.time : '')

export function TripBookings({plan,extras,api,trip,mutate,busy,onExtras,reloadTrip}:{plan:TripPlan,extras?:TripExtras,api?:Api,trip?:string,mutate?:Patch,busy?:boolean,onExtras:(value:Partial<TripExtras>)=>void,reloadTrip:()=>Promise<void>}) {
  const [editing,setEditing]=useState<TripBooking|'new'>()
  const [note,setNote]=useState('')
  const [error,setError]=useState('')
  const [working,setWorking]=useState(false)
  const mail=extras?.mail===true, count=plan.bookings.length
  const search=useCallback(async(auto:boolean)=>{
    if (!api || !trip) return
    if (!auto) {setWorking(true);setNote('')}
    setError('')
    try {
      const result=await api<{checked:number,found:number,added:number,skipped?:boolean}>('/trips/mail-search',{tripId:trip,auto,confirm:true},120000)
      if (result.found || !auto) {await reloadTrip();const fresh=await api<TripExtras>('/trips/extras?trip='+trip);onExtras({open:fresh.open})}
      if (result.added) setNote(result.added===1 ? 'Eine Buchung aus deinen Mails eingetragen.' : result.added+' Buchungen aus deinen Mails eingetragen.')
      else if (!auto) setNote(result.checked ? result.checked+' Mails geprüft, nichts Neues für diese Reise.' : 'Keine Buchungsmails gefunden.')
    } catch (reason) {if(!auto)setError(message(reason))} finally {if(!auto)setWorking(false)}
  // Beim Öffnen einmal still nachsehen; der Hub begrenzt das auf alle zwölf Stunden.
  },[api,trip,reloadTrip,onExtras])
  useEffect(()=>{if(mail)void search(true)},[mail,trip]) // eslint-disable-line
  async function attach(files:File[],booking:string) {
    if (!trip) return
    setWorking(true);setError('')
    try {
      for (const file of files.slice(0,5)) {
        if (file.size>10*1024*1024) throw new Error('Die Datei darf höchstens 10 MB groß sein.')
        const response=await reach('/api/trips/document?'+new URLSearchParams({trip,booking,name:file.name}),{method:'POST',headers:{'Content-Type':'application/octet-stream','X-LifePilot-Confirm':'trip-document'},body:file,signal:AbortSignal.timeout(60000)})
        const result=await response.json()
        if (!response.ok) throw new Error(result.error)
        onExtras({documents:result.documents})
      }
    } catch (reason) {setError(message(reason))} finally {setWorking(false)}
  }
  const documents=(booking:string)=>(extras?.documents??[]).filter(entry=>entry.booking===booking).map(entry=><li key={entry.id}>
    <a href={'/api/trips/document?id='+entry.id} target="_blank" rel="noreferrer"><Icon name={entry.type==='application/pdf' ? 'document' : 'camera'}/><span>{entry.name}</span></a>
    <button type="button" className="icon-button" aria-label={entry.name+' löschen'} onClick={()=>void ask({title:'„'+entry.name+'“ löschen?',text:'Die Datei wird aus LifePilot entfernt.',action:'Löschen',danger:true}).then(yes=>{if(yes&&api)void api<Partial<TripExtras>>('/trips/document-remove',{tripId:trip,item:entry.id,confirm:true}).then(onExtras).catch(reason=>setError(message(reason)))})}><Icon name="trash"/></button></li>)
  const loose=documents('')
  return <section className="card travel-stack"><div className="trip-heading"><h2>Buchungen{count ? <small>{count}</small>:null}</h2>
      {mutate ? <div className="actions">{mail ? <button type="button" disabled={working} onClick={()=>void search(false)}><Icon name="envelope"/>{working ? 'Prüft …' : 'Mails prüfen'}</button>:null}
        <button type="button" className="primary" onClick={()=>setEditing('new')}><Icon name="plus"/>Buchung</button></div>:null}</div>
    {error ? <p role="alert" className="banner">{error}</p>:null}{note ? <p role="status">{note}</p>:null}
    {extras?.open.length && mutate ? <div className="trip-found"><h3>In deinen Mails gefunden</h3><ul className="trip-bookings">{extras.open.map(entry=>{
      const fits=entry.date>=plan.draft.start && (entry.until??entry.date)<=plan.draft.end
      return <li key={entry.id}><Badge icon={bookingSymbols[entry.kind]} tone={bookingTones[entry.kind]}/><div><strong>{entry.name}</strong><p>{when(entry)}</p>{fits ? null : <small>Liegt außerhalb dieser Reise</small>}</div>
        <div className="actions"><button type="button" onClick={()=>void api?.<Partial<TripExtras>>('/trips/mail-booking',{item:entry.id,confirm:true}).then(onExtras).catch(reason=>setError(message(reason)))}>Verwerfen</button>
          {fits ? <button type="button" className="primary" onClick={()=>void api?.<Partial<TripExtras>>('/trips/mail-booking',{item:entry.id,tripId:trip,confirm:true}).then(async value=>{onExtras(value);await reloadTrip()}).catch(reason=>setError(message(reason)))}>Eintragen</button>:null}</div></li>})}</ul></div>:null}
    {count ? <ul className="trip-bookings">{[...plan.bookings].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(entry=><li key={entry.id} data-off={entry.status==='cancelled'||undefined}>
      <Badge icon={bookingSymbols[entry.kind]} tone={bookingTones[entry.kind]}/>
      <div><strong>{entry.name}</strong><p>{when(entry)}</p>
        {entry.location ? <p>{entry.origin ? entry.origin+' → ' : ''}{entry.location}</p>:null}
        <small>{[statuses[entry.status],entry.reference ? 'Nr. '+entry.reference.replace(/ \(\d{4}-\d\d-\d\d\)$/u,'') : '',entry.source==='mail' ? 'aus deiner Mail' : ''].filter(Boolean).join(' · ')}</small>
        {bookingOutsideTrip(entry,plan.draft) ? <p role="status"><strong>Buchung außerhalb des Reisezeitraums</strong></p>:null}
        {documents(entry.id).length ? <ul className="trip-documents">{documents(entry.id)}</ul>:null}</div>
      <div className="actions">{entry.location && entry.status!=='cancelled' ? <a className="icon-button" href={mapRoute('google',entry.location,entry.kind==='transport' ? entry.origin : undefined)} target="_blank" rel="noreferrer" aria-label={'Route zu '+entry.name} title="Route"><Icon name="map"/></a>:null}
        {mutate ? <><FilePick label="Dokument" accept="application/pdf,image/png,image/jpeg" multiple disabled={working} onPick={files=>void attach(files,entry.id)}/>
          <button type="button" className="icon-button" aria-label={entry.name+' bearbeiten'} onClick={()=>setEditing(entry)}><Icon name="pencil"/></button></>:null}</div>
    </li>)}</ul>:<div className="empty-state"><Icon name="ticket"/><h2>Noch keine Buchung</h2><p>{mail ? 'Bestätigungen aus deinen Mails trägt LifePilot von selbst ein.' : 'Trag Unterkunft, Flug oder Tickets ein und häng die Unterlagen an.'}</p></div>}
    {mutate ? <div className="trip-loose"><h3>Weitere Unterlagen</h3>{loose.length ? <ul className="trip-documents">{loose}</ul>:null}<FilePick label="Dokument" accept="application/pdf,image/png,image/jpeg" multiple disabled={working} onPick={files=>void attach(files,'')}/></div>:null}
    {editing && mutate ? <BookingForm plan={plan} entry={editing==='new' ? undefined : editing} busy={busy} onClose={()=>setEditing(undefined)}
      onSave={booking=>void mutate(editing==='new' ? {kind:'booking',booking} : {kind:'booking-edit',item:editing.id,booking}).then(()=>setEditing(undefined)).catch(()=>{})}
      onRemove={editing==='new' ? undefined : ()=>void ask({title:'„'+editing.name+'“ löschen?',text:'Angehängte Dokumente werden mit gelöscht.',action:'Löschen',danger:true}).then(yes=>{if(yes)void mutate({kind:'booking-remove',item:editing.id}).then(()=>{onExtras({documents:(extras?.documents??[]).filter(entry=>entry.booking!==editing.id)});setEditing(undefined)}).catch(()=>{})})}/>:null}
  </section>
}
