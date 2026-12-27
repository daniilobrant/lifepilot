// Pilot-Chat am iPhone: schmale, lesbare Fassung eines Chat-Auftrags. Kein Kontext, keine Erinnerungen, keine Prüfdetails;
// nur Gesprächsverlauf, Antworttext, Rückfragen, Auswahlknöpfe und offene Bestätigungen.
import { phraseLines } from './trip-extra-types.ts'
import { scrubSecrets } from './model-redact.ts'
import type { Result } from '../../agents/lifepilot/tools/validate.ts'
import { sourceNote, type SourceNote } from './source-note.ts'
import { wayHeadline, waySteps, type WayView } from './way-types.ts'
import { quickReplyFor } from './quick-replies.ts'

type Approval = { id: string, action: string, state: string }
type View = { id: string, state: string, turn: number, input: string, error?: string | null, created_at: string, result: Result | null,
  followups: { input: string, previousResult: Result | null }[], approvals: Approval[], projectChange?: { summary?: string, changes?: string[] } | null, seriesChange?: SeriesView | null,
  ways?: WayView[], groceryChange?: { write?: string | null, title?: string, rows?: { name: string, quantity?: string }[], available?: string[], missing?: { name: string }[], onList?: string[], askAll?: string } | undefined,
  financeChanges?: { draft: { kind: string, title: string, cents: number, date?: string | null }, month: string, entry?: unknown }[] }
type SeriesView = { operation: 'create' | 'delete', definition: { title: string, weekdays: number[], startDate: string, endDate: string | null, startTime: string, endTime: string | null },
  blocks: { date: string }[], skipped: { date: string, name: string }[], conflicts: { date: string, title: string }[] }
export type PhoneMessage = { who: 'du' | 'pilot', lines: string[] }
export type PhoneRun = { id: string, state: string, turn: number, at: string, messages: PhoneMessage[], questions: string[], choices: string[],
  approval: { id: string, kind: 'model' | 'adopt', question: string, yes: string, google: boolean } | null, error: string, busy: boolean, mac: string, action: 'inbox' | 'trip' | null, range: boolean }

const proposalNames: Record<string, string> = { rename: 'Titel ändern', description: 'Beschreibung ändern', category: 'Kategorie ändern', archive: 'Eintrag entfernen',
  deadline: 'Frist ändern', priority: 'Priorität ändern', complete: 'Aufgabe abschließen', plan: 'Zeitblock planen', reschedule: 'Zeitblock verschieben',
  reminder: 'Erinnerung anlegen', remember: 'Präferenz merken', correct_memory: 'Präferenz korrigieren', place: 'Ort eintragen' }
const clean = (value: unknown, limit = 600) => typeof value === 'string' ? scrubSecrets(value).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/gu, ' ').trim().slice(0, limit) : ''
const when = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/u.test(value) ? value.slice(0, 10).split('-').reverse().join('.') + (value.length > 10 ? ' ' + value.slice(11, 16) : '') : ''
// Diese Skills haben am Mac eigene Karten (Reise, Einkauf, Finanzen …), die am iPhone noch nicht vollständig nachgebaut sind.
const macOnly: Record<string, string> = {
  outfit: 'Den Look aus deinem Kleiderschrank stellt der Mac im Styling-Studio zusammen; der Kleiderschrank bleibt auf dem Mac.',
  travel: 'Reisevorschau, Tagesplan und Buchungen erstellst du am Mac im Urlaubsplaner.' }
