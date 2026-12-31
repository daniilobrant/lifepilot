import {TickBox} from './undo.tsx'
import {ask,FormWindow,removal} from './dialog.tsx'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import {DateInput,displayDay,DueDate} from './presentation.tsx'
import {Icon} from './icon.tsx'
import {projectAreas,projectPriorities,priorityRank,type ProjectArea,type ProjectPriority} from '../runtime/project-types.ts'
import {areaCategory,taskPriorities,sourceLabels,type BoardItem,type BoardSourcePatch} from '../runtime/tasks-board-types.ts'
import {shiftDay} from '../runtime/values.ts'

type Api=<T>(path:string,payload?:object)=>Promise<T>
type Mutate=(path:string,payload:object)=>Promise<unknown>

function ChoiceFields({area,priority,mode}:{area:ProjectArea,priority:ProjectPriority,mode:'all'|'area'|'priority'}){
  return <>
    {mode!=='priority'?<label className={mode==='all'?'half':undefined}>Bereich<select name="area" defaultValue={area}>
      {Object.entries(projectAreas).map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select></label>:null}
    {mode!=='area'?<label className={mode==='all'?'half':undefined}>Priorität<select name="priority" defaultValue={priority}>
      {Object.entries(projectPriorities).map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select></label>:null}
  </>
}

function QuickEntry({area,busy,create,close,today}:{area:ProjectArea,busy:boolean,create:Mutate,close:()=>void,today:string}){
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const priority=form.get('priority') as ProjectPriority
    if(await create('/tasks',{title:String(form.get('title')??'').trim(),date:form.get('date')||null,
      detail:form.get('notes')??'',kind:'task',category:areaCategory[area],priority:taskPriorities[priority],confirm:true}))close()
  }
  return <FormWindow title={"Neue Aufgabe · "+projectAreas[area]} onClose={close} busy={busy}><form className="board-quick" onSubmit={submit}>
    <label>Titel<input name="title" maxLength={120} required autoFocus data-autofocus/></label>
    <div className="board-form-options">
      <label>Frist<DateInput name="date" aria-label="Frist" required defaultValue={shiftDay(today,7)}/></label>
      <label>Priorität<select name="priority" defaultValue="medium">
        {Object.entries(projectPriorities).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    <details><summary>Notizen</summary><label><span className="sr-only">Notizen</span><textarea name="notes" maxLength={360} rows={2}/></label></details>
    <div className="actions"><button type="button" onClick={close}>Abbrechen</button><button type="submit" className="primary" disabled={busy}>Hinzufügen</button></div>
  </form></FormWindow>
}

function BoardCard({item,today,busy,showArea=false,complete,open,source,options,schedule,remove}:{
  item:BoardItem,today:string,busy:boolean,showArea?:boolean,complete:(checked:boolean)=>Promise<boolean>,open:()=>void,source:()=>void,
  options:(field:'area'|'priority')=>void,schedule:()=>void,remove:()=>void
}){
  const menu=useRef<HTMLDetailsElement>(null)
  function action(handler:()=>void){if(menu.current)menu.current.open=false;handler()}
  return <li className="board-item" data-completed={item.completed}>
      <TickBox checked={item.completed} label={item.title+(item.completed?' wieder öffnen':' abhaken')} disabled={busy} onChange={complete}/>
      <div className="board-item-text">
        <button type="button" className="quiet board-title" onClick={open}>{item.title}</button>
        <div className="board-item-meta">
          {item.due_date?<DueDate day={item.due_date} today={today} done={item.completed}/>:item.completed?null:<button type="button" className="link" onClick={open}>Frist setzen</button>}
          {item.priority==='high'&&!item.completed?<span className="priority-high">Wichtig</span>:null}
          {showArea?<span className="board-area">{projectAreas[item.area]}</span>:null}
          {sourceLabels[item.source_type]?<button type="button" className="link board-source" title={sourceLabels[item.source_type]+(item.source_label?' · '+item.source_label:'')} onClick={source}>{item.source_label||sourceLabels[item.source_type]}</button>:null}
        </div>
      </div>
      <details className="board-menu" ref={menu}>
        <summary aria-label={'Aktionen für '+item.title}>⋯</summary>
        <div>
          <button type="button" onClick={()=>action(open)}>Bearbeiten</button>
          <button type="button" onClick={()=>action(()=>options('area'))}>Bereich wechseln</button>
          <button type="button" onClick={()=>action(()=>options('priority'))}>Priorität ändern</button>
          <button type="button" disabled={item.completed} onClick={()=>action(schedule)}>Im Kalender einplanen</button>
          <button type="button" className="danger" onClick={()=>action(remove)}>Löschen</button>
        </div>
      </details>
  </li>
}

function BoardEdit({item,mode,close,save,busy}:{item:BoardItem,mode:'all'|'area'|'priority',close:()=>void,save:(patch:BoardSourcePatch)=>Promise<boolean>,busy:boolean}){
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    const result:BoardSourcePatch={}
    if(data.has('title'))result.title=String(data.get('title')).trim()
    if(data.has('date'))result.due_date=String(data.get('date')??'')||null
    if(data.has('area'))result.area=data.get('area') as ProjectArea
    if(data.has('priority'))result.priority=data.get('priority') as ProjectPriority
    if(await save(result))close()
  }
  return <FormWindow title={mode==='all'?'Aufgabe bearbeiten':mode==='area'?'Bereich wechseln':'Priorität ändern'} onClose={close} busy={busy}>
    <form onSubmit={submit}>
      {mode==='all'?<>
        <label>Titel<input name="title" defaultValue={item.title} maxLength={120} required/></label>
        <label>Frist<DateInput name="date" defaultValue={item.due_date??''}/></label>
        {item.originalDue?<p className="muted">Frist an der Quelle · {displayDay(item.originalDue)}</p>:null}
      </>:null}
      <ChoiceFields area={item.area} priority={item.priority} mode={mode}/>
      <div className="actions"><button type="button" onClick={close}>Abbrechen</button><button type="submit" className="primary" disabled={busy}>Speichern</button></div>
    </form>
  </FormWindow>
}

export function TasksBoard({api,mutate,today,busy,openTask,openProject,openSource,changeProject,planSlot,updateKey}:{
  api:Api,mutate:Mutate,today:string,busy:boolean,openTask:(id:string,schedule?:boolean)=>void,openProject:(id:string,step?:string)=>void,
  openSource:(item:BoardItem)=>void,changeProject:(item:BoardItem,patch:BoardSourcePatch)=>Promise<boolean>,
  planSlot:(item:BoardItem)=>void,updateKey:string
}){
  const [entries,setEntries]=useState<BoardItem[]>()
  const [area,setArea]=useState<ProjectArea>()
  const [filter,setFilter]=useState<'all'|'deadlines'|'high'|'done'>('all')
  const [query,setQuery]=useState('')
  const [refresh,setRefresh]=useState(0)
  const [edit,setEdit]=useState<{ref:string,mode:'all'|'area'|'priority'}>()
  const [error,setError]=useState('')
  useEffect(()=>{
    let current=true
    const load=()=>void api<BoardItem[]>('/tasks-board').then(items=>{if(current){setEntries(items);setError('')}},reason=>{if(current)setError(reason.message)})
    load()
    const timer=setInterval(()=>{if(!document.hidden)load()},20_000)
    return ()=>{current=false;clearInterval(timer)}
  },[api,refresh,today,updateKey])
  const mutation:Mutate=async(path,payload)=>{
    const value=await mutate(path,payload)
    if(value)setRefresh(count=>count+1)
    return value
  }
  async function change(item:BoardItem,patch:BoardSourcePatch){
    if(item.taskId&&!(item.source_type==='order'&&patch.dismissed)){
      const changed=await mutation('/tasks/'+item.taskId+'/edit',{revision:item.revision,confirm:true,patch:{
        ...(patch.completed!==undefined&&{status:patch.completed?'done':'open'}),
        ...(patch.dismissed&&{status:'archived'}),
        ...(patch.title!==undefined&&{title:patch.title}),
        ...(patch.due_date!==undefined&&{due_date:patch.due_date}),
        ...(patch.area&&{category:areaCategory[patch.area]}),
        ...(patch.priority&&{priority:taskPriorities[patch.priority]}),
      }})
      return !!changed
    }
    if(item.projectId&&!(item.source_type==='order'&&patch.dismissed)){
      const saved=await changeProject(item,patch)
      if(saved)setRefresh(count=>count+1)
      return saved
    }
    return !!await mutation('/tasks-board',{source:item.source_ref,revision:item.sourceRevision??item.revision,patch,confirm:true})
  }
  const filters={all:'Alle',deadlines:'Diese Woche',high:'Hohe Priorität',done:'Erledigt'} as const
  const openCount=entries?.filter(item=>!item.completed).length??0
  const late=entries?.filter(item=>!item.completed&&item.due_date&&item.due_date<today).length??0
  const soon=entries?.filter(item=>!item.completed&&item.due_date&&item.due_date>=today&&item.due_date<=shiftDay(today,2)).length??0
  const matching=(entries??[]).filter(item=>{
    if(query&&!([item.title,item.source_label,item.notes].filter(Boolean).join(' ').toLocaleLowerCase('de').includes(query.toLocaleLowerCase('de').trim())))return false
    return filter==='all'&&!item.completed||filter==='deadlines'&&!!item.due_date&&item.due_date<=shiftDay(today,7)||filter==='high'&&item.priority==='high'||filter==='done'&&item.completed
  })
  /** Überfälliges aller Bereiche steht zusammen ganz oben. */
  const isLate=(item:BoardItem)=>!item.completed&&!!item.due_date&&item.due_date<today
  const lateItems=matching.filter(isLate).sort((a,b)=>a.due_date!.localeCompare(b.due_date!)||priorityRank[a.priority]-priorityRank[b.priority]||a.title.localeCompare(b.title,'de'))
  /** Zeitgruppen in jeder Spalte: erst diese Woche, dann der Rest. */
  const groups:[string,(item:BoardItem)=>boolean][]=[
    ['Nächste 7 Tage',item=>!item.completed&&!!item.due_date&&item.due_date>=today&&item.due_date<=shiftDay(today,7)],
    ['Später',item=>!item.completed&&(!item.due_date||item.due_date>shiftDay(today,7))],
    ['Erledigt',item=>item.completed],
  ]
  const editing=edit&&entries?.find(item=>item.source_ref===edit.ref)
  function open(item:BoardItem){
    if(item.taskId)openTask(item.taskId)
    else if(item.projectId)openProject(item.projectId,item.stepId)
    else setEdit({ref:item.source_ref,mode:'all'})
  }
  function showSource(item:BoardItem){
    if(item.source_type==='project'&&item.projectId)openProject(item.projectId,item.stepId)
    else openSource(item)
  }
  async function remove(item:BoardItem){
    if(item.projectId&&!item.taskId){openProject(item.projectId,item.stepId);return}
    if(await ask(removal(item.title,'Die Aufgabe verschwindet aus deiner Liste.')))void change(item,{dismissed:true})
  }
  const card=(item:BoardItem,showArea=false)=><BoardCard key={item.source_ref} item={item} today={today} busy={busy} showArea={showArea}
    complete={value=>change(item,{completed:value})} open={()=>open(item)} source={()=>showSource(item)}
    options={mode=>{if(mode==='area'&&item.projectId&&!item.taskId)openProject(item.projectId,item.stepId)
      else setEdit({ref:item.source_ref,mode})}}
    schedule={()=>item.taskId?openTask(item.taskId,true):planSlot(item)} remove={()=>void remove(item)}/>
  return <>
    <div className="editor-title board-header"><p>{openCount} offen{late?<> · <span className="board-late">{late} überfällig</span></>:null}{soon?' · '+soon+' bald fällig':''}</p>
    </div>
    <div className="board-filters">
      {Object.entries(filters).map(([key,label])=><button type="button" key={key} aria-pressed={filter===key}
        onClick={()=>setFilter(key as keyof typeof filters)}>{label}{key==='all'?' ('+openCount+')':''}</button>)}
      <input type="search" aria-label="Aufgaben und Fristen durchsuchen" placeholder="Aufgaben durchsuchen …" value={query} onChange={event=>setQuery(event.target.value)}/>
    </div>
    {error?<p role="alert">{error}</p>:!entries?<p role="status">Aufgaben und Fristen werden geladen …</p>:null}
    {lateItems.length?<section className="card board-late-card board-section" aria-label="Überfällig"><h2>Überfällig <small>{lateItems.length}</small></h2>
      <ul>{lateItems.map(item=>card(item,true))}</ul></section>:null}
    <div className="tasks-board">{(Object.keys(projectAreas) as ProjectArea[]).map(column=>{
      const rows=matching.filter(item=>item.area===column&&!isLate(item))
      return <section className="card board-column" key={column} aria-label={projectAreas[column]}>
        <div className="board-column-heading"><h2>{projectAreas[column]} <small>{rows.length}</small></h2>
          <button type="button" className="icon-button" aria-expanded={area===column} onClick={()=>setArea(current=>current===column?undefined:column)} aria-label={'Neue Aufgabe in '+projectAreas[column]} title="Neue Aufgabe"><Icon name="plus"/></button>
        </div>
        {area===column?<QuickEntry key={column} create={mutation} area={column} busy={busy} today={today} close={()=>setArea(undefined)}/>:null}
        {groups.map(([title,test])=>{
          const cards=rows.filter(test).sort((a,b)=>(a.due_date??'9999').localeCompare(b.due_date??'9999')||
            priorityRank[a.priority]-priorityRank[b.priority]||a.title.localeCompare(b.title,'de'))
          return cards.length?<section className="board-section" key={title} aria-label={title}><h3>{title}</h3>
            <ul>{cards.map(item=>card(item))}</ul></section>:null
        })}
        {!rows.length?<p className="empty">{lateItems.some(item=>item.area===column)?'Sonst nichts offen.':filter==='all'&&!query?'Alles erledigt.':'Nichts gefunden.'}</p>:null}
      </section>
    })}</div>
    {editing&&edit?<BoardEdit key={editing.source_ref} item={editing} mode={edit.mode} busy={busy}
      close={()=>setEdit(undefined)} save={patch=>change(editing,patch)}/>:null}
  </>
}
