/*
 * Ort und Weg je Termin. Der Ort kommt aus dem Kalender (falls dort eingetragen) oder wird selbst gesucht:
 * Name, Adresse oder Google-Maps-Link (Suche über denselben Weg wie in der Planung, nur nach Klick).
 * Startpunkt: Zuhause, Arbeit, Uni, Sport oder ein anderer gesuchter Ort. Daraus eine grobe Wegzeit (Luftlinie,
 * ohne Routendienst). Alles bleibt auf dem Mac; am iPhone stehen nur Ortsname, Startpunkt und Minuten.
 */
import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { estimateTravel, placeNames, travelModes, type PlanningValues, type TravelMode } from './planning-types.ts'
import { importedLocation } from './calendar-import.ts'

export const placeOrigins = { home: 'Zuhause', work: 'Arbeit', university: 'Hochschule', leisure: 'Sport und Freizeit', other: 'Anderer Ort' } as const
export type PlaceOrigin = keyof typeof placeOrigins
type Spot = { label: string, lat: number | null, lon: number | null }
export type EventPlace = { taskId: string, label: string, lat: number | null, lon: number | null, origin: PlaceOrigin, originPlace: Spot | null, mode: TravelMode,
  /** Aus dem Kalender übernommener Ortstext, falls noch nichts gewählt ist. */ calendar?: string,
  minutes: number | null, km: number | null, from: string, mapsUrl: string | null }

type Row = { task_id: string, label: string, lat: number | null, lon: number | null, origin: PlaceOrigin, origin_label: string | null, origin_lat: number | null, origin_lon: number | null, mode: TravelMode }
const line = (value: unknown, limit: number) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/gu, ' ').trim().slice(0, limit) : ''
const coordinate = (value: unknown, limit: number) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit ? value : null

function startOf(planning: PlanningValues, origin: PlaceOrigin, other: Spot | null): Spot | null {
  if (origin === 'other') return other
  if (origin === 'home') return planning.home.label ? planning.home : null
  const place = planning.places[origin]
  return place.label ? place : null
}

function view(planning: PlanningValues, taskId: string, row: Row | undefined, calendar?: string): EventPlace {
  const origin = row?.origin ?? 'home', mode = row?.mode ?? 'transit'
  const other = row?.origin_label ? { label: row.origin_label, lat: row.origin_lat, lon: row.origin_lon } : null
  const start = startOf(planning, origin, other)
  const target = row ? { label: row.label, lat: row.lat, lon: row.lon } : null
  const travel = start && target ? estimateTravel(start, target, mode) : null
  const point = (spot: Spot) => spot.lat !== null && spot.lon !== null ? `${spot.lat},${spot.lon}` : spot.label
  const google = { car: 'driving', transit: 'transit', bike: 'bicycling', foot: 'walking' }[mode]
  return { taskId, label: target?.label ?? '', lat: target?.lat ?? null, lon: target?.lon ?? null, origin, originPlace: other, mode,
    ...(calendar && !row && { calendar }), minutes: travel?.minutes ?? null, km: travel?.km ?? null,
    from: origin === 'other' ? other?.label ?? 'Anderer Ort' : origin === 'home' ? 'Zuhause' : placeNames[origin],
    mapsUrl: target ? 'https://www.google.com/maps/dir/?api=1&' + new URLSearchParams({ ...(start && { origin: point(start) }), destination: point(target), travelmode: google }).toString() : null }
}

export function eventPlace(store: Store, planning: PlanningValues, taskId: string): EventPlace {
  const row = store.db.prepare('SELECT * FROM event_places WHERE task_id=?').get(taskId) as Row | undefined
  return view(planning, taskId, row, importedLocation(store, taskId) ?? undefined)
}
/** Start und Ziel eines Weges mit Bus und Bahn (nur im Hub, für die Verbindungsabfrage). */
export function transitPoints(planning: PlanningValues, place: EventPlace) {
  const start = place.mode === 'transit' ? startOf(planning, place.origin, place.originPlace) : null
  return start && start.lat !== null && start.lon !== null && place.lat !== null && place.lon !== null ? { from: { lat: start.lat, lon: start.lon }, to: { lat: place.lat, lon: place.lon } } : undefined
}
/** Schon benutzte Orte: Der Chat findet sie wieder, ohne im Netz zu suchen. */
export const knownPlaces = (store: Store) => (store.db.prepare('SELECT DISTINCT label,lat,lon FROM event_places WHERE lat IS NOT NULL AND lon IS NOT NULL ORDER BY updated_at DESC LIMIT 200').all() as { label: string, lat: number, lon: number }[])
  .map(row => ({ ...row, detail: '' }))
/** Alle gespeicherten Orte (für Tagesplan und iPhone). */
export function eventPlaces(store: Store, planning: PlanningValues) {
  return new Map((store.db.prepare('SELECT * FROM event_places').all() as Row[]).map(row => [row.task_id, view(planning, row.task_id, row)]))
}

/** Ort speichern oder (mit `place: null`) entfernen. Startpunkt und Verkehrsmittel gelten je Termin. */
export function saveEventPlace(store: Store, planning: PlanningValues, taskId: string, input: { place?: unknown, origin?: unknown, originPlace?: unknown, mode?: unknown }) {
  const task = store.workspace.get(taskId)
  if (task.kind !== 'appointment') throw new Problem(400, 'Orte gibt es nur für Termine.')
  if (input.place === null) { store.db.prepare('DELETE FROM event_places WHERE task_id=?').run(taskId); return eventPlace(store, planning, taskId) }
  const current = store.db.prepare('SELECT * FROM event_places WHERE task_id=?').get(taskId) as Row | undefined
  const given = input.place as Record<string, unknown> | undefined
  const label = given ? line(given.label, 160) : current?.label ?? ''
  if (!label) throw new Problem(400, 'Wähle zuerst einen Ort.')
  const lat = given ? coordinate(given.lat, 90) : current?.lat ?? null, lon = given ? coordinate(given.lon, 180) : current?.lon ?? null
  const origin = input.origin === undefined ? current?.origin ?? 'home' : input.origin
  if (typeof origin !== 'string' || !Object.hasOwn(placeOrigins, origin)) throw new Problem(400, 'Wähle einen Startpunkt.')
  const mode = input.mode === undefined ? current?.mode ?? 'transit' : input.mode
  if (typeof mode !== 'string' || !Object.hasOwn(travelModes, mode)) throw new Problem(400, 'Wähle ein Verkehrsmittel.')
  const other = input.originPlace as Record<string, unknown> | undefined
  const otherLabel = origin !== 'other' ? null : other ? line(other.label, 160) : current?.origin_label ?? null
  if (origin === 'other' && !otherLabel) throw new Problem(400, 'Suche den Ort, von dem du losgehst.')
  store.db.prepare(`INSERT INTO event_places (task_id,label,lat,lon,origin,origin_label,origin_lat,origin_lon,mode,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(task_id) DO UPDATE SET label=excluded.label,lat=excluded.lat,lon=excluded.lon,origin=excluded.origin,origin_label=excluded.origin_label,
    origin_lat=excluded.origin_lat,origin_lon=excluded.origin_lon,mode=excluded.mode,updated_at=excluded.updated_at`)
    .run(taskId, label, lat, lon, origin, otherLabel, origin === 'other' ? (other ? coordinate(other.lat, 90) : current?.origin_lat ?? null) : null,
      origin === 'other' ? (other ? coordinate(other.lon, 180) : current?.origin_lon ?? null) : null, mode, new Date().toISOString())
  return eventPlace(store, planning, taskId)
}
