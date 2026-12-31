import {ChatPhrases} from './travel-extras.tsx'
import {Icon,iconPaths,reminderIcons,type IconName} from './icon.tsx'
import {QuickSearch,type QuickEntry} from './quick-search.tsx'
import {ask,FilePick,FormWindow,SafeArea} from './dialog.tsx'
import { PlanningPanel } from './planning-settings.tsx'
import { PhonePanel } from './phone-settings.tsx'
import {BulkApproval,approveEach} from './bulk-approval.tsx'
import {LocalCard,PartsCard,partLine,type ChatCardActions,type Part} from './chat-card.tsx'
import {chatWhen} from '../runtime/chat-when.ts'
import type {ModelChoice,ModelProvider} from '../runtime/model-areas.ts'
import {ModelSettings} from './model-settings.tsx'
import {answerTitle,type LocalOpen,type LocalView} from '../runtime/chat-local-types.ts'
import { confirmImageTransfer } from './image-consent.ts'
import {TasksBoard} from './tasks-board.tsx'
import type {BoardItem,BoardSourcePatch} from '../runtime/tasks-board-types.ts'
import {ProjectDeadlineRow,ProjectProposal,ProjectsPanel,priorityText} from './projects.tsx'
import {ReplyWaiting} from './reply-waiting.tsx'
import {priorityRank,type ProjectArea,type Project,type ProjectChange,type ProjectPlan,type ProjectSuggestion,type ProjectsOverview,type ProjectWork} from '../runtime/project-types.ts'
import {weekdayNames,type SeriesChange} from '../runtime/calendar-series-types.ts'
import type {CalendarConfirmation} from '../runtime/calendar-conflicts.ts'
import {briefingClock,calendarWeek,visibleOnStart} from './home-briefing.ts'
import {WayNote} from './event-place.tsx'
import type {WayView} from '../runtime/way-types.ts'
import {offerUndo,TickBox,undoFor,UndoToast} from './undo.tsx'
import {DepartureNote,WeekCard, NowCard } from './day-plan.tsx'
import { WeatherCard } from './weather.tsx'
import {calendarLanes} from './calendar-lanes.ts'
import {quickReplyFor} from './chat-quick-replies.ts'
import {followUpSuggestions,pageQuestions,starterGroups} from './chat-suggestions.ts'
import {DateInput,dueText,TimeInput} from './presentation.tsx'
import {MAX_CHAT_INPUT} from '../runtime/model-payload.ts'
import { MailFinance } from './mail-finance.tsx'
import { OrderApprovals, OrderTracker } from './clothing-orders.tsx'
import { ChatRecipe, ChatRecipeOptions, GroceryAnswerCard, GroceryPanel, scanGroceryFile } from './grocery.tsx'
import type { GroceryAnswer } from '../runtime/grocery-types.ts'
import { DepotPage } from './depot.tsx'
import { FinanceForm, FinancePanel, FinanceTabs } from './finance.tsx'
import { loadNews, NewsPage } from './news.tsx'
import { UniCalculator } from './uni-rechner.tsx'
import { financeKinds, money, type FinanceChange } from '../runtime/finance-types.ts'
import type { TripChangeResult, TripChatPlan } from '../runtime/trip-types.ts'
import { TravelPlanner } from './travel.tsx'
import { resolveOutfitAnchor, type OutfitChatPlan, type OutfitChoice, type WardrobeItem } from '../runtime/outfit-types.ts'
import { useEffect, useEffectEvent, useRef, useState, type FormEvent, type ReactNode, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { ProfilePanel } from './personal-profile.tsx'
import { ReminderDialog, RemindersList, RemindersWeek } from './reminders.tsx'
import { AppointmentForm } from './appointment-form.tsx'
type CalendarReminder = { day: string, id: string, title: string, kind: string, icon: string, time: string | null, deadline: boolean, repeat: string }
import { Dictation } from './dictation.tsx'
import { OutfitAssistant } from './outfit.tsx'
import { ApplicationApprovals, Applications } from './applications.tsx'
import { NewTask, TaskEditor, TaskList, displayTime, priorityNames } from './workspace.tsx'
import type { CalendarProposal, CalendarTarget } from '../connectors/mac-calendar.ts'
import type { ConnectorEntry } from '../connectors/catalog.ts'
import type { GoogleEvent, GoogleService, GoogleStatus } from '../connectors/google.ts'
import type { ScheduleRow, TaskContext, TaskRow, Week } from '../runtime/workspace.ts'
import type { ModelPreview } from '../runtime/model-payload.ts'
import type { AttentionMail, InboxRefresh, InboxPlan } from '../runtime/refresh-inbox.ts'
import type { InboxProposal } from '../runtime/inbox.ts'
import type { FreePlan } from '../runtime/availability.ts'
import { MAX_SOURCE_BYTES, sourceNote, type SourceNote } from '../runtime/source-note.ts'
import { inboxLabelNames, mailCategoryNames } from '../../agents/lifepilot/tools/classify-mail.ts'
import { categoryLabels, suggestCategory } from '../runtime/categories.ts'
import { dateInBerlin, mondayOf, shiftDay } from '../runtime/values.ts'
import type { Result } from '../../agents/lifepilot/tools/validate.ts'

type State = 'permission' | 'queued' | 'running' | 'review' | 'accepted' | 'denied' | 'cancelled' | 'failed'
type Approval = { id: string, action: 'model' | 'adopt', state: string, expires_at: string }
type Entry = { id: string, content: string, source: string, scope: 'owner' | 'lifepilot', replaces: string | null }
type Followup = { turn: number, input: string, previousResult: Result | null, sharesPrevious: boolean, previousLocal?: LocalView }
type Run = { waiting?:'news', local?:LocalView, ways?:WayView[], projectChange?:ProjectChange, seriesChange?:SeriesChange, previous_run?:string|null, parent_run?:string|null, updated_at:string, financeChanges?:FinanceChange[], groceryChange?:GroceryAnswer, financeChange?:FinanceChange, googleSync?: 'pending' | 'saved' | 'removed' | null, id: string, input: string, state: State, origin: 'ui' | 'cli', result: Result | null,
  error: string | null, turn: number, followups: Followup[], version: string, approvals: Approval[], memory: Entry[], context: TaskContext[],
  reference_day: string | null, sourceName: string | null }
type Snapshot = { backup?: { last: string, ok: boolean, failed: boolean }, modelProvider?: ModelProvider, modelChoice?: ModelChoice, codexInstalled?: boolean, claudeInstalled?: boolean, cloudModel?: boolean, directTestChat?:boolean, nightbot?:boolean, googleAppointmentWrite?: boolean, modelName?: string, version: string, acceptance: boolean, chatMode: 'disabled' | 'synthetic' | 'private', runs: Run[], tasks?: TaskRow[], schedule?: ScheduleRow[], connectors?: ConnectorEntry[],
  agents: { name: string, description: string, version: string }[],
  calendarTarget?: { name: string, account: string } | null
  fixtures: { ui: string, cli: string, memory: string } | null }

const labels: Record<State, string> = {
  permission: 'Wartet auf Freigabe', queued: 'In der Warteschlange', running: 'In Bearbeitung',
  review: 'Zur Prüfung bereit', accepted: 'Übernommen', denied: 'Abgelehnt', cancelled: 'Abgebrochen', failed: 'Fehlgeschlagen',
}
const proposalNames = { place:'Ort eintragen', rename:'Titel ändern', description:'Beschreibung ändern', category:'Kategorie ändern', archive:'Eintrag aus Kalender und Aufgaben entfernen', deadline: 'Frist ändern', priority: 'Priorität ändern', complete: 'Aufgabe abschließen',
  plan: 'Zeitblock planen', reschedule: 'Zeitblock verschieben', reminder: 'Erinnerung anlegen', remember: 'Präferenz merken', correct_memory: 'Präferenz korrigieren' }
const inFlight = new Set<State>(['queued', 'running'])
const openStates = new Set<State>(['permission', 'queued', 'running', 'review'])
const navigation = [
  { title: 'Übersicht', links: [['Start', 'home'], ['Kalender', 'calendar'], ['Aufgaben','listtodo'], ['Posteingang', 'inbox'], ['News', 'news']] },
  { title: 'Planen', links: [['Projekte','folder'], ['Unirechner','cap'], ['Bewerbungen', 'briefcase'], ['Urlaubsplaner', 'plane']] },
  { title: 'Persönlich', links: [['Finanzen & Abos','wallet'], ['Vorrat & Einkauf','basket'], ['Outfit-Assistent', 'shirt'], ['Bestellungstracker', 'parcel']] },
] as const
type Page = typeof navigation[number]['links'][number][0] | 'Einstellungen'
/** Andere Wörter, unter denen man einen Bereich in der Suche findet. */
const areaWords: Partial<Record<Page,string>> = {
  Start:'übersicht heute', Kalender:'termine erinnerungen woche', Aufgaben:'todo fristen', Posteingang:'mails nachrichten email', News:'nachrichten',
  Projekte:'uni arbeit privat', Unirechner:'noten schnitt studium', Bewerbungen:'jobs stellen', Urlaubsplaner:'reisen urlaub',
  'Finanzen & Abos':'geld budget ausgaben gehalt', 'Vorrat & Einkauf':'einkaufsliste lebensmittel', 'Outfit-Assistent':'kleidung styling studio',
  Bestellungstracker:'pakete lieferung retoure', Einstellungen:'skills funktionen profil verbindungen iphone',
}


/** Einkäufe, Versand und Retouren bilden in der Anzeige eine Kategorie. */
type ShownLabel = Exclude<keyof typeof inboxLabelNames, 'shipping' | 'returns'>
const shownLabel = (label: keyof typeof inboxLabelNames): ShownLabel => label === 'shipping' || label === 'returns' ? 'orders' : label
const shownLabelName = (label: keyof typeof inboxLabelNames) => shownLabel(label) === 'orders' ? 'Einkäufe' : inboxLabelNames[label]
const shownLabels = (Object.keys(inboxLabelNames) as (keyof typeof inboxLabelNames)[]).filter((label): label is ShownLabel => label !== 'shipping' && label !== 'returns')
const mailLabelIcons = {
  newsletter:'envelope', careers:'briefcase', finance:'wallet', travel:'plane', learning:'wand', orders:'basket', shipping:'parcel',
  returns:'parcel', accounts:'settings', personal:'chat', leisure:'calendar', housing:'home', university:'listtodo', work:'briefcase', review:'search',
} as const satisfies Record<keyof typeof inboxLabelNames, keyof typeof iconPaths>

function Loading({ label }: { label: string }) {
  return <div className="loading" role="status"><span>{label}</span><progress aria-label={label} /></div>
}

/** Gemeinsamer Weg zum Server. Nach dem Abhaken bietet er „Rückgängig“ an (undo.tsx). */
async function api<T>(path: string, payload?: object, timeout?: number): Promise<T> {
  const undo = await undoFor(request, path, payload)
  const value = await request<T>(path, payload, timeout)
  if (undo) offerUndo(undo)
  return value
}
async function request<T>(path: string, payload?: object, timeout = 7000): Promise<T> {
  const response = await fetch('/api' + path, {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(timeout),
  })
  const value = await response.json()
  if (!response.ok) throw Object.assign(new Error(value.error), { status:response.status })
  return value
}

const inboxCommand = /^(?:aktualisieren|(?:bitte\s+)?prüfe?\s+(?:den\s+)?(?:e[ -]?mail[ -]?verlauf|e[ -]?mails|posteingang)|(?:den\s+)?(?:e[ -]?mail[ -]?verlauf|e[ -]?mails|posteingang)\s+(?:prüfen|aktualisieren))[.!?]*$/iu

function Status({ state }: { state: State }) {
  return <span className={`status ${state}`}><span className="dot" />{labels[state]}</span>
}

const signInFormat = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })
const googlePurpose = { calendar: 'Termine im Kalender anzeigen', 'calendar-write': 'Ausgefallene Vorlesungen im Hauptkalender anpassen', gmail: 'Betreff und Absender lesen', 'gmail-content': 'Posteingang, Fristen und Bestellungen lesen',
  'calendar-test': 'Bestätigte Termine in Google speichern', 'gmail-sort': 'LifePilot-Labels an Mails setzen' }
