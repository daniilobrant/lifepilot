import { ChatPanel } from './chat-panel.tsx'
import { StartPage } from './start-page.tsx'
import { SettingsPage } from './settings-page.tsx'
import { InboxFeedList } from './inbox-feed.tsx'
import { reach } from './reach.ts'
import { Icon } from './icon.tsx'
import { QuickSearch } from './quick-search.tsx'
import { quickTargets } from './quick-targets.ts'
import type { QuickItem } from '../runtime/quick-index-types.ts'
import { ask,FormWindow,SafeArea } from './dialog.tsx'
import { approveEach } from './bulk-approval.tsx'
import { partLine,type ChatCardActions,type Part } from './chat-card.tsx'
import { answerTitle,type LocalOpen } from '../runtime/chat-local-types.ts'
import { confirmImageTransfer } from './image-consent.ts'
import { TasksBoard } from './tasks-board.tsx'
import type { BoardItem,BoardSourcePatch } from '../runtime/tasks-board-types.ts'
import { ProjectsPanel } from './projects.tsx'
import { priorityRank,type ProjectArea,type Project,type ProjectPlan,type ProjectSuggestion,type ProjectsOverview,type ProjectWork } from '../runtime/project-types.ts'
import type { CalendarConfirmation } from '../runtime/calendar-conflicts.ts'
import { briefingClock,visibleOnStart } from './home-briefing.ts'
import { TickBox,UndoToast } from './undo.tsx'
import { DepartureNote } from './day-plan.tsx'
import { dueText } from './presentation.tsx'
import { MAX_CHAT_INPUT } from '../runtime/model-payload.ts'
import { MailFinance } from './mail-finance.tsx'
import { OrderTracker } from './clothing-orders.tsx'
import { GroceryPanel,scanGroceryFile } from './grocery.tsx'
import { DepotPage } from './depot.tsx'
import { FinancePanel,FinanceTabs } from './finance.tsx'
import { loadNews,NewsPage } from './news.tsx'
import { UniCalculator } from './uni-rechner.tsx'
import { money } from '../runtime/finance-types.ts'
import type { TripChangeResult,TripChatPlan } from '../runtime/trip-types.ts'
import { TravelPlanner } from './travel.tsx'
import { resolveOutfitAnchor,type OutfitChatPlan,type OutfitChoice,type WardrobeItem } from '../runtime/outfit-types.ts'
import { keepSafariLayout } from './safari-layout.ts'
import { useEffect,useEffectEvent,useRef,useState,type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ReminderDialog,RemindersList } from './reminders.tsx'
import { AppointmentForm } from './appointment-form.tsx'
import { OutfitAssistant } from './outfit.tsx'
import { Applications } from './applications.tsx'
import { NewTask,TaskEditor } from './workspace.tsx'
import type { TaskRow } from '../runtime/workspace.ts'
import type { AttentionMail,InboxRefresh } from '../runtime/refresh-inbox.ts'
import type { InboxProposal } from '../runtime/inbox.ts'
import type { FreePlan } from '../runtime/availability.ts'
import { MAX_SOURCE_BYTES,sourceNote,type SourceNote } from '../runtime/source-note.ts'
import { categoryLabels } from '../runtime/categories.ts'
import { dateInBerlin,shiftDay } from '../runtime/values.ts'
import type { Result } from '../../agents/lifepilot/tools/validate.ts'
import { api } from './server-api.ts'
import { areaWords,navigation,type Page } from './pages.ts'
import { inFlight,type InboxFeed,type Run,type Snapshot } from './app-types.ts'
import { Loading,Section,formatDate } from './common.tsx'
import { LiveInbox,inboxPollMs,shownLabel,shownLabels,type ShownLabel } from './live-inbox.tsx'
import { applyTheme,resolveTheme,storedChoice } from './appearance.tsx'
import { CalendarConflictDialog } from './run-detail.tsx'
import { CalendarOverview,FreeWindowFinder,fullDayFormat } from './calendar-view.tsx'

