/*
 * Fragen im Chat, für die LifePilot nachschlagen muss (Kalender, Fahrplan, Posteingang), aber kein Modell braucht:
 * „Wann muss ich los?“, „Wie komme ich zum …?“, „Was steht morgen an?“, „Plan mir den Tag“, „Hat sich … gemeldet?“.
 * Termine, Orte und Mails bleiben dabei auf dem Mac. Hinaus gehen nur, wie beim Tagesplan, der genannte Ortstext und gerundete Koordinaten.
 */
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { availability, type BusySpan } from './availability.ts'
import { matchingPlaces, modeFromAnswer, ownPlace, type WayTools } from './chat-ways.ts'
import type { LocalOp } from './chat-apply.ts'
import { dayIn, longDay, shortDay, timeIn, type LocalData, type LocalReply } from './chat-local.ts'
import { directoryWords, similarWord } from './agent-directory.ts'
import { presetOf, typedQuestion } from './chat-presets.ts'
import { severalRequests } from './message-analysis.ts'
import { routeSteps, type DayPlan, type PlanEntry } from './day-plan.ts'
import { estimateTravel, type TravelMode } from './planning-types.ts'
import { remindersBetween } from './reminders.ts'
import { listReplies } from './reply-mail.ts'
import type { Store } from './store.ts'
import { taskBoard } from './tasks-board.ts'
import { dateInBerlin, shiftDay } from './values.ts'
import { cityOf } from './weather-chat.ts'

export type Intent = 'leave' | 'route' | 'plan' | 'agenda' | 'mail' | 'waiting' | 'check' | 'free'
export type LookupTools = {
  store: Store, ways: WayTools, now: Date,
  /** Termine mit Uhrzeit, eigene und aus dem Kalender. */ entries: (day: string, days: number) => Promise<{ entries: PlanEntry[], incomplete: boolean }>,
  plan: (entries: PlanEntry[], day: string) => Promise<DayPlan>,
  mails: () => Promise<{ from: string, subject: string, at: string | null }[]>,
}
const fold = (text: string) => text.toLocaleLowerCase('de-DE').replace(/ß/gu, 'ss').normalize('NFD').replace(/[̀-ͯ]/gu, '').replace(/\s+/gu, ' ').trim()
const clock = (at: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(at))
const upper = (text: string) => text[0]!.toLocaleUpperCase('de-DE') + text.slice(1)
const say = (summary: string, local: LocalData = {}): LocalReply => ({ result: { tasks: [], questions: [], summary }, local: { private: true, ...local } })
const list = (title: string, lines: string[], local: LocalData = {}): LocalReply => ({ result: { tasks: [], questions: [] }, local: { private: true, title, lines, ...local } })
const ask = (question: string, choices: string[], compose?: string): LocalReply => ({ result: { tasks: [], questions: [question], ...(choices.length && { choices: choices.slice(0, 5) }) }, local: { private: true, ...(compose && { compose }) } })
const near = (day: string, today: string) => day === today ? 'heute' : day === shiftDay(today, 1) ? 'morgen' : day === shiftDay(today, 2) ? 'übermorgen' : 'am ' + longDay(day)

