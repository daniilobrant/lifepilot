import {reach} from './reach.ts'
import {useEffect,useState} from 'react'
import type {EventPlace,PlaceOrigin} from '../runtime/event-places.ts'
import {wayHeadline,waySteps,type WayView} from '../runtime/way-types.ts'
import type {PlaceHit,TravelMode} from '../runtime/planning-types.ts'

const origins:Record<PlaceOrigin,string>={home:'Zuhause',work:'Arbeit',university:'Hochschule',leisure:'Sport',other:'Anderer Ort'}
const modes:Record<TravelMode,string>={transit:'Bus und Bahn',car:'Auto',bike:'Fahrrad',foot:'Zu Fuß'}
async function call<T>(path:string,payload?:object):Promise<T>{
  const response=await reach('/api'+path,{method:payload?'POST':'GET',headers:payload?{'Content-Type':'application/json'}:undefined,
    body:payload?JSON.stringify(payload):undefined,signal:AbortSignal.timeout(12000)})
  const value=await response.json()
  if(!response.ok)throw new Error(value.error)
  return value
}

/** Ort und Weg eines Vorschlags im Chat: wo, wann los, womit. */
export function WayNote({way}:{way?:WayView}){
  if(!way)return null
  const steps=waySteps(way)
  return <ul className="departure-note"><li><strong>{wayHeadline(way)}</strong><small>{way.label}{way.note&&way.minutes!==null?' · '+way.note:''}</small>
    {steps.length?<details className="departure-route" open><summary>Verbindung mit Bus und Bahn</summary><ol>{steps.map((step,n)=><li key={n}>{step}</li>)}</ol></details>:null}</li></ul>
}

/** Suche nach Name, Adresse oder Google-Maps-Link (über den Mac, nur nach Klick). */
export function PlaceSearch({label,onPick}:{label:string,onPick:(hit:PlaceHit)=>void}){
  const [query,setQuery]=useState('')
  const [hits,setHits]=useState<PlaceHit[]>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function search(){
    if(!query.trim())return
    setBusy(true);setError('')
    try{const found=(await call<{hits:PlaceHit[]}>('/planning-settings/places',{query,confirm:true})).hits;setHits(found);if(!found.length)setError('Nichts gefunden. Versuch es mit Straße und Ort oder einem Google-Maps-Link.')}
    catch(cause){setError((cause as Error).message)}finally{setBusy(false)}
  }
  return <div className="place-search">
    <div className="place-search-row"><input type="search" aria-label={label} placeholder="Name, Adresse oder Google-Maps-Link" value={query}
      onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();void search()}}}/>
      <button type="button" onClick={()=>void search()} disabled={busy||!query.trim()}>{busy?'Suche …':'Suchen'}</button></div>
    {error?<p className="muted" role="status">{error}</p>:null}
    {hits?.length?<ul className="place-hits">{hits.map(hit=><li key={hit.lat+','+hit.lon+hit.label}>
      <button type="button" className="quiet" onClick={()=>{onPick(hit);setHits(undefined);setQuery('')}}><strong>{hit.label}</strong><small>{hit.detail}</small></button></li>)}</ul>:null}
  </div>
}

/** Ort & Weg eines Termins: aus dem Kalender übernommen oder selbst gesucht; Startpunkt und Verkehrsmittel; grobe Wegzeit. */
export function EventPlacePanel({taskId}:{taskId:string}){
  const [place,setPlace]=useState<EventPlace>()
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{let current=true;void call<EventPlace>('/event-place?task='+encodeURIComponent(taskId)).then(value=>{if(current)setPlace(value)},cause=>{if(current)setError((cause as Error).message)});return ()=>{current=false}},[taskId])
  async function save(patch:object){
    setBusy(true);setError('')
    try{setPlace(await call<EventPlace>('/event-place',{task:taskId,...patch,confirm:true}))}catch(cause){setError((cause as Error).message)}finally{setBusy(false)}
  }
  if(!place)return null
  const chosen=Boolean(place.label)
  return <details className="editor-section event-place" open={chosen||Boolean(place.calendar)||undefined}>
    <summary>Ort &amp; Weg{chosen?' · '+place.label.split(',')[0]:place.calendar?' · '+place.calendar.split(',')[0]:''}</summary>
    {chosen?<div className="event-place-chosen">
      <p><strong>{place.label}</strong></p>
      {place.minutes?<p className="event-place-travel">ca. {place.minutes} Min. {modes[place.mode]} ab {place.from}{place.km?' · '+place.km+' km':''}</p>:
        <p className="muted">Für die Wegzeit fehlt {place.origin==='home'?'deine Wohnadresse (Einstellungen → Planung)':place.origin==='other'?'der Startort':'der Ort unter Einstellungen → Planung'}.</p>}
      <div className="event-place-options">
        <label>Von<select value={place.origin} disabled={busy} onChange={event=>{const origin=event.target.value as PlaceOrigin;if(origin!=='other')void save({origin});else setPlace({...place,origin})}}>
          {Object.entries(origins).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label>Mit<select value={place.mode} disabled={busy} onChange={event=>void save({mode:event.target.value})}>
          {Object.entries(modes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      {place.origin==='other'?<div className="event-place-origin">{place.originPlace?<p className="muted">Start: {place.originPlace.label}</p>:null}
        <PlaceSearch label="Startort suchen" onPick={hit=>void save({origin:'other',originPlace:hit})}/></div>:null}
      <div className="actions">
        {place.mapsUrl?<a className="button" href={place.mapsUrl} target="_blank" rel="noopener noreferrer">Route in Google Maps</a>:null}
        <button type="button" className="quiet" disabled={busy} onClick={()=>void save({place:null})}>Ort entfernen</button>
      </div>
    </div>:<>
      {place.calendar?<p>Im Kalender steht: <strong>{place.calendar}</strong></p>:<p className="muted">Kein Ort hinterlegt. Suche ihn, damit LifePilot Weg und Losgehzeit kennt.</p>}
      {place.calendar?<button type="button" disabled={busy} onClick={async()=>{
        setBusy(true);setError('')
        try{const hits=(await call<{hits:PlaceHit[]}>('/planning-settings/places',{query:place.calendar,confirm:true})).hits
          if(hits[0])await save({place:hits[0]});else setError('Diesen Ort finde ich nicht. Suche ihn unten genauer.')}
        catch(cause){setError((cause as Error).message)}finally{setBusy(false)}}}>Diesen Ort übernehmen</button>:null}
      <PlaceSearch label="Ort suchen" onPick={hit=>void save({place:hit})}/>
    </>}
    {error?<p role="alert">{error}</p>:null}
  </details>
}