const inboxCommand = /^(?:aktualisieren|(?:bitte\s+)?prüfe?\s+(?:den\s+)?(?:e[ -]?mail[ -]?verlauf|e[ -]?mails|posteingang)|(?:den\s+)?(?:e[ -]?mail[ -]?verlauf|e[ -]?mails|posteingang)\s+(?:prüfen|aktualisieren))[.!?]*$/iu
const ticket = location.hash.slice(1)
const viewQuery=new URLSearchParams(location.search)
const opensGoogle=viewQuery.get('view')==='google'
const opensProject=viewQuery.get('view')==='projects'
const opensTasks=viewQuery.get('view')==='tasks'
if (ticket) history.replaceState(null, '', location.pathname + location.search)
const connected = ticket ? api('/session', { ticket }).then(() => true).catch(() => false) : Promise.resolve(true)
function App() {
  const [travelRequest,setTravelRequest]=useState<{run:string,plan?:TripChatPlan}>()
  const [travelSelection,setTravelSelection]=useState<string>()
  const [outfitRequest, setOutfitRequest] = useState<{ run: string, plan?:OutfitChatPlan, fragranceNames?:string[], required?:string[], choice?:OutfitChoice, error?:string }>()
  const [projects,setProjects]=useState<ProjectsOverview>()
  const [projectsError,setProjectsError]=useState('')
  const [financeMailRevision,setFinanceMailRevision]=useState(0)
  function financeMailUpdated(){
    setFinanceMailRevision(value=>value+1)
    void refresh()
  }
  const [projectRefresh,setProjectRefresh]=useState(0)
  const [taskProject,setTaskProject]=useState<string>()
  const [briefingVersion,setBriefingVersion]=useState(0)
  const [briefingName,setBriefingName]=useState('')
  const [projectSelection,setProjectSelection]=useState<{id:string,step?:string,area:ProjectArea,token?:number}|undefined>(()=>{
    const id=viewQuery.get('project')
    return opensProject&&id?{id,area:'uni'}:undefined
  })
  const [boardSource,setBoardSource]=useState<BoardItem>()
  const [projectWork,setProjectWork]=useState<ProjectWork>()
  const [page, setPage] = useState<Page>(opensGoogle?'Einstellungen':opensProject?'Projekte':opensTasks?'Aufgaben':'Start')
  const [financeTab, setFinanceTab] = useState<'Finanzen'|'Depot'>('Finanzen')
  useEffect(()=>{
    if(page!=='Start')return
    let current=true
    void connected.then(()=>api<{fields:{name:string}}>('/profile')).then(profile=>{
      if(current)setBriefingName(profile.fields.name.trim().split(/\s+/u)[0])
    },()=>{})
    return ()=>{current=false}
  },[page,briefingVersion])
  const [reminderEdit, setReminderEdit] = useState<string>()
  const [appointmentDay, setAppointmentDay] = useState<string>()
  const [reminderKey, setReminderKey] = useState(0)
  const [settingsSection, setSettingsSection] = useState<'Skills' | 'Allgemein' | 'Profil' | 'Planung' | 'iPhone' | 'Verbindungen'>(opensGoogle ? 'Verbindungen' : 'Profil')
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [newConversation, setNewConversation] = useState(()=>!viewQuery.get('run')&&sessionStorage.getItem('lifepilot-chat')==='closed')
  const [replyTo, setReplyTo] = useState<{ id: string, turn: number } | null>(null)
  const composer = useRef<HTMLTextAreaElement>(null)
  const autoReadSelection=useRef<string|null>(null)
  const [selected, setSelected] = useState<string | null>(()=>{
    const requested=viewQuery.get('run')
    if(requested&&/^[a-f0-9-]{36}$/iu.test(requested))return requested
    const saved=sessionStorage.getItem('lifepilot-chat')
    return saved==='closed'?null:saved
  })
  const [taskScheduleFocus,setTaskScheduleFocus]=useState(false)
  const [taskId, setTaskId] = useState<string | null>(null)
  const [synthetic, setSynthetic] = useState(false)
  const [input, setInput] = useState('')
  const [doc, setDoc] = useState<SourceNote>()
  const attachmentInput = useRef<HTMLInputElement>(null)
  const groceryImageInput = useRef<HTMLInputElement>(null)
  const [dictationStop, setDictationStop] = useState(0)
  const [docError, setDocError] = useState('')
  const [readingFile, setReadingFile] = useState(false)
  const fileRevision = useRef(0)
  const [error, setError] = useState<{ path: string, message: string }>()
  const [offline, setOffline] = useState('')
  const [sessionExpired, setSessionExpired] = useState(false)
  const [calendarApproval,setCalendarApproval]=useState<{path:string,payload:object,confirmation:CalendarConfirmation}>()
  const [busy, setBusy] = useState(false)
  const [improvement, setImprovement] = useState('')
  const [inboxBatch, setInboxBatch] = useState<InboxRefresh>()
  const [lectureNotices,setLectureNotices]=useState<InboxProposal[]>([])
  const [lectureRefresh,setLectureRefresh]=useState(0)
  const [inboxFeed, setInboxFeed] = useState<InboxFeed>()
  // Mails, die einmal aufgeklappt wurden, verlieren die grüne Markierung (lokal im Browser gemerkt).
  const [mailFilter, setMailFilter] = useState<string>('')
  const [editingMail, setEditingMail] = useState<string>()
  const [relabelError, setRelabelError] = useState('')
  const [seenMails, setSeenMails] = useState<Set<string>>(() => { try { return new Set<string>(JSON.parse(localStorage.getItem('lifepilot-seen-mails') ?? '[]')) } catch { return new Set<string>() } })
  const markSeen = (id: string) => setSeenMails(current => {
    if (current.has(id)) return current
    const next = new Set(current).add(id)
    try { localStorage.setItem('lifepilot-seen-mails', JSON.stringify([...next].slice(-400))) } catch { /* Ohne Speicher bleibt die Markierung bis zum Neuladen aus. */ }
    return next
  })
  const [trashingMail, setTrashingMail] = useState(false)
  const [trashFeedback, setTrashFeedback] = useState<{text:string,error?:boolean}>()
  const [inboxFeedError, setInboxFeedError] = useState('')
  const [loadingInboxFeed, setLoadingInboxFeed] = useState(false)
  const inboxFeedRequest = useRef(false)
  const inboxFeedRevision = useRef(0)
  const [refreshError, setRefreshError] = useState('')
  const [refreshingInbox, setRefreshingInbox] = useState(false)
  const [orderRefreshKey,setOrderRefreshKey]=useState(0)
  const [skillOutput, setSkillOutput] = useState<{ run: string, turn: number, deadlines?: TaskRow[],
    planning?: FreePlan & { calendar: boolean }, orders?: {checked:number,changed:number,limited:boolean}, error?: string }>()
  const [tripChange,setTripChange]=useState<{run:string,turn:number,result:TripChangeResult}>()
  const [skillBusy, setSkillBusy] = useState(false)
  const [recipeVersion,setRecipeVersion]=useState(0)
  const [builderStatus, setBuilderStatus] = useState('')
  const revision = useRef(0)
  const pending = useRef<{ input: string, key: string, target: string, doc?: SourceNote } | null>(null)

  function removeDocument() {
    fileRevision.current++
    setDoc(undefined); setDocError(''); setReadingFile(false)
  }

  async function selectDocument(file: File) {
    const selection = ++fileRevision.current
    setReadingFile(true); setDoc(undefined); setDocError(''); setSynthetic(false)
    try {
      let text: string
      if (/\.(txt|md)$/iu.test(file.name)) {
        if (file.size > MAX_SOURCE_BYTES) throw new Error('Textdateien dürfen höchstens 8 KB groß sein.')
        text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      } else {
        if (!/\.(pdf|png|jpe?g)$/iu.test(file.name) || file.size > 5 * 1024 * 1024) {
          throw new Error('Wähle PDF, PNG, JPEG, TXT oder Markdown. Bilder und PDFs dürfen bis 5 MB groß sein.')
        }
        const response = await reach('/api/chat/attachment', {
          method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-LifePilot-Confirm': 'attachment' },
          body: file, signal: AbortSignal.timeout(20000),
        })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error)
        text = result.text
      }
      if (selection === fileRevision.current) {
        setDoc(sourceNote({ name: file.name, text }))
        setReplyTo(null)
        setNewConversation(true)
      }
    } catch (reason) {
      if (selection === fileRevision.current) setDocError(reason instanceof Error ? reason.message : 'Die Datei konnte nicht gelesen werden.')
    } finally { if (selection === fileRevision.current) setReadingFile(false) }
  }

  async function selectGroceryImage(file:File) {
    const selection=++fileRevision.current
    setReadingFile(true);setDoc(undefined);setDocError('');setSynthetic(false)
    try {
      const result=await scanGroceryFile(file,/\b(?:kassenbon|quittung|einkaufsbon)\b/iu.test(input),false,snapshot?.cloudModel === true && await confirmImageTransfer())
      const data=result.text||result.rows.map(item=>[item.name,item.quantity,item.status==='low'?'wird knapp':''].filter(Boolean).join(' · ')).join('\n')
      if(!data)throw Error('Auf dem Bild waren keine Artikel klar erkennbar.')
      if(selection===fileRevision.current) {
        setDoc(sourceNote({name:'Vorrat-'+file.name.slice(-70)+'.txt',text:data}))
        setInput(value=>value.trim()?value:'Prüfe die aus meinem Vorratsfoto erkannten Artikel und schlage die Aktualisierung vor.')
        setReplyTo(null);setNewConversation(true)
      }
    } catch(reason) {
      if(selection===fileRevision.current)setDocError(reason instanceof Error?reason.message:'Vorratsfoto konnte nicht gelesen werden.')
    } finally {if(selection===fileRevision.current)setReadingFile(false)}
  }

  async function refresh() {
    const current = ++revision.current
    try {
      await connected
      const value = await api<Snapshot>('/state')
      if (current === revision.current) { setSnapshot(value); setOffline('');setSessionExpired(false) }
    } catch (cause) {
      if (current === revision.current) {
        setSessionExpired(cause instanceof Error && 'status' in cause && cause.status === 401)
        setOffline(cause instanceof Error ? cause.message : 'Hub nicht erreichbar.')
      }
    }
  }
  useEffect(() => {
    void refresh()
    const id = window.setInterval(() => { if (!document.hidden) void refresh() }, 2000)
    function resume() { if (!document.hidden) void refresh() }
    document.addEventListener('visibilitychange', resume)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', resume); revision.current++ }
  }, [])

  async function mutate<T>(path: string, payload: object) {
    setBusy(true)
    setError(undefined)
    try {
      const calendarAction=path.endsWith('/decision')||path.endsWith('/schedule')
      const result=await api<T & {calendarConfirmation?:CalendarConfirmation}>(path,payload,calendarAction?40_000:undefined)
      if(result?.calendarConfirmation){
        setCalendarApproval({path,payload,confirmation:result.calendarConfirmation})
        return
      }
      if(calendarAction)setCalendarApproval(undefined)
      if(path.startsWith('/grocery/recipes') || path.endsWith('/decision'))setRecipeVersion(value=>value+1)
      await refresh()
      return result
    } catch (cause) {
      setError({ path, message: cause instanceof Error ? cause.message : 'Aktion fehlgeschlagen.' })
    } finally { setBusy(false) }
  }
  function show(id: string) {
    if (replyTo && replyTo.id !== id) { setReplyTo(null); setInput(''); setSynthetic(false) }
    sessionStorage.setItem('lifepilot-chat',id)
    autoReadSelection.current=id
    setSelected(id); setNewConversation(false)
  }
  function chooseReply(run: Run) {
    removeDocument(); setReplyTo({ id: run.id, turn: run.turn }); setInput(''); setSynthetic(false)
    requestAnimationFrame(() => composer.current?.focus())
  }
  function clearDraft() { setDictationStop(value => value + 1); removeDocument(); setReplyTo(null); setInput(''); setSynthetic(false) }
  function resetConversation() {
    autoReadSelection.current=null
    clearDraft()
    setSelected(null);setNewConversation(true)
    sessionStorage.setItem('lifepilot-chat','closed')
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    const text = input.trim()
    if(text.length>MAX_CHAT_INPUT){setError({path:'/runs',message:'Die Nachricht hat mehr als 200.000 Zeichen. Sende sie in mehreren Nachrichten im selben Reise-Chat.'});return}
    const answer=/^(ja|nein)[.!]?$/iu.exec(text)?.[1]?.toLowerCase()
    if (answer && !busy && !skillBusy && focus && !doc) {
      if (currentTripChange && 'offer' in currentTripChange) {
        if (await answerTripChange(focus,currentTripChange.offer.id,answer==='ja')) clearDraft()
        return
      }
      if((focus.groceryChange?.ingredients?.length||focus.groceryChange?.options)&&!focus.groceryChange?.recipeDecision){
        setError({path:'/runs',message:'Wähle Ja oder Nein direkt beim Rezept und bestätige deine Auswahl.'})
        return
      }
      const approval=focus.approvals.find(entry=>entry.action==='adopt' && entry.state==='pending')
      if (approval && (focus.projectChange || focus.seriesChange || focus.groceryChange?.write || focus.financeChange || focus.local?.yes || focus.result?.tasks.length || focus.result?.actions?.length)) {
        if (await mutate(`/runs/${focus.id}/decision`,{approval:approval.id,decision:answer==='ja'?'approve':'deny'})) clearDraft()
        return
      }
    }
    if (snapshot?.chatMode === 'disabled' && !activeReply && !doc && inboxCommand.test(text)) {
      if (!refreshingInbox && !offline) {
        setInput('')
        await runInboxRefresh()
      }
      return
    }
    if (!text || busy || waitingForChat || !canChat || (snapshot?.acceptance && !synthetic && (!snapshot.directTestChat || !!doc)) || readingFile || docError) return
    const target = activeReply ? activeReply.id + ':' + activeReply.turn : recentConversation?.id??'new'
    if (pending.current?.input !== text || pending.current.target !== target || pending.current.doc !== doc) {
      pending.current = { input: text, key: crypto.randomUUID(), target, doc }
    }
    const { input: message, key } = pending.current
    const created = activeReply
      ? await mutate<Run>(`/runs/${activeReply.id}/followup`, { input: message, key, turn: activeReply.turn, synthetic: !!snapshot?.acceptance,sendNow: snapshot?.directTestChat })
      : await mutate<Run>('/runs', { input: message, key, agent: 'lifepilot', synthetic: !!snapshot?.acceptance, sourceNote: doc,sendNow:snapshot?.directTestChat && !doc,previous:recentConversation?.id })
    if (created) { show(created.id); clearDraft(); pending.current = null }
  }

  const canChat = snapshot?.chatMode === 'synthetic' || snapshot?.chatMode === 'private'
  const runs = snapshot?.runs ?? []
  const focus = newConversation ? undefined : runs.find(run => run.id === selected) ?? runs.find(run=>!run.parent_run)
  const skillRefresh=(skill:Result['skill'])=>runs.filter(run=>run.result?.skill===skill).slice(0,20)
    .map(run=>run.id+':'+run.turn+':'+run.state+':'+run.updated_at).join('|')
  const currentTripChange=tripChange && tripChange.run===focus?.id && tripChange.turn===focus.turn ? tripChange.result : undefined
  const mayReply = focus && (['review', 'failed'].includes(focus.state) ||
    ((snapshot?.chatMode === 'private'||snapshot?.directTestChat) && focus.state === 'accepted' && focus.result &&
      !focus.result.tasks.length && !focus.result.actions?.length && !focus.financeChange && !focus.groceryChange?.write))
  const startsNew = /^(?:neues thema|neuer chat|anderes thema)\b/iu.test(input.trim())
  const recentConversation = !startsNew && focus &&
    !['permission','queued','running'].includes(focus.state) ? focus:undefined
  const group = focus ? runs.filter(run=>run.parent_run===focus.id).reverse() : []
  const unanswered=group.filter(run=>run.state==='review'&&run.result?.questions.length&&run.turn<24)
  const replying = focus?.result?.questions.length || currentTripChange || focus?.groceryChange?.options?.length&&
    /^(?:ja[, ]|lieber |mit |ohne |als beilage|verwende |nimm )/iu.test(input.trim()) ? focus : unanswered.length===1 ? unanswered[0]:undefined
  const activeReply = !doc && recentConversation ? replyTo ?? (replying && (replying!==focus||mayReply) && replying.turn<24 ?
    {id:replying.id,turn:replying.turn}:null) : null
  const earlier:Run[]=[]
  let preceding=focus?.parent_run ? runs.find(run=>run.id===focus.parent_run)?.previous_run : focus?.previous_run
  while(preceding&&earlier.length<12) {
    const prior=runs.find(run=>run.id===preceding)
    if(!prior)break
    earlier.unshift(prior)
    preceding=prior.parent_run?runs.find(run=>run.id===prior.parent_run)?.previous_run:prior.previous_run
  }
  const readyAnswer=!focus?.groceryChange?.ingredients?.length && /^(ja|nein)[.!]?$/iu.test(input.trim()) && Boolean(
    currentTripChange && 'offer' in currentTripChange ||
    focus?.approvals.some(entry=>entry.action==='adopt' && entry.state==='pending') &&
    (focus.projectChange || focus.seriesChange || focus.groceryChange?.write || focus.financeChange || focus.local?.yes || focus.result?.tasks.length || focus.result?.actions?.length))
  const newsWaiting = focus?.waiting === 'news'
  useEffect(() => { void loadNews(api) }, [newsWaiting])
  const waitingForChat = (snapshot?.chatMode === 'private' || snapshot?.directTestChat) && Boolean(focus && inFlight.has(focus.state))
  const inboxShortcut = snapshot?.chatMode === 'disabled' && inboxCommand.test(input.trim()) && !activeReply && !doc
  const composerError = error && (error.path === '/runs' || error.path === `/runs/${activeReply?.id}/followup`) ? error.message : undefined
  const runError = error && !composerError && error.path.startsWith(`/runs/${focus?.id}/`) ? error.message : undefined
  const waiting = runs.filter(run => run.approvals.some(approval => approval.state === 'pending'))
  const tasks = snapshot?.tasks ?? []
  const schedule = snapshot?.schedule ?? []
  const today = dateInBerlin()
  const openTasks = tasks.filter(task => task.status === 'open' && task.kind === 'task')
  const now=new Date()
  const dayState=briefingClock(now)
  const homeTasks=tasks.filter(task=>visibleOnStart(task,today))
  const projectNames=new Map(projects?.projects.map(project=>[project.id,project.title]))
  const deadlines = [
    ...homeTasks.flatMap(task=>task.due_date?[{task,project:null,priority:task.priority==='normal'?'medium' as const:task.priority,
      date:task.due_date,completed:task.status==='done'}]:[]),
    ...(projects?.deadlines??[]).map(project=>({task:null,project,priority:project.priority,date:project.date,completed:!!project.completed})),
  ].sort((a,b)=>a.date.localeCompare(b.date)||priorityRank[a.priority]-priorityRank[b.priority])
  const deadlineWindowEnd=shiftDay(today,7)
  // Überfällige offene Fristen bleiben auf der Startseite sichtbar, bis sie erledigt oder verschoben sind.
  const visibleDeadlines=deadlines.filter(item=>item.date<=deadlineWindowEnd&&(item.date>=today||!item.completed))
    .sort((a,b)=>Number(a.completed)-Number(b.completed))
  const tomorrow=shiftDay(today,1)
  const briefing={now,remaining:homeTasks.some(task=>task.status==='open'&&(!task.due_date||task.due_date<=today))||
    deadlines.some(({project,date})=>project&&!project.completed&&date<=today),
    tomorrowItems:deadlines.filter(item=>item.date===tomorrow&&(item.task?.status==='open'||item.project&&!item.project.completed))
      .map(item=>item.task?.title??item.project?.title??'')}
  const projectRunRefresh=skillRefresh('projects')
  const projectInboxRefresh=inboxFeed?.loadedAt
  const projectReady=Boolean(snapshot)
  useEffect(()=>{
    if(!projectReady)return
    let current=true
    void api<ProjectsOverview>('/projects').then(value=>{if(current){setProjects(value);setProjectsError('')}},
      reason=>{if(current)setProjectsError(reason.message)})
    return ()=>{current=false}
  },[projectRefresh,projectRunRefresh,projectInboxRefresh,projectReady,page])
  async function saveProject(plan:Partial<ProjectPlan>&Pick<ProjectPlan,'projectIntent'>,project?:Project,step?:string){
    const value=await mutate<{id:string}>('/projects',{plan,project:project?.id,step,revision:project?.revision,confirm:true})
    if(value)setProjectRefresh(number=>number+1)
    return Boolean(value)
  }
  async function decideProject(suggestion:ProjectSuggestion,approved:boolean){
    const project=projects?.projects.find(project=>project.id===suggestion.projectId)
    if(!project)return
    const saved=await mutate<{ok:boolean}>('/projects/mail',{suggestion:suggestion.id,revision:project.revision,approved,confirm:true})
    if(saved)setProjectRefresh(number=>number+1)
  }
  async function approveProjectMails(items:readonly (ProjectSuggestion&{title:string})[]){
    const revisions=new Map(projects?.projects.map(project=>[project.id,project.revision]))
    const result=await approveEach(items,async item=>{
      const revision=revisions.get(item.projectId)
      if(revision===undefined)throw Error('Das Projekt ist nicht mehr verfügbar.')
      const saved=await api<{revision:number}>('/projects/mail',{suggestion:item.id,revision,approved:true,confirm:true})
      revisions.set(item.projectId,saved.revision)
    })
    setProjectRefresh(number=>number+1)
    return result
  }
  const pendingAdoptions=waiting.flatMap(run=>{
    const approval=run.approvals.find(entry=>entry.action==='adopt'&&entry.state==='pending')
    if(run.state!=='review'||!approval||run.result?.questions.length||run.groceryChange?.ingredients?.length)return []
    return [{id:run.id,title:run.projectChange?.data.title??run.local?.lines?.[0]??partLine(run.result,run.input).title,approval:approval.id}]
  })
  async function approvePilotProposals(items:readonly (typeof pendingAdoptions)[number][]){
    const result=await approveEach(items,async item=>{
      const saved=await api<Run|{calendarConfirmation:CalendarConfirmation}>(`/runs/${item.id}/decision`,{
        approval:item.approval,decision:'approve',
      },40000)
      if('calendarConfirmation' in saved)throw Error('Der Kalenderkonflikt braucht eine einzelne Bestätigung.')
      if(saved.state!=='accepted')throw Error(saved.error??'Der Vorschlag ist noch offen.')
    })
    if(result.approved)setRecipeVersion(value=>value+1)
    await refresh()
    return result
  }
  async function saveProjectEditor(plan:Partial<ProjectPlan>&Pick<ProjectPlan,'projectIntent'>,
    steps:Array<{key:string,id?:string,title:string,date:string|null,priority:unknown,scheduleMode:unknown,approxLabel:string|null,completed:boolean|null,startDate?:string|null,notes?:string|null,phase?:string|null}>,
    project?:Project){
    const value=await mutate<{id:string}>('/projects/editor',{plan,steps:steps.map(({id,title,date,priority,scheduleMode,approxLabel,completed,startDate,notes,phase})=>
      ({id,title,date,priority,scheduleMode,approxLabel,completed,startDate,notes,phase})),
      project:project?.id,revision:project?.revision,confirm:true})
    if(value)setProjectRefresh(value=>value+1)
    return Boolean(value)
  }
  function showProject(id:string,step?:string){
    const project=projects?.projects.find(item=>item.id===id)
    setProjectSelection({id,step,area:project?.area??'uni',token:Date.now()})
    navigate('Projekte')
  }
  async function changeProjectBoard(item:BoardItem,patch:BoardSourcePatch){
    const project=projects?.projects.find(project=>project.id===item.projectId)
    if(!project||project.status!=='active')return false
    const plan:Partial<ProjectPlan>&Pick<ProjectPlan,'projectIntent'>={
      projectIntent:item.stepId?'update_step':'update',
      ...((item.stepId&&patch.completed!==undefined)&&{completed:patch.completed}),
      ...((!item.stepId&&patch.completed!==undefined)&&{deadlineCompleted:patch.completed}),
      ...(patch.priority&&{priority:patch.priority}),...(patch.area&&{area:patch.area}),
    }
    return saveProject(plan,{...project,revision:item.revision},item.stepId)
  }
  function showBoardSource(item:BoardItem){
    if(item.source_type==='project'&&item.projectId){showProject(item.projectId,item.stepId);return}
    if(item.source_type==='pilot'&&item.source_id){show(item.source_id);document.getElementById('agent-chat')?.focus();return}
    const pages:Partial<Record<BoardItem['source_type'],Page>>={order:'Bestellungstracker',finance:'Finanzen & Abos',application:'Bewerbungen',
      travel:'Urlaubsplaner',email:'Posteingang',inventory:'Vorrat & Einkauf',outfit:'Outfit-Assistent'}
    const destination=pages[item.source_type]
    if(destination){
      navigate(destination)
      setBoardSource(item)
      if(item.source_type==='travel'&&item.source_id)setTravelSelection(item.source_id)
    }else if(item.taskId)openTask(item.taskId)
  }
  function goProjectWork(work:ProjectWork){setProjectWork(work);navigate('Kalender')}
  const projectReview=focus?.result?.skill==='projects'&&focus.result.skillData&&'projectIntent' in focus.result.skillData&&
    focus.result.skillData.projectIntent==='check'&&!focus.result.questions.length?focus.result.skillData:undefined
  const notices = schedule.filter(item => item.kind === 'reminder' && item.state === 'ready')
  const currentTask = tasks.find(task => task.id === taskId)
  const chatAppointment = focus?.state === 'accepted' ? tasks.find(task =>
    task.run_id === focus.id && schedule.some(slot => slot.task_id === task.id && slot.kind === 'slot')) : undefined
  function openFromPilot(name: Page) {
    setPage(name)
    if (matchMedia('(max-width: 720px)').matches) {
      requestAnimationFrame(() => document.getElementById('main-content')?.focus())
    }
  }
  function openTask(id:string,schedule=false){setTaskScheduleFocus(schedule);setTaskId(id)}
  function homeTaskFields(task:TaskRow){
    const checked=task.status==='done',project=task.project_id?projectNames.get(task.project_id):undefined
    return <>
      <TickBox checked={checked} label={checked?task.title+' wieder öffnen':task.title+' abhaken'} disabled={busy||!!offline}
        onChange={async done=>!!await mutate('/tasks/'+task.id+'/edit',{revision:task.revision,confirm:true,patch:{status:done?'done':'open'}})}/>
      <div className="home-task-title">
        <button type="button" className="quiet" onClick={()=>openTask(task.id)}>{task.title}</button>
        {project?<small>Projekt · {project}</small>:null}
      </div>
      {task.due_date?<time dateTime={task.due_date} data-overdue={task.status==='open'&&task.due_date<today||undefined} title={formatDate(task.due_date)}>{checked?formatDate(task.due_date):dueText(task.due_date,today)}</time>:null}
    </>
  }
  function openDraft(message: string) {
    setNewConversation(true)
    removeDocument(); setReplyTo(null); setInput(message); setSynthetic(false)
    requestAnimationFrame(() => composer.current?.focus())
  }
  const calendarUpdateKey = JSON.stringify([lectureRefresh,briefingVersion,tasks.map(task => [task.id, task.revision]), schedule.map(item => [item.id, item.state])])
  async function askTripChange(run:Run,tripId?:string) {
    const result=await api<TripChangeResult>('/trips/chat-change',{run:run.id,turn:run.turn,tripId,confirm:true},90000)
    setTripChange({run:run.id,turn:run.turn,result})
  }
  async function answerTripChange(run:Run,offer:string,approved:boolean) {
    setSkillBusy(true)
    try {
      const result=await api<{message:string,tripId?:string}>('/trips/chat-decision',{offer,approved,confirm:true},90000)
      setTripChange({run:run.id,turn:run.turn,result:{message:result.message}})
      if (result.tripId) {
        setTravelSelection(result.tripId)
        setTravelRequest({run:'updated:'+result.tripId+':'+offer})
      }
      return true
    } catch (cause) {
      setTripChange({run:run.id,turn:run.turn,result:{message:cause instanceof Error ? cause.message : 'Änderung fehlgeschlagen.'}})
      return false
    } finally {setSkillBusy(false)}
  }
  async function executeChatSkill(run: Run) {
    if (skillBusy || !run.result) return
    setSkillBusy(true)
    try {
      if (run.result.skill === 'deadline_guardian') {
        setSkillOutput({ run: run.id, turn: run.turn, deadlines: await api('/skills/deadlines') })
      } else if (run.result.skill === 'smart_planning' && run.result.skillData && 'days' in run.result.skillData) {
        setSkillOutput({ run: run.id, turn: run.turn, planning: await api('/skills/planning', { ...run.result.skillData, confirm: true }, 20000) })
      } else if (run.result.skill === 'orders') {
        openFromPilot('Bestellungstracker')
        const months=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']
        const current=dateInBerlin().slice(0,7)
        const explicit=run.input.match(/\b20\d{2}-(?:0[1-9]|1[0-2])\b/u)?.[0]
        // Months come from the fixed month table.
        const named=months.findIndex(month=>new RegExp('\\b'+month+'\\b','iu').test(run.input)) // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
        const numbered=named<0 ? undefined : String(named+1).padStart(2,'0')
        const year=run.input.match(/\b20\d{2}\b/u)?.[0] ??
          String(Number(current.slice(0,4))-(numbered && numbered>current.slice(5) ? 1:0))
        const month=explicit ?? (numbered ? year+'-'+numbered : undefined)
        const orders=await api<NonNullable<NonNullable<typeof skillOutput>['orders']>>('/clothing-orders/refresh',{month,confirm:true},120000)
        setOrderRefreshKey(key=>key+1)
        setSkillOutput({run:run.id,turn:run.turn,orders})
      } else if (run.result.skill === 'applications') {
        openFromPilot('Bewerbungen')
      } else if (run.result.skill === 'travel') {
        const data=run.result.skillData
        if (data && 'intent' in data && data.intent==='phrases') return
        if (data && 'intent' in data && data.intent==='change') {
          await askTripChange(run,travelSelection)
          return
        }
        setTravelRequest({run:run.id+':'+run.turn,plan:data && 'intent' in data ? data : undefined})
        openFromPilot('Urlaubsplaner')
      } else if (run.result.skill === 'outfit') {
        const data = run.result.skillData
        if (data && 'fragrances' in data && !run.result.questions.length) {
          setOutfitRequest({run:run.id+':'+run.turn,fragranceNames:data.fragrances})
          openFromPilot('Outfit-Assistent')
          return
        }
        const plan = data && 'place' in data ? data : {place:null,date:null,occasion:null}
        const request: NonNullable<typeof outfitRequest> = {run:run.id+':'+run.turn,plan}
        if (data && 'place' in data && !run.result.questions.length) {
          try {
            if (plan.anchor) {
              const {wardrobe}=await api<{wardrobe:WardrobeItem[]}>('/outfits')
              const anchor=resolveOutfitAnchor(plan.anchor,wardrobe)
              if (!anchor) throw Error('Wähle im Styling-Studio, welches Teil du mit „'+plan.anchor+'“ meinst.')
              request.required=[anchor.id]
            }
            request.choice = await api('/outfits/generate', {
              query:{mode:request.required?.length?'anchor':plan.occasion?'occasion':'inspiration',
                occasion:plan.occasion ?? '',required:request.required??[],variant:0,place:plan.place ?? undefined,
                date:plan.date ?? undefined,daypart:plan.daypart??undefined},confirm:true,
            },20000)
          } catch (cause) {
            request.error = cause instanceof Error ? cause.message : 'Der Look konnte nicht erstellt werden.'
          }
        }
        setOutfitRequest(request)
        openFromPilot('Outfit-Assistent')
      }
    } catch (cause) {
      setSkillOutput({ run: run.id, turn: run.turn, error: cause instanceof Error ? cause.message : 'Skill konnte nicht ausgeführt werden.' })
    } finally { setSkillBusy(false) }
  }
  const autoRead = useEffectEvent((run: Run) => { void executeChatSkill(run) })
  const autoReadKey = useRef<string | undefined>(undefined)
  useEffect(() => {
    const travelChangePreview=focus?.result?.skill==='travel' && focus.result.skillData &&
      'intent' in focus.result.skillData && focus.result.skillData.intent==='change' && !focus.result.questions.length
    // Restoring the previous chat can display it without repeating its navigation.
    if (!focus || autoReadSelection.current !== focus.id || selected !== focus.id || skillBusy || !((snapshot?.chatMode==='private' || snapshot?.directTestChat) && focus.state==='accepted' ||
      snapshot?.acceptance && focus.state==='review' && travelChangePreview) ||
      (focus.result?.skill !== 'deadline_guardian' &&
        !(focus.result?.skill === 'smart_planning' && focus.result.skillData) &&
        !(focus.result?.skill === 'outfit' && focus.result.skillData && ('place' in focus.result.skillData || 'fragrances' in focus.result.skillData) && !focus.result.questions.length) &&
        !(focus.result?.skill === 'travel' && focus.result.skillData && !focus.result.questions.length) &&
        focus.result?.skill !== 'applications' && focus.result?.skill !== 'orders')) return
    const key = focus.id + ':' + focus.turn
    if (autoReadKey.current === key) return
    autoReadKey.current = key
    autoRead(focus)
  }, [snapshot?.chatMode, snapshot?.acceptance, snapshot?.directTestChat, focus, selected, skillBusy])
  const skillResult = skillOutput?.run === focus?.id && skillOutput?.turn === focus?.turn ? skillOutput : undefined
  async function runInboxRefresh(restart = true, deep = false) {
    if (refreshingInbox || !snapshot || offline) return
    setRefreshingInbox(true); setRefreshError('')
    try {
      setInboxBatch(await api<InboxRefresh>('/inbox/refresh', { confirm: true, restart, deep }, 150000))
      await refresh()
      if (deep) await loadInboxFeed()
    } catch (cause) {
      setRefreshError(cause instanceof Error ? cause.message : 'Aktualisieren fehlgeschlagen.')
    } finally { setRefreshingInbox(false) }
  }
  const refreshSummary = inboxBatch
    ? `${inboxBatch.checked} Mails geprüft · ${inboxBatch.added} neue Vorschläge · ${inboxBatch.plans.length} Zeitvorschläge` +
      (inboxBatch.modelChecked ? ` · ${inboxBatch.modelChecked} vertieft geprüft` : '') +
      (inboxBatch.applications ? ` · ${inboxBatch.applications} Bewerbungsfunde` : '') +
      (inboxBatch.labelsAvailable ? ` · ${inboxBatch.labeled} Gmail-Labels bestätigt` : '') +
      (inboxBatch.limited ? ' · Weitere Mails oder Wiederholung möglich' : '')
    : ''
  const refreshFeedback = <>
    {refreshingInbox ? <Loading label="Posteingang wird geprüft …" /> : null}
    {refreshSummary ? <p role="status">{refreshSummary}</p> : null}
    {inboxBatch && !snapshot?.acceptance && !inboxBatch.labelsAvailable ?
      <p>Gmail-Sortieren braucht die vorhandene Label-Freigabe. <button className="quiet" onClick={() => navigate('Einstellungen')}>Verbindung prüfen</button></p> : null}
    {refreshError || inboxBatch?.labelError ? <p role="alert">{refreshError || inboxBatch?.labelError}</p> : null}
    {inboxBatch?.modelIncomplete ? <p role="status">Die Modellprüfung war unvollständig. Die regelbasierte Prüfung ist im Ergebnis enthalten.</p> : null}
    {inboxBatch?.calendar === 'unconnected' ? <p>Google-Kalender verbinden, um freie Zeitfenster zu prüfen.</p> : null}
    {inboxBatch?.calendar === 'unavailable' || inboxBatch?.calendar === 'incomplete' ?
      <p>Google-Kalender konnte nicht vollständig geprüft werden.</p> : null}
  </>
  function clearInboxFeed() {
    inboxFeedRevision.current++
    inboxFeedRequest.current = false
    setLoadingInboxFeed(false)
    setInboxFeedError('')
    setInboxFeed(undefined)
  }

  async function loadInboxFeed() {
    if (!snapshot || inboxFeedRequest.current) return
    inboxFeedRequest.current = true
    const revision = ++inboxFeedRevision.current
    setLoadingInboxFeed(true)
    setInboxFeedError('')
    try {
      const feed = await api<Omit<InboxFeed,'loadedAt'>>('/inbox/feed', {confirm:true}, 60_000)
      if (revision === inboxFeedRevision.current) setInboxFeed(current => {
        if (feed.rateLimited && current && (!feed.account || feed.account === current.account)) {
          const messages = new Map(current.messages.map(mail=>[mail.id,mail]))
          for (const mail of feed.messages) messages.set(mail.id,mail)
          return {...current, incomplete:true,rateLimited:true,
            messages:[...messages.values()].sort((a,b)=>Number(b.important)-Number(a.important)||(b.at??'').localeCompare(a.at??''))}
        }
        return {...feed, loadedAt:feed.rateLimited && !feed.messages.length ? '' : new Date().toISOString()}
      })
    } catch (reason) {
      if (revision === inboxFeedRevision.current) setInboxFeedError(reason instanceof Error ? reason.message : 'Gmail ist gerade nicht erreichbar.')
    } finally {
      if (revision === inboxFeedRevision.current) {
        inboxFeedRequest.current = false
        setLoadingInboxFeed(false)
      }
    }
  }

  const watchInbox = Boolean(snapshot && (page === 'Start' || page === 'Posteingang'))
  const checkActiveInbox = useEffectEvent(() => { if (!document.hidden && !refreshingInbox) void loadInboxFeed() })
  useEffect(() => {
    if (!watchInbox) return
    checkActiveInbox()
    const timer = window.setInterval(checkActiveInbox, inboxPollMs)
    const resumeInbox = () => checkActiveInbox()
    document.addEventListener('visibilitychange', resumeInbox)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', resumeInbox)
    }
  }, [watchInbox, page])

  async function trashInboxMail(item: AttentionMail, account: string) {
    if (!await ask({title:'Mail in den Papierkorb?',text:`„${item.subject}“ liegt danach im Gmail-Papierkorb.`,action:'In den Papierkorb',danger:true})) return
    setTrashingMail(true)
    setTrashFeedback(undefined)
    try {
      await api('/inbox/trash', {message:item.id, account, confirm:true}, 20_000)
      inboxFeedRevision.current++
      inboxFeedRequest.current = false
      setLoadingInboxFeed(false)
      setInboxFeed(current => current?.account === account ?
        {...current,messages:current.messages.filter(mail => mail.id !== item.id)} : current)
      setTrashFeedback({text:'E-Mail in den Gmail-Papierkorb verschoben.'})
    } catch (reason) {
      setTrashFeedback({text:reason instanceof Error ? reason.message : 'Die E-Mail konnte nicht verschoben werden.',error:true})
    } finally { setTrashingMail(false) }
  }

  async function relabelMail(item: AttentionMail, label: ShownLabel) {
    try {
      await api('/inbox/label', { message: item.id, account: inboxFeed?.account ?? 'fixture', label, confirm: true }, 15_000)
      setInboxFeed(current => current ? { ...current, messages: current.messages.map(mail => mail.id === item.id ? { ...mail, label } : mail) } : current)
      setEditingMail(undefined)
    } catch (reason) {
      setRelabelError(reason instanceof Error ? reason.message : 'Die Kategorie konnte nicht geändert werden.')
    }
  }

  function inboxFeedContents(compact: boolean) {
    const allMessages=inboxFeed?.messages
    const messages=compact ? allMessages?.filter(item=>item.important&&item.person).filter((item,index,list)=>list.findIndex(other=>other.from===item.from)===index).slice(0,5) :
      mailFilter ? allMessages?.filter(item=>shownLabel(item.label)===mailFilter) : allMessages
    const filterLabels=!compact&&allMessages ? shownLabels
      .map(label=>({label,count:allMessages.filter(item=>shownLabel(item.label)===label).length})).filter(entry=>entry.count) : []
    const account = compact ? undefined : inboxFeed?.account
    return <InboxFeedList {...{ account, allMessages, compact, editingMail, filterLabels, inboxFeed, inboxFeedError, loadingInboxFeed, mailFilter, markSeen, messages, navigate, relabelError, relabelMail, seenMails, setEditingMail, setMailFilter, setRelabelError, setTrashFeedback, trashFeedback, trashInboxMail, trashingMail }}/>
  }

  function useQuickReply(text: string, send = false) {
    setInput(text)
    requestAnimationFrame(() => {
      composer.current?.focus()
      if (send || Object.values(categoryLabels).some(label => label === text) ||
        ['Ja','Nein'].includes(text) && focus?.result?.questions.includes('Willst du ein bestimmtes Teil anziehen?')) {
        composer.current?.form?.requestSubmit()
      }
    })
  }

  /** Rückfrage zu einem Teilauftrag direkt in der gemeinsamen Karte beantworten. */
  async function answerPart(run:Run,text:string){
    await mutate<Run>(`/runs/${run.id}/followup`,{input:text,key:crypto.randomUUID(),turn:run.turn,synthetic:!!snapshot?.acceptance,sendNow:snapshot?.directTestChat})
  }
  function partOf(run:Run):Pick<Part,'title'|'detail'|'state'>{
    const line=partLine(run.result,run.input),change=run.financeChanges?.[0]??run.financeChange
    const title=run.projectChange?.data.title??run.seriesChange?.definition.title??(change?change.draft.title+' · '+money(change.draft.cents):run.groceryChange?.title)??run.local?.title??line.title
    const state=inFlight.has(run.state)||run.state==='permission'?'working':run.state==='accepted'?run.result?.tasks.length||run.result?.actions?.length||change||run.groceryChange?.write||run.seriesChange||run.projectChange||run.local?.yes?'done':'info':run.state!=='review'?'dropped':run.result?.questions.length?'question':'open'
    return {title:state==='info'&&!run.local?.title&&run.result?.summary?answerTitle(run.local,run.result.summary):title,detail:line.detail||(run.local?.title?run.local.lines?.[0]??'':''),state}
  }
  function openLocal(target:LocalOpen){
    if(target.page==='Einstellungen'){setSettingsSection((['Profil','Planung','Allgemein','Verbindungen','iPhone','Skills'] as const).find(name=>name===target.tab)??'Profil');navigate('Einstellungen')}
    else if(target.tab)openTab(target.page as Page,target.tab)
    else navigate(target.page as Page)
  }
  const cardActions:ChatCardActions={open:openLocal,say:canChat?askPilot:undefined,searchJobs:async()=>{
    await api('/jobs/search',{refresh:true,confirm:true},20000);openLocal({page:'Bewerbungen',tab:'jobs',label:''})}}
  const applied=useRef('')
  const runLocal=useEffectEvent((run:Run)=>{
    if(run.local?.theme){applyTheme(run.local.theme);try{localStorage.setItem('lifepilot-theme',run.local.theme)}catch{/* gilt bis zum Neuladen */}}
    if(run.local?.open?.now)openLocal(run.local.open)
  })
  // Nur bei einer frisch gesendeten Nachricht, nie beim Wiederherstellen eines alten Chats.
  useEffect(()=>{
    const key=focus&&focus.id+':'+focus.turn
    if(!focus?.local||!key||applied.current===key||autoReadSelection.current!==focus.id)return
    applied.current=key;runLocal(focus)
  },[focus])

  function askPilot(text: string) {
    setInput(text)
    requestAnimationFrame(() => requestAnimationFrame(() => composer.current?.form?.requestSubmit()))
  }

  function navigate(name: Page) {
    setBoardSource(undefined)
    setJump(undefined)
    if(name!=='Kalender')setProjectWork(undefined)
    if(name!=='Projekte')setProjectSelection(undefined)
    if (name === 'Outfit-Assistent') setOutfitRequest(undefined)
    if (name === 'Urlaubsplaner') setTravelRequest(undefined)
    setPage(name)
  }
  const [quickOpen,setQuickOpen]=useState(false)
  const [undoRun,setUndoRun]=useState(0)
  // Fällige Aufgaben für den Zähler: dieselbe Liste wie im Bereich „Aufgaben“.
  const [boardDue,setBoardDue]=useState<string[]>([])
  useEffect(()=>{
    if(busy||!snapshot)return
    let active=true
    void api<BoardItem[]>('/tasks-board').then(items=>{if(active)setBoardDue(items.flatMap(item=>!item.completed&&item.due_date&&item.due_date<=today?[item.due_date]:[]))},()=>{})
    return ()=>{active=false}
  },[!snapshot,busy,page,undoRun,today,calendarUpdateKey,projectRefresh])
  function undone(){
    window.dispatchEvent(new Event('lifepilot-undone'))
    setUndoRun(value=>value+1);setReminderKey(value=>value+1);setProjectRefresh(value=>value+1);void refresh()
  }
  const [jump,setJump]=useState<{tab:string,run:number}>()
  const [pilotOpen,setPilotOpen]=useState(()=>localStorage.getItem('lifepilot-pilot')!=='closed')
  function togglePilot(open:boolean){localStorage.setItem('lifepilot-pilot',open?'open':'closed');setPilotOpen(open)}
  useEffect(()=>{
    const press=(event:KeyboardEvent)=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setQuickOpen(true)}}
    addEventListener('keydown',press)
    return ()=>removeEventListener('keydown',press)
  },[])
  const openTab=(name:Page,tab?:string)=>{navigate(name);if(tab)setJump({tab,run:Date.now()})}
  const [found,setFound]=useState<QuickItem[]>([])
  useEffect(()=>{if(quickOpen)void api<QuickItem[]>('/quick-index').then(setFound,()=>{})},[quickOpen])
  const quickEntries=()=>quickTargets({navigation,areaWords,tasks,projects:projects?.projects??[],found,openTab,openTask,showProject,
    openSettings:section=>{setSettingsSection(section);navigate('Einstellungen')},
    openDepot:()=>{setFinanceTab('Depot');navigate('Finanzen & Abos')},
    openTrip:id=>{setTravelSelection(id);navigate('Urlaubsplaner')},
    openReminder:id=>{navigate('Aufgaben');setReminderEdit(id)},
    openSource:(name,type,id)=>{navigate(name);setBoardSource({source_type:type,source_id:id} as never)}})
  function openPlanning(){setSettingsSection('Planung');navigate('Einstellungen')}

  // Zähler in der Seitenleiste: nur was heute wartet, nie bloße Mengen.
  const overdue=boardDue.filter(day=>day<today).length,due=boardDue.length
  const mails=inboxFeed?.messages.filter(item=>item.important&&!seenMails.has(item.id)).length??0
  const badges:Partial<Record<Page,{count:string,text:string,tone?:string}>>={
    ...(due&&{Aufgaben:{count:String(due),text:due+(overdue===due?' überfällig':' heute fällig oder überfällig'),tone:overdue?'late':undefined}}),
    ...(mails&&{Posteingang:{count:mails>99?'99+':String(mails),text:mails+(mails===1?' wichtige neue Mail':' wichtige neue Mails')}}),
  }

  return <div className="shell" data-pilot={pilotOpen?undefined:'closed'}>
    {quickOpen?<QuickSearch entries={quickEntries()} onClose={()=>setQuickOpen(false)} onAsk={canChat?text=>{togglePilot(true);askPilot(text)}:undefined}/>:null}
    {calendarApproval?<CalendarConflictDialog confirmation={calendarApproval.confirmation} busy={busy}
      error={error?.path===calendarApproval.path?error.message:undefined}
      onCancel={()=>setCalendarApproval(undefined)}
      onConfirm={()=>void mutate(calendarApproval.path,{...calendarApproval.payload,overlapToken:calendarApproval.confirmation.token})} />:null}
    <UndoToast onUndone={undone}/>
    <a className="skip-link" href="#main-content">Zum Inhalt springen</a>
    <nav aria-label="Hauptnavigation" className="sidebar">
      <button className="brand" type="button" aria-label="LifePilot Start" onClick={() => navigate('Start')}>
        <span className="mark"><Icon name="leaf" /></span><strong>LifePilot</strong>
      </button>
      <button type="button" className="quick-open" aria-label="Suchen" title="Suchen (⌘K)" onClick={()=>setQuickOpen(true)}><Icon name="search"/><span className="nav-label">Suchen</span><kbd>⌘K</kbd></button>
      <div className="nav-groups">{navigation.map(group => <section key={group.title} className="nav-group">
        <h2>{group.title}</h2>
        {group.links.map(([name, icon]) => <button key={name} aria-label={name+(badges[name]?', '+badges[name]!.text:'')} title={name+(badges[name]?' · '+badges[name]!.text:'')}
          data-count={badges[name]?.count} data-tone={badges[name]?.tone}
          aria-current={page === name ? 'page' : undefined}
          onClick={() => navigate(name)}><Icon name={icon} /><span className="nav-label">{name}</span></button>)}
      </section>)}</div>
      <div className="nav-footer">
        <button type="button" aria-label="Einstellungen" title="Einstellungen" aria-current={page === 'Einstellungen' ? 'page' : undefined}
          onClick={() => navigate('Einstellungen')}><Icon name="settings" /><span className="nav-label">Einstellungen</span></button>
      </div>
    </nav>
    <main id="main-content" tabIndex={-1} ref={keepSafariLayout}>
      <header className="topbar">
        {pilotOpen?<a className="layout-jump" href="#agent-chat"><Icon name="chat" />Zu Pilot</a>:null}
      </header>
      <div className="main-content">
        {offline && !sessionExpired ? <p role="alert" className="banner">{offline}</p> : null}
        {sessionExpired ? <section className="card settings reconnect" aria-label="Sitzung erneuern">
          <h2>LifePilot erneut öffnen</h2><p>Öffne den LifePilot-Starter für eine neue Sitzung. Wenn LifePilot bereits offen ist, kannst du hier die Verbindung prüfen.</p>
          <button type="button" onClick={()=>void refresh()}>Verbindung prüfen</button>
        </section> : null}
        {error && !offline && !(runError || composerError) ? <p role="alert" className="banner">{error.message}</p> : null}
        {!snapshot && !offline ? <Loading label="LifePilot wird verbunden …" /> : null}
        {snapshot ? <SafeArea key={page}>
          {page === 'Start' ? <div className="heading start-heading">
            <div className="editor-title"><h1>{dayState.greeting}{briefingName?', '+briefingName:''}.</h1>
              <button type="button" className="icon-button" aria-label="Aktualisieren" title="Aktualisieren" disabled={!!offline} onClick={()=>{setBriefingVersion(value=>value+1);void refresh()}}><Icon name="refresh"/></button>
            </div>
            <time dateTime={today}>{fullDayFormat.format(new Date(today))}</time>
          </div> : <div className="heading"><h1>{page}</h1></div>}
          {page === 'Kalender' ? <CalendarOverview key={page} mode="month" today={today} openTask={openTask} openTrip={id=>{setTravelSelection(id);navigate('Urlaubsplaner')}}
            updateKey={calendarUpdateKey+':'+reminderKey} lectureNotices={lectureNotices} onReminder={setReminderEdit} onAppointment={setAppointmentDay} /> : null}
          {page === 'Kalender' ? <details className="card settings departure-card"><summary><Icon name="clock"/>Wann muss ich los?</summary>
            <DepartureNote both api={api} refreshKey={calendarUpdateKey} onSettings={openPlanning}/></details> : null}
          {page === 'Kalender' ? <details key={'erinnerungen:'+(jump?.run??0)} open={jump?.tab==='Erinnerungen'} className="card settings reminders-card"><summary><Icon name="bell"/>Alle Erinnerungen</summary>
            <RemindersList key={reminderKey} api={api} mutate={async (path,payload)=>{const value=await mutate(path,payload);setReminderKey(value=>value+1);return value}} today={today} busy={busy||!!offline}/></details> : null}
          {appointmentDay ? <AppointmentForm api={api} day={appointmentDay} close={()=>setAppointmentDay(undefined)} saved={()=>{setReminderKey(value=>value+1);void refresh()}}/> : null}
          {reminderEdit ? <ReminderDialog key={reminderEdit} api={api} id={reminderEdit} today={today} close={()=>setReminderEdit(undefined)} changed={()=>setReminderKey(value=>value+1)}/> : null}
          {page === 'Kalender' ? <LiveInbox onLectures={setLectureNotices} onDecision={()=>{setLectureRefresh(value=>value+1);void refresh()}} batch={inboxBatch} mailRefresh={inboxFeed?.loadedAt} /> : null}
          {page === 'Kalender' ? <FreeWindowFinder key={projectWork?.title??'calendar-tools'} date={today} work={projectWork} allowMac={!snapshot.acceptance} onDraft={canChat ? openDraft : undefined} /> : null}
                    {page==='Aufgaben'?<TasksBoard api={api} mutate={mutate} today={today} busy={busy||!!offline}
            openTask={openTask} openProject={showProject} openSource={showBoardSource} changeProject={changeProjectBoard}
            planSlot={item=>goProjectWork({title:item.title,date:item.due_date??undefined})}
            updateKey={JSON.stringify([calendarUpdateKey,undoRun,projectRefresh,projectRunRefresh,inboxFeed?.loadedAt])}/>:null}
          {page==='Projekte'?<>
            {projectsError?<p role="alert">{projectsError}</p>:projects?<ProjectsPanel overview={projects} save={saveProject} saveEditor={saveProjectEditor} mail={decideProject} approveMails={approveProjectMails} error={error?.path.startsWith('/projects')?error.message:undefined}
              work={goProjectWork} busy={busy||!!offline} selected={projectSelection} tasks={tasks} openTask={openTask} addTask={setTaskProject}/>:<Loading label="Projekte werden geladen …"/>}
          </>:null}
          {page === 'Unirechner' ? <UniCalculator/> : null}
          {page === 'Posteingang' ? <>
            <section className="card settings" aria-label="Relevante Nachrichten">
              <div className="editor-title inbox-header"><h2>Wichtig für dich · letzte 7 Tage</h2>
                <div className="actions">
                  {/* Ohne Verbindung gibt es nur einen Weg: die Verbindung prüfen (steht darunter). */}
                  {inboxFeedError&&!inboxFeed ? null : <button disabled={refreshingInbox || !!offline} onClick={() => void runInboxRefresh(true, true)}>
                    {refreshingInbox ? 'Wird geprüft …' : 'Mails aktualisieren'}
                  </button>}
                </div>
              </div>
              {snapshot.acceptance ? <p className="quiet">Testprofil · Beispielmails. Für Gmail öffne dein persönliches Profil.</p> : null}
              {inboxFeedContents(false)}
              {refreshFeedback}
              {inboxBatch?.applications ? <button className="quiet" onClick={() => navigate('Bewerbungen')}>Bewerbungen ansehen →</button> : null}
              {inboxBatch?.limited ? <button className="quiet" disabled={refreshingInbox} onClick={() => void runInboxRefresh(false, true)}>Weitere Mails prüfen</button> : null}
            </section>
            <LiveInbox silent={boardSource?.source_type!=='email'} sourceId={boardSource?.source_type==='email'?boardSource.source_id:undefined} onLectures={setLectureNotices} onDecision={()=>{setLectureRefresh(value=>value+1);void refresh()}} batch={inboxBatch} mailRefresh={inboxFeed?.loadedAt} />
          </> : null}
          {page === 'Start' ? <StartPage {...{ approvePilotProposals, briefing, briefingVersion, busy, calendarUpdateKey, financeMailUpdated, homeTaskFields, inboxBatch, inboxFeed, inboxFeedContents, lectureNotices, mutate, navigate, offline, openPlanning, openTask, orderRefreshKey, partOf, pendingAdoptions, projects, refresh, reminderKey, saveProject, setBoardSource, setLectureNotices, setLectureRefresh, setReminderEdit, setTravelSelection, showProject, snapshot, today, visibleDeadlines, waiting }}/> : null}
          {page==='Bestellungstracker' ? <OrderTracker focusId={boardSource?.source_type==='order'?boardSource.source_id:undefined} api={api} refreshKey={inboxFeed?.loadedAt+':'+orderRefreshKey} onTask={openTask} onUpdate={()=>void refresh()} /> : null}
          {page==='Kalender' ? <>
            {!snapshot.acceptance ? <NewTask mutate={mutate} projects={projects?.projects} onAdded={openTask} disabled={busy || !!offline} /> : null}
            {notices.length ? <Section title="Fällige Erinnerungen" icon="bell">{notices.map(item => <div className="run-row card" key={item.id}>
              <button className="quiet" onClick={() => openTask(item.task_id)}>{tasks.find(task => task.id === item.task_id)?.title}</button>
              <button onClick={() => void mutate('/schedule/' + item.id + '/dismiss', { confirm: true })}>Ausblenden</button>
            </div>)}</Section> : null}
          </> : null}
          {page==='Vorrat & Einkauf' ? <GroceryPanel key={jump?.run} initialTab={jump?.tab} cloudImages={snapshot.cloudModel === true} api={api} recipeVersion={recipeVersion} onAsk={servings=>openDraft('Was kann ich heute mit meinem Vorrat für '+servings+' '+(servings===1?'Portion':'Portionen')+' kochen?')} refreshKey={skillRefresh('grocery')}/> : null}
          {page==='News' ? <NewsPage api={api} /> : null}
          {page==='Finanzen & Abos' ? <>
            <FinanceTabs tab={financeTab} onTab={setFinanceTab}/>
            {financeTab==='Depot'?<DepotPage api={api}/>:<>
            <MailFinance api={api} refreshKey={inboxFeed?.loadedAt??''} onUpdate={financeMailUpdated} />
            <FinancePanel focus={boardSource?.source_type==='finance'?{id:boardSource.source_id,month:boardSource.originalDue?.slice(0,7)}:undefined} api={api} refreshKey={skillRefresh('finance')+':'+financeMailRevision} />
            </>}
          </> : null}
          {page==='Urlaubsplaner' ? <TravelPlanner key={travelRequest?.run ?? jump?.run ?? 'travel'} initialView={jump?.tab} api={api} plan={travelRequest?.plan} handoff={travelRequest?.run}
            initialId={travelSelection} cloudGuide={snapshot.cloudModel === true} onSelect={setTravelSelection}
            onOutfit={request=>{setOutfitRequest(request);openFromPilot('Outfit-Assistent')}} /> : null}
          {page === 'Outfit-Assistent' ? <OutfitAssistant cloudImages={snapshot.cloudModel === true} key={outfitRequest?.run ?? jump?.run ?? 'studio'} initialTab={jump?.tab} api={api} initialPlan={outfitRequest?.plan} initialChoice={outfitRequest?.choice} initialError={outfitRequest?.error} fragranceNames={outfitRequest?.fragranceNames} initialRequired={outfitRequest?.required} onOpenPlanner={()=>navigate('Urlaubsplaner')} /> : null}
          {page === 'Bewerbungen' ? <Applications key={jump?.run} initialTab={jump?.tab} initialId={boardSource?.source_type==='application'?boardSource.source_id:undefined} api={api} onBack={() => setPage('Start')} /> : null}
          {page === 'Einstellungen' ? <SettingsPage {...{ approvePilotProposals, builderStatus, busy, clearInboxFeed, improvement, mutate, navigate, offline, openDraft, pendingAdoptions, setBuilderStatus, setFinanceTab, setImprovement, setSettingsSection, settingsSection, show, snapshot, waiting }}/> : null}
        </SafeArea> : null}
        {taskProject&&page==='Projekte'?<FormWindow title="Neue Projektaufgabe" onClose={()=>setTaskProject(undefined)}>
          <NewTask expanded projects={projects?.projects} projectId={taskProject} mutate={mutate} disabled={busy||!!offline}
            onAdded={id=>{setTaskProject(undefined);openTask(id)}}/>
        </FormWindow>:null}
        {currentTask ? <FormWindow title={currentTask.title} onClose={() => setTaskId(null)}>
          {error && currentTask && (error.path.startsWith('/tasks/') || error.path.startsWith('/schedule')) ? <p role="alert">{error.message}</p> : null}
          <TaskEditor key={currentTask.id + ':' + currentTask.revision} task={currentTask} tasks={tasks} schedule={schedule} projects={projects?.projects} openSchedule={taskScheduleFocus}
            mutate={mutate} onClose={() => setTaskId(null)} loadHistory={id => api('/tasks/' + id)} />
        </FormWindow> : null}
      </div>
    </main>
    {pilotOpen?null:<button type="button" className="pilot-open" onClick={()=>togglePilot(true)}><Icon name="chat"/>Pilot</button>}
    <ChatPanel {...{ activeReply, answerPart, answerTripChange, approvePilotProposals, askPilot, askTripChange, attachmentInput, busy, canChat, cardActions, chatAppointment, chooseReply, composer, composerError, currentTripChange, dictationStop, doc, docError, earlier, executeChatSkill, focus, goProjectWork, groceryImageInput, group, inboxBatch, inboxShortcut, input, mayReply, mutate, offline, openFromPilot, openTask, page, partOf, pendingAdoptions, projectReview, readingFile, readyAnswer, refreshFeedback, refreshingInbox, removeDocument, resetConversation, runError, runInboxRefresh, selectDocument, selectGroceryImage, sessionExpired, setInput, setNewConversation, setReplyTo, setSynthetic, setTripChange, show, skillBusy, skillResult, snapshot, submit, synthetic, togglePilot, useQuickReply, waitingForChat }}/>
  </div>
}
applyTheme(resolveTheme(storedChoice()))
createRoot(document.getElementById('app')!).render(<App />)