export function lookupIntent(text: string): Intent | undefined {
  const preset = presetOf(text)
  if (preset) return preset === 'today' ? 'agenda' : preset === 'free' ? 'free' : preset === 'mails' ? 'check' : undefined
  const t = fold(text)
  if (t.length > 160 || text.includes('\n') || severalRequests(text)) return
  // Zwei Anliegen in einer Nachricht trennt das Modell.
  if (/\bund\b.*\b(?:trag|erstell|erinner|setz|schreib|kauf|verschieb|losch|sag|such|mach)\w*\b/u.test(t)) return
  if (/^wann (?:muss|soll|sollte) ich\b.*\b(?:los|losfahren|losgehen|aus dem haus|aufstehen|abfahren|fahren)\b/u.test(t)) return 'leave'
  if (/^(?:wie|womit) komme? ich\b/u.test(t) || /^(?:welche[rn]?|wann (?:fahrt|geht)) (?:bus|bahn|zug|verbindung|der nachste (?:bus|zug)|die nachste bahn)\b.*\b(?:zum|zur|nach|ins)\b/u.test(t)) return 'route'
  if (/\bplane?\b.*\b(?:mir|mal|mein\w*|den|meinen)\b.*\b(?:tag|heute|morgen)\b/u.test(t) && !/\b(?:reise|urlaub|uhr|trip|termin|zeit|stunden?|minuten|fur (?:die|das|den|mein\w*))\b/u.test(t) || /\b(?:heute|morgen|ubermorgen)\b.*\b(?:voll viel|so viel|viel|total viel) (?:zu tun|vor)\b/u.test(t)) return 'plan'
  if (/^(?:was|wie) (?:steht|hab|habe|ist|sieht|liegt)\b.*\b(?:an|vor|heute|morgen|ubermorgen|woche|\p{L}+tag)\b/u.test(t) && !/\b(?:wetter|essen|anziehen|news|nachrichten|depot|projekt\w*|bestell\w*|ausgegeben|ausgaben|erinnerung\w*|zeit|frei|reise|mails?|fallig\w*|aufgabe\w*|noten?)\b/u.test(t) && /\b(?:an|vor|termine?|kalender|heute|morgen|tag|aus)\b/u.test(t)) return 'agenda'
  if (/^(?:was muss ich|was habe? ich noch|was hab ich noch) (?:heute|morgen|ubermorgen|diese woche|nachste woche|am \p{L}+tag|am mittwoch|zu)\b.*\b(?:schaffen|erledigen|machen|tun)\??$/u.test(t) && t.length < 70) return 'agenda'
  if (/^(?:welche termine|zeig\w* (?:mir )?(?:meine )?termine)\b/u.test(t)) return 'agenda'
  if (/\b(?:mails?|e-mails?)\b.*\b(?:warten|wartet|beantworten|unbeantwortet)\b|\bwem muss ich\b.*\bantworten\b/u.test(t)) return 'waiting'
  if (/^(?:bitte )?(?:pruf|check|schau|lies|aktualisier|hol)\w*\b.*\b(?:mails?|e-mails?|posteingang|postfach)\b/u.test(t)) return 'check'
  if (/^(?:hat|haben|ist|gibt es|such\w*|find\w*|zeig\w*)\b.*\b(?:geschrieben|gemeldet|geantwortet|mails?|e-mails?)\b/u.test(t) && !/\b(?:antworte|beantworte|losch|sortier)\w*\b/u.test(t)) return 'mail'
  return
}

async function leave(text: string, today: string, { entries, plan }: LookupTools): Promise<LocalReply> {
  const day = dayIn(text, today) ?? today, found = await entries(day, 1), result = await plan(found.entries, day), rise = /\baufstehen\b/iu.test(text)
  const words = directoryWords(text).filter(word => !/^(?:wann|muss|soll|los|losfahr|fahren|haus|aufsteh|abfahr)/u.test(word))
  const named = result.departures.filter(item => directoryWords(item.title + ' ' + item.to).some(own => words.some(word => similarWord(word, own))))
  const departures = named.length ? named : result.departures.filter(item => !item.later), when = near(day, today)
  if (!departures.length) {
    if (!result.first) return say(`${upper(when)} steht kein Termin mit Uhrzeit im Kalender. Du musst nirgends hin.`)
    return say(`Dein erster Termin ${when} ist „${result.first.title}“ um ${clock(result.first.start)} Uhr. Dafür kenne ich noch keinen Ort. Trag ihn beim Termin ein, dann rechne ich die Abfahrt aus.`, { open: { page: 'Kalender', label: 'Kalender öffnen' } })
  }
  const first = departures[0]!, lines = departures.flatMap(item => [`${clock(item.leave)} Uhr los ${item.to} · ${item.minutes} Min. · ${item.title} um ${clock(item.start)}`, ...(item.route ? routeSteps(item.route) : [])])
  return list(rise && result.wake && !named.length ? `${upper(when)} um ${clock(result.wake)} Uhr aufstehen` : `${upper(when)} um ${clock(first.leave)} Uhr los`, lines)
}

