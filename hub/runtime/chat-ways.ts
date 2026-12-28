/*
 * Ort und Weg im Pilot-Chat: „Freitag um 20 Uhr Kino Dune im Filmhaus Freiburg“.
 * Das Modell nennt nur Ortstext und, falls gesagt, das Verkehrsmittel. Ort suchen, nachfragen und Verbindung holen macht der Hub.
 * Antworten auf die beiden Rückfragen („Welchen Ort meinst du?“, „Wie kommst du hin?“) verarbeitet er ohne Modell.
 * Hinaus gehen nur der genannte Ortstext (Photon) und gerundete Koordinaten samt Ankunftszeit (Transitous).
 */
import { berlinInstant, type Result } from '../../agents/lifepilot/tools/validate.ts'
import type { Transit } from './day-plan-shared.ts'
import { estimateTravel, kilometres, type PlaceHit, type PlanningValues, type TravelMode } from './planning-types.ts'
import type { WayView } from './way-types.ts'
import type { TaskContext } from './workspace.ts'

export type Way = WayView & { lat: number | null, lon: number | null }
type Item = { of: 'task' | 'action', index: number, query: string, mode: TravelMode | null, hit?: { label: string, detail: string, lat: number | null, lon: number | null }, note?: string, skip?: boolean }
type Draft = { result: Result, items: Item[], ask: 'place' | 'mode', item: number, hits: PlaceHit[] }
/** Zu einer Antwort gespeichert: fertige Wege oder der Entwurf, der auf eine Rückfrage wartet. */
export type WayState = { ways: Way[], draft?: Draft, /** Betroffene vorhandene Termine; bleibt lokal. */ context?: TaskContext[] }
export type WayTools = {
  planning: PlanningValues, context: TaskContext[], now?: Date,
  /** Schon einmal benutzte Orte; sie brauchen keine Suche im Netz. */ known: PlaceHit[],
  search: ((text: string) => Promise<PlaceHit[]>) | null,
  transit: ((from: { lat: number, lon: number }, to: { lat: number, lon: number }, arrive: string) => Promise<Transit | null>) | null,
}

const buffer = 5
export const modeChoices: Record<TravelMode, string> = { transit: 'Bus und Bahn', car: 'Auto', foot: 'Zu Fuß', bike: 'Fahrrad' }
const withoutPlace = 'Ohne Ort eintragen'
const generic = new Set(['kino', 'restaurant', 'cafe', 'café', 'bar', 'ins', 'im', 'in', 'der', 'die', 'das', 'dem', 'den', 'zum', 'zur', 'am', 'an', 'bei', 'beim', 'nach', 'auf', 'und', 'von', 'the'])
const fold = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/gu, 'ss').toLocaleLowerCase('de-DE')
const words = (value: string) => { const all = fold(value).split(/[^\p{L}\p{N}]+/u).filter(Boolean), kept = all.filter(word => !generic.has(word)); return kept.length ? kept : all }
const near = (a: PlaceHit, b: PlaceHit) => kilometres(a, b) < 1

/** Treffer, in denen alle genannten Wörter stehen; die knappsten Namen zuerst, mehrere Einträge desselben Orts nur einmal. */
export function matchingPlaces(query: string, hits: PlaceHit[]): PlaceHit[] {
  const wanted = words(query)
  const rated = hits.map(hit => {
    const found = words(hit.label + ' ' + hit.detail), name = words(hit.label.split(',')[0]!)
    return { hit, missing: wanted.filter(word => !found.some(other => other === word || word.length > 4 && (other.startsWith(word) || word.startsWith(other) && other.length > 4))).length,
      extra: name.filter(word => !wanted.includes(word)).length }
  })
  const full = rated.filter(entry => !entry.missing)
  const least = Math.min(...full.map(entry => entry.extra))
  const kept: PlaceHit[] = []
  for (const { hit } of full.filter(entry => entry.extra === least)) if (!kept.some(other => near(other, hit))) kept.push(hit)
  return kept
}

/** Kurze Antwort auf „Wie kommst du hin?“. Längere Sätze gehen wie gewohnt an das Modell. */
export function modeFromAnswer(text: string): TravelMode | null {
  const value = fold(text)
  if (value.length > 60 || /\d|\?/u.test(value)) return null
  const has = (pattern: string) => new RegExp(`(?<!\\p{L})(?:${pattern})(?!\\p{L})`, 'u').test(value) // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  const found = ([['transit', 'bus|bahn|zug|tram|offis?|[us][ -]?bahn|strassenbahn|offentliche\\p{L}*'], ['car', 'auto|pkw|wagen'], ['foot', 'zu fuss|fuss|laufen?|laufe|gehen'], ['bike', 'rad|fahrrad|bike|e-bike']] as [TravelMode, string][])
    .filter(([, pattern]) => has(pattern)).map(([mode]) => mode)
  return found.length === 1 && !has('nicht|kein|ohne') ? found[0]! : null
}

