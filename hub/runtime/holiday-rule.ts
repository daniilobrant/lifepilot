import { guessCategory, type Category } from './categories.ts'
import { holidayRegion } from './calendar-series.ts'
import { personalProfile } from './personal-profile.ts'
import type { Store } from './store.ts'
import { publicHoliday } from './trip-windows.ts'
import type { TripState } from './trip-types.ts'
import { dateInBerlin, shiftDay } from './values.ts'

/*
 * Feiertagsregel: Wiederkehrende Arbeits- und Unitermine fallen an gesetzlichen Feiertagen aus.
 * Sie gilt beim Übernehmen aus Google und dem Mac-Kalender, in jeder Anzeige und beim Anlegen eigener Serien.
 * Freizeit (etwa Training) und einzeln eingetragene Termine bleiben immer stehen.
 */
export const restsOnHolidays = (category?: Category | null) => category === 'work' || category === 'university'

/** Name des Feiertags; ohne bekanntes Bundesland zählen nur die bundesweiten Feiertage. */
export function holidayName(day: string, region: TripState | null) {
  if (region) return publicHoliday(day, region)
  // Hessen und Hamburg haben außer den bundesweiten keinen Feiertag gemeinsam.
  return publicHoliday(day, 'HE') && publicHoliday(day, 'HH')
}
export const homeRegion = (store: Pick<Store, 'db'>) => holidayRegion(personalProfile(store as Store).fields.location)

type Entry = { id: string, title: string, start: string, end?: string, allDay?: boolean, location?: string }
/** Google hängt an jede Wiederholung ihren Zeitpunkt an, der Mac-Kalender den Beginn hinter „@“. */
const googleRepeat = /_\d{8}(?:T\d{6}Z)?$/u
const base = (id: string) => id.startsWith('mac:') ? id.split('@')[0]! : id.replace(googleRepeat, '')

/** Prüft fremde Termine: true heißt, die Wiederholung fällt wegen eines Feiertags aus. */
export function holidayCheck(store: Store, items: Entry[]) {
  const region = homeRegion(store), starts = new Map<string, Set<string>>()
  for (const item of items) { const key = base(item.id); starts.set(key, (starts.get(key) ?? new Set()).add(item.start)) }
  const like = (id: string) => (id.startsWith('mac:') ? 'm:' + base(id) + '@' : 'g:' + base(id) + '_').replace(/[\\%_]/gu, '\\$&') + '%'
  const known = store.db.prepare(`SELECT count(DISTINCT key) AS n FROM calendar_imports WHERE key LIKE ? ESCAPE '\\'`)
  // Hast du die Serie selbst einem Bereich zugeordnet, gilt der statt der Schätzung aus dem Titel.
  const chosen = store.db.prepare(`SELECT t.category FROM calendar_imports i JOIN tasks t ON t.id=i.task_id WHERE i.key LIKE ? ESCAPE '\\' AND t.category IS NOT NULL
    ORDER BY t.updated_at DESC LIMIT 1`)
  return (item: Entry) => {
    const day = item.start.length === 10 ? item.start : dateInBerlin(new Date(item.start))
    if (!holidayName(day, region)) return false
    // Mehrtägiges (Dienstreise, Blockwoche) bleibt.
    if (item.end && (item.end.length === 10 ? item.end > shiftDay(day, 1) : dateInBerlin(new Date(item.end)) > shiftDay(day, 1))) return false
    const repeats = googleRepeat.test(item.id) || (starts.get(base(item.id))?.size ?? 0) > 1 || item.id.startsWith('mac:') && Number(known.get(like(item.id))!.n) > 1
    if (!repeats) return false
    return restsOnHolidays((chosen.get(like(item.id))?.category as Category | undefined) ?? guessCategory(item.title, item.location))
  }
}
