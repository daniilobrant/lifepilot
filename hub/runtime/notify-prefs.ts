/*
 * Welche Mitteilungen ans iPhone gehen. Am iPhone und am Mac einstellbar, gespeichert in der iPhone-Kopplung auf dem Mac.
 * Jede Mitteilung trägt eine dieser Arten; ausgeschaltete Arten werden nicht gesendet. In der Ruhezeit warten
 * Bestellungen, Posteingang und Aufgaben bis zum Ende der Ruhezeit; Erinnerungen mit eigener Uhrzeit und Pilot kommen trotzdem.
 */
import { Problem } from './settings.ts'

export const notifyGroups = [
  { title: 'Erinnerungen', items: [
    ['rem_health', '💊 Gesundheit', 'Tabletten, Arzt, Rezepte', true],
    ['rem_uni', '🎓 Uni & Prüfungen', 'Anmeldungen, Abgaben, Rückmeldung', true],
    ['rem_contract', '📄 Verträge & Geld', 'Abos kündigen, Rechnungen, Fristen', true],
    ['rem_errand', '📦 Bestellungen & Alltag', 'Retouren, Pakete, Müll', true],
    ['rem_nag', 'Nachfassen', 'Einmal nach 2 Stunden, wenn noch offen', true],
  ] },
  { title: 'Tagesplanung', items: [
    ['briefing_morning', 'Morgenbriefing', 'Tag, Wetter, Fristen und Erinnerungen', true],
    ['briefing_evening', 'Vorabend', 'Was morgen ansteht', true],
    ['leave', 'Zeit zum Losgehen', '10 Minuten bevor du los musst', true],
    ['event_alerts', 'Hinweise zu Terminen', 'Hinweis 1 und 2, die du beim Termin wählst', true],
    ['events', 'Alle Termine', '15 Minuten vor Beginn', false],
  ] },
  { title: 'Aufgaben & Bereiche', items: [
    ['tasks', 'Fällige Aufgaben', 'Morgens um 9 Uhr, was heute fällig ist', true],
    ['orders', 'Bestellungen', 'Versand und Zustellung', true],
    ['inbox', 'Posteingang', 'Neue Mails mit Handlungsbedarf', false],
    ['pilot', 'Pilot-Chat', 'Antworten, Rückfragen und Freigaben', true],
  ] },
] as const

export type NotifyKind = typeof notifyGroups[number]['items'][number][0]
type Item = readonly [NotifyKind, string, string, boolean]
const allItems = (): Item[] => notifyGroups.flatMap(group => [...group.items] as Item[])
export const notifyKinds = allItems().map(item => item[0])
export type NotifyPrefs = { kinds: Partial<Record<NotifyKind, boolean>>, quiet: { on: boolean, from: string, to: string } }
export const defaultNotify = (): NotifyPrefs => ({ kinds: {}, quiet: { on: false, from: '22:00', to: '07:00' } })

const clock = (value: unknown) => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(value) ? value : ''
/** Prüft eine vollständige oder teilweise Einstellung und mischt sie in die bisherige. */
export function mergeNotify(current: NotifyPrefs | undefined, value: unknown): NotifyPrefs {
  const base = current ?? defaultNotify()
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Problem(400, 'Prüfe die Mitteilungen.')
  const input = value as { kinds?: unknown, quiet?: unknown }
  const kinds = { ...base.kinds }
  if (input.kinds !== undefined) {
    if (!input.kinds || typeof input.kinds !== 'object' || Array.isArray(input.kinds)) throw new Problem(400, 'Prüfe die Mitteilungen.')
    for (const [key, on] of Object.entries(input.kinds)) {
      if (!(notifyKinds as string[]).includes(key) || typeof on !== 'boolean') throw new Problem(400, 'Unbekannte Mitteilungsart.')
      kinds[key as NotifyKind] = on
    }
  }
  let quiet = base.quiet
  if (input.quiet !== undefined) {
    const q = input.quiet as Record<string, unknown>
    if (!q || typeof q !== 'object' || typeof q.on !== 'boolean' || !clock(q.from) || !clock(q.to)) throw new Problem(400, 'Prüfe die Ruhezeit.')
    quiet = { on: q.on, from: clock(q.from), to: clock(q.to) }
  }
  return { kinds, quiet }
}

/** Ist diese Art eingeschaltet (ohne eigene Wahl gilt die Voreinstellung)? */
export function notifyOn(prefs: NotifyPrefs | undefined, kind: NotifyKind) {
  const chosen = prefs?.kinds[kind]
  if (typeof chosen === 'boolean') return chosen
  return allItems().find(item => item[0] === kind)?.[3] ?? true
}
/** Gerade Ruhezeit (Berliner Uhrzeit, auch über Mitternacht)? */
export function inQuiet(prefs: NotifyPrefs | undefined, at = new Date()) {
  if (!prefs?.quiet.on) return false
  const now = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(at)
  const { from, to } = prefs.quiet
  return from <= to ? now >= from && now < to : now >= from || now < to
}
/** Arten, die in der Ruhezeit warten statt zu stören. */
export const waitsInQuiet = (kind: NotifyKind) => ['orders', 'inbox', 'tasks', 'events', 'rem_nag'].includes(kind)
/** Liste für die Oberflächen (Mac und iPhone). */
export const notifyCatalog = () => notifyGroups.map(group => ({ title: group.title, items: ([...group.items] as Item[]).map(([key, label, detail, on]) => ({ key, label, detail, on })) }))
