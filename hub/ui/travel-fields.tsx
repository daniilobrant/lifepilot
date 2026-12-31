import {reach} from './reach.ts'
import {useEffect,useId,useRef,useState} from 'react'
import type {TripAddress,TripPlace} from '../connectors/trip-places.ts'
import {dateInBerlin,shiftDay} from '../runtime/values.ts'
import {DateInput,monthAtOffset} from './presentation.tsx'

export function TripPlaceField({name,label,initial}:{name:'destination'|'departure',label:string,initial:string}) {
  const id=useId()
  const [draft,setDraft]=useState<string>()
  const value=draft??initial
  const [places,setPlaces]=useState<TripPlace[]>([])
  const [active,setActive]=useState(-1)
  const [status,setStatus]=useState('')
  const [open,setOpen]=useState(false)
  const query=open?draft?.trim():undefined
  useEffect(()=>{
    if (!query||query.length<3) return
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      setStatus('Orte werden gesucht …')
      try {
        const response=await reach('/api/trips/places?'+new URLSearchParams({q:query,kind:name}),{signal:controller.signal})
        const result=await response.json()
        if (controller.signal.aborted) return
        if (!response.ok) throw Error(result.error)
        setPlaces(result.places)
        setStatus(result.places.length?'':'Keine passenden Orte gefunden.')
      } catch (reason) {
        if (!controller.signal.aborted) setStatus(reason instanceof Error?reason.message:'Die Ortssuche ist gerade nicht erreichbar.')
      }
    },400)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[query,name])
  function choose(place:TripPlace) {
    const qualified=[...new Set([place.name,place.region,place.country].filter(Boolean))].join(', ')
    setDraft(qualified.length<=100?qualified:place.name+', '+place.country)
    setOpen(false);setPlaces([]);setActive(-1);setStatus('')
  }
  const expanded=open&&places.length>0
  return <div className="trip-place" onBlur={event=>{
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <label htmlFor={id}>{label}</label>
    <input id={id} role="combobox" name={name} required maxLength={100} value={value}
      autoComplete="off" placeholder={name==='destination'?'Stadt oder Insel suchen':'Stadt suchen'}
      aria-autocomplete="list" aria-expanded={expanded} aria-controls={id+'-places'}
      aria-activedescendant={expanded&&active>=0?id+'-place-'+active:undefined}
      onFocus={()=>setOpen(true)} onChange={event=>{
        setDraft(event.currentTarget.value);setOpen(true);setPlaces([]);setActive(-1);setStatus('')
      }}
      onKeyDown={event=>{
        if (event.key==='Escape') {event.preventDefault();setOpen(false);return}
        if (!expanded) return
        if (event.key==='ArrowDown'||event.key==='ArrowUp') {
          event.preventDefault()
          setActive(index=>event.key==='ArrowDown'?(index+1)%places.length:(index<=0?places.length-1:index-1))
        }
        if (event.key==='Enter'&&active>=0) {event.preventDefault();choose(places[active])}
      }}/>
    <div className="trip-place-popup" hidden={!open||(!expanded&&!status)}>
      <ul id={id+'-places'} role="listbox" aria-label={label+' · Vorschläge'} hidden={!expanded}>
        {places.map((place,index)=><li key={index} id={id+'-place-'+index} role="option" aria-selected={active===index}
          onPointerDown={event=>event.preventDefault()} onClick={()=>choose(place)}>
          <strong>{place.name}</strong><small>{[place.kind==='island'?'Insel':'Stadt',place.region!==place.name?place.region:'',place.country].filter(Boolean).join(' · ')}</small>
        </li>)}
      </ul>
      {status&&<small role="status">{status}</small>}
      {expanded&&<small className="trip-place-attribution">Open-Meteo / GeoNames</small>}
    </div>
  </div>
}

export function TripAddressField({name,label,initial='',destination='',placeholder='Ort oder Adresse suchen …',required=false,fillSiblingName}:{
  name:string,label:string,initial?:string,destination?:string,placeholder?:string,required?:boolean,fillSiblingName?:string,
}) {
  const id=useId()
  const inputRef=useRef<HTMLInputElement>(null)
  const [draft,setDraft]=useState<string>()
  const value=draft??initial
  const [addresses,setAddresses]=useState<TripAddress[]>([])
  const [active,setActive]=useState(-1)
  const [status,setStatus]=useState('')
  const [open,setOpen]=useState(false)
  const query=open?draft?.trim():undefined
  useEffect(()=>{
    const form=inputRef.current?.form
    if (!form) return
    const onReset=()=>{setDraft('');setOpen(false);setAddresses([]);setActive(-1);setStatus('')}
    form.addEventListener('reset',onReset)
    return ()=>form.removeEventListener('reset',onReset)
  },[])
  useEffect(()=>{
    if (!query||query.length<3) return
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      setStatus('Adressen werden gesucht …')
      try {
        const params=new URLSearchParams({q:query,kind:'address',...(destination?{destination}:{})})
        const response=await reach('/api/trips/places?'+params,{signal:controller.signal})
        const result=await response.json()
        if (controller.signal.aborted) return
        if (!response.ok) throw Error(result.error)
        const list=Array.isArray(result.addresses)?result.addresses as TripAddress[]:[]
        setAddresses(list)
        setStatus(list.length?'':'Keine passende Adresse gefunden.')
      } catch (reason) {
        if (!controller.signal.aborted) setStatus(reason instanceof Error?reason.message:'Die Adresssuche ist gerade nicht erreichbar.')
      }
    },400)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[query,destination])
  function choose(item:TripAddress) {
    setDraft(item.address.slice(0,200))
    if (fillSiblingName && item.name) {
      const sibling=inputRef.current?.form?.elements.namedItem(fillSiblingName)
      if (sibling instanceof HTMLInputElement && !sibling.value.trim()) {
        sibling.value=item.name.slice(0,150)
      }
    }
    setOpen(false);setAddresses([]);setActive(-1);setStatus('')
  }
  const expanded=open&&addresses.length>0
  return <div className="trip-place" onBlur={event=>{
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }}>
    <label htmlFor={id}>{label}</label>
    <input ref={inputRef} id={id} role="combobox" name={name} required={required} maxLength={200} value={value}
      autoComplete="off" placeholder={placeholder}
      aria-autocomplete="list" aria-expanded={expanded} aria-controls={id+'-addresses'}
      aria-activedescendant={expanded&&active>=0?id+'-address-'+active:undefined}
      onFocus={()=>setOpen(true)} onChange={event=>{
        setDraft(event.currentTarget.value);setOpen(true);setAddresses([]);setActive(-1);setStatus('')
      }}
      onKeyDown={event=>{
        if (event.key==='Escape') {event.preventDefault();setOpen(false);return}
        if (!expanded) return
        if (event.key==='ArrowDown'||event.key==='ArrowUp') {
          event.preventDefault()
          setActive(index=>event.key==='ArrowDown'?(index+1)%addresses.length:(index<=0?addresses.length-1:index-1))
        }
        if (event.key==='Enter'&&active>=0) {event.preventDefault();choose(addresses[active])}
      }}/>
    <div className="trip-place-popup" hidden={!open||(!expanded&&!status)}>
      <ul id={id+'-addresses'} role="listbox" aria-label={label+' · Vorschläge'} hidden={!expanded}>
        {addresses.map((item,index)=><li key={index} id={id+'-address-'+index} role="option" aria-selected={active===index}
          onPointerDown={event=>event.preventDefault()} onClick={()=>choose(item)}>
          <strong>{item.name}</strong>{item.detail?<small>{item.detail}</small>:null}
        </li>)}
      </ul>
      {status&&<small role="status">{status}</small>}
      {expanded&&<small className="trip-place-attribution">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · Photon</small>}
    </div>
  </div>
}

const monthTitle=new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'})
const dayTitle=new Intl.DateTimeFormat('de-DE',{dateStyle:'full',timeZone:'UTC'})
const weekDays=['Mo','Di','Mi','Do','Fr','Sa','So']

export function TripDateField({name,label,value,change,min,max}:{name:string,label:string,value:string,change:(value:string)=>void,min?:string,max?:string}) {
  return <label>{label}<DateInput required name={name} value={value} min={min} max={max} onChange={event=>change(event.target.value)}/></label>
}

export function TravelChoices({name,title,options,initial}:{name:string,title:string,options:readonly string[],initial:string}) {
  const selected=new Set(initial.split(/[,;·]+/u).map(part=>part.trim()).filter(Boolean))
  const labels=[...new Set([...options,...selected])]
  return <fieldset className="travel-choices">
    <legend>{title}</legend>
    <div>{labels.map(option=><label key={option}>
      <input type="checkbox" name={name} value={option} defaultChecked={selected.has(option)}/>{option}
    </label>)}</div>
  </fieldset>
}