const googleNames = { calendar: 'Google Kalender', 'calendar-write':'Google-Hauptkalender · Vorlesungsausfälle', gmail: 'Gmail · Nur Kopfzeilen', 'gmail-content': 'Gmail',
  'calendar-test': 'Google Kalender · Termine speichern', 'gmail-sort': 'Gmail · Labels verwalten' }

function PersonalAccountOverview({version,testMode}:{version:string,testMode:boolean}){
  const [gmail,setGmail]=useState<string>()
  const [labels,setLabels]=useState(false)
  useEffect(()=>{
    if(testMode) return
    let active=true
    void api<{gmail:string|null}>('/google/account').then(result=>{
      if(active && result.gmail) setGmail(result.gmail)
    }).catch(()=>{})
    void api<{enabled:boolean}>('/inbox/categorization').then(result=>{
      if(active) setLabels(result.enabled)
    }).catch(()=>{})
    return ()=>{active=false}
  },[testMode])
  return <section className="card settings">
    <h2>LifePilot {version === '1.0.0' ? '1.0' : version}</h2>
    <p>{testMode?'Testprofil':gmail?'Persönliches Konto · '+gmail:'Persönliches Profil'}</p>
    {labels ? <p>Automatische Gmail-Kategorien aktiv</p>:null}
  </section>
}
type Theme = 'light' | 'dark'
type ThemeChoice = Theme | 'auto'
/** Gespeicherte Wahl; ohne Wahl folgt LifePilot dem Erscheinungsbild von macOS (HIG dark-mode.md › Best practices). */
function storedChoice(): ThemeChoice {
  try { const value = localStorage.getItem('lifepilot-theme'); if (value === 'light' || value === 'dark') return value } catch { /* ohne Speicher Systemeinstellung */ }
  return 'auto'
}
const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
const resolveTheme = (choice: ThemeChoice): Theme => choice === 'auto' ? (systemDark.matches ? 'dark' : 'light') : choice
systemDark.addEventListener('change', () => { if (storedChoice() === 'auto') applyTheme(resolveTheme('auto')) })
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#161719' : '#f3f4f6')
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme)
}

/** Erscheinungsbild: Auswahl per Klick, erst „Anwenden“ übernimmt sie. */
function AppearanceSettings() {
  const [applied, setApplied] = useState<ThemeChoice>(storedChoice)
  const [choice, setChoice] = useState<ThemeChoice>(applied)
  const [saved, setSaved] = useState(false)
  const apply=()=>{
    const root=document.documentElement
    root.classList.add('theme-switching')
    applyTheme(resolveTheme(choice)); setApplied(choice); setSaved(true)
    try { if (choice === 'auto') localStorage.removeItem('lifepilot-theme'); else localStorage.setItem('lifepilot-theme', choice) } catch { /* Wahl gilt bis zum Neuladen */ }
    setTimeout(()=>root.classList.remove('theme-switching'),400)
  }
  return <section className="card settings appearance-settings" aria-labelledby="appearance-title">
    <h2 id="appearance-title">Erscheinungsbild</h2>
    <p>Wähle das Design und bestätige mit „Anwenden“.</p>
    <div className="appearance-choice" role="radiogroup" aria-label="Erscheinungsbild">
      {([['auto','Wie macOS','settings'],['light','Heller Modus','sun'],['dark','Dunkler Modus','moon']] as const).map(([value,label,icon])=>
        <button type="button" key={value} className="appearance-tile" role="radio" aria-checked={choice===value}
          onClick={()=>{setChoice(value);setSaved(false)}}>
          <span className="appearance-preview" data-preview={resolveTheme(value)} aria-hidden><i/><b/></span>
          <span className="appearance-label"><Icon name={icon}/>{label}{applied===value?<small>Aktiv</small>:null}</span>
        </button>)}
    </div>
    {choice!==applied||saved?<div className="appearance-footer">
      <small role="status">{choice!==applied?'Noch nicht angewendet.':(applied==='auto'?'Erscheinungsbild wie macOS':applied==='dark'?'Dunkler Modus':'Heller Modus')+' ist aktiv.'}</small>
      {choice!==applied?<button type="button" className="primary" onClick={apply}>Anwenden</button>:null}
    </div>:null}
  </section>
}

/** Öffnet genau eine Google-Anmeldeseite für den angegebenen Dienst (nie mehrere). */
let googleSignInOpening = false
async function openGoogleSignIn(service: GoogleService) {
  if (googleSignInOpening) return
  googleSignInOpening = true
  try {
    const result = await api<{ url: string }>('/google/connect', { service, confirm: true })
    const target = new URL(result.url)
    if (target.origin !== 'https://accounts.google.com' || target.pathname !== '/o/oauth2/v2/auth') throw new Error('Die Google-Anmeldung konnte nicht geöffnet werden.')
    window.location.assign(target.href)
  } finally { setTimeout(() => { googleSignInOpening = false }, 4000) }
}

function GoogleSettings({onMailConnectionChange}: {onMailConnectionChange:()=>void}) {
  const [status, setStatus] = useState<GoogleStatus[]>()
  const [gmailAccount, setGmailAccount] = useState<string | null>()
  useEffect(() => {
    if (!status?.some(item=>item.connected && (item.service==='gmail' || item.service==='gmail-content'))) {
      setGmailAccount(null)
      return
    }
    let current = true
    void api<{gmail:string|null}>('/google/account',undefined,15000).then(result=>{
      if (current) setGmailAccount(result.gmail)
    },()=>{ if (current) setGmailAccount(null) })
    return ()=>{current=false}
  },[status])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(() => new URLSearchParams(location.search).get('google') === 'cancelled'
    ? 'Die Google-Anmeldung wurde nicht abgeschlossen. Du kannst es erneut versuchen.' : '')
  useEffect(() => {
    let active = true
    const load = () => api<GoogleStatus[]>('/google/status').then(entries => {
      if (!active) return
      setStatus(entries)
      void api<GoogleStatus[]>('/google/check', {}, 20000).then(checked => { if (active) setStatus(checked) }, () => {})
    }, cause => { if (active) setError(cause instanceof Error ? cause.message : 'Verbindungen konnten nicht geladen werden.') })
    void load()
    // Wurde in einem anderen Tab angemeldet, ist der Stand beim Zurückkehren aktuell.
    const back = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', back)
    return () => { active = false; document.removeEventListener('visibilitychange', back) }
  }, [])
  const expired = status?.filter(entry => entry.expired).length ?? 0
  const open = status?.filter(entry => !entry.connected && entry.configured && entry.service !== 'gmail').length ?? 0
  async function act(action: () => Promise<void>) {
    setBusy(true); setError('')
    try { await action() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Google-Aktion fehlgeschlagen.') }
    finally { setBusy(false) }
  }
  function configure(service: GoogleService, file: File) {
    return act(async () => {
      if (!/\.json$/i.test(file.name) || file.size > 16000) throw new Error('Wähle die von Google heruntergeladene JSON-Datei.')
      let credentials: unknown
      try {
        const parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()))
        const client = parsed?.installed
        if (typeof client?.client_id !== 'string' || typeof client?.client_secret !== 'string') throw new Error()
        credentials = { installed: { client_id: client.client_id, client_secret: client.client_secret } }
      } catch { throw new Error('Die Datei muss ein Google-OAuth-Client vom Typ Desktop-App sein.') }
      setStatus(await api('/google/configure', { service, credentials, confirm: true }))
      if (service === 'gmail' || service === 'gmail-content') onMailConnectionChange()
    })
  }
  function connect(service: GoogleService) {
    return act(() => openGoogleSignIn(service))
  }
  const [trips, setTrips] = useState<{ id: string, destination: string, start: string, end: string }[]>([])
  useEffect(() => { void api<typeof trips>('/google/trips').then(setTrips, () => {}) }, [status])
  const writable = status?.some(entry => entry.service === 'calendar-test' && entry.connected)
  return <section className="card settings google-connections" aria-label="Google-Verbindungen">
    <h2>Google-Verbindungen</h2>
    {gmailAccount && <p className="google-account"><small>Verbundenes Gmail-Konto</small><strong>{gmailAccount}</strong></p>}
    {new URLSearchParams(location.search).get('google') === 'linked' ? <p role="status" className="google-summary" data-state="ok">Anmeldung bei Google erfolgreich.</p> : null}
    {status?.some(entry => entry.connected || entry.configured) ? <p className="google-summary" data-state={expired ? 'expired' : undefined}>{expired ? expired + (expired === 1 ? ' Anmeldung ist abgelaufen.' : ' Anmeldungen sind abgelaufen.')
      : open ? open + (open === 1 ? ' Anmeldung ist offen.' : ' Anmeldungen sind offen.') : 'Alle eingerichteten Verbindungen sind angemeldet. Du musst nichts tun.'}</p> : null}
    {!status && !error && <p role="status">Verbindungen werden geladen …</p>}
    {error && <p role="alert">{error}</p>}
    {!status && error && <button type="button" disabled={busy} onClick={()=>void act(async()=>setStatus(await api('/google/status')))}>Erneut versuchen</button>}
    {status?.filter(entry=>entry.service!=='gmail'||entry.connected||!status.some(other=>other.service==='gmail-content'&&(other.connected||other.configured)))
      .map(entry=><article className="google-connection" key={entry.service}>
        <div><h3>{googleNames[entry.service]}</h3><p className="google-purpose">{googlePurpose[entry.service]}</p><span className="status" data-state={entry.expired?'expired':undefined}>{entry.expired?'Abgelaufen':entry.connected?'Verbunden':entry.configured?'Anmeldung offen':'Einrichtung offen'}</span>
          {entry.connected&&entry.since?<small className="google-since">Angemeldet am {signInFormat.format(new Date(entry.since))}</small>:null}</div>
        {entry.expired ? <button type="button" className="primary" disabled={busy} onClick={()=>void connect(entry.service)}>Neu anmelden</button> : null}
        {entry.connected ? <details className="google-manage"><summary>Verwalten</summary><div className="google-actions"><button type="button" disabled={busy} onClick={()=>void connect(entry.service)}>Erneut anmelden</button><button type="button" disabled={busy} onClick={()=>void act(async()=>{
          if (!await ask({title:googleNames[entry.service]+' trennen?',text:'LifePilot verliert den Zugriff auf diesem Mac. Die Berechtigung bei Google kannst du in deinem Google-Konto widerrufen.',action:'Trennen',danger:true})) return
          setStatus(await api('/google/disconnect',{service:entry.service,confirm:true}))
          if (entry.service==='gmail'||entry.service==='gmail-content') onMailConnectionChange()
        })}>Trennen</button></div></details> : entry.configured ?
          <button type="button" disabled={busy} onClick={()=>void connect(entry.service)}>Mit Google anmelden</button> :
          <details className="google-setup"><summary>Einrichten</summary><p>Einmalig nötig: Lade die Zugangsdatei aus deinem Google-Projekt herunter und wähle sie hier aus. <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener noreferrer">Google-Projekt öffnen</a></p>
            <FilePick label="Zugangsdatei auswählen" accept=".json,application/json" disabled={busy} onPick={files=>void configure(entry.service,files[0])}/></details>}
        {!entry.connected && entry.configured && <details className="google-setup"><summary>Zugangsdatei ersetzen</summary>
          <FilePick label="Zugangsdatei auswählen" accept=".json,application/json" disabled={busy} onPick={files=>void configure(entry.service,files[0])}/></details>}
      </article>)}
    {status && trips.map(item => <article className="google-connection" key={item.id}>
      <div><h3>Reise nach {item.destination}</h3><p className="google-purpose">{writable ? 'Der Eintrag in Google Kalender fehlt noch. LifePilot versucht es alle zehn Minuten.' : 'Wird eingetragen, sobald „' + googleNames['calendar-test'] + '“ verbunden ist.'}</p></div>
      {writable ? <button type="button" disabled={busy} onClick={() => void act(async () => {
        await api('/trips/google', { tripId: item.id, confirm: true }, 45000)
        const left = await api<typeof trips>('/google/trips'); setTrips(left)
        if (left.some(entry => entry.id === item.id)) throw new Error('Google hat den Eintrag noch nicht angenommen. LifePilot versucht es weiter.')
      })}>Jetzt eintragen</button> : null}
    </article>)}
  </section>
}