const modes: [TravelMode, string][] = [['transit', 'mit Bus und Bahn'], ['car', 'mit dem Auto'], ['bike', 'mit dem Fahrrad'], ['foot', 'zu Fuß']]
async function route(text: string, today: string, { ways, now }: LookupTools): Promise<LocalReply | null> {
  const target = /(?<!\p{L})(?:zum|zur|nach|ins|in\s+(?:den|die|das)|zu|auf\s+(?:den|die|das))\s+((?!fu(?:ß|ss)\b).+?)\s*[?.!]*$/iu.exec(text)?.[1]
  if (!target) return null
  const said = modes.find(([mode]) => { const m = modeFromAnswer(fold(text).replace(/\d+/gu, '').match(/\b(?:mit (?:dem |der )?(?:bus und bahn|bus|bahn|zug|auto|rad|fahrrad|tram)|zu fuss)\b/u)?.[0] ?? ''); return m === mode })
  const query = target.replace(/(?<!\p{L})(?:mit\s+(?:dem|der)?\s*(?:bus und bahn|bus|bahn|zug|auto|rad|fahrrad|tram)|zu\s+fu(?:ß|ss)|heute|morgen|übermorgen|(?:am|nächsten?)\s+\p{L}+tag|am\s+mittwoch|(?:um|ab|gegen)\s+\d{1,2}(?:[:.]\d\d)?(?:\s*uhr)?|\d{1,2}(?::\d\d)?\s*uhr|früh|abends?)(?!\p{L})/giu, ' ').replace(/\s+/gu, ' ').trim()
  if (query.length < 2) return null
  const { home } = ways.planning, own = ownPlace(query, ways.planning)
  if (home.lat === null || home.lon === null) return say('Für Wege brauche ich einmal deine Adresse. Du trägst sie unter Einstellungen → Planung ein; sie bleibt auf deinem Mac.', { open: { page: 'Einstellungen', tab: 'Planung', label: 'Adresse eintragen' } })
  if (own === 'home') return null
  let hit = own ? { label: own.label, detail: '', lat: own.lat, lon: own.lon } : undefined
  if (!hit) {
    // „zur Uni“ meint die eigene Stadt, nicht irgendeine auf der Welt.
    const local = /^(?:uni|universität|hochschule|fh|bahnhof|hauptbahnhof|flughafen|rathaus|stadtbibliothek|innenstadt)$/iu.test(query), reach = local && !/^flughafen$/iu.test(query) ? 50 : 250
    const near = (items: typeof ways.known) => items.filter(item => { const way = estimateTravel(home, item, 'car'); return way && way.km <= reach })
    const asked = local ? `${/^uni$/iu.test(query) ? 'Universität' : query} ${cityOf(home.label)}`.trim() : query
    let hits = matchingPlaces(query, ways.known)
    try { if (hits.length !== 1) { const found = ways.search ? near(await ways.search(asked)) : []; hits = matchingPlaces(asked, found); if (!hits.length) hits = found.slice(0, 4) } } catch { return say('Die Ortssuche ist gerade nicht erreichbar. Versuch es gleich noch einmal.') }
    const exact = hits.find(item => item.label === query)
    if (!hits.length) return ask(`„${query}“ finde ich in deiner Nähe nicht. Wie heißt der Ort genau? Straße und Stadt helfen mir.`, [], text.replace(target, () => '{}'))
    if (hits.length > 1 && !exact && !local) return ask('Welchen Ort meinst du?', [...new Set(hits.map(item => item.label))].slice(0, 4), text.replace(query, () => '{}'))
    hit = exact ?? hits[0]!
  }
  const mode = said?.[0] ?? (own ? own.mode : 'transit'), guess = estimateTravel(home, hit, mode), time = timeIn(text), day = dayIn(text, today) ?? today
  if (!guess || hit.lat === null || hit.lon === null) return null
  let arrive = new Date(now.valueOf() + (guess.minutes + 15) * 60_000).toISOString()
  if (time) try { arrive = berlinInstant(day + 'T' + time) } catch { return null }
  else if (day !== today) return ask(`Wann möchtest du ${near(day, today)} dort sein?`, ['09:00 Uhr', '12:00 Uhr', '18:00 Uhr'], text.replace(/[?.!\s]*$/u, '') + ' um {}')
  if (time && arrive <= now.toISOString()) return ask('Diese Uhrzeit ist heute schon vorbei. Für wann soll ich schauen?', ['Morgen', 'Übermorgen'], `${text.replace(/[?.!\s]*$/u, '').replace(/\bheute\b/iu, '')} {}`)
  const found = mode === 'transit' && ways.transit ? await ways.transit({ lat: home.lat, lon: home.lon }, { lat: hit.lat, lon: hit.lon }, arrive).catch(() => null) : null
  const start = found?.leave ?? new Date(Date.parse(arrive) - guess.minutes * 60_000).toISOString(), minutes = found ? Math.max(1, Math.round((Date.parse(found.arrive) - Date.parse(found.leave)) / 60_000)) : guess.minutes
  const how = modes.find(([key]) => key === mode)![1], place = hit.label.split(',')[0]!
  return list(`${day === today ? '' : upper(near(day, today)) + ' '}${day === today ? 'Los' : 'los'} um ${clock(start)} Uhr`, [hit.label, `${found ? '' : 'Ungefähr '}${minutes} Min. ${how} ab Zuhause${found ? ` · Ankunft ${clock(found.arrive)} Uhr` : ''}`, ...(found ? routeSteps(found) : mode === 'transit' ? ['Eine genaue Verbindung kennt der Fahrplan dafür noch nicht.'] : [])],
    { more: modes.filter(([key]) => key !== mode && (key !== 'foot' || guess.minutes < 40)).slice(0, 2).map(([, label]) => `Wie komme ich ${day === today ? '' : near(day, today).replace(/,.*/u, '') + ' '}${time ? 'um ' + time + ' ' : ''}${label} zum ${place}?`) })
}

