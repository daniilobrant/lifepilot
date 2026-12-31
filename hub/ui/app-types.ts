import type { ModelChoice,ModelProvider } from '../runtime/model-areas.ts'
import { type LocalView } from '../runtime/chat-local-types.ts'
import { type ProjectChange } from '../runtime/project-types.ts'
import { type SeriesChange } from '../runtime/calendar-series-types.ts'
import type { WayView } from '../runtime/way-types.ts'
import type { GroceryAnswer } from '../runtime/grocery-types.ts'
import { type FinanceChange } from '../runtime/finance-types.ts'
import type { ConnectorEntry } from '../connectors/catalog.ts'
import type { ScheduleRow,TaskContext,TaskRow } from '../runtime/workspace.ts'
import type { AttentionMail } from '../runtime/refresh-inbox.ts'
import type { Result } from '../../agents/lifepilot/tools/validate.ts'

export type CalendarReminder = { day: string, id: string, title: string, kind: string, icon: string, time: string | null, deadline: boolean, repeat: string }
export type State = 'permission' | 'queued' | 'running' | 'review' | 'accepted' | 'denied' | 'cancelled' | 'failed'
export type Approval = { id: string, action: 'model' | 'adopt', state: string, expires_at: string }
export type Entry = { id: string, content: string, source: string, scope: 'owner' | 'lifepilot', replaces: string | null }
export type Followup = { turn: number, input: string, previousResult: Result | null, sharesPrevious: boolean, previousLocal?: LocalView }
export type Run = { waiting?:'news', local?:LocalView, ways?:WayView[], projectChange?:ProjectChange, seriesChange?:SeriesChange, previous_run?:string|null, parent_run?:string|null, updated_at:string, financeChanges?:FinanceChange[], groceryChange?:GroceryAnswer, financeChange?:FinanceChange, googleSync?: 'pending' | 'saved' | 'removed' | null, id: string, input: string, state: State, origin: 'ui' | 'cli', result: Result | null,
  error: string | null, turn: number, followups: Followup[], version: string, approvals: Approval[], memory: Entry[], context: TaskContext[],
  reference_day: string | null, sourceName: string | null }
export type Snapshot = { backup?: { last: string, ok: boolean, failed: boolean }, modelProvider?: ModelProvider, modelChoice?: ModelChoice, codexInstalled?: boolean, claudeInstalled?: boolean, cloudModel?: boolean, directTestChat?:boolean, nightbot?:boolean, googleAppointmentWrite?: boolean, modelName?: string, version: string, acceptance: boolean, chatMode: 'disabled' | 'synthetic' | 'private', runs: Run[], tasks?: TaskRow[], schedule?: ScheduleRow[], connectors?: ConnectorEntry[],
  agents: { name: string, description: string, version: string }[],
  calendarTarget?: { name: string, account: string } | null
  fixtures: { ui: string, cli: string, memory: string } | null }
export const labels: Record<State, string> = {
  permission: 'Wartet auf Freigabe', queued: 'In der Warteschlange', running: 'In Bearbeitung',
  review: 'Zur Prüfung bereit', accepted: 'Übernommen', denied: 'Abgelehnt', cancelled: 'Abgebrochen', failed: 'Fehlgeschlagen',
}
export const proposalNames = { place:'Ort eintragen', rename:'Titel ändern', description:'Beschreibung ändern', category:'Kategorie ändern', archive:'Eintrag aus Kalender und Aufgaben entfernen', deadline: 'Frist ändern', priority: 'Priorität ändern', complete: 'Aufgabe abschließen',
  plan: 'Zeitblock planen', reschedule: 'Zeitblock verschieben', reminder: 'Erinnerung anlegen', remember: 'Präferenz merken', correct_memory: 'Präferenz korrigieren' }
export const inFlight = new Set<State>(['queued', 'running'])
export const openStates = new Set<State>(['permission', 'queued', 'running', 'review'])
export type InboxFeed = { account?:string, incomplete?:boolean, rateLimited?:boolean, messages: AttentionMail[], loadedAt: string }
export type CalendarEntry = { key: string, title: string, at?: string, endsAt?:string, category?: string, taskId?: string, tripId?: string, cancellation?:boolean, kind?:string, source?: string }