const days = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
/** Terminserie wie am Mac: Titel, Wochentage, Uhrzeit, Zeitraum, Anzahl, ausgelassene Feiertage und Überschneidungen. */
function seriesLines(change: SeriesView | null | undefined) {
  if (!change) return []
  const d = change.definition
  return [(change.operation === 'delete' ? 'Serie löschen: ' : 'Neue Serie: ') + clean(d.title, 120),
    '• ' + [d.weekdays.map(day => days[day] ?? '').filter(Boolean).join(', '), d.startTime + (d.endTime ? '–' + d.endTime : ''),
      'ab ' + when(d.startDate) + (d.endDate ? ' bis ' + when(d.endDate) : '')].filter(Boolean).join(' · '),
    '• ' + change.blocks.length + (change.blocks.length === 1 ? ' Termin' : ' Termine'),
    ...(change.skipped.length ? ['Ausgelassen: ' + change.skipped.slice(0, 8).map(item => when(item.date) + ' ' + clean(item.name, 60)).join(', ')] : []),
    ...(change.conflicts.length ? ['Überschneidet sich mit: ' + change.conflicts.slice(0, 6).map(item => when(item.date) + ' ' + clean(item.title, 80)).join(', ')] : [])]
}
const people = (n: unknown) => typeof n === 'number' && n > 0 ? n + (n === 1 ? ' Person' : ' Personen') : ''
/** Was Pilot bei Reise und Outfit verstanden hat, als kurze Zeilen. */
function planLines(result: Result | null) {
  const data = result?.skillData as Record<string, unknown> | null | undefined
  if (!data || !result) return []
  if (result.skill === 'travel' && data.intent === 'phrases') return phraseLines(data.brief).map(entry => '• ' + clean(entry.german, 200) + ': ' + clean(entry.original, 200) + (entry.pronunciation ? ' [' + clean(entry.pronunciation, 200) + ']' : ''))
  if (result.skill === 'travel' && 'intent' in data) return ['Reise: ' + [clean(data.destination, 80), data.start ? when(data.start) + (data.end ? '–' + when(data.end) : '') : '',
    people(data.people), data.departure ? 'ab ' + clean(data.departure, 60) : ''].filter(Boolean).join(' · '), ...(data.brief || data.detail ? [clean(data.brief ?? data.detail, 300)] : [])]
  if (result.skill === 'outfit' && 'place' in data) return ['Outfit: ' + [clean(data.occasion, 80), when(data.date), clean(data.place, 60)].filter(Boolean).join(' · ')]
  if (result.skill === 'outfit' && Array.isArray(data.fragrances)) return ['Düfte: ' + data.fragrances.slice(0, 12).map(name => clean(name, 60)).join(', ')]
  return []
}

/** Antwort von Pilot als einfache Zeilen. */
export function resultLines(result: Result | null): string[] {
  if (!result) return []
  const lines: string[] = []
  for (const part of [result, ...(result.parts ?? [])]) {
    if (part.summary) lines.push(clean(part.summary, 900))
    for (const task of part.tasks ?? []) lines.push('• ' + [clean(task.title, 160), when((task as { date?: string | null }).date)].filter(Boolean).join(' · '))
    for (const action of part.actions ?? []) lines.push('• ' + [proposalNames[action.kind] ?? action.kind, clean(action.value, 120), action.duration ? action.duration + ' Min.' : ''].filter(Boolean).join(' · '))
    for (const advice of part.advice ?? []) lines.push('Tipp: ' + clean(advice.reason, 300))
  }
  return [...new Set(lines.filter(Boolean))].slice(0, 40)
}

/** Ort und Weg: Ort, Losgehzeit und die einzelnen Schritte. */
const wayLines = (ways: WayView[] = []) => ways.flatMap(way => ['Ort: ' + clean(way.label, 160), clean(wayHeadline(way), 200), ...waySteps(way).slice(0, 12).map(step => '• ' + clean(step, 160)), ...(way.note && way.minutes !== null ? [clean(way.note, 200)] : [])])

/** Einkaufskarte: was auf die Liste kommt, entfernt wird oder vorrätig ist (wie die Karte am Mac). */
function groceryLines(change: View['groceryChange']) {
  if (!change) return []
  const items = (change.rows ?? []).map(row => '• ' + [clean(row.name, 90), clean(row.quantity, 50)].filter(Boolean).join(' · '))
  if (change.write === 'shop' || change.askAll || change.onList) return [clean(change.title, 120),
    ...(items.length ? ['Kommt auf die Einkaufsliste:', ...items.slice(0, 40)] : []),
    ...(change.available?.length ? ['Im Vorrat:', ...change.available.slice(0, 20).map(text => '• ' + clean(text, 160))] : []),
    ...(change.onList?.length ? ['Steht schon auf der Liste: ' + change.onList.slice(0, 20).map(name => clean(name, 90)).join(', ')] : [])].filter(Boolean)
  return [clean(change.title, 120) + (items.length ? ` (${items.length})` : ''), ...items.slice(0, 40), ...(items.length > 40 ? [`… und ${items.length - 40} weitere`] : []),
    ...(change.available?.length ? ['Schon da: ' + change.available.slice(0, 20).map(name => clean(name, 90)).join(', ')] : [])].filter(Boolean)
}

