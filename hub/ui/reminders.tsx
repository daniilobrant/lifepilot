import {Icon,reminderIcons} from './icon.tsx'
import {ask,FormWindow,removal} from './dialog.tsx'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import {DateInput,TimeInput,displayDay,dueText} from './presentation.tsx'
import {shiftDay} from '../runtime/values.ts'
import type {Reminder,ReminderKind,ReminderRepeat} from '../runtime/reminders.ts'

type Api=<T>(path:string,payload?:object)=>Promise<T>
type Mutate=(path:string,payload:object)=>Promise<unknown>
export type Catalog={items:Reminder[],kinds:Record<ReminderKind,readonly [string,string]>,repeats:Record<ReminderRepeat,string>,alerts:[number,string][]}

const fromLabel=(source:string|null)=>source?.startsWith('order:')?'Bestellung':source?.startsWith('abo:')?'Abo':source?.startsWith('import:')?'Kalender':source?.startsWith('chat:')?'Pilot':''
/** Gruppen wie in Apple Erinnerungen. */
function groupOf(item:Reminder,today:string){
  if(item.due_date<today)return 'Überfällig'
  if(item.due_date===today)return 'Heute'
  if(item.due_date===shiftDay(today,1))return 'Morgen'
  if(item.due_date<=shiftDay(today,7))return 'Nächste 7 Tage'
  return 'Später'
}
const groups=['Überfällig','Heute','Morgen','Nächste 7 Tage','Später'] as const

/** Formular: vorne nur Titel, Tag und Uhrzeit; Hinweise, Wiederholung und Weiteres zum Aufklappen. */
export function ReminderForm({item,catalog,today,busy,save,remove,done,close}:{item?:Reminder,catalog:Catalog,today:string,busy:boolean,
  save:(values:Record<string,unknown>)=>Promise<boolean>,remove?:()=>void,done?:()=>Promise<boolean>,close:()=>void}){
  const [deadline,setDeadline]=useState(item?.deadline??false)
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    const alert=(name:string)=>{const value=String(data.get(name)??'');return value===''?null:Number(value)}
    const kind=String(data.get('kind')??'')
    if(await save({title:String(data.get('title')??'').trim(),due_date:data.get('date'),time:String(data.get('time')??'')||null,
      repeat:data.get('repeat'),alert1:alert('alert1'),alert2:alert('alert2'),deadline,note:String(data.get('note')??''),...(kind&&{kind})}))close()
  }
  const alertSelect=(name:'alert1'|'alert2',value:number|null|undefined)=><select name={name} defaultValue={value===null||value===undefined?'':String(value)}>
    <option value="">Keiner</option>{catalog.alerts.filter(([minutes])=>minutes>0).map(([minutes,label])=><option key={minutes} value={minutes}>{label}</option>)}</select>
  return <FormWindow title={item?'Erinnerung bearbeiten':'Neue Erinnerung'} onClose={close} busy={busy}>
    <form className="reminder-form" onSubmit={submit}>
      <label>Titel<input name="title" defaultValue={item?.title} maxLength={120} required autoFocus data-autofocus placeholder="Zum Beispiel Vitamine nehmen"/></label>
      <label className="half">Tag<DateInput name="date" defaultValue={item?.due_date??today} required/></label>
      <label className="half">Uhrzeit<TimeInput name="time" defaultValue={item?.time??''}/></label>
      <p className="muted reminder-hint">Ohne Uhrzeit kommt die Mitteilung um 9 Uhr.</p>
      <details className="reminder-more" open={Boolean(item&&(item.alert1||item.alert2||item.repeat!=='none'))}>
        <summary>Hinweise &amp; Wiederholung</summary>
        <div className="reminder-grid">
          <label>Hinweis 1{alertSelect('alert1',item?item.alert1:null)}</label>
          <label>Hinweis 2{alertSelect('alert2',item?item.alert2:null)}</label>
          <label>Wiederholen<select name="repeat" defaultValue={item?.repeat??'none'}>
            {Object.entries(catalog.repeats).map(([key,label])=><option key={key} value={key}>{key==='none'?'Nie':label}</option>)}</select></label>
        </div>
      </details>
      <details className="reminder-more" open={Boolean(item?.note)}>
        <summary>Weitere Angaben</summary>
        <div className="reminder-grid">
          <label>Liste<select name="kind" defaultValue={item?.kind??''}>{item?null:<option value="">Automatisch erkennen</option>}
            {Object.entries(catalog.kinds).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}</select></label>
          <label className="reminder-check"><input type="checkbox" checked={deadline} onChange={event=>setDeadline(event.target.checked)}/>Frist (wichtig, nicht verpassen)</label>
          <label className="reminder-wide">Notiz<textarea name="note" defaultValue={item?.note} maxLength={500} rows={2}/></label>
        </div>
        {item&&fromLabel(item.source)?<p className="muted">Verknüpft mit {fromLabel(item.source)}{item.source?.startsWith('order:')||item.source?.startsWith('abo:')?'. Tag und Titel folgen dem Bereich.':'.'}</p>:null}
      </details>
      <div className="actions">
        {remove?<button type="button" className="danger" onClick={remove} disabled={busy}>Löschen</button>:null}
        {item&&done?<button type="button" onClick={()=>void done().then(ok=>{if(ok)close()})} disabled={busy}>Erledigt</button>:null}
        <span className="spacer"/>
        <button type="button" onClick={close}>Abbrechen</button>
        <button type="submit" className="primary" disabled={busy}>{item?'Speichern':'Hinzufügen'}</button>
      </div>
    </form>
  </FormWindow>
}

