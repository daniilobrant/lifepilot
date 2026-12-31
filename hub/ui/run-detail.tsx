import { ask,FormWindow } from './dialog.tsx'
import { LocalCard,type ChatCardActions } from './chat-card.tsx'
import { chatWhen } from '../runtime/chat-when.ts'
import { ProjectProposal,priorityText } from './projects.tsx'
import { weekdayNames,type SeriesChange } from '../runtime/calendar-series-types.ts'
import type { CalendarConfirmation } from '../runtime/calendar-conflicts.ts'
import { WayNote } from './event-place.tsx'
import { quickReplyFor } from './chat-quick-replies.ts'
import { followUpSuggestions } from './chat-suggestions.ts'
import { DateInput } from './presentation.tsx'
import { ChatRecipe,ChatRecipeOptions,GroceryAnswerCard } from './grocery.tsx'
import { FinanceForm } from './finance.tsx'
import { financeKinds,money,type FinanceChange } from '../runtime/finance-types.ts'
import { useState } from 'react'
import { displayTime,priorityNames } from './workspace.tsx'
import type { ModelPreview } from '../runtime/model-payload.ts'
import { dateInBerlin } from '../runtime/values.ts'
import type { Result } from '../../agents/lifepilot/tools/validate.ts'
import { Status,clockFormat,formatDate } from './common.tsx'
import { openStates,proposalNames,type Approval,type Run } from './app-types.ts'
import { api } from './server-api.ts'

