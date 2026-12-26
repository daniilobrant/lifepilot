import {useEffect,useRef,useState,type ComponentProps} from 'react'

const dayFormat=new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'})
const monthFormat=new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'})

export function displayDay(value:string) {
  const date=new Date(value+'T00:00:00Z')
  return Number.isNaN(date.valueOf())?'':dayFormat.format(date)
}

const shortDayFormat=new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'numeric',month:'numeric',timeZone:'UTC'})
/** Fristen überall gleich: „3 Tage überfällig“, „Heute“, „Morgen“, sonst „Di., 29.12.“; außerhalb des Jahres mit Jahreszahl. */
export function dueText(day:string,today:string){
  const gap=Math.round((Date.parse(day)-Date.parse(today))/86_400_000)
  if(Number.isNaN(gap))return ''
  if(gap<0)return gap===-1?'1 Tag überfällig':-gap+' Tage überfällig'
  if(gap===0)return 'Heute'
  if(gap===1)return 'Morgen'
  return gap<300?shortDayFormat.format(new Date(day)):displayDay(day)
}
export function DueDate({day,today,done=false}:{day:string,today:string,done?:boolean}){
  return <time className="due-date" dateTime={day} title={displayDay(day)} data-due={done?undefined:day<today?'late':day===today?'today':undefined}>{done?displayDay(day):dueText(day,today)}</time>
}
/** Fortschritt als Ring mit Zahl in der Mitte. */
export function ProgressRing({done,total,label}:{done:number,total:number,label:string}){
  const part=total?done/total*100:0
  return <span className="progress-ring" role="img" aria-label={label+': '+done+' von '+total}><svg viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="18" cy="18" r="15.5" className="ring-track"/><circle cx="18" cy="18" r="15.5" className="ring-value" pathLength="100" strokeDasharray={part+' 100'} transform="rotate(-90 18 18)"/></svg><b>{done}/{total}</b></span>
}

export function monthAtOffset(month:string,offset:number) {
  const date=new Date(month+'-01T00:00:00Z')
  date.setUTCMonth(date.getUTCMonth()+offset)
  return date.toISOString().slice(0,7)
}

export function MonthStepper({month,onChange,max,disabled}:{month:string,onChange:(month:string)=>void,max?:string,disabled?:boolean}){
  return <div className="month-stepper" role="group" aria-label="Monat">
    <button className="icon-button" type="button" aria-label="Vorheriger Monat" disabled={disabled}
      onClick={()=>onChange(monthAtOffset(month,-1))}>‹</button>
    <output aria-live="polite">{monthFormat.format(new Date(month+'-01T00:00:00Z'))}</output>
    <button className="icon-button" type="button" aria-label="Nächster Monat" disabled={disabled||Boolean(max&&month>=max)}
      onClick={()=>onChange(monthAtOffset(month,1))}>›</button>
  </div>
}

type DateTimeProps=Omit<ComponentProps<'input'>,'type'|'value'|'defaultValue'>&{
  value?:string, defaultValue?:string,
}
function DateTimeInput({value,defaultValue,onChange,kind,...props}:DateTimeProps&{kind:'date'|'time'}){
  const [uncontrolled,setUncontrolled]=useState(defaultValue??'')
  const inputRef=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    const form=inputRef.current?.form
    if(value!==undefined||!form)return
    function reset(){setUncontrolled(defaultValue??'')}
    form.addEventListener('reset',reset)
    return ()=>form.removeEventListener('reset',reset)
  },[value,defaultValue])
  const current=value??uncontrolled
  return <span className="fixed-date-input">
    <input {...props} ref={inputRef} type={kind} value={value} defaultValue={value===undefined?defaultValue:undefined} onChange={event=>{
      if(value===undefined)setUncontrolled(event.target.value)
      onChange?.(event)
    }}/>
    <span className="fixed-date-text" aria-hidden="true">{kind==='date'?displayDay(current)||'TT.MM.JJJJ':current.slice(0,5)||'HH:MM'}</span>
  </span>
}

export function DateInput(props:DateTimeProps){return <DateTimeInput {...props} kind="date"/>}
export function TimeInput(props:DateTimeProps){return <DateTimeInput {...props} kind="time"/>}

const vendorNames:Record<string,string>={asos:'ASOS',uniqlo:'UNIQLO',weekday:'Weekday',paypal:'PayPal',amazon:'Amazon',zalando:'Zalando',dhl:'DHL'}
export function displayIdentity(value:string,payPalPayment=false){
  const trimmed=value.trim()
  const address=/<([^<>\s]+@[^<>\s]+)>/u.exec(trimmed)?.[1]??trimmed
  const domain=/^(?:[\w.%+-]+@)?([a-z0-9][a-z0-9.-]+\.[a-z]{2,})$/iu.exec(address)?.[1]
  if(!domain)return trimmed
  const parts=domain.toLowerCase().split('.')
  const base=parts.at(-2)??domain
  if(base==='paypal'&&payPalPayment)return 'PayPal-Zahlung'
  return vendorNames[base]??base.replace(/[-_]+/gu,' ').replace(/\b[a-z]/gu,letter=>letter.toUpperCase())
}

export function productDisplayName(value:string) {
  return value.replace(/\s+\|\s.*$/u,'').replace(/#[\da-f]{6}\b/giu,'').replace(/\s{2,}/gu,' ').trim()||'Kleidungsstück'
}