function Row({item,catalog,today,busy,done,open}:{item:Reminder,catalog:Catalog,today:string,busy:boolean,done:(value:boolean)=>void,open:()=>void}){
  const [label]=catalog.kinds[item.kind]
  const alerts=[item.alert1,item.alert2].filter((value):value is number=>typeof value==='number'&&value>0)
  const source=fromLabel(item.source)
  return <li className="reminder-row" data-kind={item.kind} data-done={item.status==='done'}>
    <input type="checkbox" className="reminder-done" checked={item.status==='done'} disabled={busy}
      aria-label={item.title+(item.status==='done'?' wieder öffnen':' erledigt')} onChange={event=>done(event.target.checked)}/>
    <button type="button" className="quiet reminder-main" onClick={open}>
      <span className="reminder-title"><span className="reminder-icon" role="img" aria-label={label} title={label}><Icon name={reminderIcons[item.kind]}/></span> {item.title}</span>
      <span className="reminder-meta">
        <span className={item.due_date<today?'reminder-late':undefined}>{item.due_date===today?'Heute':displayDay(item.due_date)}{item.time?' · '+item.time:''}</span>
        {item.repeat!=='none'?<span className="reminder-chip"><Icon name="repeat"/>{catalog.repeats[item.repeat]}</span>:null}
        {item.deadline?<span className="reminder-chip reminder-deadline">Frist</span>:null}
        {alerts.length?<span className="reminder-chip"><Icon name="bell"/>{alerts.map(minutes=>catalog.alerts.find(([value])=>value===minutes)?.[1]??'').join(', ')}</span>:null}
        {source?<span className="reminder-chip reminder-source">{source}</span>:null}
      </span>
    </button>
  </li>
}

export function RemindersList({api,mutate,today,busy}:{api:Api,mutate:Mutate,today:string,busy:boolean}){
  const [catalog,setCatalog]=useState<Catalog>()
  const [kind,setKind]=useState<ReminderKind|'all'>('all')
  const [edit,setEdit]=useState<Reminder|'new'>()
  const [error,setError]=useState('')
  const [query,setQuery]=useState('')
  useEffect(()=>{
    let current=true
    const load=()=>void api<Catalog>('/reminders').then(value=>{if(current){setCatalog(value);setError('')}},reason=>{if(current)setError(reason.message)})
    load()
    const timer=setInterval(()=>{if(!document.hidden)load()},30_000)
    return ()=>{current=false;clearInterval(timer)}
  },[api,today])
  async function send(payload:object){
    const value=await mutate('/reminders',{...payload,confirm:true}) as Catalog|undefined
    if(value)setCatalog(value)
    return Boolean(value)
  }
  if(error)return <p role="alert">{error}</p>
  if(!catalog)return <p role="status">Erinnerungen werden geladen …</p>
  const shown=catalog.items.filter(item=>(kind==='all'||item.kind===kind)&&(!query||item.title.toLocaleLowerCase('de').includes(query.toLocaleLowerCase('de').trim())))
  const counts={today:catalog.items.filter(item=>item.due_date===today).length,late:catalog.items.filter(item=>item.due_date<today).length}
  return <>
    <div className="editor-title board-header reminders-header">
      <p>{counts.today} heute{counts.late?' · '+counts.late+' überfällig':''} · {catalog.items.length} offen</p>
    </div>
    <div className="board-filters reminder-lists" role="group" aria-label="Listen">
      <button type="button" aria-pressed={kind==='all'} className={kind==='all'?'primary':undefined} onClick={()=>setKind('all')}>Alle ({catalog.items.length})</button>
      {(Object.entries(catalog.kinds) as [ReminderKind,readonly [string,string]][]).map(([key,[label]])=><button type="button" key={key} aria-pressed={kind===key}
        className={kind===key?'primary':undefined} onClick={()=>setKind(key)}><Icon name={reminderIcons[key]}/>{label} ({catalog.items.filter(item=>item.kind===key).length})</button>)}
      <input type="search" aria-label="Erinnerungen durchsuchen" placeholder="Suchen …" value={query} onChange={event=>setQuery(event.target.value)}/>
    </div>
    {!shown.length?<section className="card reminders-empty"><p>Keine offenen Erinnerungen{kind!=='all'?' in dieser Liste':''}.</p>
      <p className="muted">Tipp: Schreib im Pilot-Chat „Erinner mich morgen um 9 an die Prüfungsanmeldung“.</p></section>:null}
    <div className="reminders-groups">{groups.map(group=>{
      const rows=shown.filter(item=>groupOf(item,today)===group)
      if(!rows.length)return null
      return <section className="card reminder-group" key={group} data-group={group} aria-label={group}>
        <h2>{group} <small>{rows.length}</small></h2>
        <ul>{rows.map(item=><Row key={item.id} item={item} catalog={catalog} today={today} busy={busy}
          done={value=>void send({action:'done',id:item.id,done:value})} open={()=>setEdit(item)}/>)}</ul>
      </section>
    })}</div>
    {edit?<ReminderForm key={edit==='new'?'new':edit.id} item={edit==='new'?undefined:edit} catalog={catalog} today={today} busy={busy} close={()=>setEdit(undefined)}
      save={values=>edit==='new'?send({action:'add',...values}):send({action:'edit',id:edit.id,revision:edit.revision,...values})}
      remove={edit==='new'?undefined:()=>void ask(removal(edit.title)).then(async yes=>{if(yes&&await send({action:'remove',id:edit.id}))setEdit(undefined)})}/>:null}
  </>
}

