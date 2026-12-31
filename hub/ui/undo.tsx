import {useEffect,useRef,useState} from 'react'

/**
 * „Rückgängig“ nach dem Abhaken, an einer Stelle für alle Bereiche (Regeln: docs/DESIGN.md).
 * Die gemeinsame api-Funktion fragt vorher `undoFor`, wie sich eine Aktion zurücknehmen lässt.
 */
export type Send=<T>(path:string,payload?:object)=>Promise<T>
type Offer={text:string,run:()=>Promise<unknown>}
const offered='lifepilot-undo',HOLD=8000

/** Der umgekehrte Schritt zu einem Abhaken. Der Stand wird erst beim Zurücknehmen gelesen, damit nichts Neueres überschrieben wird. */
export async function undoFor(send:Send,path:string,payload?:object):Promise<Offer|undefined>{
  if(!payload)return
  const input=payload as {id?:string,action?:string,done?:boolean,source?:string,revision?:number,project?:string,step?:string,
    patch?:{status?:string,completed?:boolean},plan?:{projectIntent?:string,completed?:boolean,deadlineCompleted?:boolean}}
  const task=/^\/tasks\/([\w-]+)\/edit$/.exec(path)?.[1]
  if(task&&input.patch?.status==='done')return {text:'Aufgabe erledigt.',run:async()=>{
    const now=await send<{task:{revision:number}}>('/tasks/'+task)
    return send(path,{revision:now.task.revision,confirm:true,patch:{status:'open'}})
  }}
  if(path==='/tasks-board'&&input.patch?.completed)return {text:'Aufgabe erledigt.',run:()=>
    // Erledigtes mit alter Frist zeigt die Liste nicht mehr; der Server prüft den Stand und lehnt ab, wenn sich inzwischen etwas geändert hat.
    send(path,{source:input.source,revision:(input.revision??0)+1,patch:{completed:false},confirm:true})}
  if(path==='/projects'&&input.project&&(input.plan?.projectIntent==='update_step'&&input.plan.completed||input.plan?.projectIntent==='update'&&input.plan.deadlineCompleted))
    return {text:'Schritt erledigt.',run:async()=>{
      const project=(await send<{projects:{id:string,revision:number}[]}>('/projects')).projects.find(entry=>entry.id===input.project)
      if(!project)throw Error('Das Projekt ist nicht mehr verfügbar.')
      return send(path,{project:project.id,revision:project.revision,confirm:true,...(input.step?{step:input.step,plan:{projectIntent:'update_step',completed:false}}:{plan:{projectIntent:'update',deadlineCompleted:false}})})
    }}
  if(path==='/reminders'&&input.action==='done'&&input.done!==false){
    type Item={id:string,revision:number,repeat:string,due_date:string}
    const find=async()=>(await send<{items:Item[]}>(path)).items.find(entry=>entry.id===input.id)
    const before=await find().catch(()=>undefined)
    if(!before)return
    return {text:before.repeat==='none'?'Erinnerung erledigt.':'Für dieses Mal erledigt.',run:async()=>{
      if(before.repeat==='none')return send(path,{action:'done',id:before.id,done:false,confirm:true})
      // Wiederkehrende sind nur weitergesprungen: zurück auf den alten Tag.
      const now=await find()
      if(!now)throw Error('Die Erinnerung ist nicht mehr verfügbar.')
      return send(path,{action:'edit',id:now.id,revision:now.revision,due_date:before.due_date,confirm:true})
    }}
  }
}
export function offerUndo(offer:Offer){window.dispatchEvent(new CustomEvent<Offer>(offered,{detail:offer}))}

/** Schwebende Meldung unten in der Mitte. ⌘Z nimmt dasselbe zurück, solange kein Textfeld aktiv ist. */
export function UndoToast({onUndone}:{onUndone:()=>void}){
  const [offer,setOffer]=useState<Offer>(),[note,setNote]=useState(''),[busy,setBusy]=useState(false)
  const latest=useRef<Offer>(undefined),undone=useRef(onUndone)
  latest.current=busy?undefined:offer
  undone.current=onUndone
  async function undo(){
    const current=latest.current
    if(!current)return
    setBusy(true)
    try{await current.run();setNote('Rückgängig gemacht.');undone.current()}
    catch(reason){setNote(reason instanceof Error?reason.message:'Das ließ sich nicht zurücknehmen.')}
    finally{setBusy(false);setOffer(undefined)}
  }
  const run=useRef(undo)
  run.current=undo
  useEffect(()=>{
    const show=(event:Event)=>{setNote('');setOffer((event as CustomEvent<Offer>).detail)}
    const press=(event:KeyboardEvent)=>{
      if(!(event.metaKey||event.ctrlKey)||event.shiftKey||event.key.toLowerCase()!=='z'||!latest.current)return
      if((event.target as HTMLElement).closest?.('input:not([type="checkbox"]),textarea,[contenteditable]'))return
      event.preventDefault();void run.current()
    }
    addEventListener(offered,show);addEventListener('keydown',press)
    return ()=>{removeEventListener(offered,show);removeEventListener('keydown',press)}
  },[])
  useEffect(()=>{
    if(busy||!offer&&!note)return
    const timer=setTimeout(()=>{setOffer(undefined);setNote('')},offer?HOLD:3000)
    return ()=>clearTimeout(timer)
  },[offer,note,busy])
  return <div className="undo-toast" role="status" data-open={!!(offer||note)||undefined}>{offer||note?<>
    <span>{offer?.text??note}</span>
    {offer?<button type="button" disabled={busy} title="⌘Z" onClick={()=>void undo()}>Rückgängig</button>:null}</>:null}</div>
}

/** Kästchen zum Abhaken: der Haken steht sofort, die Zeile geht erst nach der kurzen Bewegung. */
export function TickBox({checked,label,disabled,onChange}:{checked:boolean,label:string,disabled?:boolean,onChange:(checked:boolean)=>unknown}){
  const [shown,setShown]=useState(checked)
  useEffect(()=>setShown(checked),[checked])
  return <input type="checkbox" className="tick-box" checked={shown} disabled={disabled&&shown===checked} aria-label={label} onChange={event=>{
    const next=event.target.checked
    setShown(next)
    // Kurz stehen lassen, damit man den Haken sieht. Schlägt das Speichern fehl, springt er zurück.
    setTimeout(()=>void Promise.resolve(onChange(next)).then(saved=>{if(saved===false||saved===undefined)setShown(checked)},()=>setShown(checked)),next&&!matchMedia('(prefers-reduced-motion: reduce)').matches?220:0)
  }}/>
}
