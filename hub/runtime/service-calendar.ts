import { taskBoard } from './tasks-board.ts'
import { remindersOn,syncLinkedReminders,syncMacReminders } from './reminders.ts'
import type { CalendarWindow,ExternalConflicts } from './calendar-conflicts.ts'
import { planningSettings } from './planning-settings.ts'
import { suggestBlocks,type CalendarSample } from './planning-suggestions.ts'
import type { WeekBlock } from './planning-types.ts'
import { eventPlaces,transitPoints } from './event-places.ts'
import { fetchOutfitWeather,outfitLocation } from '../connectors/outfit-weather.ts'
import { readFileSync,writeFileSync } from 'node:fs'
import { notifyMac } from '../connectors/mac-notify.ts'
import { briefingMessage,clockOf,dayPlan,localAppointments,weekReview,withTransit,type PlanEntry } from './day-plan.ts'
import { fetchTransit } from '../connectors/transit.ts'
import { join } from 'node:path'
import { acceptance,audit,data,nightbot,Problem,root } from './settings.ts'
import { MacCalendar,holidayCalendar,macCalendarBridge } from '../connectors/mac-calendar.ts'
import { type DirectoryEvent,type GoogleStatus } from './agent-directory.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { dateInBerlin,mondayOf,shiftDay } from './values.ts'
import { holidayCheck, homeRegion } from './holiday-rule.ts'
import { importCalendar,importedKeys,type ExternalItem } from './calendar-import.ts'
import { googleLifePilotCalendar,pendingTripBlocks,syncTripBlock } from './google-appointment.ts'
import { google,mobile,stopping,store,tripCalendarJobs } from './live.ts'
import { weatherPlace } from './service-chat.ts'

export const macCalendar = new MacCalendar(macCalendarBridge(join(root, 'dist/LifePilotCalendar.app')))
/** Termine aus der Kalender-App des Macs (nur lesend, nur Titel und Zeit), in Abschnitten bis acht Tage und fünf Minuten zwischengespeichert.
 * Ohne Freigabe oder ohne Kalenderhilfe bleibt die Liste leer. */
export const macEventCache = new Map<string, { at: number, events: Awaited<ReturnType<MacCalendar['events']>> }>()
export let macCalendarDenied = 0, macEventsComplete = true
google.paused = events => holidayCheck(store, events)
export async function macEvents(from: string, through: string, all = false) {
  const events = await readMacEvents(from, through)
  if (all || !events.length) return events
  const off = holidayCheck(store, events)
  return events.filter(event => !off(event))
}
async function readMacEvents(from: string, through: string) {
  macEventsComplete = false
  // Nur das Hauptprofil liest den Mac-Kalender: Demo-, Test- und Prüfprofile sehen nie echte Termine.
  if (acceptance || nightbot || audit || Date.now() - macCalendarDenied < 2 * 60_000) return []
  const key = from + '|' + through, hit = macEventCache.get(key)
  if (hit && Date.now() - hit.at < 5 * 60_000) { macEventsComplete = true; return hit.events }
  let failed = false
  const found: Awaited<ReturnType<MacCalendar['events']>> = []
  for (let start = Date.parse(from); start < Date.parse(through); start += 7 * 86_400_000) {
    const end = Math.min(Date.parse(through), start + 7 * 86_400_000)
    try { found.push(...(await macCalendar.events(new Date(start).toISOString(), new Date(end).toISOString())).filter(event => !event.holiday)) }
    catch (error) { failed = true; if (error instanceof Problem && (error.status === 403 || error.status === 503)) { macCalendarDenied = Date.now(); return [] } }
  }
  macEventsComplete = !failed
  if (failed) return found
  if (macEventCache.size > 20) macEventCache.clear()
  macEventCache.set(key, { at: Date.now(), events: found })
  return found
}
/** Gleicher Termin aus Google und Mac-Kalender (etwa ein in macOS eingebundenes Google-Konto) zählt nur einmal. */
export const sameEvent = (title: string, start: string) => title.trim().toLocaleLowerCase('de-DE') + '|' + new Date(start).toISOString().slice(0, 16)
/** Google- und Mac-Termine als eigene, bearbeitbare LifePilot-Termine übernehmen (letzte und nächste 60 Tage), höchstens alle 5 Minuten.
 * Änderungen in LifePilot gehen nie zurück an Google oder den Mac. */