const kinds: Record<string, string> = { income: 'Einnahme', fixed: 'Fixkosten', subscription: 'Abo', expense: 'Ausgabe' }
const euro = (cents: number) => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
/** Finanz- und Projektänderungen genauso aufgelistet wie am Mac, damit am iPhone klar ist, was „Übernehmen“ bewirkt. */
function changeLines(view: View) {
  const lines: string[] = []
  for (const change of view.financeChanges ?? []) lines.push('• ' + [kinds[change.draft.kind] ?? change.draft.kind, clean(change.draft.title, 120), euro(change.draft.cents),
    change.draft.date ? when(change.draft.date) : change.month.split('-').reverse().join('.'), change.entry ? 'ändert bestehenden Eintrag' : ''].filter(Boolean).join(' · '))
  if (view.projectChange) lines.push(clean(view.projectChange.summary, 300), ...(view.projectChange.changes ?? []).slice(0, 20).map(item => '• ' + clean(item, 200)))
  return lines.filter(Boolean)
}

/** Was am iPhone zu bestätigen ist; die Wortwahl folgt den Knöpfen am Mac. */
function approvalOf(view: View, modelName: string, googleReady: boolean): PhoneRun['approval'] {
  const pending = view.approvals.find(item => item.state === 'pending')
  if (!pending) return null
  if (pending.action === 'model') return { id: pending.id, kind: 'model', question: `Soll ich das an ${modelName} schicken?`, yes: 'Senden', google: false }
  const result = view.result
  const actionable = Boolean(result && (result.tasks.length || result.actions?.length || view.projectChange || view.seriesChange || view.groceryChange || view.financeChanges?.length))
  const yes = view.projectChange ? 'Ja, übernehmen' : view.seriesChange ? (view.seriesChange.operation === 'delete' ? 'Serie löschen' : 'Serie anlegen') : view.groceryChange?.write === 'remove_stock' ? 'Vorrat leeren' : view.groceryChange?.write === 'remove' ? 'Artikel entfernen' : (view.financeChanges?.length ?? 0) > 1 ? view.financeChanges!.length + ' Einträge übernehmen'
    : actionable ? 'Übernehmen' : 'Gelesen'
  return { id: pending.id, kind: 'adopt', question: actionable ? 'Soll ich das übernehmen?' : 'Ergebnis zur Kenntnis nehmen', yes,
    google: googleReady && result?.skill === 'appointment' && result.tasks.length === 1 }
}

export function phoneRun(view: View, modelName: string, googleReady: boolean): PhoneRun {
  const messages: PhoneMessage[] = [{ who: 'du', lines: [clean(view.input, 2000)] }]
  for (const followup of view.followups) {
    const lines = resultLines(followup.previousResult)
    if (lines.length || followup.previousResult?.questions.length) messages.push({ who: 'pilot', lines: [...lines, ...(followup.previousResult?.questions ?? []).map(q => clean(q, 300))] })
    messages.push({ who: 'du', lines: [clean(followup.input, 2000)] })
  }
  const busy = view.state === 'queued' || view.state === 'running'
  const lines = busy ? [] : [...resultLines(view.result), ...planLines(view.result), ...wayLines(view.ways), ...seriesLines(view.seriesChange), ...groceryLines(view.groceryChange), ...changeLines(view)]
  if (lines.length) messages.push({ who: 'pilot', lines })
  const skill = view.result?.skill ?? ''
  const change = (view.result?.skillData as { intent?: string } | null)?.intent === 'change' || (view.result?.skillData as { intent?: string } | null)?.intent === 'phrases'
  const mac = !busy && skill && Object.hasOwn(macOnly, skill) && view.result?.skillData && !view.result.questions.length && !change ? macOnly[skill] : ''
  return {
    id: view.id, state: view.state, turn: view.turn, at: view.created_at, messages, busy, mac,
    // Zeitraum-Frage („Von wann bis wann …?“): am iPhone zwei Datumsfelder wie am Mac.
    range: !busy && (view.result?.questions.length ?? 0) === 1 && quickReplyFor(view.result!.questions)?.kind === 'date-range',
    action: !busy && skill === 'inbox_refresh' && view.state === 'review' ? 'inbox'
      : !busy && skill === 'travel' && ['review', 'accepted'].includes(view.state) && !view.result?.questions.length && (view.result?.skillData as { intent?: string } | null)?.intent === 'change' ? 'trip' : null,
    questions: busy ? [] : (view.result?.questions ?? []).map(q => clean(q, 300)).slice(0, 4),
    choices: busy ? [] : [...new Set([...(view.result?.choices ?? []), ...(view.groceryChange?.askAll ? [view.groceryChange.askAll] : [])].map(c => clean(c, 80)).filter(Boolean))].slice(0, 6),
    approval: busy ? null : approvalOf(view, modelName, googleReady),
    error: view.state === 'failed' || view.state === 'cancelled' ? clean(view.error, 300) || 'Der Auftrag wurde nicht abgeschlossen.' : '',
  }
}