/** Startseite: Erinnerungen der nächsten 7 Tage (überfällige zuerst), direkt abhakbar. */
export function RemindersWeek({api,today,open,refresh=''}:{api:Api,today:string,open:(id?:string)=>void,refresh?:string}){
  const [catalog,setCatalog]=useState<Catalog>()
  const [busy,setBusy]=useState(false)
  const load=()=>api<Catalog>('/reminders').then(setCatalog,()=>undefined)
  useEffect(()=>{void load()},[api,today,refresh])
  const week=(catalog?.items??[]).filter(item=>item.due_date<=shiftDay(today,7))
  async function tick(item:Reminder){setBusy(true);try{setCatalog(await api<Catalog>('/reminders',{action:'done',id:item.id,done:true,confirm:true}))}finally{setBusy(false)}}
  return <>
    {!catalog?<p className="empty">Erinnerungen werden geladen …</p>:!week.length?<p className="empty">Keine Erinnerungen in den nächsten sieben Tagen.</p>:
      <ul className="reminder-week">{week.map(item=><li key={item.id} data-kind={item.kind}>
        <input type="checkbox" className="reminder-done" checked={false} disabled={busy} aria-label={item.title+' erledigt'} onChange={()=>void tick(item)}/>
        <button type="button" className="quiet reminder-main" onClick={()=>open(item.id)}>
          <span className="reminder-title"><span className="reminder-icon"><Icon name={reminderIcons[item.kind]}/></span> {item.title}</span>
          <span className="reminder-meta"><span className={item.due_date<today&&item.repeat!=='daily'?'reminder-late':undefined}>{item.repeat==='daily'&&item.due_date<today?'Heute':dueText(item.due_date,today)}{item.time?' · '+item.time:''}</span>
            {item.repeat!=='none'?<span className="reminder-chip"><Icon name="repeat"/>{catalog.repeats[item.repeat]}</span>:null}</span>
        </button></li>)}</ul>}
    <button type="button" className="quiet section-more" onClick={()=>open()}>Alle Erinnerungen →</button>
  </>
}

/** Bearbeiten einer einzelnen Erinnerung (aus dem Kalender oder der Startseite heraus). */
export function ReminderDialog({api,id,today,close,changed}:{api:Api,id:string|'new',today:string,close:()=>void,changed:()=>void}){
  const [catalog,setCatalog]=useState<Catalog>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{void api<Catalog>('/reminders').then(setCatalog,reason=>setError(reason.message))},[api])
  async function send(payload:object){setBusy(true);setError('')
    try{setCatalog(await api<Catalog>('/reminders',{...payload,confirm:true}));changed();return true}catch(reason){setError((reason as Error).message);return false}finally{setBusy(false)}}
  if(!catalog)return error?<p role="alert">{error}</p>:null
  const item=id==='new'?undefined:catalog.items.find(entry=>entry.id===id)
  if(id!=='new'&&!item)return null
  return <>{error?<p role="alert">{error}</p>:null}<ReminderForm item={item} catalog={catalog} today={today} busy={busy} close={close}
    save={values=>item?send({action:'edit',id:item.id,revision:item.revision,...values}):send({action:'add',...values})}
    done={item?()=>send({action:'done',id:item.id,done:true}):undefined}
    remove={item?()=>void ask(removal(item.title)).then(async yes=>{if(yes&&await send({action:'remove',id:item.id}))close()}):undefined}/></>
}