export let calendarImportAt = 0, calendarImporting: Promise<void> | undefined
/** Erinnerungen aus der App „Erinnerungen“ am Mac (nur Hauptprofil, nur lesend). */
export async function importMacReminders() {
  if (acceptance || nightbot || audit || Date.now() - macCalendarDenied < 2 * 60_000) return
  try { syncMacReminders(store, await macCalendar.reminders()) }
  catch (error) { if (error instanceof Problem && (error.status === 403 || error.status === 503)) macCalendarDenied = Date.now() }
}
export async function runCalendarImport(force = false) {
  if (acceptance || nightbot || audit || stopping) return
  if (calendarImporting) return calendarImporting
  if (!force && Date.now() - calendarImportAt < 5 * 60_000) return
  calendarImportAt = Date.now()
  calendarImporting = (async () => {
    // Letzte und nächste 60 Tage: auch vergangene Termine sind so in LifePilot anklickbar und bearbeitbar.
    const first = shiftDay(dateInBerlin(), -60), from = berlinInstant(first + 'T00:00'), through = berlinInstant(shiftDay(first, 121) + 'T00:00')
    const sent = new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL
      UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row => String(row.event_id)))
    const items: ExternalItem[] = []
    let complete = true
    for (let offset = 0; offset < 121; offset += 7) {
      const start = berlinInstant(shiftDay(first, offset) + 'T00:00'), end = berlinInstant(shiftDay(first, Math.min(121, offset + 7)) + 'T00:00')
      for (const item of await Promise.allSettled(calendarSources().map(calendar => google.calendarRange(start, end, calendar, true)))) {
        if (item.status === 'rejected' || item.value.limited) { complete = false; if (item.status === 'rejected') continue }
        for (const event of item.value.events) if (!sent.has(event.id)) items.push({ source: 'google', id: event.id, title: event.title, start: event.start, end: event.end, allDay: event.allDay, ...(event.location && { location: event.location }) })
      }
    }
    for (const event of await macEvents(from, through, true)) items.push({ source: 'mac', id: event.id, title: event.title, allDay: event.allDay,
      start: event.allDay ? dateInBerlin(new Date(event.start)) : event.start, end: event.allDay ? shiftDay(dateInBerlin(new Date(event.end)), 1) : event.end, ...(event.location && { location: event.location }) })
    // Nur wenn Google vollständig gelesen wurde, dürfen verschwundene Termine entfernt werden; sonst bleibt alles stehen.
    await importMacReminders()
    importCalendar(store, items, from, through, new Date(), complete && macEventsComplete)
  })().catch(() => console.warn('Der Kalenderabgleich ist fehlgeschlagen.')).finally(() => { calendarImporting = undefined })
  return calendarImporting
}
/** Fremder Termin schon in LifePilot vertreten (übernommen, entfernt oder als eigener Termin vorhanden)? */
export function alreadyImported(keys: Set<string>, source: 'g' | 'm', id: string, allDay: boolean, start: string) {
  return allDay ? keys.has(source + ':' + id + '#' + (start.length === 10 ? start : dateInBerlin(new Date(start)))) : keys.has(source + ':' + id)
}
/** Ergänzt Google-Termine um Termine aus dem Mac-Kalender, ohne Doppelte (gleicher Titel und Beginn wie ein Google- oder LifePilot-Termin). */
export async function addMacEvents<T extends { title: string, start: string, allDay?: boolean }>(found: Map<string, T>, from: string, through: string) {
  // Doppelte aus mehreren Google-Kalendern zuerst entfernen.
  const seen = new Set<string>()
  for (const [id, event] of found) { const key = event.allDay ? event.title.trim().toLocaleLowerCase('de-DE') + '|' + event.start.slice(0, 10) : sameEvent(event.title, event.start); if (seen.has(key)) found.delete(id); else seen.add(key) }
  for (const row of store.db.prepare(`SELECT t.title, s.at FROM schedule s JOIN tasks t ON t.id=s.task_id WHERE s.kind='slot' AND s.state<>'dismissed' AND s.at>=? AND s.at<?`).all(from, through) as { title: string, at: string }[])
    seen.add(sameEvent(row.title, row.at))
  const keys = importedKeys(store)
  for (const [id, event] of found) if (alreadyImported(keys, 'g', id, Boolean(event.allDay), event.start)) found.delete(id)
  for (const event of await macEvents(from, through)) {
    if (alreadyImported(keys, 'm', event.id, event.allDay, event.start)) continue
    const allDay = event.allDay, start = allDay ? dateInBerlin(new Date(event.start)) : event.start
    const end = allDay ? shiftDay(dateInBerlin(new Date(event.end)), 1) : event.end
    const key = allDay ? event.title.trim().toLocaleLowerCase('de-DE') + '|' + start.slice(0, 10) : sameEvent(event.title, event.start)
    if (seen.has(key)) continue
    seen.add(key); found.set(event.id, { id: event.id, title: event.title, start, end, allDay } as unknown as T)
  }
  return found
}
/** Verbundene Google-Kalender: der Hauptkalender und, falls eingerichtet, der eigene LifePilot-Kalender. */
// Weitere sichtbare Google-Kalender (abonniert, Familie, Feiertage …), höchstens alle 30 Minuten neu abgefragt.
export let otherCalendars: { at: number, ids: string[] } = { at: 0, ids: [] }
export function refreshOtherCalendars() {
  if (acceptance || Date.now() - otherCalendars.at < 30 * 60_000 || !google.status().some(item => item.service === 'calendar' && item.connected)) return
  otherCalendars = { ...otherCalendars, at: Date.now() }
  // Feiertagskalender bleiben draußen: Feiertage markiert LifePilot selbst (Bundesland aus dem Profil).
  void google.calendarList().then(list => { otherCalendars = { at: Date.now(), ids: list.filter(item => !holidayCalendar.test(item.name) && !/#holiday@group/u.test(item.id)).slice(0, 12).map(item => 'read:' + item.id) } }, () => undefined)
}
export function calendarSources() {
  if (acceptance) return []
  refreshOtherCalendars()
  const statuses = google.status(), target = googleLifePilotCalendar(store)
  const connected = statuses.some(item => item.service === 'calendar' && item.connected)
  return [
    ...(connected ? [undefined, ...otherCalendars.ids] : []),
    ...(target && target !== 'pending' && statuses.some(item => item.service === 'calendar-test' && item.connected) ? [target] : []),
  ]
}
/** Google-Termine der nächsten acht Wochen fürs Chat-Verzeichnis: nur Titel und Zeit, ohne Ort. Von LifePilot selbst
 * eingetragene Termine fehlen, weil sie schon als eigene Termine im Verzeichnis stehen. Höchstens sechs Sekunden Wartezeit. */
export async function chatGoogleEvents(): Promise<{ events: DirectoryEvent[], status: GoogleStatus }> {
  const sources = calendarSources()
  if (!sources.length) return { events: [], status: 'nicht verbunden' }
  const sent = new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL
    UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row => String(row.event_id)))
  const first = dateInBerlin()
  const calls = Array.from({ length: 8 }, (_, week) => sources.map(calendar => google.calendarRange(berlinInstant(shiftDay(first, week * 7) + 'T00:00'),
    berlinInstant(shiftDay(first, week * 7 + 7) + 'T00:00'), calendar))).flat()
  const settled = await Promise.race([Promise.allSettled(calls), new Promise<null>(done => setTimeout(() => done(null), 6000).unref())])
  if (!settled) return { events: [], status: 'unvollständig' }
  const found = new Map<string, DirectoryEvent>(), keys = importedKeys(store)
  let partial = false
  for (const item of settled) {
    if (item.status !== 'fulfilled') { partial = true; continue }
    if (item.value.limited) partial = true
    for (const event of item.value.events) if (!sent.has(event.id) && !alreadyImported(keys, 'g', event.id, event.allDay, event.start)) found.set(event.id, { title: event.title, start: event.start, end: event.end, allDay: event.allDay })
  }
  const seen = new Set([...found.values()].map(event => sameEvent(event.title, event.start)))
  for (const event of await macEvents(berlinInstant(first + 'T00:00'), berlinInstant(shiftDay(first, 56) + 'T00:00')))
    if (!alreadyImported(keys, 'm', event.id, event.allDay, event.start) && !seen.has(sameEvent(event.title, event.start))) { seen.add(sameEvent(event.title, event.start)); found.set(event.id, { title: event.title, start: event.allDay ? dateInBerlin(new Date(event.start)) : event.start, end: event.allDay ? dateInBerlin(new Date(event.end)) : event.end, allDay: event.allDay }) }
  return { events: [...found.values()], status: partial ? 'unvollständig' : 'vollständig' }
}
/** Termine mit Uhrzeit für den Tagesplan: eigene Termine und Google-Termine samt Ort (bleibt auf dem Mac). */
export async function planEntries(first: string, days: number): Promise<{ entries: PlanEntry[], incomplete: boolean }> {
  await runCalendarImport()
  const keys = importedKeys(store)
  const from = berlinInstant(first + 'T00:00'), through = berlinInstant(shiftDay(first, days) + 'T00:00')
  const found = new Map<string, PlanEntry>()
  let incomplete = false
  // Wochenweise, weil Google je Abruf höchstens 50 Termine liefert.
  const ranges = Array.from({ length: Math.ceil(days / 7) }, (_, n) => [berlinInstant(shiftDay(first, n * 7) + 'T00:00'), berlinInstant(shiftDay(first, Math.min(days, n * 7 + 7)) + 'T00:00')])
  const calls = ranges.flatMap(([start, end]) => calendarSources().map(calendar => google.calendarRange(start, end, calendar)))
  for (const item of await Promise.allSettled(calls)) {
    if (item.status === 'rejected') { incomplete = true; continue }
    if (item.value.limited) incomplete = true
    for (const event of item.value.events) if (!event.allDay && !alreadyImported(keys, 'g', event.id, false, event.start)) found.set(event.id, { title: event.title, start: event.start, end: event.end, location: event.location })
  }
  // Selbst gewählte Orte mit Wegzeit gehen in den Tagesplan ein.
  const places = eventPlaces(store, planningSettings(store))
  const local = localAppointments(store, from, through).map(entry => { const place = entry.taskId ? places.get(entry.taskId) : undefined
    return place?.minutes ? { ...entry, place: { label: place.label, minutes: place.minutes, transit: transitPoints(planningSettings(store), place) } } : entry })
  const seen = new Set([...local, ...found.values()].map(entry => sameEvent(entry.title, entry.start)))
  for (const event of await macEvents(from, through)) if (!event.allDay && !alreadyImported(keys, 'm', event.id, false, event.start) && !seen.has(sameEvent(event.title, event.start))) { seen.add(sameEvent(event.title, event.start)); found.set(event.id, { title: event.title, start: event.start, end: event.end, location: event.location }) }
  return { entries: [...local, ...found.values()], incomplete }
}
/** Heute, morgen und am Sonntag die Woche: dieselbe Rechnung für Mac, Mitteilung und iPhone. */
export async function dayOverview(now = new Date()) {
  const today = dateInBerlin(now), settings = planningSettings(store), monday = mondayOf(today)
  const { entries, incomplete } = await planEntries(monday, 14)
  const ahead = await planEntries(shiftDay(monday, 14), 1).catch(() => ({ entries: [], incomplete: true }))
  const all = [...entries, ...ahead.entries]
  const tomorrow = shiftDay(today, 1)
  // Bus und Bahn: echte Verbindung von Transitous (gerundete Koordinaten), nicht im Testprofil.
  const plan = (day: string) => { const base = dayPlan(settings, settings.routine, all, day, homeRegion(store)); return acceptance ? base : withTransit(base, settings, settings.routine, fetchTransit, now, all) }
  return {
    today: await plan(today), tomorrow: await plan(tomorrow),
    week: weekReview(store, settings, settings.routine, all, today, now), sunday: new Date(today + 'T12:00:00Z').getUTCDay() === 0,
    places: Object.values(settings.places).some(place => place.label && place.travel > 0) || all.some(entry => entry.place), routine: settings.routine,
    incomplete: incomplete || ahead.incomplete, entries: all,
  }
}
/** Morgen- und Abendbriefing als Mac-Mitteilung, einmal am Tag zur eingestellten Zeit (bis drei Stunden später nachgeholt). */
export const briefingState = () => join(data, 'briefing.json')
export let briefingBusy = false
export async function sendBriefings(now = new Date()) {
  if (acceptance || nightbot || audit || stopping || briefingBusy) return
  const settings = planningSettings(store), routine = settings.routine
  // Mac-Mitteilung nach der Einstellung „Briefing“, iPhone-Mitteilung, sobald sie eingeschaltet und gekoppelt ist.
  if (!routine.notify && !mobile.pushReady()) return
  const today = dateInBerlin(now), clock = clockOf(now.toISOString())
  let sent: Record<string, string> = {}
  try { sent = JSON.parse(readFileSync(briefingState(), 'utf8')) } catch { /* noch nie gesendet */ }
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
  const due = (['morning', 'evening'] as const).find(kind => routine[kind] && sent[kind] !== today && clock >= routine[kind] && minutes(clock) - minutes(routine[kind]) <= 180)
  if (!due) return
  briefingBusy = true
  try {
    writeFileSync(briefingState(), JSON.stringify({ ...sent, [due]: today }), { mode: 0o600 })
    const overview = await dayOverview(now), day = due === 'morning' ? today : shiftDay(today, 1)
    const plan = due === 'morning' ? overview.today : overview.tomorrow
    const events = overview.entries.filter(entry => dateInBerlin(new Date(entry.start)) === day).length
    const deadlines = taskBoard(store, today).filter(item => !item.completed && item.due_date === day).map(item => item.title)
    syncLinkedReminders(store, today)
    const reminders = remindersOn(store, day, today).map(item => item.title + (item.time ? ' (' + item.time + ')' : ''))
    const place = weatherPlace()
    const weather = due === 'morning' && outfitLocation(place) ? await fetchOutfitWeather(place, today).catch(() => null) : null
    const text = briefingMessage(due, { plan, events, deadlines, reminders, weather, week: due === 'evening' && overview.sunday ? overview.week : null }, now)
    if (routine.notify) await notifyMac(text.title, text.subtitle, text.message)
    await mobile.push({ title: text.title, body: [text.subtitle, text.message].filter(Boolean).join(' · ') }, fetch, due === 'morning' ? 'briefing_morning' : 'briefing_evening').catch(() => console.warn('Die iPhone-Mitteilung konnte nicht gesendet werden.'))
  } catch { console.warn('Das Briefing konnte nicht erstellt werden.') }
  finally { briefingBusy = false }
}
/** Holt freigegebene Reiseblöcke nach, die Google beim ersten Mal nicht bestätigt hat. */
export async function retryTripBlocks() {
  if (!googleWritable()) return
  for (const { id: key } of pendingTripBlocks(store)) {
    if (tripCalendarJobs.has(key)) continue
    tripCalendarJobs.add(key)
    try { await syncTripBlock(store, google, key) } catch { return }
    finally { tripCalendarJobs.delete(key) }
  }
}
export const googleWritable = () => !acceptance && google.status().some(item => item.service === 'calendar-test' && item.connected)
export function googleCalendarSources() {
  const target=googleLifePilotCalendar(store)
  const statuses=acceptance?[]:google.status()
  const sources:(string|undefined)[]=[]
  if(statuses.some(item=>item.service==='calendar'&&item.connected))sources.push(undefined)
  if(target&&target!=='pending'&&statuses.some(item=>item.service==='calendar-test'&&item.connected))sources.push(target)
  return sources
}
export async function googleConflicts(windows:CalendarWindow[]):Promise<ExternalConflicts|undefined> {
  if(!windows.length)return
  const sources=googleCalendarSources()
  if(!sources.length)return
  const weeks=[...new Set(windows.map(window=>mondayOf(dateInBerlin(new Date(window.at)))))]
  const lookups=weeks.flatMap(week=>sources.map(source=>({week,source})))
  const synced=new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL AND removed=0
    UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row=>row.event_id))
  const events=new Map<string,ExternalConflicts['windows'][number]>()
  let incomplete=false
  for(let offset=0;offset<lookups.length;offset+=6){
    const checked=await Promise.allSettled(lookups.slice(offset,offset+6).map(({week,source})=>
      google.calendarRange(berlinInstant(week+'T00:00'),berlinInstant(shiftDay(week,8)+'T00:00'),source)))
    for(const result of checked){
      if(result.status==='rejected'){incomplete=true;continue}
      if(result.value.limited)incomplete=true
      for(const event of result.value.events){
        if(synced.has(event.id)||event.allDay)continue
        const at=new Date(event.start).toISOString(),endsAt=new Date(event.end).toISOString()
        events.set(event.id,{id:event.id,title:event.title,at,endsAt})
      }
    }
  }
  return {windows:[...events.values()],incomplete}
}
/** Vorschläge für den Wochenrhythmus aus acht Wochen vor und nach heute: lokaler Kalender und verbundene Google-Kalender. */
export async function planningSuggestions(existing: WeekBlock[]) {
  const today = dateInBerlin(), first = shiftDay(today, -56)
  const from = berlinInstant(first + 'T00:00'), to = berlinInstant(shiftDay(today, 56) + 'T00:00')
  const samples: CalendarSample[] = store.db.prepare(`SELECT t.title, t.category, s.at AS start, s.ends_at AS end FROM schedule AS s JOIN tasks AS t ON t.id=s.task_id
    WHERE s.kind='slot' AND s.state!='dismissed' AND s.ends_at IS NOT NULL AND s.at>=? AND s.at<? ORDER BY s.at LIMIT 2000`).all(from, to) as CalendarSample[]
  const synced = new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL AND removed=0
    UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row => row.event_id))
  const sources = googleCalendarSources()
  let incomplete = false
  for (let offset = 0; offset < 112; offset += 14) {
    const part = await Promise.allSettled(sources.map(source => google.calendarRange(berlinInstant(shiftDay(first, offset) + 'T00:00'),
      berlinInstant(shiftDay(first, offset + 14) + 'T00:00'), source)))
    for (const result of part) {
      if (result.status === 'rejected') { incomplete = true; continue }
      if (result.value.limited) incomplete = true
      for (const event of result.value.events) {
        if (!event.allDay && !synced.has(event.id)) samples.push({ title: event.title, category: null, start: event.start, end: event.end })
      }
    }
  }
  return { suggestions: suggestBlocks(samples, existing, today), google: sources.length > 0, incomplete }
}