type Line = { at: string, text: string }
const timed = (entry: PlanEntry): Line => ({ at: entry.start, text: `${clock(entry.start)}${entry.end ? '–' + clock(entry.end) : ''} · ${entry.title}` })
async function agenda(text: string, today: string, { store, entries }: LookupTools): Promise<LocalReply> {
  const t = fold(text), weekday = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7
  const [first, days, label] = /\bnachste\w* woche\b/u.test(t) ? [shiftDay(today, 7 - weekday), 7, 'nächste Woche'] : /\bwochenende\b/u.test(t) ? [shiftDay(today, Math.max(0, 5 - weekday)), weekday === 6 ? 1 : 2, 'am Wochenende'] : /\bwoche\b/u.test(t) ? [today, 7 - weekday, 'diese Woche']
    : [dayIn(text, today) ?? today, 1, near(dayIn(text, today) ?? today, today)] as [string, number, string]
  const last = shiftDay(first, days - 1), found = await entries(first, days), board = taskBoard(store, today).filter(item => !item.completed && item.due_date), reminders = remindersBetween(store, first, last), lines: string[] = []
  for (let day = first; day <= last; day = shiftDay(day, 1)) {
    const here = [...found.entries.filter(entry => dateInBerlin(new Date(entry.start)) === day).sort((a, b) => a.start.localeCompare(b.start)).map(entry => timed(entry).text),
      ...board.filter(item => item.due_date === day).map(item => `Fällig: ${item.title}`), ...reminders.filter(entry => entry.day === day).sort((a, b) => (a.item.time ?? '').localeCompare(b.item.time ?? '')).map(entry => `${entry.item.time ? entry.item.time + ' · ' : ''}Erinnerung: ${entry.item.title}`)]
    lines.push(...here.map(line => days > 1 ? `${shortDay(day)} · ${line}` : line))
  }
  const late = first === today ? board.filter(item => item.due_date! < today).length : 0
  if (late) lines.push(late === 1 ? 'Eine Aufgabe ist überfällig' : `${late} Aufgaben sind überfällig`)
  const local: LocalData = { open: { page: 'Kalender', label: 'Kalender öffnen' }, more: [...(late ? ['Verschieb alle überfälligen Aufgaben auf morgen'] : []), ...(days === 1 && first >= today ? [`Plan mir ${first === today ? 'heute' : first === shiftDay(today, 1) ? 'morgen' : longDay(first)} den Tag`] : [])] }
  const gap = found.incomplete ? ' Der Google-Kalender war gerade nicht vollständig erreichbar.' : ''
  if (!lines.length) return say(`${upper(label)} ist nichts eingetragen.${gap}`, local)
  const reply = list(`Das steht ${label} an`, [...lines.slice(0, 16), ...(lines.length > 16 ? [`und ${lines.length - 16} weitere`] : [])], local)
  return gap ? { ...reply, result: { ...reply.result, summary: gap.trim() } } : reply
}

