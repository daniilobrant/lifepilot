// „Wann muss ich los?“, Aufstehzeit und Wochenrückblick. Alles wird lokal aus Kalender, Wochenrhythmus und den
// gespeicherten Orten berechnet; nichts davon geht an ein Modell oder einen Dienst.
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { suggestCategory } from './categories.ts'
import { holidayName, homeRegion, restsOnHolidays } from './holiday-rule.ts'
import type { TripState } from './trip-types.ts'
import { blockCategories, type BlockCategory, type PlanningValues, type Routine } from './planning-types.ts'
import type { Store } from './store.ts'
import { taskBoard } from './tasks-board.ts'
import { mondayOf, shiftDay } from './values.ts'

export type { Routine } from './planning-types.ts'
/** Ein Termin mit Uhrzeit. Der Ort bleibt auf dem Mac und dient nur der Zuordnung zu Uni, Arbeit oder Sport. */
export type PlanEntry = { title: string, start: string, end?: string | null, location?: string, category?: string | null,
  /** LifePilot-Termin (für den selbst gewählten Ort). */ taskId?: string,
  /** Selbst gewählter Ort samt Wegzeit: geht vor der Zuordnung zu Uni, Arbeit oder Sport. */ place?: { label: string, minutes: number, /** Bus und Bahn: Start und Ziel für die echte Verbindung; bleibt im Hub. */ transit?: { from: { lat: number, lon: number }, to: { lat: number, lon: number } } } }
import { routeSteps, upcoming, type DayPlan, type Departure, type Transit } from './day-plan-shared.ts'
export { routeSteps, upcoming, type DayPlan, type Departure, type Transit } from './day-plan-shared.ts'
export type WeekReview = {
  monday: string, sunday: string,
  done: { count: number, titles: string[] }, events: number,
  next: { events: number, busiest: { day: string, count: number } | null, highlights: { title: string, day: string, time: string }[],
    deadlines: { title: string, day: string }[], wake: string | null },
}

const buffer = 5
/** Fährt die nächste passende Verbindung viel früher als geschätzt (Nachtbus, Feiertagsfahrplan), ist sie keine Hilfe: dann gilt die Schätzung. */
const sensible = (route: Transit | null, estimate: string) => route && Date.parse(estimate) - Date.parse(route.leave) <= 90 * 60_000 ? route : null
const going: Record<BlockCategory, string> = { university: 'zur Uni', work: 'zur Arbeit', leisure: 'zum Sport' }
const plain = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim()
const berlinDay = (iso: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date(iso))
const berlinClock = (iso: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))
const minus = (iso: string, minutes: number) => new Date(Date.parse(iso) - minutes * 60_000).toISOString()
const isCategory = (value: unknown): value is BlockCategory => blockCategories.includes(value as BlockCategory)

// Online-Termine brauchen keinen Weg.
const online = /\b(?:teams|zoom|webex|skype|google meet|meet\.google|jitsi|online|virtuell|remote|video ?call|call|anruf|telefonat|telefon|homeoffice|home office)\b|https?:\/\//iu
// Freizeit heißt nicht automatisch Sport: zum Sportort nur bei passendem Ort oder typischen Wörtern.
const sporty = /\b(?:training|sport|gym|fitness|fitnessstudio|volleyball|fu(?:ß|ss)ball|handball|basketball|tennis|badminton|schwimm\w*|laufen|lauftreff|yoga|crossfit|kraftraum|turnier|spieltag|punktspiel)\b/iu

/** Wohin führt ein Termin? Zuerst über den Ort, dann über den Bereich, zuletzt über typische Wörter im Titel. */
export function destination(planning: PlanningValues, entry: PlanEntry): BlockCategory | null {
  const known = blockCategories.filter(category => planning.places[category].label && planning.places[category].travel > 0)
  if (!known.length || online.test(entry.title + ' ' + (entry.location ?? ''))) return null
  const where = plain(entry.location ?? '')
  if (where) for (const category of known) {
    const label = plain(planning.places[category].label), head = label.split(',')[0].trim(), place = where.split(',')[0].trim()
    if (head.length >= 4 && where.includes(head) || place.length >= 4 && label.includes(place)) return category
  }
  const hint = sporty.test(entry.title) ? 'leisure' : isCategory(entry.category) ? entry.category : suggestCategory(entry.title, entry.location ?? '')
  // Freizeit ohne Sportbezug (Essen, Geburtstag, Treffen) hat keinen festen Ort.
  if (hint === 'leisure' && !sporty.test(entry.title)) return null
  return hint && known.includes(hint) ? hint : null
}

