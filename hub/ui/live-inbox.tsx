import { iconPaths } from './icon.tsx'
import { BulkApproval,approveEach } from './bulk-approval.tsx'
import type { CalendarConfirmation } from '../runtime/calendar-conflicts.ts'
import { useEffect,useState } from 'react'
import { displayTime } from './workspace.tsx'
import type { InboxRefresh,InboxPlan } from '../runtime/refresh-inbox.ts'
import type { InboxProposal } from '../runtime/inbox.ts'
import { inboxLabelNames } from '../../agents/lifepilot/tools/classify-mail.ts'
import { clockFormat,formatDate } from './common.tsx'
import { api } from './server-api.ts'
import { CalendarConflictDialog } from './run-detail.tsx'

/** Einkäufe, Versand und Retouren bilden in der Anzeige eine Kategorie. */
export type ShownLabel = Exclude<keyof typeof inboxLabelNames, 'shipping' | 'returns'>
export const shownLabel = (label: keyof typeof inboxLabelNames): ShownLabel => label === 'shipping' || label === 'returns' ? 'orders' : label
export const shownLabelName = (label: keyof typeof inboxLabelNames) => shownLabel(label) === 'orders' ? 'Einkäufe' : inboxLabelNames[label]
export const shownLabels = (Object.keys(inboxLabelNames) as (keyof typeof inboxLabelNames)[]).filter((label): label is ShownLabel => label !== 'shipping' && label !== 'returns')
export const mailLabelIcons = {
  newsletter:'envelope', careers:'briefcase', finance:'wallet', travel:'plane', learning:'wand', orders:'basket', shipping:'parcel',
  returns:'parcel', accounts:'settings', personal:'chat', leisure:'calendar', housing:'home', university:'listtodo', work:'briefcase', review:'search',
} as const satisfies Record<keyof typeof inboxLabelNames, keyof typeof iconPaths>
export const inboxTopics = { returns: 'Retoure', deadlines: 'Frist', orders: 'Bestellung', appointments: 'Termin' }
export const shipmentLabels = { order: 'Bestellung', 'return-open': 'Retoure offen', 'return-in-transit': 'Retoure unterwegs',
  'return-closed': 'Retoure eingegangen oder erledigt', 'return-unknown': 'Retourenstatus unklar' }