const okAreas = { pilot: 'Pilot-Vorschläge', replies: 'Wartet auf Antwort', finance: 'Finanzvorschläge', orders: 'Bestellungen', applications: 'Bewerbungen', slots: 'Terminvorschläge' }
/** Eine Zeile für alle Bereiche, in denen nichts wartet. Welche Namen sichtbar sind, entscheidet das Stylesheet anhand der gefüllten Karten. */
function OkDone() {
  return <div className="card ok-done"><p><span aria-hidden>✓</span><strong>Alles erledigt</strong></p>
    <ul aria-label="Bereiche ohne offene Punkte">{Object.entries(okAreas).map(([area, name]) => <li key={area} data-for={area}>{name}</li>)}</ul></div>
}

function Section({ title, icon, children, className }: { title: string, icon: IconName, children: ReactNode, className?: string }) {
  return <section className={className ? 'section ' + className : 'section'}><h2><Icon name={icon}/>{title}</h2>{children}</section>
}

const inboxTopics = { returns: 'Retoure', deadlines: 'Frist', orders: 'Bestellung', appointments: 'Termin' }

const shipmentLabels = { order: 'Bestellung', 'return-open': 'Retoure offen', 'return-in-transit': 'Retoure unterwegs',
  'return-closed': 'Retoure eingegangen oder erledigt', 'return-unknown': 'Retourenstatus unklar' }

const inboxPollMs = 120_000
type InboxFeed = { account?:string, incomplete?:boolean, rateLimited?:boolean, messages: AttentionMail[], loadedAt: string }
const mailDate = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })

function lectureTime(target: NonNullable<InboxProposal['lecture']>) {
  const start = target.google?.start ?? target.local?.start, end = target.google?.end ?? target.local?.end
  return start?.includes('T') && end ? ' · ' + clockFormat.format(new Date(start)) + '–' + clockFormat.format(new Date(end)) : ''
}

function LiveInbox({ onDecision, batch, lecturesOnly=false, mailRefresh, onLectures, sourceId, silent=false }: {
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

function RunRow({ run, onClick }: { run: Run, onClick: () => void }) {
  return <button className="run-row card" onClick={onClick}>
    <span className="run-title">{run.input}</span><Status state={run.state} /><span className="arrow" aria-hidden>›</span>
  </button>
}

const clockFormat = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })

function CalendarExport({ slot, preferred, onSaved }: { slot: string, preferred: boolean, onSaved: () => void }) {
  const [choices, setChoices] = useState<CalendarTarget[]>()
  const [target, setTarget] = useState('')
  const [proposal, setProposal] = useState<CalendarProposal>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState('')
  async function act(operation: () => Promise<void>) {
    if (busy) return
    setBusy(true); setError('')
    try { await operation() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Kalenderaktion fehlgeschlagen.') }
    finally { setBusy(false) }
  }
  function preview(calendar?: string) {
    return act(async () => setProposal(await api('/mac-calendar/preview', { slot, calendar })))
  }
  return <details>
    <summary>In Mac-Kalender eintragen</summary>
    {saved ? <p role="status">{saved}</p> : proposal ? <>
      <p>{proposal.title} · {displayTime(proposal.start)} bis {displayTime(proposal.end)}</p>
      <p>Ziel: {proposal.target.name} ({proposal.target.account})</p>
      <button type="button" disabled={busy} onClick={() => void act(async () => {
        try {
          await api('/mac-calendar/approve', { approval: proposal.approval, confirm: true }, 65000)
          setSaved('An den Mac-Kalender übergeben. Google synchronisiert über den ausgewählten Account.')
          onSaved()
        } finally { setProposal(undefined) }
      })}>Termin im Zielkalender speichern</button>
      <button type="button" disabled={busy} onClick={() => setProposal(undefined)}>Zurück</button>
    </> : <>
      {preferred ? <button type="button" disabled={busy} onClick={() => void preview()}>Vorschau für gemerkten Kalender</button> : null}
      {choices ? <>
        {choices.length ? <>
          <label>Zielkalender<select value={target} onChange={event => setTarget(event.target.value)}>
            <option value="">Google-Kalender auswählen</option>
            {choices.map(item => <option key={item.id} value={item.id}>{item.name} ({item.account})</option>)}
          </select></label>
          <button type="button" disabled={busy || !target} onClick={() => void preview(target)}>Terminvorschau</button>
        </> : <p>Kein beschreibbarer Internetkalender gefunden.</p>}
      </> : null}
      <button type="button" disabled={busy} onClick={() => void act(async () => {
        setTarget('')
        setChoices(await api('/mac-calendar/list', { confirm: true }, 65000))
      })}>Mac-Kalender laden</button>
    </>}
    {error ? <p role="alert">{error}</p> : null}
  </details>
}

function FreeWindowFinder({ date, onDraft, allowMac, work }: { date: string, onDraft?: (input: string) => void, allowMac: boolean, work?:ProjectWork }) {
  const [result, setResult] = useState<FreePlan>()
  const [usedMac, setUsedMac] = useState(false)
  const [macReady, setMacReady] = useState(false)
  const [title, setTitle] = useState(work?.title??'')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const query = new URLSearchParams()
    for (const key of ['date', 'start', 'end', 'days', 'minutes']) query.set(key, String(fields.get(key) ?? ''))
    setBusy(true); setError(''); setResult(undefined)
    try {
      const mac = allowMac && fields.has('mac')
      if (mac && !macReady) {
        await api('/mac-calendar/list', { confirm: true }, 65000)
        setMacReady(true)
      }
      setResult(mac ? await api<FreePlan>('/mac-calendar/free-windows', {
        date: query.get('date'), start: query.get('start'), end: query.get('end'),
        minutes: Number(query.get('minutes')), days: Number(query.get('days')), confirm: true,
      }, 65000) : await api<FreePlan>('/free-windows?' + query))
      setUsedMac(mac)
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Zeitfenster konnten nicht berechnet werden.') }
    finally { setBusy(false) }
  }
  return <details className="card settings disclosure calendar-tools" open={work?true:undefined}><summary>Freie Zeit finden</summary>
    {work?<p>{work.title}{work.date?' · Zieldatum '+formatDate(work.date):''}</p>:null}
    <form onSubmit={search}>
      <div className="calendar-filter-fields">
        <label>Ab Datum<DateInput name="date"  defaultValue={date} required /></label>
        <label>Tage<input name="days" type="number" defaultValue={work?.date&&work.date>=date?Math.min(7,Math.floor((Date.parse(work.date)-Date.parse(date))/86_400_000)+1):7} min={1} max={7} required /></label>
        <label>Dauer in Minuten<input name="minutes" type="number" defaultValue={60} min={15} max={480} required /></label>
        <label>Frühestens<TimeInput name="start" defaultValue="09:00" required /></label>
        <label>Spätestens bis<TimeInput name="end" defaultValue="20:00" required /></label>
      </div>
      {allowMac ? <label className="data-check"><input type="checkbox" name="mac" />Mac-Kalender berücksichtigen</label> : null}
      {onDraft ? <label className="calendar-purpose">Vorhaben für den Chat (optional)<input value={title} maxLength={120} onChange={event => setTitle(event.target.value)} /></label> : null}
      <button className="primary" disabled={busy}>{busy ? 'Suche läuft …' : 'Zeitfenster suchen'}</button>
    </form>
    {error ? <p role="alert">{error}</p> : null}
    {result ? <div aria-live="polite">
      <p>{result.windows.length ? (usedMac ? 'Berücksichtigt Mac-Kalender und lokale Zeitblöcke' : 'Berücksichtigt lokale Zeitblöcke') : 'In diesem Zeitraum passt kein Zeitfenster.'}</p>
      {result.datesWithUntimedAppointments.length ? <p>Termine ohne Uhrzeit bitte prüfen · {result.datesWithUntimedAppointments.map(formatDate).join(', ')}</p> : null}
      <ul>{result.windows.map(window => <li key={window.at}>
        <time dateTime={window.at}>{displayTime(window.at)} – {clockFormat.format(new Date(window.endsAt))}</time>
        {onDraft && title.trim() ? <button type="button" onClick={() => onDraft(
          `Lege die Aufgabe „${title.trim()}“ an und plane am ${window.day} um ${clockFormat.format(new Date(window.at))} Uhr einen Block von ${result.query.minutes} Minuten.`
        )}>Im Chat planen</button> : null}
      </li>)}</ul>
    </div> : null}
  </details>
}

const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const monthName = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortMonth = new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' })
function monthShift(month: string, delta: number) {
  const date = new Date(month + 'T00:00:00Z')
  date.setUTCMonth(date.getUTCMonth() + delta)
  return date.toISOString().slice(0, 10)
}

type CalendarEntry = { key: string, title: string, at?: string, endsAt?:string, category?: string, taskId?: string, tripId?: string, cancellation?:boolean, kind?:string, source?: string }
const fullDayFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })

