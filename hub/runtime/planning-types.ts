export const blockCategories = ['university', 'work', 'leisure'] as const
export type BlockCategory = typeof blockCategories[number]
export const blockCategoryNames: Record<BlockCategory, string> = { university: 'Uni', work: 'Arbeit', leisure: 'Freizeit' }
export const placeNames: Record<BlockCategory, string> = { university: 'Hochschule', work: 'Arbeit', leisure: 'Sport und Freizeit' }
export const travelModes = { car: 'Auto', transit: 'Bus und Bahn', bike: 'Fahrrad', foot: 'Zu Fuß' } as const
export type TravelMode = keyof typeof travelModes

export type WeekBlock = { title: string, days: number[], start: string, end: string, category: BlockCategory, travel: boolean }
export type Spot = { label: string, lat: number | null, lon: number | null }
/** Feste Einstiegshaltestelle für Bus und Bahn: Verbindungen starten immer dort, der Fußweg dorthin ist geschätzt oder eingestellt. */
export type Stop = { label: string, id: string, lat: number, lon: number, walk: number }
export type Destination = Spot & { mode: TravelMode, travel: number, stop?: Stop }
/** Morgens: Minuten vom Aufstehen bis zum Losgehen; Uhrzeiten der Briefings, leer heißt aus. */
export type Routine = { ready: number, morning: string, evening: string, notify: boolean }
export const defaultRoutine = (): Routine => ({ ready: 45, morning: '07:30', evening: '20:00', notify: true })
export type PlanningValues = { blocks: WeekBlock[], home: Spot, places: Record<BlockCategory, Destination>, routine: Routine }
export type PlanningSettings = PlanningValues & { revision: number }
export type PlaceHit = { label: string, detail: string, lat: number, lon: number }
export type BlockSuggestion = WeekBlock & { reason: string }

export const kilometres = (a: { lat: number, lon: number }, b: { lat: number, lon: number }) => {
  const rad = Math.PI / 180
  const part = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(part)))
}

/** Grobe Schätzung allein aus der Luftlinie, ohne Routendienst: Umwegfaktor, übliches Tempo und etwas Zeit für Parken oder Umsteigen. */
export function estimateTravel(home: Spot, target: Spot, mode: TravelMode): { minutes: number, km: number } | null {
  if (home.lat === null || home.lon === null || target.lat === null || target.lon === null) return null
  const km = kilometres({ lat: home.lat, lon: home.lon }, { lat: target.lat, lon: target.lon }) * 1.3
  const [speed, extra] = mode === 'car' ? [km <= 8 ? 28 : km <= 30 ? 45 : 70, 5] : mode === 'transit' ? [km <= 8 ? 16 : km <= 30 ? 28 : 55, 10]
    : mode === 'bike' ? [15, 2] : [4.8, 0]
  return { minutes: Math.min(180, Math.max(5, Math.ceil((km / speed * 60 + extra) / 5) * 5)), km: Math.round(km * 10) / 10 }
}