/** Feste Zeiten aus dem Wochenrhythmus, bei denen der Weg mitzählt. */
function routineEntries(planning: PlanningValues, day: string, region: TripState | null): PlanEntry[] {
  const weekday = (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7 + 1
  // An Feiertagen fallen Arbeit und Uni aus: kein Weg, keine Aufstehzeit.
  const holiday = holidayName(day, region)
  return planning.blocks.filter(block => block.travel && block.days.includes(weekday) && !(holiday && restsOnHolidays(block.category))).flatMap(block => {
    try { return [{ title: block.title, start: berlinInstant(day + 'T' + block.start), end: berlinInstant(day + 'T' + block.end), category: block.category }] }
    catch { return [] }
  })
}

export function dayPlan(planning: PlanningValues, routine: Routine, entries: PlanEntry[], day: string, region: TripState | null = null): DayPlan {
  const seen = new Set<string>()
  const timed = [...entries.filter(entry => berlinDay(entry.start) === day), ...routineEntries(planning, day, region)]
    .filter(entry => { const key = plain(entry.title) + entry.start; if (seen.has(key)) return false; seen.add(key); return true })
    .sort((a, b) => a.start.localeCompare(b.start))
  const departures: Departure[] = []
  let there = null as { category: BlockCategory, until: number } | null
  for (const entry of timed) {
    if (entry.place && entry.place.minutes > 0) {
      const short = entry.place.label.split(',')[0]!.trim().slice(0, 30)
      departures.push({ title: entry.title, start: entry.start, leave: minus(entry.start, entry.place.minutes + buffer), to: 'nach ' + short, minutes: entry.place.minutes })
      there = null
      continue
    }
    const category = destination(planning, entry)
    if (!category) continue
    const start = Date.parse(entry.start)
    // Wer schon dort ist (vorheriger Termin am selben Ort, höchstens drei Stunden Pause), muss nicht erneut los.
    const minutes = planning.places[category].travel, later = there?.category === category && start - there.until <= 3 * 3_600_000
    departures.push({ title: entry.title, start: entry.start, leave: minus(entry.start, minutes + buffer), to: going[category], minutes, category, ...(later && { later: true }) })
    there = { category, until: Math.max(start, Date.parse(entry.end ?? entry.start)) }
  }
  const first = timed[0] ? { title: timed[0].title, start: timed[0].start } : null
  return settle(day, first, departures, routine)
}

function settle(day: string, first: DayPlan['first'], departures: Departure[], routine: Routine): DayPlan {
  const leave = departures.find(item => !item.later)?.leave ?? null
  const earliest = [leave, first?.start].filter((value): value is string => Boolean(value)).sort()[0]
  // Aufstehen lohnt sich nur anzusagen, wenn der Tag vor 13 Uhr beginnt.
  const wake = earliest && berlinClock(earliest) < '13:00' ? minus(earliest, routine.ready) : null
  return { day, first, departures, leave, wake }
}

type Fetcher = (from: { lat: number, lon: number } | { id: string }, to: { lat: number, lon: number }, arrive: string) => Promise<Transit | null>
/**
 * Für Ziele mit Bus und Bahn: echte Verbindung statt Schätzung, Ankunft fünf Minuten vor Beginn. Gefragt wird nur für
 * Wege, die noch anstehen. Ohne Antwort bleibt die geschätzte Zeit.
 */
export async function withTransit(plan: DayPlan, planning: PlanningValues, routine: Routine, fetcher: Fetcher, now = new Date(), entries: PlanEntry[] = []): Promise<DayPlan> {
  const { home } = planning
  const chosen = new Map(entries.flatMap(entry => entry.place?.transit ? [[entry.title + entry.start, entry.place.transit] as const] : []))
  const wanted = new Set(upcoming(plan, now))
  const departures: Departure[] = []
  for (const item of plan.departures) {
    const own = item.category ? undefined : chosen.get(item.title + item.start)
    if (own && wanted.has(item)) {
      const route = sensible(await fetcher(own.from, own.to, minus(item.start, buffer)).catch(() => null), item.leave)
      departures.push(route ? { ...item, leave: route.leave, minutes: Math.max(1, Math.round((Date.parse(route.arrive) - Date.parse(route.leave)) / 60_000)), route } : item)
      continue
    }
    const place = item.category ? planning.places[item.category] : null
    if (!place || home.lat === null || home.lon === null || place.mode !== 'transit' || place.lat === null || place.lon === null || !wanted.has(item)) { departures.push(item); continue }
    const stop = place.stop
    const found = await fetcher(stop ? { id: stop.id } : { lat: home.lat, lon: home.lon }, { lat: place.lat, lon: place.lon }, minus(item.start, buffer)).catch(() => null)
    // Mit fester Haltestelle: erst der Fußweg dorthin, dann die Verbindung ab dort.
    const route = sensible(found && stop ? { ...found, leave: minus(found.leave, stop.walk),
      legs: [{ mode: 'walk' as const, line: '', from: '', to: stop.label, start: minus(found.leave, stop.walk), end: found.leave }, ...found.legs] } : found, item.leave)
    departures.push(route ? { ...item, leave: route.leave, minutes: Math.max(1, Math.round((Date.parse(route.arrive) - Date.parse(route.leave)) / 60_000)), route } : item)
  }
  return settle(plan.day, plan.first, departures, routine)
}

/** Sonntags: was die Woche gebracht hat und was die nächste bringt. */
export function weekReview(store: Store, planning: PlanningValues, routine: Routine, entries: PlanEntry[], today: string, now = new Date()): WeekReview {
  const monday = mondayOf(today), sunday = shiftDay(monday, 6), nextMonday = shiftDay(monday, 7), nextSunday = shiftDay(monday, 13)
  const since = Date.parse(berlinInstant(monday + 'T00:00'))
  const board = taskBoard(store, monday)
  const done = board.filter(item => item.completed && item.completed_at && Date.parse(item.completed_at) >= since && Date.parse(item.completed_at) <= now.valueOf())
  const inWeek = (entry: PlanEntry, from: string, to: string) => { const day = berlinDay(entry.start); return day >= from && day <= to }
  const past = entries.filter(entry => inWeek(entry, monday, sunday) && Date.parse(entry.start) <= now.valueOf())
  const coming = entries.filter(entry => inWeek(entry, nextMonday, nextSunday)).sort((a, b) => a.start.localeCompare(b.start))
  const perDay = new Map<string, number>()
  for (const entry of coming) perDay.set(berlinDay(entry.start), (perDay.get(berlinDay(entry.start)) ?? 0) + 1)
  const busiest = [...perDay].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const deadlines = taskBoard(store, today).filter(item => !item.completed && item.due_date && item.due_date >= nextMonday && item.due_date <= nextSunday)
    .sort((a, b) => String(a.due_date).localeCompare(String(b.due_date)))
  return {
    monday, sunday,
    done: { count: done.length, titles: done.slice(0, 5).map(item => item.title) },
    events: past.length,
    next: {
      events: coming.length,
      busiest: busiest && busiest[1] > 1 ? { day: busiest[0], count: busiest[1] } : null,
      highlights: coming.slice(0, 6).map(entry => ({ title: entry.title, day: berlinDay(entry.start), time: berlinClock(entry.start) })),
      deadlines: deadlines.slice(0, 6).map(item => ({ title: item.title, day: String(item.due_date) })),
      wake: dayPlan(planning, routine, entries, nextMonday, homeRegion(store)).wake,
    },
  }
}

export const clockOf = berlinClock

/** Termine aus LifePilot selbst (nicht Arbeitszeiten an Aufgaben, die meist zu Hause stattfinden). */
export function localAppointments(store: Store, fromUtc: string, toUtc: string): PlanEntry[] {
  // Übernommene Termine bringen ihren Ort mit (nur für die lokale Losgehzeit).
  return store.db.prepare(`SELECT t.id, t.title, t.category, s.at, s.ends_at,
    (SELECT location FROM calendar_imports ci WHERE ci.task_id=t.id AND ci.location IS NOT NULL AND ci.location<>'' LIMIT 1) AS location
    FROM schedule s JOIN tasks t ON t.id=s.task_id
    WHERE s.kind='slot' AND s.state!='dismissed' AND t.kind='appointment' AND t.status='open' AND s.at>=? AND s.at<?`).all(fromUtc, toUtc)
    .map(row => ({ taskId: String(row.id), title: String(row.title), start: String(row.at), end: row.ends_at ? String(row.ends_at) : null, category: row.category ? String(row.category) : null,
      ...(row.location ? { location: String(row.location) } : {}) }))
}

export type BriefingFacts = { plan: DayPlan, events: number, deadlines: string[], /** Erinnerungen des Tages (Titel mit Uhrzeit). */ reminders?: string[], weather?: { min: number, max: number, rain?: number } | null, week?: WeekReview | null }
const list = (items: string[]) => items.length > 2 ? items.slice(0, 2).join(', ') + ' und ' + (items.length - 2) + ' weitere' : items.join(' und ')
const count = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many)

