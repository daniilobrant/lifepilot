// Bus- und Bahnverbindung über Transitous (api.transitous.org, offenes Gemeinschaftsprojekt, ohne Konto).
// Es gehen nur auf etwa 200 m gerundete Koordinaten von Start und Ziel und die gewünschte Ankunftszeit hinaus.
import type { Transit, TransitLeg } from '../runtime/day-plan-shared.ts'

type Point = { lat: number, lon: number }
type From = Point | { id: string }
const endpoint = 'https://api.transitous.org/api/v1/plan'
/** Auf 0,002 Grad gerundet: rund 220 m in Nord-Süd- und 150 m in Ost-West-Richtung. */
export const roughly = (value: number) => Math.round(value * 500) / 500
const cache = new Map<string, { at: number, value: Transit | null }>()
let pending = 0

const label = (value: unknown) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/gu, ' ').trim().slice(0, 80) : ''
const instant = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : ''
const modes: Record<string, TransitLeg['mode']> = { WALK: 'walk', BUS: 'bus', COACH: 'bus', TRAM: 'tram', SUBWAY: 'subway', METRO: 'train', RAIL: 'train',
  REGIONAL_RAIL: 'train', REGIONAL_FAST_RAIL: 'train', LONG_DISTANCE: 'train', HIGHSPEED_RAIL: 'train', NIGHT_RAIL: 'train', SUBURBAN: 'train', FERRY: 'ferry' }

/** Liest die Antwort streng: nur bekannte Felder, kurze Namen, gültige Zeiten. Nimmt die späteste Verbindung, die rechtzeitig ankommt. */
export function parseTransit(raw: unknown, arrive: string): Transit | null {
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { itineraries?: unknown }).itineraries) ? (raw as { itineraries: unknown[] }).itineraries.slice(0, 60) : []
  const options = list.flatMap(item => {
    const entry = item as { startTime?: unknown, endTime?: unknown, legs?: unknown }
    const leave = instant(entry.startTime), end = instant(entry.endTime)
    if (!leave || !end || !Array.isArray(entry.legs) || !entry.legs.length || entry.legs.length > 12) return []
    const legs = entry.legs.flatMap(raw => {
      const leg = raw as Record<string, unknown>, from = leg.from as Record<string, unknown> | undefined, to = leg.to as Record<string, unknown> | undefined
      const start = instant(leg.startTime), stop = instant(leg.endTime), mode = modes[String(leg.mode)] ?? 'other'
      if (!start || !stop) return []
      const name = (value: unknown) => { const text = label(value); return text === 'START' || text === 'END' ? '' : text }
      return [{ mode, line: label(leg.routeShortName).slice(0, 20), from: name(from?.name), to: name(to?.name), start, end: stop }]
    })
    return legs.length ? [{ leave, arrive: end, legs }] : []
  })
  const fitting = options.filter(option => option.arrive <= arrive).sort((a, b) => b.leave.localeCompare(a.leave))
  return fitting[0] ?? null
}

/** Fragt eine Verbindung ab. Ergebnisse bleiben sechs Stunden (kurz vor der Abfahrt 15 Minuten), Fehler zehn Minuten im Speicher, damit kaum Abrufe entstehen. */
export async function fetchTransit(from: From, to: Point, arrive: string): Promise<Transit | null> {
  // Mit fester Einstiegshaltestelle geht statt des Zuhauses nur deren öffentliche Kennung hinaus.
  const start = 'id' in from ? from.id : [roughly(from.lat), roughly(from.lon)].join(','), b = [roughly(to.lat), roughly(to.lon)]
  if ('id' in from ? !/^[A-Za-z0-9_:.\-]{1,100}$/u.test(from.id) : !start.split(',').map(Number).every(Number.isFinite)) return null
  if (!b.every(Number.isFinite) || start === b.join()) return null
  const key = start + '|' + b.join() + '|' + arrive
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < (hit.value ? Date.parse(arrive) - Date.now() < 3 * 3_600_000 ? 15 * 60_000 : 6 * 3_600_000 : 600_000)) return hit.value
  if (pending >= 3) return null
  pending++
  try {
    const url = endpoint + '?' + new URLSearchParams({ fromPlace: start, toPlace: b.join(','), time: arrive, arriveBy: 'true', numItineraries: '6', searchWindow: '5400' })
    const response = await fetch(url, { signal: AbortSignal.timeout(8000), redirect: 'error', headers: { Accept: 'application/json', 'User-Agent': 'LifePilot (lokale App)' } })
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw Error()
    const text = await response.text()
    if (text.length > 1_500_000) throw Error()
    const value = parseTransit(JSON.parse(text), arrive)
    remember(key, value)
    return value
  } catch {
    remember(key, null)
    return null
  } finally { pending-- }
}

function remember(key: string, value: Transit | null) {
  if (cache.size >= 60) cache.delete(cache.keys().next().value!)
  cache.set(key, { at: Date.now(), value })
}

export type StopHit = { label: string, detail: string, id: string, lat: number, lon: number }
/** Haltestellensuche: geht nur der eingetippte Suchtext hinaus. Nur echte Haltestellen, höchstens acht. */
export async function searchStops(query: unknown): Promise<StopHit[]> {
  if (typeof query !== 'string' || query.trim().length < 3 || query.length > 80 || /[\u0000-\u001f]/u.test(query)) return []
  const response = await fetch('https://api.transitous.org/api/v1/geocode?' + new URLSearchParams({ text: query.trim() }),
    { signal: AbortSignal.timeout(8000), redirect: 'error', headers: { Accept: 'application/json', 'User-Agent': 'LifePilot (lokale App)' } })
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) return []
  const text = await response.text()
  if (text.length > 500_000) return []
  const list: unknown = JSON.parse(text)
  return (Array.isArray(list) ? list.slice(0, 30) : []).flatMap(raw => {
    const hit = raw as Record<string, unknown>, id = typeof hit.id === 'string' ? hit.id : ''
    if (hit.type !== 'STOP' || !/^[A-Za-z0-9_:.\-]{1,100}$/u.test(id) || typeof hit.lat !== 'number' || typeof hit.lon !== 'number') return []
    const areas = Array.isArray(hit.areas) ? hit.areas.map(area => label((area as { name?: unknown }).name)).filter(Boolean) : []
    return [{ label: label(hit.name), detail: areas.slice(1, 3).reverse().join(', '), id, lat: hit.lat, lon: hit.lon }]
  }).filter(hit => hit.label).slice(0, 8)
}
