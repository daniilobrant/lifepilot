import type { ProjectDeadline } from '../runtime/project-types.ts'
import type { BatchResult } from './bulk-approval.tsx'
import type { Dispatch, SetStateAction, JSX } from 'react'
import { BulkApproval } from './bulk-approval.tsx'
import { type Part } from './chat-card.tsx'
import type { BoardItem } from '../runtime/tasks-board-types.ts'
import { ProjectDeadlineRow } from './projects.tsx'
import { ReplyWaiting } from './reply-waiting.tsx'
import { type Project,type ProjectPlan,type ProjectsOverview } from '../runtime/project-types.ts'
import type { CalendarConfirmation } from '../runtime/calendar-conflicts.ts'
import { DepartureNote,WeekCard,NowCard } from './day-plan.tsx'
import { WeatherCard } from './weather.tsx'
import { MailFinance } from './mail-finance.tsx'
import { OrderApprovals } from './clothing-orders.tsx'
import { RemindersWeek } from './reminders.tsx'
import { ApplicationApprovals } from './applications.tsx'
import type { TaskRow } from '../runtime/workspace.ts'
import type { InboxRefresh } from '../runtime/refresh-inbox.ts'
import type { InboxProposal } from '../runtime/inbox.ts'
import { api } from './server-api.ts'
import { type Page } from './pages.ts'
import { type InboxFeed,type Run,type Snapshot } from './app-types.ts'
import { OkDone, Section } from './common.tsx'
import { LiveInbox } from './live-inbox.tsx'
import { RunDetail } from './run-detail.tsx'
import { CalendarOverview } from './calendar-view.tsx'

