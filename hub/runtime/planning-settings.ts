import { holidayName, restsOnHolidays } from './holiday-rule.ts'
import type { TripState } from './trip-types.ts'
import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { shiftDay } from './values.ts'
import type { BusySpan } from './availability.ts'
import { blockCategories, defaultRoutine, travelModes, type Destination, type PlanningSettings, type PlanningValues, type Routine, type Spot, type Stop, type WeekBlock } from './planning-types.ts'

/*
 * Wochenrhythmus, Orte, Fahrzeiten und die Morgenroutine. Alles liegt in der lokalen Datenbank und geht nie an ein Modell.
 * Es wirkt auf die Suche nach freier Zeit.
 */
const nowhere = (): Destination => ({ label: '', lat: null, lon: null, mode: 'car', travel: 0 })
const empty = (): PlanningValues => ({ blocks: [], home: { label: '', lat: null, lon: null },
  places: { university: nowhere(), work: nowhere(), leisure: nowhere() }, routine: defaultRoutine() })
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/u
const bad = (message = 'Prüfe deine Angaben zur Planung.') => new Problem(400, message)
const record = (value: unknown, keys: string[]) => {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !keys.includes(key))) throw bad()
  return value as Record<string, unknown>
}
const text = (value: unknown, limit: number) => {
  if (typeof value !== 'string' || value.length > limit || /[\u0000-\u001f\u007f]/u.test(value)) throw bad('Ein Eintrag ist ungültig oder zu lang.')
  return value.trim()
}
const coordinate = (value: unknown, max: number) => {
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > max) throw bad('Ein Ort hat ungültige Koordinaten.')
  return Math.round(value * 10_000) / 10_000
}
const spot = (raw: Record<string, unknown>): Spot => {
  const lat = coordinate(raw.lat, 90), lon = coordinate(raw.lon, 180)
  if ((lat === null) !== (lon === null)) throw bad('Ein Ort hat ungültige Koordinaten.')
  return { label: text(raw.label, 160), lat, lon }
}

function block(value: unknown): WeekBlock {
  const raw = record(value, ['title', 'days', 'start', 'end', 'category', 'travel'])
  const title = text(raw.title, 60), start = text(raw.start, 5), end = text(raw.end, 5)
  const days = Array.isArray(raw.days) ? [...new Set(raw.days)].sort() : []
  if (!title) throw bad('Gib jeder festen Zeit einen Namen.')
  if (!days.length || days.some(day => !Number.isInteger(day) || Number(day) < 1 || Number(day) > 7)) throw bad('Wähle für „' + title + '“ mindestens einen Wochentag.')
  if (!clock.test(start) || !clock.test(end) || start >= end) throw bad('Bei „' + title + '“ muss das Ende nach dem Beginn liegen.')
  const category = blockCategories.find(item => item === raw.category)
  if (!category || typeof raw.travel !== 'boolean') throw bad()
  return { title, days: days as number[], start, end, category, travel: raw.travel }
}

function stop(value: unknown): Stop {
  const raw = record(value, ['label', 'id', 'lat', 'lon', 'walk'])
  const label = text(raw.label, 80), id = text(raw.id, 100), lat = coordinate(raw.lat, 90), lon = coordinate(raw.lon, 180)
  if (!label || !/^[A-Za-z0-9_:.\-]{1,100}$/u.test(id) || lat === null || lon === null) throw bad('Die Haltestelle ist ungültig.')
  if (!Number.isInteger(raw.walk) || Number(raw.walk) < 0 || Number(raw.walk) > 60) throw bad('Wähle für den Fußweg zur Haltestelle 0 bis 60 Minuten.')
  return { label, id, lat, lon, walk: Number(raw.walk) }
}