async function plan(text: string, today: string, { store, entries, ways, now }: LookupTools): Promise<LocalReply> {
  const day = dayIn(text, today) ?? (/\bheute\b/iu.test(text) ? today : shiftDay(today, 1)), found = await entries(day, 1), when = near(day, today)
  const placed = new Set((store.db.prepare("SELECT DISTINCT task_id FROM schedule WHERE kind='slot' AND state<>'dismissed' AND ends_at>?").all(now.toISOString()) as { task_id: string }[]).map(row => row.task_id)), rank = { high: 0, medium: 1, normal: 1, low: 2 } as Record<string, number>
  const tasks = store.workspace.list().filter(task => task.status === 'open' && task.kind === 'task' && !placed.has(task.id) && (task.due_date ? task.due_date <= shiftDay(day, 7) : task.priority === 'high'))
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') || (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1))
  const busy: BusySpan[] = found.entries.flatMap(entry => entry.end ? [{ at: new Date(Date.parse(entry.start) - 15 * 60_000).toISOString(), endsAt: new Date(Date.parse(entry.end) + 15 * 60_000).toISOString() }] : []), ops: LocalOp[] = [], lines = found.entries.map(timed)
  for (const task of tasks.slice(0, 4)) {
    const minutes = task.priority === 'high' ? 90 : 60, slot = availability(store.workspace, { date: day, days: 1, start: '09:00', end: '20:00', minutes }, now.valueOf(), busy, ways.planning).windows[0]
    if (!slot) continue
    // 15 Minuten Pause zwischen den Blöcken.
    busy.push({ at: slot.at, endsAt: new Date(Date.parse(slot.endsAt) + 15 * 60_000).toISOString() })
    ops.push({ op: 'block', id: task.id, revision: task.revision, at: slot.at, endsAt: slot.endsAt })
    lines.push({ at: slot.at, text: `${clock(slot.at)}–${clock(slot.endsAt)} · ${task.title} (neu)` })
  }
  const sorted = lines.sort((a, b) => a.at.localeCompare(b.at)).map(line => line.text), open = { page: 'Kalender', label: 'Kalender öffnen' }
  if (!ops.length) return sorted.length ? list(`Dein Tag ${when}`, [...sorted, tasks.length ? 'Zwischen 9 und 20 Uhr ist kein Platz mehr frei.' : 'Keine offene Aufgabe wartet auf einen Platz.'], { open }) : say(`${upper(when)} ist frei, und keine Aufgabe ist bald fällig. Genieß den Tag.`, { open })
  return list(`Vorschlag für ${when.replace(/^am /u, '')}`, sorted, { ops, yes: ops.length === 1 ? 'Block eintragen' : `${ops.length} Blöcke eintragen` })
}

/** „Wann habe ich 2 Stunden frei?“: Lücken der nächsten sieben Tage aus allen Kalendern, höchstens zwei je Tag. */
async function free(today: string, { store, entries, ways, now }: LookupTools): Promise<LocalReply> {
  const found = await entries(today, 7), busy = found.entries.map(entry => ({ at: new Date(entry.start).toISOString(), endsAt: entry.end ? new Date(entry.end).toISOString() : new Date(Date.parse(entry.start) + 3_600_000).toISOString() }))
  const { windows } = availability(store.workspace, { date: today, days: 7, start: '08:00', end: '21:00', minutes: 120 }, now.valueOf(), busy, ways.planning)
  const shown = windows.filter((item, index) => windows.slice(0, index).filter(other => other.day === item.day).length < 2).slice(0, 7), open = { page: 'Kalender', label: 'Kalender öffnen' }
  const gap = found.incomplete ? 'Der Google-Kalender war gerade nicht vollständig erreichbar.' : ''
  if (!shown.length) return say(`In den nächsten sieben Tagen finde ich keine zwei freien Stunden am Stück. ${gap}`.trim(), { open })
  const reply = list('Da hast du 2 Stunden frei', shown.map(item => `${upper(item.day === today ? 'heute' : item.day === shiftDay(today, 1) ? 'morgen' : shortDay(item.day))} · ${clock(item.at)}–${clock(item.endsAt)}`), { open })
  return gap ? { ...reply, result: { ...reply.result, summary: gap } } : reply
}