/** Was das iPhone an den Chat schicken darf. */
export type PhoneChatRequest = { op: 'send', text: string, run?: string, turn?: number, note?: SourceNote } | { op: 'view', runs: string[] } | { op: 'list' }
  | { op: 'decide', run: string, approval: string, decision: 'approve' | 'deny', google?: boolean, overlapToken?: string } | { op: 'cancel', run: string } | { op: 'inbox', run: string }
  | { op: 'trip', run: string, trip?: string } | { op: 'tripDecide', run: string, offer: string, approved: boolean }
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u
export function phoneChatRequest(value: unknown): PhoneChatRequest {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
  const id = (field: unknown) => typeof field === 'string' && uuid.test(field) ? field : ''
  const bad = () => { throw Object.assign(new Error('Ungültige Chat-Anfrage.'), { status: 400 }) }
  if (input.op === 'send') {
    const text = typeof input.text === 'string' ? input.text.trim() : ''
    if (!text || text.length > 4000) return bad()
    // Anhang (Name und lokal gelesener Text, höchstens 8 KB) beginnt immer einen neuen Auftrag.
    if (input.note !== undefined) {
      if (input.run !== undefined) return bad()
      let note: SourceNote | undefined
      try { note = sourceNote(input.note) } catch { return bad() }
      return { op: 'send', text, note }
    }
    if (input.run === undefined) return { op: 'send', text }
    const run = id(input.run), turn = input.turn
    if (!run || typeof turn !== 'number' || !Number.isSafeInteger(turn) || turn < 0) return bad()
    return { op: 'send', text, run, turn }
  }
  if (input.op === 'view') {
    const runs = Array.isArray(input.runs) ? input.runs.map(id) : []
    if (!runs.length || runs.length > 20 || runs.some(run => !run)) return bad()
    return { op: 'view', runs }
  }
  if (input.op === 'list') return { op: 'list' }
  if (input.op === 'decide') {
    const run = id(input.run), approval = id(input.approval)
    if (!run || !approval || (input.decision !== 'approve' && input.decision !== 'deny')) return bad()
    const overlapToken = typeof input.overlapToken === 'string' && /^[A-Za-z0-9_-]{8,200}$/u.test(input.overlapToken) ? input.overlapToken : undefined
    return { op: 'decide', run, approval, decision: input.decision, google: input.google === true, ...(overlapToken && { overlapToken }) }
  }
  if (input.op === 'cancel') { const run = id(input.run); if (!run) return bad(); return { op: 'cancel', run } }
  if (input.op === 'inbox') { const run = id(input.run); if (!run) return bad(); return { op: 'inbox', run } }
  if (input.op === 'trip') { const run = id(input.run), trip = input.trip === undefined ? undefined : id(input.trip); if (!run || trip === '') return bad(); return { op: 'trip', run, ...(trip && { trip }) } }
  if (input.op === 'tripDecide') { const run = id(input.run), offer = id(input.offer); if (!run || !offer || typeof input.approved !== 'boolean') return bad(); return { op: 'tripDecide', run, offer, approved: input.approved } }
  return bad()
}