export function ownPlace(query: string, planning: PlanningValues) {
  const value = words(query).join(' ')
  if (/^(?:zu ?hause|daheim|home)$/u.test(value)) return 'home' as const
  const key = /^(?:meiner? )?(?:arbeit|buro|firma)$/u.test(value) ? 'work' : /^(?:meiner? )?(?:uni|hochschule|universitat)$/u.test(value) ? 'university' : null
  return key && planning.places[key].label ? planning.places[key] : null
}
const label = (hit: PlaceHit) => hit.label.slice(0, 60)
const bare = (result: Result): Result => ({ ...result, skill: 'appointment', skillData: null, tasks: [], actions: [], advice: [], questions: [], parts: [] })

function beginOf(item: Item, result: Result, context: TaskContext[], now: Date): string | null {
  let at: string | undefined
  try {
    if (item.of === 'task') { const block = result.tasks[item.index]?.blocks?.[0]; at = block && berlinInstant(block.start) }
    else {
      const slots = context.find(task => task.id === result.actions?.[item.index]?.target)?.schedule.filter(slot => slot.kind === 'slot') ?? []
      const moved = result.actions?.find(action => action.kind === 'reschedule' && slots.some(slot => slot.id === action.target))
      at = moved ? berlinInstant(moved.value) : slots.map(slot => slot.at).sort().find(start => Date.parse(start) > now.valueOf())
    }
  } catch { return null }
  return at && Date.parse(at) > now.valueOf() ? at : null
}

async function wayOf(item: Item, result: Result, tools: WayTools, now: Date): Promise<Way> {
  const hit = item.hit!, mode = item.mode!, home = tools.planning.home, start = beginOf(item, result, tools.context, now)
  const base = { of: item.of, index: item.index, label: hit.label, detail: hit.detail, lat: hit.lat, lon: hit.lon, mode, start }
  if (item.note) return { ...base, minutes: null, leave: null, note: item.note }
  const guess = estimateTravel(home, hit, mode)
  if (!guess) return { ...base, minutes: null, leave: null, note: 'Für die Abfahrtszeit fehlt deine Adresse unter Einstellungen → Planung.' }
  const minus = (iso: string, minutes: number) => new Date(Date.parse(iso) - minutes * 60_000).toISOString()
  const route = mode === 'transit' && start && tools.transit ? await tools.transit({ lat: home.lat!, lon: home.lon! }, { lat: hit.lat!, lon: hit.lon! }, minus(start, buffer)).catch(() => null) : null
  if (route) return { ...base, minutes: Math.max(1, Math.round((Date.parse(route.arrive) - Date.parse(route.leave)) / 60_000)), leave: route.leave, route }
  return { ...base, minutes: guess.minutes, leave: start ? minus(start, guess.minutes + buffer) : null, ...(mode === 'transit' && start && { note: 'Geschätzt. Die genaue Verbindung zeigt LifePilot, sobald der Fahrplan sie kennt.' }) }
}