function routine(value: unknown): Routine {
  if (value === undefined) return defaultRoutine()
  const raw = record(value, ['ready', 'morning', 'evening', 'notify'])
  if (!Number.isInteger(raw.ready) || Number(raw.ready) < 0 || Number(raw.ready) > 240) throw bad('Wähle für die Morgenroutine 0 bis 240 Minuten.')
  const time = (entry: unknown) => { const value = text(entry, 5); if (value && !clock.test(value)) throw bad('Wähle eine gültige Uhrzeit für das Briefing.'); return value }
  if (typeof raw.notify !== 'boolean') throw bad()
  return { ready: Number(raw.ready), morning: time(raw.morning), evening: time(raw.evening), notify: raw.notify }
}

function clean(value: unknown): PlanningValues {
  const raw = record(value, ['blocks', 'home', 'places', 'routine'])
  if (!Array.isArray(raw.blocks) || raw.blocks.length > 40) throw bad('Es sind höchstens 40 feste Zeiten möglich.')
  const source = record(raw.places, [...blockCategories])
  const places = Object.fromEntries(blockCategories.map(category => {
    const place = record(source[category], ['label', 'lat', 'lon', 'mode', 'travel', 'stop'])
    if (typeof place.mode !== 'string' || !Object.hasOwn(travelModes, place.mode)) throw bad()
    if (!Number.isInteger(place.travel) || Number(place.travel) < 0 || Number(place.travel) > 180) throw bad('Wähle für die Fahrzeit 0 bis 180 Minuten.')
    return [category, { ...spot(place), mode: place.mode as Destination['mode'], travel: Number(place.travel), ...(place.stop !== undefined && place.stop !== null && { stop: stop(place.stop) }) }]
  })) as PlanningValues['places']
  return { blocks: raw.blocks.map(block), home: spot(record(raw.home, ['label', 'lat', 'lon'])), places, routine: routine(raw.routine) }
}

/** Bereits eingetragene (auch ungespeicherte) Zeiten, damit sie nicht erneut vorgeschlagen werden. */
export const knownBlocks = (value: unknown): WeekBlock[] => {
  if (!Array.isArray(value) || value.length > 40) throw bad()
  return value.map(block)
}

export function planningSettings(store: Store): PlanningSettings {
  const row = store.db.prepare('SELECT details, revision FROM planning_settings WHERE id=1').get()
  if (!row) return { ...empty(), revision: 0 }
  try { return { ...clean(JSON.parse(String(row.details))), revision: Number(row.revision) } }
  catch { return { ...empty(), revision: Number(row.revision) } }
}

export function savePlanningSettings(store: Store, value: unknown, revision: unknown): PlanningSettings {
  if (!Number.isSafeInteger(revision)) throw bad()
  const details = clean(value)
  return store.transaction(() => {
    if (planningSettings(store).revision !== revision) throw new Problem(409, 'Deine Planung wurde inzwischen geändert. Lade neu.')
    store.db.prepare('INSERT INTO planning_settings (id,details) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET details=excluded.details, revision=planning_settings.revision+1')
      .run(JSON.stringify(details))
    return planningSettings(store)
  })
}

/** Belegte Zeiten aus dem Wochenrhythmus für die angefragten Tage, auf Wunsch mit Hin- und Rückweg. */
export function routineBusy(settings: PlanningValues, date: string, days: number, region: TripState | null = null): BusySpan[] {
  const busy: BusySpan[] = []
  for (let offset = 0; offset < days; offset++) {
    const day = shiftDay(date, offset)
    const weekday = (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7 + 1, holiday = holidayName(day, region)
    for (const item of settings.blocks) {
      if (!item.days.includes(weekday) || holiday && restsOnHolidays(item.category)) continue
      const travel = item.travel ? settings.places[item.category].travel * 60_000 : 0
      try {
        busy.push({ at: new Date(Date.parse(berlinInstant(day + 'T' + item.start)) - travel).toISOString(),
          endsAt: new Date(Date.parse(berlinInstant(day + 'T' + item.end)) + travel).toISOString() })
      } catch { /* Uhrzeit fällt in die Zeitumstellung: an diesem Tag nicht sperren */ }
    }
  }
  return busy
}