function CalendarOverview({ today, openTask, openTrip, onReminder, onAppointment, updateKey, mode, onCalendar, lectureNotices=[], briefing }: {
  today: string, openTask: (id: string) => void, openTrip?: (id: string) => void, onReminder?: (id: string) => void, onAppointment?: (day: string) => void, updateKey: string, mode: 'week' | 'month', onCalendar?: () => void, lectureNotices?:InboxProposal[], briefing?:{now:Date,remaining:boolean,tomorrowItems:string[]}
}) {
  // Jeder Eintrag ist anklickbar: Termine und Aufgaben öffnen sich zum Bearbeiten, Reisen im Urlaubsplaner, fremde Einträge zeigen ihre Angaben.
  const [peek,setPeek]=useState<CalendarEntry>()
  const [addOpen,setAddOpen]=useState(false)
  const openEntry=(item:CalendarEntry)=>{ if(item.taskId)openTask(item.taskId); else if(item.tripId&&openTrip)openTrip(item.tripId); else setPeek(item) }
  const currentMonth = today.slice(0, 7) + '-01'
  const [month, setMonth] = useState(currentMonth)
  const [activeDay, setActiveDay] = useState(today)
  const [view,setView]=useState<'day'|'week'|'month'>('month')
  const dayView=view==='day'
  const [plan, setPlan] = useState<Week & { external?: GoogleEvent[], calendarIncomplete?: boolean, holidays?:{date:string,name:string}[], reminders?:CalendarReminder[] }>()
  const [calendarError, setCalendarError] = useState('')
  const [calendarLoading,setCalendarLoading]=useState(true)
  const firstDay = mondayOf(mode === 'month' ? month : today)
  const days = mode === 'month' ? 42 : 8
  const lastDay = shiftDay(firstDay, days - 1)

  useEffect(() => {
    let current = true
    setCalendarLoading(true)
    void api<Week & { external?: GoogleEvent[], calendarIncomplete?: boolean, holidays?:{date:string,name:string}[], reminders?:CalendarReminder[] }>('/calendar-grid?' + new URLSearchParams({ start: firstDay, days: String(days) })).then(result => {
      if (current) { setCalendarError(''); setPlan(result) }
    }, cause => { if (current) setCalendarError(cause.message) }).finally(()=>{if(current)setCalendarLoading(false)})
    return () => { current = false }
  }, [firstDay, days, updateKey])

  const current = plan?.start === firstDay && plan.end === lastDay ? plan : undefined
  function entriesFor(date: string): CalendarEntry[] {
    const local = current?.entries.filter(item => item.day === date && (mode==='month'||['slot','appointment','travel'].includes(item.kind))).map(item => ({
      key: 'local:' + item.id, title: item.title, kind:item.kind, at: item.at ?? undefined, endsAt:item.endsAt??undefined, category: item.category ?? undefined, taskId: item.kind==='travel' ? undefined : item.taskId, tripId: item.kind==='travel' ? item.taskId : undefined,
      cancellation:lectureNotices.some(row=>row.lectureCancellation?.date===date&&row.lectureCancellation.target?.local&&
        (row.lectureCancellation.target.local.slot??row.lectureCancellation.target.local.id)===item.id),
    })) ?? []
    const external = current?.external?.filter(item => item.allDay ? item.start <= date && item.end > date :
      dateInBerlin(new Date(item.start)) === date).map(item => ({
        key: 'google:' + item.id, title: item.title + ' · Google Kalender', at: item.allDay ? undefined : item.start, endsAt:item.allDay?undefined:item.end,
        cancellation:lectureNotices.some(row=>row.lectureCancellation?.date===date&&row.lectureCancellation.target?.google?.id===item.id),
        category: suggestCategory(item.title, '') ?? undefined, source: item.id.startsWith('mac:') ? 'Mac-Kalender' : 'Google-Kalender',
      })) ?? []
    // Feiertage sind keine Einträge: sie markieren den Tag selbst (siehe holidayOf).
    return [...local, ...external.filter(event=>event.title.replace(/ · Google Kalender$/u,'').toLowerCase()!==holidayOf(date)?.toLowerCase())]
      .sort((a, b) => (a.at ? Date.parse(a.at) : 0) - (b.at ? Date.parse(b.at) : 0))
  }
  /** Feiertag im Bundesland aus dem Wohnort (Profil), nur als Markierung des Tages. */
  function holidayOf(date:string){ return current?.holidays?.find(item=>item.date===date)?.name }
  const HolidayBand=({date}:{date:string})=>{const name=holidayOf(date);return name?<p className="holiday-band"><Icon name="sun"/> Feiertag · {name}</p>:null}
  /** Erinnerungen: schmale Zeile oben am Tag, mit Glocke – kein Termin, blockiert keine Zeit. */
  const remindersOf=(date:string)=>current?.reminders?.filter(item=>item.day===date)??[]
  const [ticked,setTicked]=useState<Set<string>>(new Set())
  useEffect(()=>{const clear=()=>setTicked(new Set());addEventListener('lifepilot-undone',clear);return ()=>removeEventListener('lifepilot-undone',clear)},[])
  async function tickReminder(id:string){setTicked(value=>new Set([...value,id]));try{await api('/reminders',{action:'done',id,done:true,confirm:true})}catch{setTicked(value=>{const next=new Set(value);next.delete(id);return next})}}
  const ReminderBand=({date,compact=false}:{date:string,compact?:boolean})=>{const rows=remindersOf(date).filter(item=>!ticked.has(item.id+'|'+item.day)&&!ticked.has(item.id));if(!rows.length)return null
    if(compact)return <button type="button" className="quiet reminder-count" title={rows.map(item=>item.title).join(', ')} aria-label={rows.length+(rows.length===1?' Erinnerung':' Erinnerungen')+' am '+dayLabel(date)} onClick={()=>clickDay(date)}><Icon name="bell"/>{rows.length}</button>
    return <div className={'reminder-band'} role="group" aria-label={'Erinnerungen am '+dayLabel(date)}>{rows.slice(0,6).map(item=>
      <div key={item.id+item.day} className="reminder-line" data-kind={item.kind} title={'Erinnerung · '+(item.time?item.time+' · ':'')+item.title}>
        <input type="checkbox" className="reminder-done" aria-label={item.title+' erledigt'} onChange={()=>void tickReminder(item.id)}/>
        <button type="button" className="quiet reminder-open" onClick={()=>onReminder?.(item.id)}><Icon name={reminderIcons[item.kind]??'bell'}/>{item.time?<small>{item.time}</small>:null}<span className="reminder-line-title">{item.title}</span></button></div>)}</div>}
  const selectedDay = activeDay < firstDay || activeDay > lastDay ? today : activeDay
  const agenda = mode === 'week' ? entriesFor(selectedDay) : []
  const todayHasWork=Boolean(briefing?.remaining||briefing&&entriesFor(today).some(item=>
    item.category!=='holiday'&&(!item.at||Date.parse(item.endsAt??item.at)>briefing.now.valueOf())))
  const clock=briefing?briefingClock(briefing.now):null
  const tomorrow=shiftDay(today,1)
  const showTomorrow=!!clock?.evening&&!todayHasWork
  const passed=(item:CalendarEntry)=>!!(briefing&&selectedDay===today&&item.at&&Date.parse(item.endsAt??item.at)<=briefing.now.valueOf())
  const dayLabel=(date:string)=>fullDayFormat.format(new Date(date))
  const clickDay=(date:string)=>{
    if(!date.startsWith(month.slice(0,7)))setMonth(date.slice(0,7)+'-01')
    setActiveDay(date)
    setView('day')
  }
  /** Blättern um einen Tag, eine Woche oder einen Monat, je nach Ansicht. */
  const page=(step:1|-1)=>{
    if(view==='month'){const next=monthShift(month,step);setMonth(next);setActiveDay(next===currentMonth?today:next);return}
    const next=shiftDay(selectedDay,view==='week'?step*7:step)
    setMonth(next.slice(0,7)+'-01');setActiveDay(next)
  }
  const monday=mondayOf(selectedDay)
  const pageName={day:'Tag',week:'Woche',month:'Monat'}[view]
  const weekTitle=()=>{const end=shiftDay(monday,6);return Number(monday.slice(-2))+'.'+(monday.slice(0,7)===end.slice(0,7)?'':' '+shortMonth.format(new Date(monday)))+' bis '+Number(end.slice(-2))+'. '+monthName.format(new Date(end))}
  return <section className="card settings calendar-overview" aria-label="Kalenderübersicht">
    <div className="editor-title"><h2>{mode==='week'?'Diese Woche · KW '+calendarWeek(today):dayView?dayLabel(selectedDay):view==='week'?weekTitle():monthName.format(new Date(month))}</h2>
      {mode === 'month' ? <div className="actions">
        <div className="segmented" role="group" aria-label="Kalenderansicht">{([['day','Tag'],['week','Woche'],['month','Monat']] as const).map(([key,label])=>
          <button type="button" key={key} aria-pressed={view===key} onClick={()=>{setActiveDay(selectedDay);setMonth(selectedDay.slice(0,7)+'-01');setView(key)}}>{label}</button>)}</div>
        <button type="button" aria-label={(view==='week'?'Vorherige ':'Vorheriger ')+pageName} onClick={()=>page(-1)}>‹</button>
        <button type="button" onClick={()=>{setMonth(currentMonth);setActiveDay(today)}}>Heute</button>
        <button type="button" aria-label={(view==='week'?'Nächste ':'Nächster ')+pageName} onClick={()=>page(1)}>›</button>
{onReminder||onAppointment?<div className="calendar-add">
          <button type="button" className="primary calendar-plus" aria-label="Neu: Termin oder Erinnerung" aria-expanded={addOpen} title="Neu" onClick={()=>setAddOpen(value=>!value)}><Icon name="plus"/></button>
          {addOpen?<div className="calendar-add-menu" role="menu">
            {onAppointment?<button type="button" role="menuitem" onClick={()=>{setAddOpen(false);onAppointment(selectedDay)}}><Icon name="calendar"/><span><strong>Termin</strong><small>mit Zeit, Ort, Hinweisen</small></span></button>:null}
            {onReminder?<button type="button" role="menuitem" onClick={()=>{setAddOpen(false);onReminder('new')}}><Icon name="bell"/><span><strong>Erinnerung</strong><small>ohne Zeitblock, mit Mitteilung</small></span></button>:null}
          </div>:null}
        </div>:null}
      </div> : <button className="quiet" onClick={onCalendar}>Kalender <span aria-hidden>→</span></button>}
    </div>
    {mode==='month'?<div className="calendar-legend" aria-label="Kalenderfarben">{Object.entries(categoryLabels).map(([key, label]) =>
      <span data-category={key} key={key}>{label}</span>)}{current?.holidays?<span data-category="holiday">Feiertage</span>:null}<span data-category="reminder">Erinnerungen</span></div>:null}
    {calendarError ? <p role="alert">{calendarError}</p> : calendarLoading||!current ? <Loading label={mode==='week'?'Briefing wird aktualisiert …':'Kalender wird geladen …'} /> : null}
    {current?.calendarIncomplete ? <p className="calendar-notice">Google-Termine sind nur teilweise verfügbar.</p> : null}
    {mode === 'week' ? <>
      <div className="calendar-week-grid" aria-label="Tag der Woche">
        {weekdays.map((day, offset) => {
          const date = shiftDay(firstDay, offset)
          const markers = entriesFor(date)
          return <button type="button" className="week-date" aria-pressed={date === selectedDay} aria-current={date === today ? 'date' : undefined}
            aria-label={fullDayFormat.format(new Date(date)) + (markers.length ? ', ' + markers.length + ' Einträge' : '')}
            key={date} data-holiday={holidayOf(date)?'true':undefined} title={holidayOf(date)?'Feiertag · '+holidayOf(date):undefined} onClick={() => setActiveDay(date)}>
            <span>{day}</span><time dateTime={date}>{Number(date.slice(-2))}</time>
            <span className="week-dots" aria-hidden>{markers.slice(0, 3).map(item => <i key={item.key} data-category={item.category} />)}{remindersOf(date).length?<i data-category="reminder"/>:null}</span>
          </button>
        })}
      </div>
      {current&&selectedDay===today&&clock?<p className="briefing-status">{todayHasWork?
        clock.morning?'Was steht heute an?':'Was steht heute noch an?':
        showTomorrow?'Für heute stehen keine Sachen an.':'Heute stehen keine Sachen an.'}</p>:null}
      {current ? <div className="week-agenda" aria-label={'Termine am ' + fullDayFormat.format(new Date(selectedDay))}>
        <HolidayBand date={selectedDay}/>
        <DayBand entries={agenda} now={selectedDay===today?briefing?.now??new Date():undefined} open={openEntry}/>
        {/* Heutige Erinnerungen stehen auf Start schon in der eigenen Karte darunter. */}
        {selectedDay===today?null:<ReminderBand date={selectedDay}/>}
        {agenda.length ? <ul>{agenda.map(item => {
          const content = <><span className="agenda-time">{item.at ? clockFormat.format(new Date(item.at)) : '–'}</span>
            <span className="agenda-marker" data-category={item.category} aria-hidden /><span>{item.title}
              {item.category && Object.hasOwn(categoryLabels, item.category) ?
                <small className="agenda-category">{categoryLabels[item.category as keyof typeof categoryLabels]}</small> : null}</span></>
          return <li key={item.key} data-category={item.category} className={passed(item)?'passed-appointment':undefined}><button className="agenda-line quiet" onClick={() => openEntry(item)}>{content}</button></li>
        })}</ul> : selectedDay!==today&&!remindersOf(selectedDay).length?<p className="empty">Keine Einträge für diesen Tag.</p>:null}
      </div> : null}
      {current&&selectedDay===today&&showTomorrow?<div className="briefing-tomorrow">
        <h3>Diese Sachen stehen morgen an:</h3>
        <ul>{entriesFor(tomorrow).map(item=><li key={item.key}>{item.at?clockFormat.format(new Date(item.at))+' · ':''}{item.title}</li>)}
          {briefing?.tomorrowItems.map((item,index)=><li key={index}>{item}</li>)}</ul>
        {!entriesFor(tomorrow).length&&!briefing?.tomorrowItems.length?<p>Keine Einträge.</p>:null}
      </div>:null}
    </> : dayView ? current && <><HolidayBand date={selectedDay}/><DayBand entries={entriesFor(selectedDay)} now={selectedDay===today?new Date():undefined} open={openEntry}/><ReminderBand date={selectedDay}/><CalendarDay entries={entriesFor(selectedDay)} open={openEntry} /></> : view==='week' ? current && <CalendarWeek today={today} open={openEntry} openDay={clickDay} addAt={onAppointment}
      days={Array.from({length:7},(_,offset)=>{const date=shiftDay(monday,offset);return {date,label:dayLabel(date),holiday:holidayOf(date),entries:entriesFor(date),reminders:<ReminderBand date={date} compact/>}})}/> : <div className="calendar-month">
      {weekdays.map(day => <span className="calendar-weekday" key={day}>{day}</span>)}
      {Array.from({ length: days }, (_, offset) => {
        const date = shiftDay(firstDay, offset)
        const entries=entriesFor(date)
        const overlap=calendarLanes(entries.filter(item=>item.endsAt)).some(group=>group.lanes.length>1)
        const holiday=holidayOf(date),remind=remindersOf(date).filter(item=>!ticked.has(item.id+'|'+item.day)&&!ticked.has(item.id))
        return <div key={date} data-today={date === today} data-outside={!date.startsWith(month.slice(0, 7))} data-holiday={holiday?'true':undefined} className="calendar-day">
          <button type="button" className="calendar-date-button quiet" aria-label={dayLabel(date)+(holiday?', Feiertag '+holiday:'')+(overlap?', mit Überschneidungen':'')+(remind.length?', '+remind.length+(remind.length===1?' Erinnerung':' Erinnerungen'):'')}
            title={holiday?'Feiertag · '+holiday:overlap?'Überschneidungen in der Tagesansicht anzeigen':'Tagesansicht öffnen'} onClick={()=>clickDay(date)}>
            <time dateTime={date}>{Number(date.slice(-2))}</time>{overlap?<span className="calendar-overlap-dot" aria-hidden/>:null}
            {remind.length?<span className="calendar-reminder-dot" title={'Erinnerungen: '+remind.map(item=>item.title).join(', ')} aria-hidden/>:null}
          </button>
          {holiday?<span className="holiday-name" title={'Feiertag · '+holiday}>{holiday}</span>:null}
          {entries.slice(0,entries.length>4?3:4).map(item => {
            const time=item.at?clockFormat.format(new Date(item.at)):'',title=item.title.replace(/ · (?:Google|Mac) Kalender$/u,'')+(item.cancellation?' · Ausfall vorgeschlagen':'')
            return <button key={item.key} type="button" className="calendar-entry" data-category={item.category} data-cancellation={item.cancellation}
              title={[time,title].filter(Boolean).join(' ')} onClick={() => openEntry(item)}>{time?<small>{time}</small>:null}<span>{title}</span></button>
          })}
          {entries.length>4?<button type="button" className="quiet calendar-more" onClick={()=>clickDay(date)}>+{entries.length-3} weitere</button>:null}
        </div>
      })}
    </div>}
    {peek?<FormWindow title={peek.title.replace(/ · (?:Google|Mac) Kalender$/u,'')} onClose={()=>setPeek(undefined)} guard={false}>
      <p>{peek.at?fullDayFormat.format(new Date(peek.at))+' · '+clockFormat.format(new Date(peek.at))+(peek.endsAt?'–'+clockFormat.format(new Date(peek.endsAt)):''):'Ganztägig'}</p>
      <p className="muted">{peek.source?'Aus dem '+peek.source+'. Termine aus den letzten und nächsten 60 Tagen übernimmt LifePilot automatisch und du kannst sie dort bearbeiten.':'Dieser Eintrag stammt aus einem anderen Bereich.'}</p>
      </FormWindow>:null}
  </section>
}