export function SeriesProposal({change}:{change:SeriesChange}){
  const {definition,blocks,skipped,existing}=change
  return <section className="task" aria-label="Serienvorschlag">
    <strong>{definition.title}</strong>
    <p>{definition.weekdays.map(day=>weekdayNames[day]).join(' und ')} · {definition.startTime} Uhr
      {definition.endTime?' bis '+definition.endTime+' Uhr':''}</p>
    <p>{formatDate(blocks[0]?.date??definition.startDate)}{definition.endDate?' bis '+formatDate(definition.endDate):' · ohne Enddatum'}</p>
    {existing?<p>Die gesamte Serie mit {existing.count} Einträgen wird nach Bestätigung entfernt.</p>:
      <p>{blocks.length} {definition.kind==='appointment'?'Termine':definition.endDate?'Erinnerungen':'vorbereitete Erinnerungen, danach fortlaufend'}</p>}
    {!existing&&definition.kind==='appointment'&&blocks.length?<details><summary>Einzelne Termine ansehen</summary>
      <ul>{blocks.slice(0,32).map(block=><li key={block.at}>{formatDate(block.date)} · {definition.startTime}–{definition.endTime} Uhr</li>)}</ul>
      {blocks.length>32?<small>Und {blocks.length-32} weitere Termine</small>:null}
    </details>:null}
    {skipped.length?<details><summary>{skipped.length} Feiertage ausgelassen</summary><ul>{skipped.map(day=><li key={day.date}>{formatDate(day.date)} · {day.name}</li>)}</ul></details>:null}
  </section>
}
export function ProposalEditor({ result, save }: { result: Result, save: (result: Result) => Promise<unknown> }) {
  const [draft, setDraft] = useState(result)
  const [saving, setSaving] = useState(false)
  return <details><summary>Vorschlag bearbeiten</summary>
    <form onSubmit={async event => {
      event.preventDefault()
      if (saving) return
      setSaving(true)
      try { await save(draft) } finally { setSaving(false) }
    }}>
      {draft.tasks.map((task, index) => <fieldset key={index}>
        <legend>Aufgabe {index + 1}</legend>
        <label>Titel<input value={task.title} required maxLength={120} onChange={event => setDraft({
          ...draft, tasks: draft.tasks.map((item, i) => i === index ? { ...item, title: event.target.value } : item),
        })} /></label>
        <label>Frist<DateInput  value={task.date ?? ''} required={task.kind === 'appointment'} onChange={event => setDraft({
          ...draft, tasks: draft.tasks.map((item, i) => i === index ? { ...item, date: event.target.value || null } : item),
        })} /></label>
      </fieldset>)}
      {draft.actions?.map((action, index) => {
        if (action.kind === 'complete' || action.kind === 'place' || action.kind === 'archive' || action.kind === 'remember' || action.kind === 'correct_memory') return null
        const update = (value: string) => setDraft({ ...draft, actions: draft.actions?.map((item, i) => i === index ? { ...item, value } : item) })
        return <label key={index}>{proposalNames[action.kind]}
          {action.kind === 'priority' ? <select value={action.value} onChange={event => update(event.target.value)}>
            {Object.entries(priorityNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select> : <input type={action.kind === 'deadline' ? 'date' : ['plan','reschedule','reminder'].includes(action.kind)?'datetime-local':'text'} value={action.value} required onChange={event => update(event.target.value)} />}
        </label>
      })}
      <button type="submit" disabled={saving || JSON.stringify(draft) === JSON.stringify(result)}>Vorschlag aktualisieren</button>
    </form>
  </details>
}
export function AnalysisApproval({ runId, approval, busy, decide, modelName }: {
  runId: string, approval: Approval, busy: boolean, modelName: string, decide: (decision: 'approve' | 'deny') => void
}) {
  const [preview, setPreview] = useState<ModelPreview>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  async function inspect() {
    setError('')
    setLoading(true)
    try {
      const value = await api<ModelPreview>(`/runs/${runId}/model-preview?approval=${encodeURIComponent(approval.id)}`)
      if (value.approval === approval.id) setPreview(value)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Datenvorschau nicht verfügbar.')
    } finally { setLoading(false) }
  }
  return <div className="approval">
    <strong>Analyse mit {modelName} freigeben</strong>
    <p>Prüfe, welche Auftragsdaten LifePilot für diese Analyse an {modelName} sendet.</p>
    {preview ? <>
      <details open><summary>Nachrichten für {modelName}</summary>
        {preview.payload.messages.map((message, index) => <div className="note" key={index}>
          {message.input}
          {message.previousResult ? <small><br />Ein früherer Entwurf ist im Kontext enthalten.</small> : null}
        </div>)}
      </details>
      <details><summary>Erinnerungen ({preview.payload.memory.length})</summary>
        {preview.payload.memory.map(entry => <p key={entry.id}>{entry.content} · <small>{entry.source}</small></p>)}
      </details>
      <details><summary>Aufgabenkontext ({preview.payload.context.length})</summary>
        {preview.payload.context.map(task => <p key={task.id}>{task.title} · {task.detail}{task.due_date ? ' · ' + formatDate(task.due_date) : ''}</p>)}
      </details>
      {preview.payload.sourceNote ? <details><summary>Textquelle · {preview.payload.sourceNote.name}</summary>
        <pre className="model-preview">{preview.payload.sourceNote.text}</pre>
      </details> : null}
      <details><summary>Vollständige Auftragsdaten</summary>
        <pre className="model-preview">{JSON.stringify(preview.payload, null, 2)}</pre>
      </details>
    </> : <button type="button" disabled={busy || loading} onClick={() => void inspect()}>{loading ? 'Vorschau wird geladen …' : `Daten für ${modelName} ansehen`}</button>}
    {error ? <p role="alert">{error}</p> : null}
    <div className="actions">
      <button disabled={busy || !preview} className="primary" onClick={() => decide('approve')}>Analyse erlauben</button>
      <button disabled={busy} onClick={() => decide('deny')}>Ablehnen</button>
    </div>
  </div>
}
export const chatSkills: Record<NonNullable<Result['skill']>, string> = {
  appointment: 'Kalenderplanung', calendar_series:'Kalenderserien', projects:'Projektplaner', inbox_refresh: 'E-Mail-Manager', smart_planning: 'Smart Planning',
  deadline_guardian: 'Deadline Guardian', applications: 'Bewerbungsmanager', outfit: 'Outfit-Assistent', travel: 'Urlaubsplaner', finance:'Finanzen & Abos', grocery:'Vorrat & Einkauf', orders:'Bestellungstracker',
}
export function ChatQuickReply({questions,choices,onAnswer,onOther,busy}:{questions:string[],choices?:string[],onAnswer:(text:string,send?:boolean)=>void,onOther?:()=>void,busy:boolean}){
  const [from,setFrom]=useState('')
  const [to,setTo]=useState('')
  const modelChoices=choices?.length?choices:undefined
  const reply=modelChoices?{kind:'choices' as const,choices:modelChoices}:quickReplyFor(questions)
  if(!reply)return null
  if(reply.kind==='date-range')return <div className="chat-period">
    <label>Von <DateInput aria-label="Von" value={from} max={to||undefined} onChange={event=>setFrom(event.target.value)} /></label>
    <label>Bis <DateInput aria-label="Bis" value={to} min={from||undefined} onChange={event=>setTo(event.target.value)} /></label>
    <button type="button" disabled={busy||!from||!to||to<from} onClick={()=>onAnswer(formatDate(from)+' bis '+formatDate(to),true)}>
      Zeitraum übernehmen
    </button>
  </div>
  const yesNo=reply.choices.length===2&&reply.choices[0]==='Ja'&&reply.choices[1]==='Nein'
  return <div className="actions chat-quick-replies" role="group" aria-label="Antwortvorschläge">{reply.choices.map(answer=>
    <button type="button" disabled={busy} onClick={()=>onAnswer(answer,true)} key={answer}>{answer}</button>)}
    {!yesNo&&onOther?<button type="button" className="quiet" disabled={busy} onClick={onOther}>Etwas anderes …</button>:null}</div>
}
export function CalendarConflictDialog({confirmation,busy,error,onConfirm,onCancel}:{
  confirmation:CalendarConfirmation,busy:boolean,error?:string,onConfirm:()=>void,onCancel:()=>void
}){
  const hasConflicts=confirmation.conflicts.length>0
  return <FormWindow title={hasConflicts?'Terminüberschneidung':'Kalenderprüfung'} onClose={onCancel} busy={busy} guard={false}><div className="calendar-conflict-dialog">
    {hasConflicts?<><p>Diese Termine finden ganz oder teilweise gleichzeitig statt.</p>
      <ul>{confirmation.conflicts.map(item=><li key={item.key}><strong>{item.title}</strong>
        <span>{formatDate(dateInBerlin(new Date(item.at)))} · {clockFormat.format(new Date(item.at))}–{clockFormat.format(new Date(item.endsAt))}
          {item.source==='google'?' · Google Kalender':item.source==='proposal'?' · Im selben Vorschlag':''}</span>
        {item.proposed!==item.title?<small>Überschneidet sich mit „{item.proposed}“</small>:null}
      </li>)}</ul></>:null}
    {confirmation.incomplete?<p>Ein Teil der verbundenen Google-Kalender konnte nicht vollständig geprüft werden.</p>:null}
    {error?<p role="alert">{error}</p>:null}
    <div className="actions">
      <button type="button" autoFocus disabled={busy} onClick={onCancel}>Abbrechen</button>
      <button type="button" disabled={busy} className="primary" onClick={onConfirm}>
        {hasConflicts?'Trotzdem eintragen':'Eintragen'}
      </button>
    </div>
  </div></FormWindow>
}
export function FinanceProposal({run, change, index, mutate}:{run:Run,change:FinanceChange,index:number,mutate:(path:string,payload:object)=>Promise<unknown>}) {
  const [editing,setEditing]=useState(false)
  const {draft,entry}=change
  return <section className="task">
    <strong>{financeKinds[draft.kind]} {entry?'ändern':'eintragen'} · {draft.title}</strong>
    <p>{entry?money(entry.cents)+' → ':''}{money(draft.cents)} · {draft.date?chatWhen(draft.date):change.month.split('-').reverse().join('.')}{draft.kind==='expense'?'':draft.cycle==='yearly'?' · jährlich':' · monatlich'}</p>
    {draft.category?<small>{draft.category}</small>:null}
    {run.state==='review' && (editing?<FinanceForm draft={draft} label="Entwurf aktualisieren" cancel={()=>setEditing(false)} save={async value=>{
      if(!await mutate('/finance/chat-draft',{run:run.id,draft:value,index,confirm:true})) throw Error('Der Entwurf konnte nicht geändert werden.')
      setEditing(false)
    }}/>:<button type="button" className="quiet" onClick={()=>setEditing(true)}>Entwurf bearbeiten</button>)}
  </section>
}
export function RunDetail({ run, cardActions, mutate, busy, onReply, actionError, modelName, googleWrite, auditDetails, onQuickReply, onOtherReply, onRecipeRefine, onFollowUp, compact = false, grouped = false }: {
  auditDetails: boolean, cardActions?:ChatCardActions, compact?:boolean, grouped?:boolean, onFollowUp?: (text: string) => void, onQuickReply?: (text: string, send?: boolean) => void, onOtherReply?: () => void, onRecipeRefine?:(ingredient:string)=>void,
  googleWrite: boolean,
  modelName: string,
  run: Run, onReply?: () => void, mutate: (path: string, payload: object) => Promise<unknown>, busy: boolean, actionError?: string
}) {
  const recipe=run.groceryChange?.ingredients?.length&&run.groceryChange.steps.length?run.groceryChange:undefined
  const recipeControls=recipe&&(run.state==='review'||run.state==='accepted'||Boolean(recipe.recipeDecision))
  const approval = run.approvals.find(item => item.state === 'pending')
  const context = run.context ?? []
  const titles = new Map(context.map(task => [task.id, task.title]))
  const actionable = Boolean(run.local?.yes || run.projectChange || run.seriesChange || run.groceryChange?.write || run.financeChange || run.result?.tasks.length || run.result?.actions?.length)
  const slotTitles = new Map(context.flatMap(task => task.schedule.map(item => [item.id, task.title] as const)))
  const actionTitle = (target: string) => titles.get(target) ?? slotTitles.get(target) ?? 'Aufgabe'
  const decide = (decision: 'approve' | 'deny', googleSync = false) => {
    if (approval) void mutate(`/runs/${run.id}/decision`, { approval: approval.id, decision, googleSync })
  }
  return <article className="run-detail">
    {!grouped && <div className="note chat-message-user">{run.input}</div>}
    {run.sourceName ? <p><small>Textquelle · {run.sourceName}</small></p> : null}
    {(run.followups ?? []).map(message => <div key={message.turn}>
      {message.previousResult && !auditDetails ? <div className="chat-message-assistant">
        {message.previousResult.summary ? <p>{message.previousResult.summary}</p> : null}
        {message.previousLocal?.title?<p>{message.previousLocal.title}{message.previousLocal.lines?.length?': '+message.previousLocal.lines.slice(0,4).join(' · '):''}</p>:null}
        {message.previousResult.questions.map((question,index) => <p key={index}>{question}</p>)}
        {message.previousResult.tasks.map((task,index) => <p key={index}>{task.title}{task.date ? ' · ' + formatDate(task.date) : ''}</p>)}
      </div> : null}
      {message.previousResult && auditDetails ? <details className="history-note"><summary>Vorherige Antwort</summary>
        {message.previousResult.correctedInput ? <p>Sprachlich korrigiert: {message.previousResult.correctedInput}</p> : null}
        {message.previousResult.summary ? <p>{message.previousResult.summary}</p> : null}
        {message.previousResult.questions.map((question, i) => <p key={i}>{question}</p>)}
        {message.previousResult.tasks.map((task, i) => <p key={i}>{task.title}{task.date ? ' · ' + formatDate(task.date) : ''}</p>)}
        {message.previousResult.actions?.map((action, i) => <p key={i}>{proposalNames[action.kind]} · {action.value}</p>)}
        {!message.sharesPrevious ? <small>Diese frühere Antwort bleibt lokal.</small> : null}
      </details> : null}
      <div className="note chat-message-user">{message.input}</div>
    </div>)}
    <div className="run-meta">{run.state === 'accepted' && !actionable ? null : run.state==='review'&&compact ? <span className="status review"><span className="dot"/>{run.result?.questions.length?'Braucht deine Antwort':'Wartet auf dein OK'}</span> : <Status state={run.state} />}{run.result?.skill && !grouped ? <span className="chat-skill">{run.result.skill==='grocery'&&run.groceryChange?.steps.length?'Kochassistent':chatSkills[run.result.skill]}</span> : null}
      {auditDetails ? <small>LifePilot {run.version} · {run.origin === 'cli' ? 'CLI' : 'Oberfläche'}</small> : null}</div>
    {run.error ? <p className="error-text">{run.error}</p> : null}
    {run.result ? <div className="result">
      {run.result.correctedInput && !compact ? <div className="task"><strong>Sprachlich korrigiert</strong><p>{run.result.correctedInput}</p></div> : null}
      {run.result.summary ? <p className="note">{run.result.summary}</p> : null}
      {run.local?<LocalCard key={run.id+':'+run.turn} local={run.local} settled={run.state!=='review'&&Boolean(run.local.yes)} actions={cardActions} disabled={busy}/>:null}
      {onFollowUp&&!run.local&&run.result.summary&&!run.result.questions.length&&!actionable&&run.state!=='failed'?(()=>{
        const more=followUpSuggestions(run.input)
        return more.length?<div className="actions chat-quick-replies" role="group" aria-label="Weiterfragen">{more.map(text=><button type="button" disabled={busy} key={text} onClick={()=>onFollowUp(text)}>{text}</button>)}</div>:null
      })():null}
      {run.projectChange?<ProjectProposal change={run.projectChange}/>:null}
      {run.seriesChange?<SeriesProposal change={run.seriesChange}/>:null}
      {run.groceryChange?.options?<ChatRecipeOptions answer={run.groceryChange} api={api} disabled={busy} refine={onRecipeRefine}
        decide={(choice,option)=>mutate('/grocery/recipes/decision',{...choice,option,run:run.id,turn:run.turn,confirm:true})}/>:
        recipeControls&&recipe ? <ChatRecipe answer={recipe} api={api} disabled={busy}
        decide={choice=>mutate('/grocery/recipes/decision',{...choice,run:run.id,turn:run.turn,confirm:true})}/>:
        run.groceryChange?<GroceryAnswerCard answer={run.groceryChange} ask={onFollowUp??(onQuickReply?text=>onQuickReply(text,true):undefined)} disabled={busy}/>:null}
      {(run.financeChanges??(run.financeChange?[run.financeChange]:[])).map((change,index)=>
        <FinanceProposal key={run.id+':'+run.turn+':'+index} run={run} change={change} index={index} mutate={mutate}/>)}
      {run.result.advice?.length ? <div className="task"><strong>Empfohlene Reihenfolge</strong><ol>
        {run.result.advice.map((item, index) => <li key={index}><b>{titles.get(item.target)}</b> · {item.reason}</li>)}
      </ol></div> : null}
      {run.result.tasks.map((task, index) => <div className="task" key={index}>
        <strong>{task.title}</strong>
        {task.date && !(compact && task.blocks?.length) ? <time dateTime={task.date}>{compact?chatWhen(task.date):formatDate(task.date)}</time> : null}{task.priority&&task.priority!=='normal'?<small>Priorität · {priorityText(task.priority)}</small>:null}
        {compact ? task.blocks?.map((block,i)=><time key={i} dateTime={block.start}>{block.minutes===null?'Erinnerung · ':task.kind==='task'?'Zeitblock · ':''}{chatWhen(block.start,block.minutes,block.weeks)}</time>) : <p>{task.doneWhen}</p>}{task.steps?.length ? <ul>{task.steps.map((step, i) => <li key={i}>{step}</li>)}</ul> : null}
        {task.blocks?.length && !compact ? <ul>{task.blocks.map((block, i) => <li key={i}>
          {block.minutes === null ? 'Erinnerung' : 'Zeitblock'} · {block.start.replace('T', ' ')} Uhr
          {block.minutes !== null ? ` · ${block.minutes} Min.` : ''}{block.weeks > 1 ? ` · jede Woche, ${block.weeks} Termine` : ''}
        </li>)}</ul> : null}<WayNote way={run.ways?.find(way=>way.of==='task'&&way.index===index)}/>{auditDetails ? <small>Beleg „{task.evidence}“</small> : null}
      </div>)}
      {run.result.actions?.map((action, index) => <div className="task" key={'a-' + index}>
        <strong>{proposalNames[action.kind]}{action.target ? ' · ' + (action.kind === 'correct_memory' ? run.memory.find(item => item.id === action.target)?.content ?? action.target : actionTitle(action.target)) : ''}</strong>
        <p>{action.kind === 'priority' ? priorityNames[action.value as keyof typeof priorityNames] :
          action.kind === 'complete' ? 'Erledigt' : /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/u.test(action.value) ? chatWhen(action.value,action.duration) : action.value}{action.duration && !/^\d{4}-/u.test(action.value) ? ' · ' + action.duration + ' Min.' : ''}</p>
        <WayNote way={run.ways?.find(way=>way.of==='action'&&way.index===index)}/>
        {!compact && action.tags?.length ? <small>Suchwörter · {action.tags.join(' · ')}</small> : null}
        {!compact ? <small>{action.reason}</small> : null}
      </div>)}
      {run.result.questions.length ? <div className="task">
        {run.result.questions.map((question, index) => <p key={index}>{question}</p>)}
        {onQuickReply ? <ChatQuickReply key={run.id+':'+run.turn} questions={run.result.questions} choices={run.result.choices} onAnswer={onQuickReply} onOther={onOtherReply} busy={busy} /> : null}
      </div> : null}
      {!actionable && !run.result.parts && !run.result.skillData && !run.result.questions.length && !run.result.summary && !run.local && !run.result.correctedInput && !run.result.advice?.length ? <p>Aus dieser Notiz ergaben sich keine Aufgaben.</p> : null}
    </div> : null}
    {auditDetails ? <details><summary>Kontext und Herkunft</summary>
      <p className="identifier">{run.id}</p>
      {run.memory.length ? run.memory.map(item => <p key={item.id}>{item.content}<small className="identifier">{item.source} · {item.id}</small></p>) : <p>Keine passende Erinnerung gefunden.</p>}
      {run.reference_day ? <small>Bezugstag {formatDate(run.reference_day)} · Europe/Berlin</small> : null}
      {context.length ? <ul>{context.map(task => <li key={task.id}>
        {task.title} · {task.detail}{task.due_date ? ' · ' + formatDate(task.due_date) : ''} · {priorityNames[task.priority]}
        {task.schedule.length ? <ul>{task.schedule.map(item => <li key={item.kind + item.at}>
          {item.kind === 'slot' ? 'Zeitblock' : 'Erinnerung'} · {displayTime(item.at)}{item.ends_at ? ' bis ' + displayTime(item.ends_at) : ''}
        </li>)}</ul> : null}
      </li>)}</ul> : null}
    </details> : null}
    {approval?.action === 'model' ? <AnalysisApproval modelName={modelName} key={approval.id} runId={run.id} approval={approval} busy={busy} decide={decide} /> :
      approval && !recipeControls && (!compact || actionable) ? <div className="approval">
      <strong>{actionable ? compact ? run.local?.title&&!run.result?.tasks.length ? 'Passt das so?' : 'Soll ich das übernehmen?' : 'Lokale Änderungen freigeben' : 'Ergebnis zur Kenntnis nehmen'}</strong>
      {!compact ? <p>{actionable ? 'Bestätige genau die angezeigten lokalen Änderungen.' : 'Die Antwort enthält keine lokalen Änderungen.'}</p> : null}
      {!compact && approval.action === 'adopt' && run.result && Boolean(run.result.tasks.length || run.result.actions?.some(action => !['complete', 'remember', 'correct_memory'].includes(action.kind))) ? <ProposalEditor key={approval.id} result={run.result}
        save={candidate => mutate('/runs/' + run.id + '/revise', { result: candidate, confirm: true })} /> : null}
      <div className="actions"><button disabled={busy} className="primary" onClick={() => decide('approve')}>{run.local?.yes?run.local.yes:run.projectChange?'Ja, übernehmen':run.seriesChange?.operation==='delete'?'Serie löschen':run.seriesChange?'Serie eintragen':run.groceryChange?.write==='shop' ? run.groceryChange.steps.length ? 'Fehlende Zutaten ('+run.groceryChange.rows.length+') auf Einkaufsliste setzen' : 'Auf Einkaufsliste setzen' :
        run.groceryChange?.write==='remove_stock' ? 'Vorrat leeren' : run.groceryChange?.write==='remove' ? 'Artikel entfernen' : (run.financeChanges?.length??0)>1 ? run.financeChanges!.length+' Einträge übernehmen' : actionable ? 'Übernehmen' : 'Gelesen'}</button>
        {googleWrite && run.result?.skill === 'appointment' && run.result.tasks.length === 1 ?
          <button disabled={busy} title="In LifePilot und Google Kalender speichern" aria-label="Mit Google: in LifePilot und Google Kalender speichern" onClick={() => decide('approve', true)}>Mit Google</button> : null}
        <button disabled={busy} onClick={() => decide('deny')}>Nein</button></div>
    </div> : null}
    {run.googleSync === 'saved' ? <details className="approval"><summary>Google-Termin bearbeiten</summary>
      <form onSubmit={event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        void mutate('/google/appointment-change', { run:run.id, operation:'update', confirm:true,
          title:fields.get('title'), start:fields.get('start'), minutes:Number(fields.get('minutes')) })
      }}>
        <label>Titel<input name="title" defaultValue={run.result?.tasks[0]?.title} maxLength={120} required /></label>
        <label>Neuer Beginn (Berlin)<input name="start" type="datetime-local" required /></label>
        <label>Dauer in Minuten<input name="minutes" type="number" defaultValue={run.result?.tasks[0]?.blocks?.[0]?.minutes ?? 30} min={5} max={480} required /></label>
        <button disabled={busy || !googleWrite}>Termin in LifePilot und Google ändern</button>
      </form>
      <button type="button" className="danger" disabled={busy || !googleWrite} onClick={async () => {
        if (await ask({title:'Termin löschen?',text:'Er verschwindet aus LifePilot und Google Kalender.',action:'Löschen',danger:true})) {
          void mutate('/google/appointment-change',{run:run.id,operation:'remove',confirm:true})
        }
      }}>Termin löschen</button>
    </details> : null}
    {run.googleSync === 'removed' ? <p role="status">Der Termin wurde aus LifePilot und Google entfernt.</p> : null}
    {run.googleSync === 'pending' ? <div className="approval"><p>In LifePilot gespeichert. Die Google-Bestätigung steht aus.</p>
      <button disabled={busy || !googleWrite} onClick={() => void mutate('/google/sync-appointment', { run: run.id, confirm: true })}>Google-Speicherung prüfen</button>
    </div> : null}
    {actionError ? <p role="alert" className="error-text">{actionError}</p> : null}
    {onReply && !recipe && (run.result?.questions.length||run.state==='failed') ? <button disabled={busy} className="primary" onClick={onReply}>
      {run.result?.questions.length ? 'Rückfrage beantworten' : 'Erneut versuchen'}
    </button> : null}
    {openStates.has(run.state) && !recipeControls && !(compact&&run.state==='review'&&approval) ? <button disabled={busy} className="quiet" onClick={() => void mutate(`/runs/${run.id}/cancel`, {})}>{compact&&run.state==='review'?'Verwerfen':'Abbrechen'}</button> : null}
  </article>
}