async function settle(result: Result, items: Item[], tools: WayTools): Promise<{ result: Result, state: WayState }> {
  const now = tools.now ?? new Date()
  const targets = new Set(result.actions?.map(action => action.target)), slots = (task: TaskContext) => task.schedule.some(slot => targets.has(slot.id))
  const context = tools.context.filter(task => targets.has(task.id) || slots(task))
  const ask = (kind: Draft['ask'], item: number, question: string, choices: string[], hits: PlaceHit[] = []) => {
    const about = result.tasks[0]
    return { result: { ...bare(result), summary: about ? [about.title, about.blocks?.[0]?.start.replace(/^(\d+)-(\d+)-(\d+)T/u, '$3.$2.$1 um ')].filter(Boolean).join(' · ') : null, questions: [question], choices },
      state: { ways: [], draft: { result, items, ask: kind, item, hits }, ...(context.length && { context }) } }
  }
  for (const [n, item] of items.entries()) {
    if (item.skip || item.hit) continue
    const own = ownPlace(item.query, tools.planning)
    if (own === 'home') { item.skip = true; continue }
    if (own) { item.hit = { label: own.label, detail: '', lat: own.lat, lon: own.lon }; item.mode ??= own.mode; continue }
    const link = /^https?:\/\//iu.test(item.query)
    let hits = link ? [] : matchingPlaces(item.query, tools.known)
    if (hits.length !== 1) {
      try {
        if (!tools.search) throw Error()
        const found = await tools.search(item.query)
        hits = link ? found.slice(0, 1) : matchingPlaces(item.query, found)
        // Ungenaue Treffer nur aus deiner Umgebung anbieten, nicht dieselbe Straße in einem anderen Land.
        const { home } = tools.planning, close = home.lat === null || home.lon === null ? found : found.filter(hit => kilometres({ lat: home.lat!, lon: home.lon! }, hit) <= 60)
        if (!hits.length && close.length) return ask('place', n, `„${item.query.slice(0, 80)}“ finde ich nicht genau. Welchen Ort meinst du?`, [...new Set(close.map(label))].slice(0, 3).concat(withoutPlace), close)
      } catch { item.hit = { label: item.query.slice(0, 160), detail: '', lat: null, lon: null }; item.mode ??= 'transit'; item.note = 'Die Ortssuche ist gerade nicht erreichbar. Der Ort ist nur als Text gemerkt.'; continue }
    }
    if (!hits.length) return ask('place', n, `„${item.query.slice(0, 80)}“ finde ich nicht. Schreib mir Straße und Ort oder schick einen Google-Maps-Link.`, [withoutPlace])
    if (hits.length > 1) {
      const { home } = tools.planning
      if (home.lat !== null && home.lon !== null) { const from = { lat: home.lat, lon: home.lon }; hits.sort((a, b) => kilometres(from, a) - kilometres(from, b)) }
      return ask('place', n, `Das gibt es mehrmals. Welchen Ort meinst du?`, [...new Set(hits.map(label))].slice(0, 4), hits)
    }
    item.hit = hits[0]!
  }
  for (const [n, item] of items.entries()) if (!item.skip && !item.mode)
    return ask('mode', n, `Wie kommst du hin? ${item.hit!.label}`, Object.values(modeChoices))
  if (!result.tasks.length && items.every(item => item.skip) && result.actions?.every(action => action.kind === 'place'))
    return { result: { ...bare(result), skill: null, summary: 'Dann bleibt der Termin ohne Ort.' }, state: { ways: [] } }
  const ways: Way[] = []
  for (const item of items) if (!item.skip) ways.push(await wayOf(item, result, tools, now))
  return { result, state: { ways, ...(context.length && { context }) } }
}

/** Nach dem Modell: Orte suchen, fehlende Angaben erfragen, Verbindung holen. Ohne Ortsangabe bleibt alles, wie es ist. */
export async function planWays(result: Result, tools: WayTools): Promise<{ result: Result, state?: WayState }> {
  if (result.questions.length || result.parts?.length) return { result }
  const items: Item[] = [
    ...result.tasks.flatMap((task, index) => task.kind === 'appointment' && task.place ? [{ of: 'task' as const, index, query: task.place, mode: task.travel ?? null }] : []),
    ...(result.actions ?? []).flatMap((action, index) => action.kind === 'place' ? [{ of: 'action' as const, index, query: action.value, mode: action.travel ?? null }] : []),
  ]
  if (!items.length) return { result }
  if (items.some(item => item.of === 'action' && tools.context.find(task => task.id === result.actions![item.index]!.target)?.kind !== 'appointment'))
    return { result: { ...bare(result), questions: ['Einen Ort kann ich nur bei Terminen eintragen. Welchen Termin meinst du?'] } }
  return settle(result, items, tools)
}

/** Antwort auf eine offene Rückfrage. undefined: keine passende Antwort, dann liest das Modell die Nachricht. */
export async function answerWay(state: WayState | undefined, text: string, given: WayTools): Promise<{ result: Result, state: WayState } | undefined> {
  if (!state?.draft) return
  const tools = { ...given, context: state.context ?? [] }
  const draft = structuredClone(state.draft), item = draft.items[draft.item]!, answer = text.trim().replace(/[.!]+$/u, '')
  if (draft.ask === 'mode') {
    const mode = modeFromAnswer(answer)
    if (!mode) return
    for (const other of draft.items) other.mode ??= mode
    return settle(draft.result, draft.items, tools)
  }
  if (answer === withoutPlace || /^(?:ohne ort|egal|kein ort)$/iu.test(answer)) item.skip = true
  else {
    const chosen = draft.hits.find(hit => label(hit) === answer), fitting = chosen ? [chosen] : draft.hits.length ? matchingPlaces(answer, draft.hits) : []
    if (fitting.length === 1) item.hit = fitting[0]!
    // Kurze neue Ortsangabe oder Link: noch einmal suchen. Ganze Sätze und Fragen liest das Modell.
    else if (/^https:\/\/\S+$/iu.test(answer) || answer.length <= 100 && answer.split(/\s+/u).length <= 8 && !/\?|(?<!\p{L})(?:ich|nein|doch|lösch|verschieb|uhr)/iu.test(answer)) item.query = answer
    else return
  }
  return settle(draft.result, draft.items, tools)
}