const bandStart=7,bandEnd=22
const berlinHour=(value:string|Date)=>{const [hour,minute]=clockFormat.format(new Date(value)).split(':').map(Number);return hour+minute/60}
/** Tagesband: der Tag als Zeitstrahl von 7 bis 22 Uhr. Farbige Blöcke sind Termine, die Linie ist jetzt. */
function DayBand({entries,now,open}:{entries:CalendarEntry[],now?:Date,open:(item:CalendarEntry)=>void}){
  const place=(hour:number)=>(Math.min(bandEnd,Math.max(bandStart,hour))-bandStart)/(bandEnd-bandStart)*100
  const rows=entries.filter(item=>item.at&&item.endsAt)
  if(!rows.length)return null
  const hour=now?berlinHour(now):undefined
  const lanes:number[]=[]
  const placed=rows.map(item=>{
    const from=berlinHour(item.at!),until=Math.max(from+.25,berlinHour(item.endsAt!)<from?24:berlinHour(item.endsAt!))
    let lane=lanes.findIndex(end=>end<=from)
    if(lane<0)lane=lanes.length
    lanes[lane]=until
    return {item,from,until,lane}
  })
  return <div className="day-band" role="group" aria-label="Tagesverlauf von 7 bis 22 Uhr">
    <div className="day-band-track" style={{height:lanes.length*30+4}}>
      {placed.map(({item,from,until,lane})=><button type="button" key={item.key} className="day-band-block calendar-entry" data-category={item.category} title={clockFormat.format(new Date(item.at!))+' '+item.title}
        style={{left:place(from)+'%',width:Math.max(2.5,place(until)-place(from))+'%',top:lane*30+2}} onClick={()=>open(item)}><span>{item.title.replace(/ · (?:Google|Mac) Kalender$/u,'')}</span></button>)}
      {hour!==undefined&&hour>=bandStart&&hour<=bandEnd?<i className="day-band-now" style={{left:place(hour)+'%'}} aria-hidden/>:null}
    </div>
    <div className="day-band-hours" aria-hidden>{[7,10,13,16,19,22].map(value=><span key={value} style={{left:place(value)+'%'}}>{value}</span>)}</div>
  </div>
}

/** Woche mit Uhrzeiten: sieben Spalten, Termine stehen in ihrer Länge, Überschneidungen nebeneinander. */
function CalendarWeek({days,today,open,openDay,addAt}:{days:{date:string,label:string,holiday?:string,entries:CalendarEntry[],reminders:ReactNode}[],today:string,open:(item:CalendarEntry)=>void,openDay:(date:string)=>void,addAt?:(day:string)=>void}){
  const clean=(title:string)=>title.replace(/ · (?:Google|Mac) Kalender$/u,'')
  const timed=(entries:CalendarEntry[])=>entries.filter(item=>item.at&&item.endsAt)
  const range=(item:CalendarEntry)=>{const from=berlinHour(item.at!),end=berlinHour(item.endsAt!);return [from,Math.max(from+.5,end<=from?24:end)] as const}
  const all=days.flatMap(day=>timed(day.entries).map(range))
  const start=Math.floor(Math.min(8,...all.map(item=>item[0]))),stop=Math.ceil(Math.max(20,...all.map(item=>item[1])))
  const now=berlinHour(new Date()),hours=Array.from({length:stop-start},(_,index)=>start+index)
  return <div className="week-view" style={{'--hours':stop-start} as CSSProperties}>
    <div className="week-head"><span/>{days.map(({date,label,holiday,entries,reminders},index)=><div key={date} data-holiday={holiday?'true':undefined}>
      <button type="button" className="quiet week-head-day" aria-label={label+(holiday?', Feiertag '+holiday:'')} aria-current={date===today?'date':undefined} title={holiday?'Feiertag · '+holiday:'Tagesansicht öffnen'} onClick={()=>openDay(date)}><span>{weekdays[index]}</span><time dateTime={date}>{Number(date.slice(-2))}</time></button>
      {reminders}
      {entries.filter(item=>!item.at||!item.endsAt).map(item=><button type="button" key={item.key} className="calendar-entry" data-category={item.category} title={clean(item.title)} onClick={()=>open(item)}>{clean(item.title)}</button>)}
    </div>)}</div>
    <div className="week-body"><div className="week-hours" aria-hidden>{hours.map(hour=><span key={hour}>{hour}</span>)}</div>
      {days.map(({date,label,entries})=><div className="week-column" key={date} data-today={date===today||undefined} role="group" aria-label={label} onDoubleClick={event=>{if(event.target===event.currentTarget)addAt?.(date)}}>
        {calendarLanes(timed(entries)).flatMap(group=>group.lanes.flatMap((lane,index)=>lane.map(item=>{const [from,until]=range(item)
          return <button type="button" key={item.key} className="calendar-entry week-entry" data-short={until-from<.8||undefined} data-category={item.category} data-cancellation={item.cancellation} title={clockFormat.format(new Date(item.at!))+' '+clean(item.title)} onClick={()=>open(item)}
            style={{top:`calc(${from-start} * var(--hour))`,height:`calc(${until-from} * var(--hour) - 2px)`,left:index/group.lanes.length*100+'%',width:100/group.lanes.length+'%'}}><small>{clockFormat.format(new Date(item.at!))}</small><span>{clean(item.title)}</span></button>})))}
        {date===today&&now>=start&&now<=stop?<i className="week-now" style={{top:`calc(${now-start} * var(--hour))`}} aria-hidden/>:null}
      </div>)}
    </div>
  </div>
}

function CalendarDay({entries,open}:{entries:CalendarEntry[],open:(item:CalendarEntry)=>void}){
  if(!entries.length)return <p className="empty">Keine Einträge für diesen Tag.</p>
  const time=(value:string)=>clockFormat.format(new Date(value))
  return <div className="calendar-day-agenda" aria-label="Tagesansicht">{calendarLanes(entries).map(group=>
    <div key={group.entries[0].key} className="calendar-lanes" role="group" aria-label={group.lanes.length>1?'Überschneidende Termine':undefined}>
      {group.lanes.map(lane=><div className="calendar-lane" key={lane[0].key}>{lane.map(item=>{
        const text=<><small>{item.at?time(item.at)+(item.endsAt?'–'+time(item.endsAt):''):'Ganztägig'}</small>
          <strong>{item.title}</strong>{item.cancellation?<small>Ausfall vorgeschlagen</small>:null}</>
        return <button type="button" key={item.key} className="calendar-entry" data-category={item.category} data-cancellation={item.cancellation}
            onClick={()=>open(item)}>{text}</button>
      })}</div>)}
    </div>)}</div>
}