/** Kurzer Text für die Mac-Mitteilung am Morgen und am Vorabend. */
export function briefingMessage(kind: 'morning' | 'evening', facts: BriefingFacts, now = new Date()) {
  const { plan } = facts, next = upcoming(plan, now)[0]
  const parts: string[] = []
  if (kind === 'morning') {
    const subtitle = next ? `Los um ${berlinClock(next.leave)} ${next.to}${next.later ? ' (falls du noch zu Hause bist)' : ''}` : facts.events ? count(facts.events, 'Termin', 'Termine') + ' heute' : 'Heute ohne Termine'
    if (next?.route) parts.push(routeSteps(next.route).filter(step => !step.endsWith('zum Ziel')).slice(0, 3).join(', '))
    if (plan.first && Date.parse(plan.first.start) > now.valueOf()) parts.push(`Erster Termin ${berlinClock(plan.first.start)} ${plan.first.title}`)
    if (facts.events > 1) parts.push(count(facts.events, 'Termin', 'Termine'))
    if (facts.deadlines.length) parts.push('Fällig: ' + list(facts.deadlines))
    if (facts.reminders?.length) parts.push('Nicht vergessen: ' + list(facts.reminders))
    if (facts.weather) parts.push(`${Math.round(facts.weather.min)} bis ${Math.round(facts.weather.max)} °C` + (facts.weather.rain ? `, Regen ${facts.weather.rain} %` : ''))
    return { title: 'Guten Morgen', subtitle, message: parts.join(' · ') || 'Ein freier Tag.' }
  }
  const subtitle = plan.wake ? `Morgen aufstehen um ${berlinClock(plan.wake)}` : 'Morgen ohne frühen Termin'
  const leave = plan.departures.find(item => !item.later)
  if (leave) parts.push(`Los um ${berlinClock(leave.leave)} ${leave.to} (${leave.title} um ${berlinClock(leave.start)})` + (leave.route ? ': ' + routeSteps(leave.route).filter(step => !step.endsWith('zum Ziel')).slice(0, 3).join(', ') : ''))
  else if (plan.first) parts.push(`Erster Termin ${berlinClock(plan.first.start)} ${plan.first.title}`)
  if (facts.deadlines.length) parts.push('Fällig: ' + list(facts.deadlines))
  if (facts.reminders?.length) parts.push('Morgen nicht vergessen: ' + list(facts.reminders))
  if (facts.week) parts.push(`Nächste Woche: ${count(facts.week.next.events, 'Termin', 'Termine')}, ${count(facts.week.next.deadlines.length, 'Frist', 'Fristen')}`)
  return { title: 'Für morgen', subtitle, message: parts.join(' · ') || 'Keine Termine.' }
}
