import { suggestCategory, type Category } from './categories.ts'
import { dateInBerlin, shiftDay } from './values.ts'
import type { BlockSuggestion, WeekBlock } from './planning-types.ts'

/*
 * Leitet feste Zeiten aus Kalendereinträgen ab. Rein lokale Zählung: gleicher Titel am gleichen Wochentag
 * in mindestens drei verschiedenen Wochen und zuletzt noch aktuell. Nichts davon geht an ein Modell.
 */
export type CalendarSample = { title: string, category: Category | null, start: string, end: string }

const weekdayNames = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const time = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Berlin' })
const weekdayOf = (day: string) => (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7 + 1
const weekOf = (day: string) => shiftDay(day, 1 - weekdayOf(day))
const keyOf = (title: string) => title.toLocaleLowerCase('de-DE').replace(/\([^)]*\)|\d+/gu, ' ').replace(/[^\p{L}]+/gu, ' ').trim()
const mostFrequent = (values: string[]) => [...values.reduce((count, value) => count.set(value, (count.get(value) ?? 0) + 1), new Map<string, number>())]
  .sort((a, b) => b[1] - a[1])[0][0]
const categoryOf = (title: string, known: Category | null): Category => known ?? suggestCategory(title, '') ??
  (/werkstudent|arbeit/iu.test(title) ? 'work' : /vorlesung|übung|tutorium|seminar/iu.test(title) ? 'university' : 'leisure')

export function suggestBlocks(samples: CalendarSample[], existing: WeekBlock[], today = dateInBerlin()): BlockSuggestion[] {
  const seen = new Set<string>()
  const entries = samples.flatMap(sample => {
    const from = new Date(sample.start), to = new Date(sample.end), key = keyOf(sample.title)
    // Kurze Merker wie Medikamente sind kein Teil des Wochenrhythmus.
    if (!key || +to - +from < 30 * 60_000 || +to - +from > 12 * 3_600_000 || dateInBerlin(from) !== dateInBerlin(to)) return []
    const day = dateInBerlin(from), once = key + '|' + from.toISOString()
    if (seen.has(once)) return []
    seen.add(once)
    return [{ key, title: sample.title.trim(), category: sample.category, day, start: time.format(from), end: time.format(to) }]
  })
  const groups = Map.groupBy(entries, entry => entry.key)
  const found: (BlockSuggestion & { count: number })[] = []
  for (const items of groups.values()) {
    const title = mostFrequent(items.map(item => item.title)).slice(0, 60)
    const category = categoryOf(title, items.find(item => item.category)?.category ?? null)
    const weeks = Map.groupBy(items, item => weekOf(item.day))
    const perWeek = Math.round(items.length / weeks.size * 10) / 10
    for (const [weekday, sameDay] of Map.groupBy(items, item => weekdayOf(item.day))) {
      const count = new Set(sameDay.map(item => weekOf(item.day))).size
      if (count < 3 || !sameDay.some(item => item.day >= shiftDay(today, -21))) continue
      const span = mostFrequent(sameDay.map(item => item.start + '–' + item.end))
      const [start, end] = span.split('–')
      if (start >= end) continue
      if (existing.some(block => keyOf(block.title) === keyOf(title) && block.days.includes(weekday) && block.start === start)) continue
      const varies = sameDay.some(item => item.start + '–' + item.end !== span)
      const reason = weekdayNames[weekday - 1] + ' in ' + count + ' Wochen' + (varies ? ', Zeiten wechseln' : '')
      const same = found.find(item => item.title === title && item.start === start && item.end === end)
      if (same) { same.days = [...same.days, weekday].sort(); same.reason += ' · ' + reason; same.count += count; continue }
      found.push({ title, days: [weekday], start, end, category, travel: true,
        reason: reason + (perWeek > 1 ? ' · etwa ' + String(perWeek).replace('.', ',') + '-mal pro Woche' : ''), count })
    }
  }
  return found.sort((a, b) => b.count - a.count).slice(0, 20).map(({ count: _, ...item }) => item.days.length > 1 ? item : { ...item, reason: item.reason.replace(/^\S+ /u, '') })
}