function SeriesProposal({change}:{change:SeriesChange}){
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

function ProposalEditor({ result, save }: { result: Result, save: (result: Result) => Promise<unknown> }) {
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

function AnalysisApproval({ runId, approval, busy, decide, modelName }: {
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

const chatSkills: Record<NonNullable<Result['skill']>, string> = {
  appointment: 'Kalenderplanung', calendar_series:'Kalenderserien', projects:'Projektplaner', inbox_refresh: 'E-Mail-Manager', smart_planning: 'Smart Planning',
  deadline_guardian: 'Deadline Guardian', applications: 'Bewerbungsmanager', outfit: 'Outfit-Assistent', travel: 'Urlaubsplaner', finance:'Finanzen & Abos', grocery:'Vorrat & Einkauf', orders:'Bestellungstracker',
}

function ChatQuickReply({questions,choices,onAnswer,onOther,busy}:{questions:string[],choices?:string[],onAnswer:(text:string,send?:boolean)=>void,onOther?:()=>void,busy:boolean}){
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

function CalendarConflictDialog({confirmation,busy,error,onConfirm,onCancel}:{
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

function FinanceProposal({run, change, index, mutate}:{run:Run,change:FinanceChange,index:number,mutate:(path:string,payload:object)=>Promise<unknown>}) {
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

function RunDetail({ run, cardActions, mutate, busy, onReply, actionError, modelName, googleWrite, auditDetails, onQuickReply, onOtherReply, onRecipeRefine, onFollowUp, compact = false, grouped = false }: {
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
          <button disabled={busy} onClick={() => decide('approve', true)}>In LifePilot und Google speichern</button> : null}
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

const formatter = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
function formatDate(date: string) { return formatter.format(new Date(date)) }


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
        const response = await fetch('/api/chat/attachment', {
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
    return <>
      {!compact && trashFeedback ? <p role={trashFeedback.error?'alert':'status'}>{trashFeedback.text}</p> : null}
      {loadingInboxFeed && !inboxFeed ? <Loading label="Gmail wird geladen …" /> : null}
      {inboxFeedError && !inboxFeed && !compact ? <div className="empty-state" role="alert"><Icon name="inbox"/><h2>Gmail ist nicht verbunden</h2><p>{inboxFeedError}</p>
        <button type="button" className="primary" onClick={() => navigate('Einstellungen')}>Verbindung prüfen</button></div> : inboxFeedError ? <p role="alert">Gmail konnte nicht aktualisiert werden. {inboxFeedError}
        {' '}{/Anmeldung/u.test(inboxFeedError) ? <button className="quiet" onClick={() => void openGoogleSignIn('gmail-content').catch(() => navigate('Einstellungen'))}>Gmail neu anmelden</button> : null}
        {' '}<button className="quiet" onClick={() => navigate('Einstellungen')}>Verbindung prüfen</button></p> : null}
      {inboxFeed?.loadedAt ? <small>Zuletzt aktualisiert <time dateTime={inboxFeed.loadedAt}>{clockFormat.format(new Date(inboxFeed.loadedAt))} Uhr</time></small> : null}
      {!compact && inboxFeed?.incomplete ? <p role="status">{inboxFeed.rateLimited ? 'Gmail begrenzt gerade die Anfragen. LifePilot zeigt bereits geladene Mails und versucht es später erneut.' : 'Die letzten 7 Tage konnten noch nicht vollständig geprüft werden.'}</p> : null}
      {filterLabels.length>1 ? <div className="inbox-filter" role="group" aria-label="Nach Kategorie filtern">
        <button type="button" aria-pressed={!mailFilter} onClick={()=>setMailFilter('')}><Icon name="inbox"/><span>Alle</span><small>{allMessages?.length}</small></button>
        {filterLabels.map(({label,count})=><button type="button" key={label} aria-pressed={mailFilter===label} title={shownLabelName(label)}
          onClick={()=>setMailFilter(current=>current===label?'':label)}><Icon name={mailLabelIcons[label]}/><span>{shownLabelName(label)}</span><small>{count}</small></button>)}
      </div> : null}
      {messages?.length ? <ul className="inbox-feed-list">
        {messages.map(item => <li key={item.id} className="inbox-mail" data-label={shownLabel(item.label)} data-important={item.important && !seenMails.has(item.id) ? 'true' : undefined}>
          <details onToggle={event => { if (event.currentTarget.open) markSeen(item.id) }}>
            <summary>
              <span className="inbox-type"><Icon name={mailLabelIcons[item.label]}/></span><span className="inbox-mail-main"><strong>{item.subject}</strong><small className="inbox-sender">{item.from}{item.forwardedBy ? <em> · weitergeleitet</em> : null}</small>
                <span className="inbox-row-meta">
                  <small className="inbox-category" data-category={item.label}>{shownLabelName(item.label) || (item.category && mailCategoryNames[item.category])}</small>
                  {item.course ? <small>Vorlesung · {item.course}</small> : null}
                  {item.shipment && <small>{shipmentLabels[item.shipment]}</small>}
                </span></span>
              <span className="inbox-mail-side">
                {item.at ? <time dateTime={item.at}>{mailDate.format(new Date(item.at))}</time> : null}
                {!compact ? <button type="button" className="inbox-edit" aria-label={`Kategorie ändern: ${item.subject}`} title="Kategorie ändern"
                  onClick={event => { event.preventDefault(); event.stopPropagation(); event.currentTarget.closest('details')?.setAttribute('open', ''); markSeen(item.id); setRelabelError(''); setEditingMail(current => current === item.id ? undefined : item.id) }}><Icon name="pencil"/></button> : null}
              </span>
            </summary>
            <div className="inbox-mail-detail">
              {!compact && editingMail === item.id ? <div className="inbox-relabel" role="group" aria-label="Kategorie wählen">
                <b>Bereich ändern:</b>
                {shownLabels.map(label => <button type="button" key={label}
                  aria-pressed={shownLabel(item.label) === label} onClick={() => void relabelMail(item, label)}><Icon name={mailLabelIcons[label]}/><span>{shownLabelName(label)}</span></button>)}
                <button type="button" className="quiet" onClick={() => setEditingMail(undefined)}>Abbrechen</button>
                {relabelError ? <p role="alert" className="inbox-relabel-error">{relabelError}</p> : null}
              </div> : null}
              {item.reasons.length ? <p className="inbox-why"><b>Warum hier:</b> {item.reasons.join(' · ')}</p> : null}
              {item.preview ? <p className="inbox-preview">{item.preview}</p> : <p className="inbox-preview muted">Kein Textauszug verfügbar.</p>}
              <dl>
                <div><dt>{item.forwardedBy ? 'Ursprünglich von' : 'Von'}</dt><dd>{item.from}</dd></div>
                {item.forwardedBy ? <div><dt>Weitergeleitet über</dt><dd>{item.forwardedBy}</dd></div> : null}
                {item.reply ? <div><dt>Hinweis</dt><dd>Die Mail bittet um eine Antwort.</dd></div> : null}
                {item.at ? <div><dt>Eingang</dt><dd>{mailDate.format(new Date(item.at))}</dd></div> : null}
                <div><dt>Bereich</dt><dd>{shownLabelName(item.label) || (item.category && mailCategoryNames[item.category]) || 'Allgemein'}{!compact ? <button type="button" className="inbox-edit" aria-label="Bereich ändern" title="Bereich ändern" onClick={() => { setRelabelError(''); setEditingMail(item.id) }}><Icon name="pencil"/></button> : null}</dd></div>
              </dl>
              <div className="inbox-mail-footer">
              {account && <button type="button" className="danger" disabled={trashingMail} aria-label={`E-Mail löschen: ${item.subject}`} onClick={() => {setTrashFeedback(undefined);void trashInboxMail(item,account)}}>Löschen</button>}
              </div>
            </div>
          </details>
        </li>)}
      </ul> : inboxFeed ? compact ? <p className="empty">Nichts, was gerade auf dich wartet.</p> : <div className="empty-state"><Icon name="inbox"/><h2>Alles gelesen</h2><p>In den letzten 7 Tagen war keine wichtige Mail dabei.</p></div> : null}
    </>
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
    else if(target.tab)openTab(target.page as Page,target.tab)()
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
  /** Reiter, die man in der Suche direkt öffnen kann. Weitere Suchwörter helfen, wenn der genaue Name fehlt. */
  const openTab=(name:Page,tab:string)=>()=>{navigate(name);setJump({tab,run:Date.now()})}
  const openSettings=(section:typeof settingsSection)=>()=>{setSettingsSection(section);navigate('Einstellungen')}
  const quickEntries=():QuickEntry[]=>[
    ...navigation.flatMap(group=>group.links.map(([name,icon]):QuickEntry=>({title:name,group:'Bereiche',icon,words:areaWords[name],open:()=>navigate(name)}))),
    {title:'Einstellungen',group:'Bereiche',icon:'settings',words:'optionen',open:()=>navigate('Einstellungen')},
    ...([
      ['Stellensuche','Bewerbungen','search','jobs lebenslauf anschreiben',openTab('Bewerbungen','jobs')],
      ['Neue Reise','Urlaubsplaner','plane','urlaub planen',openTab('Urlaubsplaner','new')],
      ['Freie Zeiträume','Urlaubsplaner','calendar','urlaub ferien',openTab('Urlaubsplaner','windows')],
      ['Depot','Finanzen & Abos','trend','aktien etf sparplan börse',()=>{setFinanceTab('Depot');navigate('Finanzen & Abos')}],
      ['Mein Vorrat','Vorrat & Einkauf','basket','lebensmittel',openTab('Vorrat & Einkauf','Mein Vorrat')],
      ['Meine Rezepte','Vorrat & Einkauf','chef','kochen essen',openTab('Vorrat & Einkauf','Meine Rezepte')],
      ['Kleiderschrank','Outfit-Assistent','shirt','kleidung schrank',openTab('Outfit-Assistent','Kleiderschrank')],
      ['Meine Looks','Outfit-Assistent','shirt','outfits',openTab('Outfit-Assistent','Meine Looks')],
      ['Urlaubsgarderobe','Outfit-Assistent','shirt','packen koffer reise',openTab('Outfit-Assistent','Urlaubsgarderobe')],
      ['Parfüm','Outfit-Assistent','shirt','duft',openTab('Outfit-Assistent','Parfüm')],
      ['Verkaufen','Outfit-Assistent','shirt','vinted kleidung',openTab('Outfit-Assistent','Verkaufen')],
      ['Profil','Einstellungen','settings','name wohnort',openSettings('Profil')],
      ['Planung','Einstellungen','settings','zeiten arbeitszeit',openSettings('Planung')],
      ['Allgemein','Einstellungen','settings','aussehen dunkel hell modell ki claude codex',openSettings('Allgemein')],
      ['Verbindungen','Einstellungen','settings','google gmail kalender konto',openSettings('Verbindungen')],
      ['iPhone','Einstellungen','settings','handy koppeln mitteilungen',openSettings('iPhone')],
    ] as const).map(([title,detail,icon,words,open]):QuickEntry=>({title,detail,group:'Direkt zu',icon,words,open})),
    ...tasks.filter(task=>task.status!=='archived'&&task.status!=='done').map((task):QuickEntry=>({title:task.title,group:'Aufgaben',icon:'listtodo',open:()=>openTask(task.id)})),
    ...(projects?.projects??[]).filter(project=>project.status==='active').map((project):QuickEntry=>({title:project.title,group:'Projekte',icon:'folder',open:()=>showProject(project.id)})),
  ]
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
    <main id="main-content" tabIndex={-1}>
      <header className="topbar">
        {pilotOpen?<a className="layout-jump" href="#agent-chat"><Icon name="chat" />Zu Pilot</a>:null}
      </header>
      <div className="main-content">
        {offline && !sessionExpired ? <p role="alert" className="banner">{offline}</p> : null}
        {sessionExpired ? <section className="card settings reconnect" aria-label="Sitzung erneuern">
          <h2>LifePilot erneut öffnen</h2><p>Öffne den LifePilot-Starter für eine neue Sitzung. Wenn LifePilot bereits offen ist, kannst du hier die Verbindung prüfen.</p>
          <button type="button" onClick={()=>void refresh()}>Verbindung prüfen</button>
        </section> : null}
        {error && !(runError || composerError) ? <p role="alert" className="banner">{error.message}</p> : null}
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
          {page === 'Start' ? <>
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
          </> : null}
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
          {page === 'Einstellungen' ? <>
            <nav className="segmented" aria-label="Einstellungsbereiche">
              {(['Profil','Planung','Allgemein','Verbindungen','iPhone','Skills'] as const).map(item=><button type="button" key={item} aria-pressed={settingsSection===item}
                onClick={()=>setSettingsSection(item)}>{item}</button>)}
            </nav>
            {settingsSection==='Skills' ? <>
              {waiting.length ? <Section title="Freigaben" icon="check">{waiting.map(run => <RunRow key={run.id} run={run} onClick={() => { show(run.id); document.getElementById('agent-chat')?.focus() }} />)}<BulkApproval items={pendingAdoptions} disabled={busy||!!offline} approve={approvePilotProposals}
                description="LifePilot übernimmt die offenen Pilot-Vorschläge. Kalenderänderungen werden lokal ausgeführt."/></Section> : null}
              {(()=>{
                // Nur echte Skills: Pilot-Skills im Chat (agents/lifepilot/skills) oder Abläufe, die ein Modell nutzen. Reine Funktionen stehen in ihrem Bereich.
                const list = ([
                  ['Kalenderplanung','calendar','Plant Termine, Zeitfenster und Serien, mit Ort, Weg und Verbindung.','Kalender',()=>navigate('Kalender')],
                  ['Erinnerungen','bell','Erinnert pünktlich an Tabletten, Fristen und Retouren.','Kalender',()=>navigate('Kalender')],
                  ['Freie Zeiten','wand','Findet Lücken zwischen Terminen und Aufgaben.','Fragen',()=>openDraft('Welche freien Zeitfenster habe ich diese Woche?')],
                  ['Fristenwächter','clock','Zeigt offene und überfällige Fristen.','Fragen',()=>openDraft('Welche Fristen sind offen oder überfällig?')],
                  ['Mail-Manager','envelope','Ordnet Mails und schlägt Termine, Fristen und Ausgaben vor.','Posteingang',()=>navigate('Posteingang')],
                  ['Antwortvorschläge','chat','Schreibt drei Antwortentwürfe zum Kopieren.','Start',()=>navigate('Start')],
                  ['Mail-Tiefenprüfung','scan','Liest bei Zahlung, Bestellung oder Frist die ganze Mail.','Posteingang',()=>navigate('Posteingang')],
                  ['News-Briefing','news','Fasst deine Themen mit Quellen zusammen.','News',()=>navigate('News')],
                  ['Wetter & Feiertage','sun','Kennt Wetter und Feiertage an deinem Wohnort.','Fragen',()=>openDraft('Wie wird das Wetter morgen?')],
                  ['Projektplaner','folder','Plant Projekte mit Schritten und Fristen.','Projekte',()=>navigate('Projekte')],
                  ['Unirechner','cap','Rechnet Schnitt, Ziel und benötigte Noten lokal aus.','Unirechner',()=>navigate('Unirechner')],
                  ['Bewerbungsmanager','briefcase','Ordnet Bewerbungen, Rückmeldungen und Gespräche.','Bewerbungen',()=>navigate('Bewerbungen')],
                  ['Stellensuche','search','Findet Stellen und schreibt Anschreiben und Lebenslauf.','Bewerbungen',()=>navigate('Bewerbungen')],
                  ['Urlaubsplaner','plane','Plant Tage, Buchungen, Packliste und Reiseguide.','Reisen',()=>navigate('Urlaubsplaner')],
                  ['Finanzen & Abos','wallet','Führt dein Monatsbudget und erkennt Abos.','Finanzen',()=>navigate('Finanzen & Abos')],
                  ['Abo-Prüfung','refresh','Sucht günstigere Alternativen und Kündigungsfristen.','Finanzen',()=>{setFinanceTab('Finanzen');navigate('Finanzen & Abos')}],
                  ['PayPal-Zahlungen','card','Ordnet Belege Ausgaben zu, erst nach deinem OK.','Finanzen',()=>{setFinanceTab('Finanzen');navigate('Finanzen & Abos')}],
                  ['Depot & Sparplan','trend','Beantwortet Fragen zu Depot und Sparplan.','Depot',()=>{setFinanceTab('Depot');navigate('Finanzen & Abos')}],
                  ['Vorrat & Einkauf','basket','Pflegt Vorrat und Einkaufsliste, liest Kassenbons.','Einkauf',()=>navigate('Vorrat & Einkauf')],
                  ['Kochassistent','chef','Schlägt Rezepte aus deinem Vorrat vor.','Fragen',()=>openDraft('Was kann ich heute aus meinem Vorrat kochen?')],
                  ['Outfit-Assistent','shirt','Kombiniert Kleidung und Duft passend zum Anlass.','Outfit',()=>navigate('Outfit-Assistent')],
                  ['Bestellungstracker','parcel','Verfolgt Lieferungen, Retouren und Erstattungen.','Bestellungen',()=>navigate('Bestellungstracker')],
                ] as const)
                // Reihenfolge wie die linke Leiste.
                const groups: Array<[string, string[]]> = [
                  ['Übersicht', ['Kalenderplanung','Erinnerungen','Freie Zeiten','Fristenwächter','Mail-Manager','Antwortvorschläge','Mail-Tiefenprüfung','News-Briefing','Wetter & Feiertage']],
                  ['Planen', ['Projektplaner','Unirechner','Bewerbungsmanager','Stellensuche','Urlaubsplaner']],
                  ['Persönlich', ['Finanzen & Abos','Abo-Prüfung','PayPal-Zahlungen','Depot & Sparplan','Vorrat & Einkauf','Kochassistent','Outfit-Assistent','Bestellungstracker']],
                ]
                const placed = new Set(groups.flatMap(([, titles]) => titles))
                const rest = list.filter(([title]) => !placed.has(title)).map(([title]) => title)
                return [...groups, ...(rest.length ? [['Weitere', rest] as [string, string[]]] : [])].map(([group, titles]) =>
                  <section className="skill-group" key={group} aria-label={group}>
                    <h2 className="skill-group-title">{group}</h2>
                    <div className="skill-grid">
                      {titles.map(name => list.find(([title]) => title === name)).filter(Boolean).map(entry => {
                        const [title,icon,description,label,action] = entry!
                        return <button type="button" className="card skill-row" key={title} onClick={action}>
                          <span className="skill-icon"><Icon name={icon}/></span><span><strong>{title}</strong><small>{description}</small></span><em>{label==='Fragen'?'Pilot fragen':label} ›</em>
                        </button>
                      })}
                    </div>
                  </section>)
              })()}
            </> : null}
            {settingsSection==='Profil' ? <><ProfilePanel api={api} /></> : null}
            {settingsSection==='Planung' ? <PlanningPanel api={api} /> : null}
            {settingsSection==='iPhone' ? <PhonePanel api={api} /> : null}
            {settingsSection==='Verbindungen' && !snapshot.acceptance ? <GoogleSettings onMailConnectionChange={clearInboxFeed} /> : null}
            {settingsSection==='Verbindungen' && snapshot.acceptance ? <p>Google-Verbindungen sind im persönlichen Profil verfügbar.</p> : null}
            {settingsSection==='Allgemein' ? <>
            <PersonalAccountOverview version={snapshot.version} testMode={snapshot.acceptance}/>
            <AppearanceSettings/>
            {snapshot.chatMode==='private' ? null : <div className="card settings"><h2>KI-Modelle</h2><p>{snapshot.chatMode==='disabled' ? 'Wartet auf Freigabe' : 'Bereit für Testdaten'}</p></div>}
            {snapshot.chatMode==='private'&&snapshot.modelChoice ? <ModelSettings provider={snapshot.modelProvider??'claude'} choice={snapshot.modelChoice} busy={busy} installed={{claude:!!snapshot.claudeInstalled,codex:!!snapshot.codexInstalled}}
              change={(path,input)=>void mutate(path,input)}/> : null}
            {snapshot.backup ? <div className="card settings"><h2>Datensicherung</h2>
              {snapshot.backup.failed ? <p role="alert">Die heutige Sicherung hat nicht geklappt. LifePilot versucht es in zehn Minuten erneut. Prüfe, ob auf dem Mac genug Speicher frei ist.</p> : null}
              <p>{snapshot.backup.last ? 'Zuletzt am '+new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'}).format(new Date(snapshot.backup.last+'T12:00Z'))+' gesichert und geprüft.' : 'Die erste Sicherung entsteht kurz nach dem Start.'}</p>
              <small>LifePilot sichert jeden Tag automatisch auf diesem Mac: sieben Tage und je eine Kopie der vier Wochen davor.</small></div> : null}
            <details className="card settings"><summary>Verbesserung anfragen</summary>
              <form onSubmit={async event => {
                event.preventDefault()
                const answer = await mutate<{ reason: string }>('/improvements', { content: improvement })
                if (answer) { setBuilderStatus(answer.reason); setImprovement('') }
              }}>
                <label>Dein Vorschlag<textarea value={improvement} onChange={event => setImprovement(event.target.value)} maxLength={1200} required /></label>
                <button disabled={busy || !improvement.trim()}>Vorschlag speichern</button>
                {builderStatus ? <p role="status">{builderStatus}</p> : null}
              </form>
            </details>
            </> : null}
          </> : null}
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
    <aside className="chat" id="agent-chat" tabIndex={-1} aria-label="LifePilot Chat">
      <header className="chat-head"><span className="mark pilot-mark" aria-hidden>P</span><div><strong>Pilot</strong><small>Dein Assistent</small></div>
          <a className="layout-jump" href="#main-content">Zum Inhalt</a>
          <button type="button" className="quiet" onClick={()=>{resetConversation();requestAnimationFrame(()=>composer.current?.focus())}}>Neuer Chat</button>
          <button type="button" className="icon-button close-button pilot-close" aria-label="Pilot einklappen" title="Pilot einklappen" onClick={()=>togglePilot(false)}><Icon name="panel"/></button>
      </header>
      <div className="conversation" aria-live="polite">
        {snapshot?.chatMode==='disabled' ? <div className="actions">
          <button type="button" disabled={refreshingInbox || !!offline} onClick={() => void runInboxRefresh()}>E-Mail-Verlauf prüfen</button>
          {inboxBatch ? <button type="button" onClick={() => { openFromPilot('Posteingang') }}>Vorschläge öffnen</button> : null}
        </div> : null}
        {refreshFeedback}
        {sessionExpired ? <div className="approval" role="status">Die Sitzung ist abgelaufen. Öffne LifePilot erneut mit dem Test-Starter oder prüfe die Verbindung auf Start.</div> : null}
        {earlier.length>0&&<details className="history-note"><summary>Vorherige Nachrichten in diesem Chat</summary>
          {earlier.map(run=><div key={run.id}><p>{run.input}</p>{run.result?.summary&&<p>{run.result.summary}</p>}</div>)}
        </details>}
        {projectReview?.step?<button type="button" onClick={()=>goProjectWork({title:projectReview.step!,date:projectReview.date??undefined})}>Freie Zeit finden</button>:null}
        {focus?.parent_run&&<button type="button" className="quiet" onClick={()=>show(focus.parent_run!)}>Alle Aufträge dieser Nachricht</button>}
        {focus ? <RunDetail key={focus.id+':'+focus.turn} compact auditDetails={false} cardActions={cardActions} grouped={false} onQuickReply={activeReply && canChat ? useQuickReply : undefined} onFollowUp={canChat&&mayReply&&focus.turn<24&&!activeReply?askPilot:undefined} onOtherReply={activeReply && canChat ? () => composer.current?.focus() : undefined} googleWrite={!!snapshot?.googleAppointmentWrite} modelName={snapshot?.modelName ?? 'Codex'} run={focus} busy={busy || !!offline} mutate={mutate}
          onRecipeRefine={canChat&&mayReply&&focus.turn<24?ingredient=>{
            chooseReply(focus)
            setInput('Verwende als Zutat: '+ingredient+'.')
          }:undefined} actionError={runError} onReply={
          canChat && mayReply && focus.turn < 24 && !activeReply ? () => chooseReply(focus) : undefined
        } /> :
          canChat ? <><p className="empty">Frag mich etwas oder gib mir eine Aufgabe.</p>
            <div className="chat-starters" role="group" aria-label="Startfragen"><div className="actions chat-quick-replies">{(pageQuestions[page]??pageQuestions.Start!).map(text=><button type="button" className="chat-starter" disabled={busy||!!offline} key={text} onClick={()=>askPilot(text)}>{text}</button>)}</div>
              <details className="chat-more"><summary>Mehr Fragen</summary>{starterGroups.map(group=><div key={group.title}><small>{group.title}</small><div className="actions chat-quick-replies">{group.items.map(text=><button type="button" className="chat-starter" disabled={busy||!!offline} key={text} onClick={()=>askPilot(text)}>{text}</button>)}</div></div>)}</details></div></> : null}
        {focus?.result?.skill==='outfit' && focus.result.skillData && 'fragrances' in focus.result.skillData &&
          !focus.result.questions.length && ['review','accepted'].includes(focus.state) ? <section className="approval" aria-label="Duftaufnahme">
            <ul>{focus.result.skillData.fragrances.map(name=><li key={name}>{name}</li>)}</ul>
            <button type="button" className="primary" disabled={skillBusy}
              onClick={()=>void executeChatSkill(focus)}>Duftsammlung ergänzen</button>
          </section>:null}
        {focus?.result?.skill === 'inbox_refresh' && focus.state === 'review' ? <button className="primary" type="button"
          disabled={refreshingInbox || !!offline} onClick={() => void runInboxRefresh()}>Vorgeschlagenen E-Mail-Durchlauf starten</button> : null}
        {group.length>0&&<PartsCard key={focus!.id} disabled={busy||!!offline} parts={group.map((run):Part=>({id:run.id,...partOf(run),
          body:<RunDetail key={run.id+':'+run.turn} grouped compact auditDetails={false} run={run} mutate={mutate} busy={busy||!!offline} cardActions={cardActions}
            onQuickReply={canChat&&run.state==='review'&&run.result?.questions.length&&run.turn<24?text=>void answerPart(run,text):undefined}
            onOtherReply={canChat?()=>chooseReply(run):undefined} modelName={snapshot?.modelName??'Claude'} googleWrite={!!snapshot?.googleAppointmentWrite}/>}))}
          adopt={()=>approvePilotProposals(pendingAdoptions.filter(item=>group.some(run=>run.id===item.id)))}/>}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'deadline_guardian' && (snapshot?.acceptance || skillResult?.error) ? <button type="button" className="primary"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Offene Fristen anzeigen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'smart_planning' && focus.result.skillData && (snapshot?.acceptance || skillResult?.error) ? <button type="button" className="primary"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Freie Zeitfenster berechnen</button> : null}
        {focus && !currentTripChange && !skillBusy && ['review','accepted'].includes(focus.state) && focus.result?.skill==='travel' && !focus.result.questions.length &&
          focus.result.skillData && 'intent' in focus.result.skillData && focus.result.skillData.intent==='change' ? <button type="button" className="primary"
          onClick={()=>void executeChatSkill(focus)}>Änderung anzeigen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill==='travel' && focus.result.skillData && 'intent' in focus.result.skillData && focus.result.skillData.intent==='phrases' && focus.result.skillData.brief
          ? <ChatPhrases key={'phrases:'+focus.id+':'+focus.turn} api={api} run={focus.id} plan={focus.result.skillData}/> : null}
        {focus && currentTripChange ? <div className="approval" aria-live="polite">
          {'offer' in currentTripChange ? <>
            {currentTripChange.offer.note ? <p className="hint">{currentTripChange.offer.note}</p> : null}
            {currentTripChange.offer.action==='remove' ? <>
              <p>{currentTripChange.offer.activities.length>1 ? 'Diese Tagespunkte' : 'Diesen Tagespunkt'} vom {formatDate(currentTripChange.offer.from)} löschen?</p>
              <ul className="trip-change-list">{currentTripChange.offer.activities.map(text=><li key={text}>{text}</li>)}</ul>
            </> : currentTripChange.offer.action==='edit' ? <>
              <p>Tagespunkt am {formatDate(currentTripChange.offer.from)} so ändern?</p>
              <ul className="trip-change-list trip-change-edit">{(currentTripChange.offer.changes ?? []).map(change=><li key={change.before}>
                <del>{change.before}</del><ins>{change.after}</ins></li>)}</ul>
            </> : currentTripChange.offer.title ? <p>Den Titel vom {formatDate(currentTripChange.offer.to)} in „{currentTripChange.offer.title}“ ändern? Bisher: „{currentTripChange.offer.activity}“</p> : <>
            <p>{(currentTripChange.offer.activities ?? [currentTripChange.offer.activity]).length>1 ? 'Diese Tagespunkte' : 'Diesen Tagespunkt'} in {currentTripChange.offer.destination} vom {formatDate(currentTripChange.offer.from)} auf {formatDate(currentTripChange.offer.to)}{currentTripChange.offer.period ? ' ('+currentTripChange.offer.period+')' : ''} legen?</p>
            <ul className="trip-change-list">{(currentTripChange.offer.activities ?? [currentTripChange.offer.activity]).map(text=><li key={text}>{text}</li>)}</ul>
            <p className="hint">Die Titel der betroffenen Tage passt Pilot danach an.</p></>}
            <div className="actions">
              <button type="button" className="primary" disabled={skillBusy} onClick={()=>void answerTripChange(focus,currentTripChange.offer.id,true)}>Ja</button>
              <button type="button" disabled={skillBusy} onClick={()=>void answerTripChange(focus,currentTripChange.offer.id,false)}>Nein</button>
            </div>
          </> : 'choices' in currentTripChange ? <>
            <p>Welche Reise meinst du?</p>
            <div className="actions">{currentTripChange.choices.map(entry=><button type="button" key={entry.id} disabled={skillBusy}
              onClick={()=>void askTripChange(focus,entry.id).catch(cause=>setTripChange({run:focus.id,turn:focus.turn,
                result:{message:cause instanceof Error ? cause.message : 'Die Reise konnte nicht geöffnet werden.'}}))}>
              {entry.destination} · {formatDate(entry.start)}</button>)}</div>
          </> : <p>{currentTripChange.message}</p>}
        </div> : null}
        {focus?.state==='accepted'&&focus.groceryChange?.write==='receipt'&&focus.groceryChange.totalCents ? <button className="quiet" type="button"
          onClick={()=>{setReplyTo(null);setNewConversation(true);setInput('Erfasse den bestätigten Bonbetrag '+money(focus.groceryChange!.totalCents!)+' als variable Ausgabe Supermarkteinkauf in Finanzen.')}}>Bonbetrag für Finanzen vorbereiten</button>:null}
        {focus?.result?.skill==='orders' && skillResult?.orders ? <p role="status">{skillResult.orders.checked} Bestellmails geprüft.
          {skillResult.orders.limited ? ' Der Abruf hat sein Limit erreicht.' : ''}</p> : null}
        {focus?.result?.skill==='orders' ? <button className="quiet" type="button" disabled={skillBusy}
          onClick={()=>skillResult?.orders||(focus.result?.skillData&&'orderIntent' in focus.result.skillData) ? openFromPilot('Bestellungstracker') : void executeChatSkill(focus)}>
          {skillResult?.orders||(focus.result?.skillData&&'orderIntent' in focus.result.skillData) ? 'Bestellungstracker öffnen' : 'Bestellungen prüfen'}</button> : null}
        {focus?.result?.skill==='finance' ? <button className="quiet" type="button" onClick={()=>{openFromPilot('Finanzen & Abos')}}>Finanzen &amp; Abos öffnen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill==='travel' && !focus.result.questions.length &&
          !(focus.result.skillData && 'intent' in focus.result.skillData && ['change','phrases'].includes(focus.result.skillData.intent)) ? <button type="button"
          disabled={skillBusy} onClick={()=>void executeChatSkill(focus)}>{focus.result.skillData && 'intent' in focus.result.skillData &&
            focus.result.skillData.intent==='draft' ? 'Reisevorschau öffnen' : 'Urlaubsplaner öffnen'}</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'outfit' &&
          !focus.result.questions.length && !(focus.result.skillData && 'fragrances' in focus.result.skillData) ? <button type="button"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Styling-Studio öffnen</button> : null}
        {focus && ['review','accepted'].includes(focus.state) && focus.result?.skill === 'applications' ? <button type="button"
          disabled={skillBusy} onClick={() => void executeChatSkill(focus)}>Bewerbungsmanager öffnen</button> : null}
        {waitingForChat || skillBusy ? <Loading label={focus?.waiting === 'news' ? 'Ich hole neue Meldungen. Das dauert etwa eine Minute …' : 'Pilot arbeitet …'} /> : null}
        {skillResult?.error ? <p role="alert">{skillResult.error}</p> : null}
        {skillResult?.deadlines ? <TaskList tasks={skillResult.deadlines} onSelect={openTask} /> : null}
        {skillResult?.planning ? <div className="note">
          <strong>{skillResult.planning.calendar ? 'Freie Zeiten mit Google-Kalender' : 'Freie Zeiten im lokalen Kalender'}</strong>
          {skillResult.planning.windows.length ? <div className="actions chat-quick-replies">{skillResult.planning.windows.slice(0,6).map(slot =>
            <button type="button" key={slot.at} disabled={busy || waitingForChat} onClick={() => {
              const duration = Math.round((Date.parse(slot.endsAt) - Date.parse(slot.at))/60000)
              useQuickReply(`Nimm für den Termin den ${slot.day} um ${clockFormat.format(new Date(slot.at))} Uhr für ${duration} Minuten.`)
            }}>{displayTime(slot.at)}–{clockFormat.format(new Date(slot.endsAt))}</button>)}</div> : <p>Keine passenden Zeitfenster gefunden.</p>}
        </div> : null}
        {chatAppointment && !snapshot?.acceptance ? <button type="button" onClick={() => {
          openTask(chatAppointment.id)
        }}>Zeitblock für Kalender öffnen</button> : null}
      </div>
      {snapshot ? <form className="composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="input">{activeReply ? 'Antwort im selben Vorgang' : 'Was steht an?'}</label>
        <textarea id="input" ref={composer} placeholder={!canChat ? 'E-Mail-Verlauf prüfen' : activeReply ? 'Schreib deine Antwort …' : 'Schreib Pilot eine Nachricht …'} value={input} onChange={event => { setInput(event.target.value); setSynthetic(false) }}
          onPaste={event => {
            const file = event.clipboardData.files[0]
            if (!file || !canChat || busy || waitingForChat || readingFile || offline) return
            event.preventDefault()
            void selectDocument(file)
          }}
          onKeyDown={event => {
            if ((snapshot.chatMode === 'private' || snapshot.directTestChat) && event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (!waitingForChat && !busy && !offline && input.trim()) event.currentTarget.form?.requestSubmit()
            }
          }} required />
        {readingFile ? <Loading label="Anhang wird gelesen …" /> : null}
        {doc ? <div className="composer-attachment"><Icon name="paperclip" /><span>{doc.name}</span>
          <button type="button" className="quiet" aria-label="Anhang entfernen" onClick={removeDocument}>×</button></div> : null}
        {docError ? <p role="alert">{docError} <button type="button" className="quiet" onClick={removeDocument}>Zurücksetzen</button></p> : null}
        {!canChat ? <small>Der persönliche KI-Chat wartet auf seine Freigabe. Der E-Mail-Manager ist verfügbar.</small> :
          snapshot.directTestChat && !doc ? <small>Nur Beispieldaten verwenden.</small> :
          snapshot.acceptance ? <label className="data-check"><input type="checkbox" checked={synthetic} onChange={event => setSynthetic(event.target.checked)} />Nur synthetische Testdaten</label> : null}
        <div className="composer-actions">
          <input ref={attachmentInput} hidden type="file" accept=".txt,.md,.pdf,.png,.jpg,.jpeg" onChange={event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) void selectDocument(file)
          }} />
          <button type="button" className="quiet composer-tool" aria-label="Datei oder Bild anhängen" title="Datei oder Bild anhängen"
            disabled={!canChat || busy || waitingForChat || readingFile || !!offline}
            onClick={() => attachmentInput.current?.click()}><Icon name="paperclip" /></button>
          <input ref={groceryImageInput} hidden type="file" accept="image/png,image/jpeg,image/webp,image/heic,.heic,.heif"
            onChange={event=>{
              const file=event.currentTarget.files?.[0]
              event.currentTarget.value=''
              if(file)void selectGroceryImage(file)
            }}/>
          <button type="button" className="quiet composer-tool" aria-label="Vorratsfoto oder Kassenbon scannen"
            title="Vorratsfoto oder Kassenbon scannen" disabled={!canChat || busy || waitingForChat || readingFile || !!offline}
            onClick={()=>groceryImageInput.current?.click()}><Icon name="camera"/></button>
          <Dictation disabled={!canChat || !!offline} stopSignal={dictationStop}
            focus={() => composer.current?.focus()} append={value => {
              setInput(text => (text.trimEnd() + (text.trim() ? ' ' : '') + value))
              setSynthetic(false)
            }} />
          <button className="primary composer-send" aria-label={inboxShortcut ? 'E-Mail-Manager starten' : 'Senden'}
            title={inboxShortcut ? 'E-Mail-Manager starten' : 'Senden'}
            disabled={!input.trim() || busy || waitingForChat || !!offline || readingFile || !!docError ||
              (inboxShortcut ? refreshingInbox : !canChat || snapshot.acceptance && !synthetic && (!snapshot.directTestChat || !!doc) && !readyAnswer)}>
            <span aria-hidden>↑</span>
          </button>
        </div>
        {composerError ? <p role="alert" className="error-text">{composerError}</p> : null}
      </form> : null}
    </aside>
  </div>
}

applyTheme(resolveTheme(storedChoice()))
createRoot(document.getElementById('app')!).render(<App />)