export const inboxPollMs = 120_000
export const mailDate = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })
export function lectureTime(target: NonNullable<InboxProposal['lecture']>) {
  const start = target.google?.start ?? target.local?.start, end = target.google?.end ?? target.local?.end
  return start?.includes('T') && end ? ' · ' + clockFormat.format(new Date(start)) + '–' + clockFormat.format(new Date(end)) : ''
}
export function LiveInbox({ onDecision, batch, lecturesOnly=false, mailRefresh, onLectures, sourceId, silent=false }: {
  onDecision: () => void, batch?: InboxRefresh, lecturesOnly?:boolean, silent?:boolean, mailRefresh?:string, onLectures?:(rows:InboxProposal[])=>void,sourceId?:string,
}) {
  const [proposals, setProposals] = useState<InboxProposal[]>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted,setSubmitted]=useState(false)
  const [overlap,setOverlap]=useState<{payload:object,confirmation:CalendarConfirmation}>()
  useEffect(() => {
    let active = true
    void api<InboxProposal[]>('/inbox').then(items => { if (active) setProposals(items) },
      cause => { if (active) setError(cause.message) })
    return () => { active = false }
  }, [batch,mailRefresh])

  async function act(action: () => Promise<void>) {
    setBusy(true); setError('')
    try {
      await action()
      setProposals(await api('/inbox'))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Der Mail-Durchlauf ist fehlgeschlagen.')
    } finally { setBusy(false) }
  }

  /** Erst prüfen: Überschneidet sich der Termin, nennt der Dialog den anderen Termin; erst die zweite Bestätigung trägt ein. */
  async function accept(payload:object){
    await act(async()=>{
      const result=await api<{calendarConfirmation?:CalendarConfirmation}>('/inbox/decision',{...payload,decision:'accept',confirm:true},40_000)
      if(result.calendarConfirmation){setOverlap({payload,confirmation:result.calendarConfirmation});return}
      setOverlap(undefined)
      onDecision()
    })
  }

  useEffect(()=>{if(proposals)onLectures?.(proposals.filter(item=>item.state==='pending'&&item.lectureCancellation))},[proposals,onLectures])

  const pending = proposals?.filter(item => item.id===sourceId||item.state === 'pending' && item.category !== 'orders' && item.category !== 'returns' && (!lecturesOnly||Boolean(item.lectureCancellation))) ?? []
  if (silent) return null
  if (!pending.length && !error && !submitted) return null
  const heading=lecturesOnly?'Vorgeschlagene Vorlesungsausfälle':'Terminvorschläge'
  const visible=sourceId?[...pending].sort((a,b)=>Number(b.id===sourceId)-Number(a.id===sourceId)):pending
  const batchItems=visible.filter(item=>item.state==='pending'&&(!item.lectureCancellation||
    item.lectureCancellation.target&&!item.lectureCancellation.reason&&!item.lectureCancellation.approvedTarget))
    .map(item=>({...item,title:item.subject}))
  async function approveAll(items:readonly (typeof batchItems)[number][]){
    setBusy(true);setError('');setSubmitted(true)
    try{
      const result=await approveEach(items,async item=>{
        const saved=await api<{calendarConfirmation?:CalendarConfirmation}>('/inbox/decision',{
          proposal:item.id,decision:'accept',lectureTarget:item.lectureCancellation?.target,confirm:true,
        },40_000)
        if(saved.calendarConfirmation)throw Error('Überschneidung: Bitte diesen Termin einzeln bestätigen.')
      })
      setProposals(await api('/inbox'))
      if(result.approved)onDecision()
      return result
    }finally{setBusy(false)}
  }
  const wrap=!lecturesOnly&&!sourceId
  const Shell=(wrap?'details':'section') as 'section'
  return <Shell data-area={wrap?'slots':undefined} className={wrap?'card settings mail-finance disclosure':'card settings'} aria-label={heading}>
    {wrap ? <summary><strong>Terminvorschläge</strong><span className="count-badge">{pending.length} offen</span></summary> : <h2>{heading}</h2>}

    {error ? <p role="alert">{error}</p> : null}
    {visible.map(item => {
      const cancellation=item.lectureCancellation
      if(cancellation){
        const target=cancellation.target
        const destination=target?.google?.calendar==='primary'?'Google-Hauptkalender':target?.google?'Google-Kalender „LifePilot“':'LifePilot-Kalender'
        return <section className="proposal-card mail-lecture-cancellation" key={item.id}>
          <div className="proposal-head"><strong>Ausfall · {target?.title??item.subject}</strong>
            <small>{[cancellation.date?formatDate(cancellation.date):'',target?.google?.start.includes('T')?clockFormat.format(new Date(target.google.start)):
              target?.local?.start?clockFormat.format(new Date(target.local.start)):cancellation.time,target?destination:''].filter(Boolean).join(' · ')}</small></div>
          {cancellation.reason?<p className="proposal-note">{cancellation.reason}</p>:null}
          <details className="proposal-details"><summary>Details</summary><p>{item.evidence}</p></details>
          <div className="proposal-actions">
            <button type="button" className="primary" disabled={busy||!target||Boolean(cancellation.reason)}
              onClick={()=>void act(async()=>{await api('/inbox/decision',{proposal:item.id,decision:'accept',lectureTarget:target,confirm:true},20000);onDecision()})}>
              {cancellation.approvedTarget?'Erneut entfernen':'Termin entfernen'}
            </button>
            {!cancellation.approvedTarget?<button type="button" disabled={busy} onClick={()=>void act(async()=>{
              await api('/inbox/decision',{proposal:item.id,decision:'deny',confirm:true});onDecision()
            })}>Ablehnen</button>:null}
          </div>
        </section>
      }
      const plan: InboxPlan | undefined = batch?.plans.find(candidate => candidate.id === item.id)
      const when=item.event ? formatDate(item.event.date) : item.due_date ? 'Frist ' + formatDate(item.due_date) : ''
      const slot=plan && item.state === 'pending' ? 'Zeitvorschlag ' + displayTime(plan.at) + '–' + clockFormat.format(new Date(plan.endsAt)) : ''
      return <section className="proposal-card" key={item.id}>
      <div className="proposal-head"><strong>{item.subject}</strong>
        <small>{[inboxTopics[item.category],when,slot].filter(Boolean).join(' · ')}</small></div>
      <details className="proposal-details"><summary>Details</summary>
        <p>{item.evidence.split('\nBeitreten: ')[0]}</p>
        {item.lecture ? <p>Regulär an diesem Tag: {item.lecture.title}{lectureTime(item.lecture)}</p> : null}
        {item.lectureNote ? <p>{item.lectureNote}</p> : null}
        {item.event?.link?.startsWith('https://') ? <p><a href={item.event.link} target="_blank" rel="noopener noreferrer">{item.event.venue ? 'Online beitreten (' + item.event.venue + ')' : 'Online beitreten'}</a></p> : null}
        {!item.event && !item.due_date ? <p>Keine eindeutige Frist im Mailtext.</p> : null}
      </details>
      {item.state === 'pending' ? <>
        {plan ? <button type="button" className="proposal-wide" disabled={busy} onClick={() => void accept({ proposal: item.id, slot: plan.at })}>Aufgabe und Zeitblock bestätigen</button> : null}
        {item.lecture ? <button type="button" className="proposal-wide primary" disabled={busy}
          onClick={() => void accept({ proposal: item.id, replaceLecture: item.lecture })}>Vorlesung durch diesen Termin ersetzen</button> : null}
        <div className="proposal-actions">
          <button type="button" className={item.lecture ? undefined : 'primary'} disabled={busy} onClick={() => void accept({ proposal: item.id })}>
            {item.lecture ? 'Zusätzlich eintragen' : item.event ? 'In Kalender übernehmen' : 'Als Aufgabe bestätigen'}</button>
          <button type="button" disabled={busy} onClick={() => void act(async () => {
            await api('/inbox/decision', { proposal: item.id, decision: 'deny', confirm: true })
            onDecision()
          })}>Ablehnen</button>
        </div></> : <p className="proposal-note">{item.state === 'accepted' ? 'Aufgabe gespeichert' : 'Abgelehnt'}</p>}
    </section>})}
    {overlap?<CalendarConflictDialog confirmation={overlap.confirmation} busy={busy} error={error||undefined}
      onCancel={()=>setOverlap(undefined)} onConfirm={()=>void accept({...overlap.payload,overlapToken:overlap.confirmation.token})}/>:null}
    <BulkApproval items={batchItems} disabled={busy} approve={approveAll} description={lecturesOnly?
      'LifePilot entfernt die zugeordneten Vorlesungstermine aus den angegebenen Kalendern.':
      'LifePilot übernimmt Aufgaben und Termine, ohne vorgeschlagene Zeitblöcke zu buchen. Eindeutig zugeordnete Vorlesungsausfälle entfernen den angezeigten Termin.'}/>
  </Shell>
}