async function mail(text: string, today: string, { store, mails }: LookupTools): Promise<LocalReply> {
  const open = { page: 'Posteingang', label: 'Posteingang öffnen' }
  const words = directoryWords(text).filter(word => !/^(?:hat|haben|gibt|such|find|zeig|mail|email|geschrieb|gemeld|geantwort|sich|neue?s?$|wichtig|letzt|von|uber|schon|mir|prof)/u.test(word))
  let all: Awaited<ReturnType<LookupTools['mails']>>
  try { all = [...listReplies(store).map(item => ({ from: item.sender, subject: item.subject, at: item.receivedAt })), ...await mails()] } catch { return say('Dein Posteingang ist gerade nicht erreichbar. Prüfe die Google-Verbindung in den Einstellungen.', { open: { page: 'Einstellungen', label: 'Verbindungen öffnen' } }) }
  const seen = new Set<string>(), hits = all.filter(item => { const key = item.from + item.subject; if (seen.has(key)) return false; seen.add(key); return !words.length || words.some(word => directoryWords(item.from + ' ' + item.subject).some(own => similarWord(word, own))) }).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''))
  if (!hits.length) return say('In den wichtigen Mails der letzten sieben Tage finde ich dazu nichts. Ältere Mails durchsuchst du direkt in Gmail.', { open, more: ['Prüf meine Mails'] })
  return list(hits.length === 1 ? 'Eine passende Mail' : `${hits.length} passende Mails`, hits.slice(0, 6).map(item => `${item.from} · ${item.subject}${item.at ? ' · ' + near(dateInBerlin(new Date(item.at)), today).replace(/^am /u, '') : ''}`), { open })
}

async function find(text: string, tools: LookupTools, today: string): Promise<LocalReply | null> {
  const intent = lookupIntent(text)
  if (intent === 'leave') return leave(text, today, tools)
  if (intent === 'route') return route(text, today, tools)
  if (intent === 'agenda') return agenda(text, today, tools)
  if (intent === 'plan') return plan(text, today, tools)
  if (intent === 'free') return free(today, tools)
  if (intent === 'mail') return mail(text, today, tools)
  if (intent === 'check') return { result: { skill: 'inbox_refresh', tasks: [], questions: [] }, local: {} }
  if (intent === 'waiting') {
    const all = listReplies(tools.store), open = { page: 'Posteingang', label: 'Posteingang öffnen' }
    return all.length ? list(all.length === 1 ? 'Eine Mail wartet auf deine Antwort' : `${all.length} Mails warten auf deine Antwort`, all.slice(0, 6).map(item => `${item.sender} · ${item.subject}`), { open, more: ['Schreib eine Antwort auf die letzte Mail'] }) : say('Gerade wartet keine Mail auf deine Antwort.', { open })
  }
  return null
}

const areaOf: Partial<Record<Intent, LocalData['area']>> = { leave: 'calendar', agenda: 'calendar', free: 'calendar', plan: 'calendar', mail: 'inbox', waiting: 'inbox' }
/** Getippte Fragen nach Terminen („Hab ich Freitag was?“) liest das Modell; es kennt den Kalender aus dem Verzeichnis. */
export const forModel = (text: string) => lookupIntent(text) === 'agenda' && typedQuestion(text)
/** Antwort oder null, wenn doch das Modell gebraucht wird. */
export async function lookup(text: string, tools: LookupTools, today = dateInBerlin(tools.now)): Promise<LocalReply | null> {
  const reply = await find(text, tools, today), area = areaOf[lookupIntent(text)!]
  return reply && area ? { ...reply, local: { ...reply.local, area } } : reply
}
