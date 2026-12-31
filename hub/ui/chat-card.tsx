import {reach} from './reach.ts'
import {useState,type ReactNode} from 'react'
import type {LocalOpen,LocalView} from '../runtime/chat-local-types.ts'
import {chatWhen} from '../runtime/chat-when.ts'
import type {Result} from '../../agents/lifepilot/tools/validate.ts'
import {Icon} from './icon.tsx'

export type ChatCardActions={open:(target:LocalOpen)=>void,say?:(text:string)=>void,searchJobs:()=>Promise<void>}

/** „Titel · Zeit · Zusatz“ bekommt eine ruhige zweite Zeile; „Bisher: …“ tritt zurück. */
function CardLine({text}:{text:string}){
  const old=/^Bisher(?: eingetragen)?: /u.test(text),cut=text.indexOf(' · ')
  if(old)return <small>{text}</small>
  if(cut<0||/^(?:\d|Neu: )/u.test(text))return <>{text}</>
  return <>{text.slice(0,cut)}<small>{text.slice(cut+3)}</small></>
}

/** Antwort oder vorbereitete Änderung, die LifePilot selbst zusammengestellt hat: Titel, Zeilen und passende nächste Schritte. */
export function LocalCard({local,settled,actions,disabled}:{local:LocalView,settled:boolean,actions?:ChatCardActions,disabled:boolean}){
  const [suggestions,setSuggestions]=useState(local.mail?.suggestions??[])
  const [state,setState]=useState<{busy?:boolean,error?:string,copied?:number}>({})
  async function run(work:()=>Promise<void>){setState({busy:true});try{await work();setState({})}catch(cause){setState({error:cause instanceof Error?cause.message:'Das hat gerade nicht geklappt.'})}}
  const suggest=()=>run(async()=>{
    const response=await reach('/api/replies/suggest',{method:'POST',headers:{'Content-Type':'application/json','X-LifePilot-Confirm':'reply-model'},body:JSON.stringify({id:local.mail!.id}),signal:AbortSignal.timeout(100_000)})
    const value=await response.json()
    if(!response.ok)throw Error(value.error??'Die Antwortvorschläge konnten nicht erstellt werden.')
    setSuggestions(value.suggestions)
  })
  const buttons=Boolean(actions&&!settled&&(local.open&&!local.open.now||local.search||local.mail&&!suggestions.length))
  return <>
    {local.title||local.lines?.length?<div className="chat-card">
      {local.title?<strong>{local.title}</strong>:null}
      {local.lines?.length?<ul>{local.lines.map((line,index)=><li key={index}><CardLine text={line}/></li>)}</ul>:null}
    </div>:null}
    {suggestions.map((item,index)=><div className="chat-card" key={index}><strong>{item.label}</strong><p>{item.text}</p>
      <div className="actions"><button type="button" onClick={()=>void navigator.clipboard.writeText(item.text).then(()=>setState({copied:index}))}>{state.copied===index?'Kopiert':'Kopieren'}</button></div></div>)}
    {buttons?<div className="actions">
      {local.search?<button type="button" className="primary" disabled={disabled||state.busy} onClick={()=>void run(actions!.searchJobs)}>{state.busy?'Suche läuft …':'Suche starten'}</button>:null}
      {local.mail&&!suggestions.length?<button type="button" className="primary" disabled={disabled||state.busy} onClick={()=>void suggest()}>{state.busy?'Wird geschrieben …':'Antwort schreiben lassen'}</button>:null}
      {local.open&&!local.open.now?<button type="button" onClick={()=>actions!.open(local.open!)}>{local.open.label}</button>:null}
    </div>:null}
    {local.mail&&!suggestions.length&&actions?<small className="chat-hint">Dafür geht nur der Ausschnitt dieser Mail an die KI. Gesendet wird nichts.</small>:null}
    {state.error?<p role="alert" className="error-text">{state.error}</p>:null}
    {local.more?.length&&actions?.say?<div className="actions chat-quick-replies" role="group" aria-label="Weitermachen">{local.more.map(text=><button type="button" key={text} disabled={disabled} onClick={()=>actions.say!(text)}>{text}</button>)}</div>:null}
  </>
}

export type PartState='open'|'question'|'done'|'dropped'|'working'|'info'
export type Part={id:string,title:string,detail:string,state:PartState,body:ReactNode}
const partIcons:Record<PartState,[Parameters<typeof Icon>[0]['name'],string]>={open:['clock','Wartet auf dein OK'],question:['chat','Braucht deine Antwort'],done:['check','Übernommen'],dropped:['alert','Nicht übernommen'],working:['clock','Wird vorbereitet'],info:['chat','Antwort']}

/** Mehrere Aufträge aus einer Nachricht: eine Karte, je Auftrag eine Zeile, ein Knopf für alles. */
export function PartsCard({parts,adopt,disabled}:{parts:Part[],adopt?:()=>Promise<{approved:number,failures:{title:string,reason:string}[]}>,disabled:boolean}){
  const [busy,setBusy]=useState(false)
  const [failures,setFailures]=useState<{title:string,reason:string}[]>([])
  const open=parts.filter(part=>part.state==='open').length,questions=parts.filter(part=>part.state==='question').length,done=parts.filter(part=>part.state==='done').length
  const title=open?`${open===1?'Eine Sache':open+' Dinge'} vorbereitet${questions?', '+(questions===1?'eine Frage':questions+' Fragen')+' offen':''}`:questions?questions===1?'Eine Frage ist noch offen':questions+' Fragen sind noch offen':done===parts.length?'Alles übernommen':'Deine '+parts.length+' Anliegen'
  return <section className="chat-parts" aria-label={title}>
    <strong>{title}</strong>
    <ul>{parts.map(part=><li key={part.id} data-state={part.state}><details open={part.state==='question'||part.state==='info'}>
      <summary><Icon name={partIcons[part.state][0]}/><span><b>{part.title}</b>{part.detail?<small>{part.detail}</small>:null}</span><span className="sr-only">{partIcons[part.state][1]}</span></summary>
      <div>{part.body}</div></details></li>)}</ul>
    {failures.map((entry,index)=><p role="alert" className="error-text" key={index}>{entry.title}: {entry.reason}</p>)}
    {open&&adopt?<div className="actions"><button type="button" className="primary" disabled={disabled||busy} onClick={()=>{setBusy(true);void adopt().then(result=>setFailures(result.failures),cause=>setFailures([{title:'Übernahme',reason:cause instanceof Error?cause.message:'fehlgeschlagen'}])).finally(()=>setBusy(false))}}>
      {busy?'Wird übernommen …':open===1?'Übernehmen':'Alle übernehmen'}</button></div>:null}
  </section>
}

/** Überschrift und Zeit eines Teilauftrags für die Zeile in der Karte. */
export function partLine(result:Result|null,fallback:string):{title:string,detail:string}{
  const task=result?.tasks[0]
  if(!task)return {title:result?.questions[0]??result?.summary?.split(/(?<=[.!?])\s/u)[0]??fallback,detail:''}
  const more=result!.tasks.length-1
  return {title:task.title+(more?` und ${more} ${more===1?'weitere':'weitere'}`:''),detail:task.blocks?.[0]?chatWhen(task.blocks[0].start,task.blocks[0].minutes):task.date?chatWhen(task.date):''}
}