type Props = {
  approvePilotProposals: (items: readonly { id: string; title: string; approval: string; }[]) => Promise<BatchResult>
  briefing: { now: Date; remaining: boolean; tomorrowItems: string[]; }
  briefingVersion: number
  busy: boolean
  calendarUpdateKey: string
  financeMailUpdated: () => void
  homeTaskFields: (task: TaskRow) => JSX.Element
  inboxBatch: InboxRefresh | undefined
  inboxFeed: InboxFeed | undefined
  inboxFeedContents: (compact: boolean) => JSX.Element
  lectureNotices: InboxProposal[]
  mutate: <T>(path: string, payload: object) => Promise<(T & { calendarConfirmation?: CalendarConfirmation; }) | undefined>
  navigate: (name: Page) => void
  offline: string
  openPlanning: () => void
  openTask: (id: string, schedule?: boolean) => void
  orderRefreshKey: number
  partOf: (run: Run) => Pick<Part, "title" | "detail" | "state">
  pendingAdoptions: { id: string; title: string; approval: string; }[]
  projects: ProjectsOverview | undefined
  refresh: () => Promise<void>
  reminderKey: number
  saveProject: (plan: Partial<ProjectPlan> & Pick<ProjectPlan, "projectIntent">, project?: Project, step?: string) => Promise<boolean>
  setBoardSource: Dispatch<SetStateAction<BoardItem | undefined>>
  setLectureNotices: Dispatch<SetStateAction<InboxProposal[]>>
  setLectureRefresh: Dispatch<SetStateAction<number>>
  setReminderEdit: Dispatch<SetStateAction<string | undefined>>
  setTravelSelection: Dispatch<SetStateAction<string | undefined>>
  showProject: (id: string, step?: string) => void
  snapshot: Snapshot
  today: string
  visibleDeadlines: ({ task: TaskRow; project: null; priority: "low" | "high" | "medium"; date: string; completed: boolean; } | { task: null; project: ProjectDeadline; priority: "low" | "high" | "medium"; date: string; completed: boolean; })[]
  waiting: Run[]
}
/** Startseite: Als Nächstes, Heute, Aufgaben, Mails. */
export function StartPage({ approvePilotProposals, briefing, briefingVersion, busy, calendarUpdateKey, financeMailUpdated, homeTaskFields, inboxBatch, inboxFeed, inboxFeedContents, lectureNotices, mutate, navigate, offline, openPlanning, openTask, orderRefreshKey, partOf, pendingAdoptions, projects, refresh, reminderKey, saveProject, setBoardSource, setLectureNotices, setLectureRefresh, setReminderEdit, setTravelSelection, showProject, snapshot, today, visibleDeadlines, waiting }: Props) {
  return <>
            <div className="start-top"><NowCard api={api} refreshKey={briefingVersion+':'+calendarUpdateKey+':'+reminderKey} onCalendar={()=>navigate('Kalender')}>
              <DepartureNote api={api} refreshKey={String(briefingVersion)} onSettings={openPlanning}/></NowCard>
            <WeatherCard api={api}/></div>
            <div className="start-grid briefing-grid"><div className="start-column">
              <CalendarOverview key="start-week" mode="week" today={today} openTask={openTask} onReminder={setReminderEdit} openTrip={id=>{setTravelSelection(id);navigate('Urlaubsplaner')}} updateKey={calendarUpdateKey+':'+reminderKey}
                briefing={briefing} lectureNotices={lectureNotices} onCalendar={()=>navigate('Kalender')}/>
              <Section title="Erinnerungen" icon="bell" className="reminders-section">
                <RemindersWeek api={api} today={today} refresh={calendarUpdateKey+':'+reminderKey} open={id=>id?setReminderEdit(id):navigate('Kalender')}/>
              </Section>
              </div><div className="start-column">
              <Section title="Aufgaben mit Frist" icon="listtodo">
                {visibleDeadlines.length?<ul className="deadline-list">{visibleDeadlines.slice(0,6).map(({task,project})=>project?
                  <ProjectDeadlineRow key={'project:'+project.id} item={project} open={showProject} busy={busy||!!offline||projects?.projects.find(entry=>entry.id===project.projectId)?.status==='archived'}
                    toggle={async value=>{
                      const owner=projects?.projects.find(entry=>entry.id===project.projectId)
                      if(owner?.status!=='active')return false
                      return project.id===owner.id?saveProject({projectIntent:'update',deadlineCompleted:value},owner):
                        saveProject({projectIntent:'update_step',completed:value},owner,project.id)
                    }}/>:task?<li key={'task:'+task.id} className={task.status==='done'?'done':''}>
                      {homeTaskFields(task)}
                    </li>:null)}</ul>:<p className="empty">Keine Fristen in den nächsten sieben Tagen.</p>}
                <button type="button" className="quiet section-more" onClick={()=>navigate('Aufgaben')}>{visibleDeadlines.length>6?'Alle '+visibleDeadlines.length+' ansehen':'Alle Aufgaben'} →</button>
              </Section>
              <Section title="Wartet auf dein OK" icon="check" className="ok-section">
                {waiting.filter(run=>run.approvals.some(item=>item.action==='adopt'&&item.state==='pending')&&
                  (run.state==='review')).map(run=><details key={'run:'+run.id} className="briefing-approval" data-area="pilot">
                    <summary><span>{partOf(run).title}{partOf(run).detail?<small>{partOf(run).detail}</small>:null}</span></summary>
                    <RunDetail compact auditDetails={false} run={run} googleWrite={!!snapshot.googleAppointmentWrite}
                      modelName={snapshot.modelName??'Claude'} busy={busy||!!offline} mutate={mutate}/>
                  </details>)}

                <ReplyWaiting refreshKey={inboxFeed?.loadedAt+':'+briefingVersion}/>
                <MailFinance api={api} refreshKey={inboxFeed?.loadedAt+':'+briefingVersion} onUpdate={financeMailUpdated}/>
                <OrderApprovals api={api} refreshKey={inboxFeed?.loadedAt+':'+briefingVersion+':'+orderRefreshKey}
                  onOpen={id=>{navigate('Bestellungstracker');setBoardSource({source_type:'order',source_id:id} as never)}} onUpdate={()=>void refresh()}/>
                <ApplicationApprovals api={api} refreshKey={inboxFeed?.loadedAt+':'+briefingVersion+':'+orderRefreshKey} onOpen={()=>navigate('Bewerbungen')} onUpdate={()=>void refresh()}/>
                <LiveInbox onLectures={setLectureNotices} batch={inboxBatch} mailRefresh={inboxFeed?.loadedAt+':'+briefingVersion} onDecision={()=>{setLectureRefresh(value=>value+1);void refresh()}}/>
                <BulkApproval items={pendingAdoptions} disabled={busy||!!offline} approve={approvePilotProposals}
                  description="LifePilot übernimmt die angezeigten Pilot-Vorschläge. Kalenderänderungen werden lokal ausgeführt."/>
                <OkDone/>
              </Section>
            </div></div>
            <WeekCard api={api} refreshKey={String(briefingVersion)}/>
            {inboxFeed?.messages.some(item=>item.important) ? <section className="card settings start-inbox">
              <div className="editor-title"><h2>Wichtige Nachrichten</h2><button className="quiet" onClick={() => navigate('Posteingang')}>Posteingang öffnen →</button></div>
              {inboxFeedContents(true)}
            </section> : null}
          </>
}
