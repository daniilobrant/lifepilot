/*
 * Erinnerungen: eigener Bereich neben „Aufgaben“ für Dinge, die man an einem Tag nicht vergessen darf
 * (Vitamine nehmen, Prüfungsanmeldung, Abo kündigen, Retoure abgeben). Kein Termin, kein Zeitblock, blockiert keine freie Zeit.
 * Vier Arten mit Symbol, am Titel automatisch erkannt. Mitteilungen: zur Uhrzeit (sonst 9 Uhr), dazu Hinweis 1 und 2 wie im Apple Kalender
 * (bei Fristen vorbelegt mit 3 Tagen und 1 Tag vorher), einmal Nachfassen nach 2 Stunden, morgens gesammelt im Briefing.
 * Retouren-Fristen und Kündigungsfristen von Abos werden als verknüpfte Erinnerungen geführt (`syncLinkedReminders`).
 */
import { randomUUID } from 'node:crypto'
import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { dateInBerlin, isDate, shiftDay } from './values.ts'
import { severalRequests } from './message-analysis.ts'

export const reminderKinds = { health: ['Gesundheit', '💊'], uni: ['Uni & Prüfungen', '🎓'], contract: ['Verträge & Geld', '📄'], errand: ['Bestellungen & Alltag', '📦'] } as const
export type ReminderKind = keyof typeof reminderKinds
export const reminderRepeats = { none: 'Einmalig', daily: 'Täglich', weekly: 'Wöchentlich', monthly: 'Monatlich' } as const
export type ReminderRepeat = keyof typeof reminderRepeats
/** Hinweis-Auswahl (Minuten vor dem Zeitpunkt). Ohne Uhrzeit zählt 9:00 als Zeitpunkt. */
export const reminderAlerts: [number, string][] = [[0, 'Zum Zeitpunkt'], [5, '5 Minuten vorher'], [15, '15 Minuten vorher'], [30, '30 Minuten vorher'],
  [60, '1 Stunde vorher'], [120, '2 Stunden vorher'], [1440, '1 Tag vorher'], [2880, '2 Tage vorher'], [4320, '3 Tage vorher'], [10080, '1 Woche vorher']]
const alertOk = (value: unknown) => value === null || reminderAlerts.some(([minutes]) => minutes === value)
export type Reminder = { id: string, title: string, kind: ReminderKind, due_date: string, time: string | null, deadline: boolean, alert1: number | null, alert2: number | null, repeat: ReminderRepeat,
  status: 'open' | 'done' | 'archived', note: string, source: string | null, revision: number, updated_at: string }
type Row = Omit<Reminder, 'deadline'> & { deadline: number, sent: string }

const fold = (text: string) => text.toLocaleLowerCase('de-DE').normalize('NFD').replace(/[̀-ͯ]/gu, '')
const patterns: [ReminderKind, RegExp][] = [
  ['health', /tablette|medikament|einnehmen|pille|tropfen|spritze|insulin|rezept|apotheke|nachsorge|impfung|vitamin|blutdruck|arzt/u],
  ['uni', /prufung|klausur|anmeldung|ruckmeldung|semesterbeitrag|abgabe|hausarbeit|bachelor|master|seminar|moodle|ilias|immatrikul/u],
  ['contract', /kundig|abo\b|abonnement|vertrag|verlanger|rechnung|bezahl|uberweis|steuer|versicherung|miete|rundfunk|gez|frist/u],
  ['errand', /retoure|ruckgabe|zurucksend|paket|abholen|pfand|mull|altpapier|gelbe tonne|biomull|giessen|pflanzen/u],
]
/** Art aus dem Titel; sonst Alltag. */
export function reminderKind(title: string): ReminderKind {
  const text = fold(title)
  return patterns.find(([, pattern]) => pattern.test(text))?.[0] ?? 'errand'
}
/** Klingt der Titel nach einer Erinnerung statt nach einem Termin (für übernommene Kalendereinträge)? */
export function looksLikeReminder(title: string) {
  return /tablette|vitamin|medikament|einnehmen|pille|prufungsanmeldung|ruckmeldung|kundig|retoure|ruckgabe|mull raus|erinnerung/u.test(fold(title))
}

/** Erstes Wort, gekürzt (Tablette/Tabletten gelten als gleich). */
const head = (title: string) => fold(title).split(/\s+/u)[0]!.slice(0, 7)
const clean = (value: unknown, limit: number) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/gu, ' ').trim().slice(0, limit) : ''
const now = () => new Date().toISOString()
const toReminder = (row: Row): Reminder => ({ ...row, deadline: Boolean(row.deadline) })

export function listReminders(store: Store, includeDone = false) {
  const rows = store.db.prepare(`SELECT * FROM reminders WHERE status ${includeDone ? "<>'archived'" : "='open'"} ORDER BY due_date, coalesce(time,'99:99'), title`).all() as Row[]
  return rows.map(toReminder)
}
export function reminder(store: Store, id: string) {
  const row = store.db.prepare('SELECT * FROM reminders WHERE id=?').get(id) as Row | undefined
  if (!row) throw new Problem(404, 'Diese Erinnerung gibt es nicht mehr.')
  return toReminder(row)
}

/** Neue Erinnerung (auch aus dem Chat, vom iPhone, aus Bestellungen oder übernommenen Kalendereinträgen). */
export function addReminder(store: Store, input: { title: unknown, due_date?: unknown, time?: unknown, kind?: unknown, repeat?: unknown, deadline?: unknown, alert1?: unknown, alert2?: unknown, note?: unknown, source?: string | null }, today = dateInBerlin()) {
  const title = clean(input.title, 120)
  if (!title) throw new Problem(400, 'Die Erinnerung braucht einen Titel.')
  const due = input.due_date === undefined || input.due_date === '' || input.due_date === null ? today : input.due_date
  if (!isDate(due)) throw new Problem(400, 'Wähle einen gültigen Tag.')
  const time = input.time ? clean(input.time, 5) : null
  if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(time)) throw new Problem(400, 'Wähle eine gültige Uhrzeit.')
  const kind = typeof input.kind === 'string' && Object.hasOwn(reminderKinds, input.kind) ? input.kind as ReminderKind : reminderKind(title)
  const repeat = typeof input.repeat === 'string' && Object.hasOwn(reminderRepeats, input.repeat) ? input.repeat as ReminderRepeat : 'none'
  const deadline = input.deadline === true
  // Fristen bekommen wie gewählt Vorwarnungen 3 Tage und 1 Tag vorher, solange nichts anderes eingestellt ist.
  const ahead = (minutes: number) => deadline && shiftDay(due, -minutes / 1440) >= today ? minutes : null
  const alert1 = input.alert1 === undefined ? ahead(4320) : input.alert1, alert2 = input.alert2 === undefined ? ahead(1440) : input.alert2
  if (!alertOk(alert1) || !alertOk(alert2)) throw new Problem(400, 'Wähle einen gültigen Hinweis.')
  const id = randomUUID(), at = now()
  store.db.prepare(`INSERT INTO reminders (id,title,kind,due_date,time,deadline,alert1,alert2,repeat,status,note,source,sent,revision,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,'open',?,?,'[]',1,?,?)`).run(id, title, kind, due, time, deadline ? 1 : 0, alert1 as number | null, alert2 as number | null, repeat, clean(input.note, 500), input.source ?? null, at, at)
  return reminder(store, id)
}

/** Ändern mit Stand (Konfliktschutz). Nur angegebene Felder. */
export function editReminder(store: Store, id: string, revision: unknown, patch: Record<string, unknown>) {
  const current = reminder(store, id)
  if (revision !== undefined && revision !== current.revision) throw new Problem(409, 'Die Erinnerung wurde inzwischen geändert.')
  const next = { ...current }
  if (patch.title !== undefined) { next.title = clean(patch.title, 120); if (!next.title) throw new Problem(400, 'Die Erinnerung braucht einen Titel.') }
  if (patch.due_date !== undefined) { if (!isDate(patch.due_date)) throw new Problem(400, 'Wähle einen gültigen Tag.'); next.due_date = patch.due_date }
  if (patch.time !== undefined) { const time = patch.time ? clean(patch.time, 5) : null; if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(time)) throw new Problem(400, 'Wähle eine gültige Uhrzeit.'); next.time = time }
  if (patch.kind !== undefined) { if (typeof patch.kind !== 'string' || !Object.hasOwn(reminderKinds, patch.kind)) throw new Problem(400, 'Unbekannte Art.'); next.kind = patch.kind as ReminderKind }
  if (patch.repeat !== undefined) { if (typeof patch.repeat !== 'string' || !Object.hasOwn(reminderRepeats, patch.repeat)) throw new Problem(400, 'Unbekannte Wiederholung.'); next.repeat = patch.repeat as ReminderRepeat }
  if (patch.deadline !== undefined) next.deadline = patch.deadline === true
  for (const key of ['alert1', 'alert2'] as const) if (patch[key] !== undefined) { if (!alertOk(patch[key])) throw new Problem(400, 'Wähle einen gültigen Hinweis.'); next[key] = patch[key] as number | null }
  if (patch.note !== undefined) next.note = clean(patch.note, 500)
  const reschedule = next.due_date !== current.due_date || next.time !== current.time || next.alert1 !== current.alert1 || next.alert2 !== current.alert2
  store.db.prepare(`UPDATE reminders SET title=?,kind=?,due_date=?,time=?,deadline=?,alert1=?,alert2=?,repeat=?,note=?,revision=revision+1,updated_at=?${reschedule ? ",sent='[]'" : ''} WHERE id=?`)
    .run(next.title, next.kind, next.due_date, next.time, next.deadline ? 1 : 0, next.alert1, next.alert2, next.repeat, next.note, now(), id)
  return reminder(store, id)
}

const nextDate = (day: string, repeat: ReminderRepeat) => {
  if (repeat === 'daily') return shiftDay(day, 1)
  if (repeat === 'weekly') return shiftDay(day, 7)
  // Monatlich: gleicher Tag im nächsten Monat, am Monatsende der letzte Tag.
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m, Math.min(d, days))).toISOString().slice(0, 10)
}
/** Erledigt: einmalige werden abgehakt, wiederkehrende springen auf das nächste Mal (ab morgen). */
export function completeReminder(store: Store, id: string, done = true, today = dateInBerlin()) {
  const current = reminder(store, id)
  if (!done) { store.db.prepare("UPDATE reminders SET status='open',revision=revision+1,updated_at=? WHERE id=?").run(now(), id); return reminder(store, id) }
  if (current.repeat === 'none') store.db.prepare("UPDATE reminders SET status='done',revision=revision+1,updated_at=? WHERE id=?").run(now(), id)
  else {
    let next = nextDate(current.due_date, current.repeat)
    while (next <= today) next = nextDate(next, current.repeat)
    store.db.prepare("UPDATE reminders SET due_date=?,sent='[]',revision=revision+1,updated_at=? WHERE id=?").run(next, now(), id)
  }
  return reminder(store, id)
}
export function removeReminder(store: Store, id: string) {
  const current = reminder(store, id)
  // Entfernte Retouren-Erinnerung schaltet die Erinnerung in der Bestellung ab (dort wieder einschaltbar).
  if (current.source?.startsWith('order:')) store.db.prepare('UPDATE clothing_orders SET reminder=0 WHERE id=?').run(current.source.slice(6))
  store.db.prepare("UPDATE reminders SET status='archived',revision=revision+1,updated_at=? WHERE id=?").run(now(), id)
}

/** Erinnerungen an einem Tag (für Kalender, Startseite, Widget): offene, deren Tag es ist; überfällige zeigt nur „heute“. */
export function remindersOn(store: Store, day: string, today = dateInBerlin()) {
  return listReminders(store).filter(item => item.due_date === day || day === today && item.due_date < today)
}
/** Erinnerungen im Zeitraum, je Tag (wiederkehrende werden bis zum Ende fortgeschrieben, höchstens 62 Tage). */
export function remindersBetween(store: Store, first: string, last: string) {
  const out: { day: string, item: Reminder }[] = []
  for (const item of listReminders(store)) {
    let day = item.due_date, guard = 0
    while (day <= last && guard++ < 62) { if (day >= first) out.push({ day, item }); if (item.repeat === 'none') break; day = nextDate(day, item.repeat) }
  }
  return out
}

type Due = { id: string, key: string, title: string, body: string }
const dm = (day: string) => day.slice(8, 10) + '.' + day.slice(5, 7) + '.'
const berlinOffset = (day: string) => { const probe = new Date(day + 'T12:00:00Z'); const local = new Date(probe.toLocaleString('en-US', { timeZone: 'Europe/Berlin' })); return Math.round((local.getTime() - new Date(probe.toLocaleString('en-US', { timeZone: 'UTC' })).getTime()) / 60000) }
/** Zeitpunkt einer Erinnerung (Berliner Zeit; ohne Uhrzeit 9:00). */
export const reminderMoment = (day: string, time: string | null) => new Date(Date.parse(`${day}T${time ?? '09:00'}:00Z`) - berlinOffset(day) * 60000)
export const alertLabel = (minutes: number) => reminderAlerts.find(([value]) => value === minutes)?.[1] ?? `${minutes} Minuten vorher`
const before = (minutes: number) => minutes >= 1440 ? (minutes === 1440 ? 'morgen' : minutes % 1440 === 0 ? `in ${minutes / 1440} Tagen` : 'bald') : minutes >= 60 ? `in ${minutes / 60} Std.` : `in ${minutes} Min.`
/** Fällige Mitteilungen (jede genau einmal; `markReminderPushed` merkt sie). Verpasste Hinweise werden nicht nachgeholt, sobald der Zeitpunkt da ist. */
export function dueReminderPushes(store: Store, at = new Date()): Due[] {
  const today = dateInBerlin(at), out: Due[] = []
  for (const item of listReminders(store)) {
    const sent = new Set(JSON.parse((store.db.prepare('SELECT sent FROM reminders WHERE id=?').get(item.id) as { sent: string }).sent) as string[])
    const icon = reminderKinds[item.kind][1], moment = reminderMoment(item.due_date, item.time).getTime(), now = at.getTime()
    const add = (key: string, title: string, body: string) => { if (!sent.has(key)) out.push({ id: item.id, key, title, body }) }
    for (const alert of [item.alert1, item.alert2]) {
      if (alert === null || alert === 0) continue
      if (now >= moment - alert * 60000 && now < moment)
        add(`pre${alert}:${item.due_date}`, `${icon} ${item.deadline ? 'Frist' : 'Erinnerung'} ${before(alert)}`, `${item.title} – ${item.deadline ? 'bis ' : 'am '}${dm(item.due_date)}${item.time ? ' · ' + item.time : ''}`)
    }
    if (now >= moment && item.due_date <= today) {
      add('due:' + item.due_date, `${icon} Erinnerung`, item.title + (item.due_date < today ? ` (seit ${dm(item.due_date)})` : item.time ? ` · ${item.time}` : ''))
      // Einmal nachfassen, wenn nach 2 Stunden noch offen.
      if (sent.has('due:' + item.due_date) && now - moment >= 120 * 60000 && item.due_date === today) add('nag:' + item.due_date, `${icon} Noch offen`, item.title)
    }
  }
  return out
}
export function markReminderPushed(store: Store, id: string, key: string) {
  const row = store.db.prepare('SELECT sent FROM reminders WHERE id=?').get(id) as { sent: string } | undefined
  if (!row) return
  const sent = [...new Set([...(JSON.parse(row.sent) as string[]), key])].slice(-20)
  store.db.prepare('UPDATE reminders SET sent=? WHERE id=?').run(JSON.stringify(sent), id)
}

const directIntent = /^\s*(?:bitte\s+)?(?:(?:kannst\s+du\s+mich|bitte)\s+)?(?:erinner(?:e|n|st)?\s+(?:du\s+)?mich|denk(?:e)?\s+(?:bitte\s+)?dran|nicht\s+vergessen:?|(?:leg|mach|erstell)e?\s+(?:mir\s+)?(?:eine\s+)?(?:neue\s+)?erinnerung(?:\s+an)?:?|neue\s+erinnerung:?)\s*(.*)$/iu
// Freiere Wünsche: „Ich bitte dich, eine Erinnerung zu erstellen für morgen, dass …“, „Kannst du mir eine Erinnerung setzen: …“.
const looseIntent = /\b(?:eine?\s+|neue\s+)?erinnerung\s*(?:(?:zu\s+)?(?:erstellen|anlegen|setzen|machen|eintragen|hinzufügen)|(?:erstellen|anlegen|setzen|eintragen))?\b[:,]?\s*(.*)$/iu
const wantsReminder = /\b(?:erstell|leg\w*\s+(?:mir\s+)?(?:eine?\s+)?erinnerung\s+an|anleg|setz|mach|eintrag|hinzufüg|brauche|hätte gern|möchte|will|bitte)\w*/iu
/** Erkennt einen Erinnerungswunsch und gibt den Rest (Inhalt, Tag, Uhrzeit) zurück. Fragen über Erinnerungen zählen nicht. */
function reminderRequest(text: string): string | null {
  const t = text.trim()
  const direct = directIntent.exec(t)
  if (direct) return direct[1] ?? ''
  if (/\?\s*$/u.test(t) && !/^(?:kannst|könntest|würdest)\b/iu.test(t)) return null
  const loose = looseIntent.exec(t)
  if (!loose || !wantsReminder.test(t)) return null
  // „Setz mir jeden Sonntag um 18 Uhr eine Erinnerung für …“: Zeitangaben vor dem Wort gehören dazu.
  const ahead = t.slice(0, loose.index).match(/(?<!\p{L})(?:(?:jeden|jede|immer|am|nächsten?)\s+(?:\p{L}+tag|mittwoch|tag|morgen|abend|woche|monat)|täglich|wöchentlich|monatlich|heute|morgen|übermorgen|um\s+\d{1,2}(?::\d{2})?(?:\s*uhr)?)(?!\p{L})/giu) ?? []
  return [...ahead, loose[1] ?? ''].join(' ').trim()
}
const intent = { test: (text: string) => reminderRequest(text) !== null, exec: (text: string) => { const rest = reminderRequest(text); return rest === null ? null : [text, rest] as const } }
type Bits = { due?: string, time?: string | null, repeat?: ReminderRepeat, rest: string }
/** Tag, Uhrzeit und Wiederholung aus einem Satz herauslösen; was übrig bleibt, ist der Titel. */
function bits(text: string, today: string): Bits {
  let rest = text.replace(/[.!?]+$/u, '').trim()
  const out: Bits = { rest }
  const take = (pattern: RegExp, apply: (m: RegExpExecArray) => void) => { const m = pattern.exec(rest); if (m) { apply(m); rest = (rest.slice(0, m.index) + ' ' + rest.slice(m.index + m[0].length)).replace(/\s+/gu, ' ').trim() } }
  const weekdays = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag']
  take(/(?<!\p{L})übermorgen(?!\p{L})/iu, () => { out.due = shiftDay(today, 2) })
  take(/(?<!\p{L})morgen(?:\s+früh)?(?!\p{L})/iu, () => { out.due = shiftDay(today, 1) })
  take(/(?<!\p{L})heute(?:\s+abend)?(?!\p{L})/iu, () => { out.due = today })
  take(/\bin\s+(\d{1,2}|einer|einem|zwei|drei)\s+(tag(?:en)?|woche(?:n)?)\b/iu, m => { const n = ({ einer: 1, einem: 1, zwei: 2, drei: 3 } as Record<string, number>)[m[1]!.toLowerCase()] ?? Number(m[1]); out.due = shiftDay(today, /woche/iu.test(m[2]!) ? n * 7 : n) })
  take(/(?<!\p{L})nächste\s+woche(?!\p{L})/iu, () => { out.due = shiftDay(today, 7) })
  take(/\b(?:am\s+)?(\d{1,2})\.\s*(\d{1,2})\.?(?:\s*(\d{4}))?(?!\d)/u, m => { const year = m[3] ? Number(m[3]) : Number(today.slice(0, 4)); let day = `${year}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`; if (!m[3] && day < today) day = `${year + 1}${day.slice(4)}`; if (isDate(day)) out.due = day })
  take(/\b(?:jeden|jede|immer)\s+(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/iu, m => { out.repeat = 'weekly'; const target = weekdays.indexOf(m[1]!.toLowerCase()); const now = new Date(today + 'T12:00:00Z').getUTCDay(); out.due = shiftDay(today, (target - now + 7) % 7) })
  take(/\b(?:am\s+)?(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/iu, m => { const target = weekdays.indexOf(m[1]!.toLowerCase()); const now = new Date(today + 'T12:00:00Z').getUTCDay(); out.due = shiftDay(today, ((target - now + 7) % 7) || 7) })
  take(/\bohne\s+uhrzeit\b|\bganztägig\b|\begal\s+wann\b/iu, () => { out.time = null })
  take(/\b(?:um\s+)?(\d{1,2})(?::(\d{2}))?\s*uhr\b|\bum\s+(\d{1,2}):(\d{2})\b|^(\d{1,2}):(\d{2})$|\bum\s+(\d{1,2})\b(?!\s*(?:tage|wochen|\.))/iu, m => { const h = Number(m[1] ?? m[3] ?? m[5] ?? m[7]), mi = Number(m[2] ?? m[4] ?? m[6] ?? 0); if (h < 24 && mi < 60) out.time = String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0') })
  take(/\b(?:jeden\s+tag|täglich|jeden\s+morgen|jeden\s+abend)\b/iu, () => { out.repeat = 'daily' })
  take(/\b(?:jede\s+woche|wöchentlich)\b/iu, () => { out.repeat = 'weekly' })
  // „jeden ersten im Monat“, „jeden 15. im Monat“
  take(/(?<!\p{L})(?:jeden|immer\s+am|am)\s+(ersten|1\.|\d{1,2}\.)\s*(?:tag\s+)?(?:im|des|jeden)\s+monats?(?!\p{L})/iu, m => { const day = Number(/\d+/u.exec(m[1]!)?.[0] ?? 1); if (day < 1 || day > 28) return; out.repeat = 'monthly'; const here = `${today.slice(0, 8)}${String(day).padStart(2, '0')}`; out.due = here >= today ? here : `${shiftDay(today.slice(0, 8) + '28', 7).slice(0, 8)}${String(day).padStart(2, '0')}` })
  take(/\b(?:jeden\s+monat|monatlich)\b/iu, () => { out.repeat = 'monthly' })
  take(/^(?:einmalig|einmal|nur\s+einmal)$/iu, () => { out.repeat = 'none' })
  // Füllwörter vorne und hinten weg: „für , dass ich Tabletten … abholen soll“ → „Tabletten … abholen“.
  let clean = rest.replace(/^[\s,.:;–-]+/u, '')
  for (let i = 0; i < 4; i++) clean = clean.replace(/^(?:an|daran|dass|zu|für|bitte|ich|mich|mir|wieder|noch)\b[\s,]*/iu, '')
  clean = clean.replace(/[\s,]+(?:soll|sollte|muss|müsste|möchte|will|zu|bitte|werde)\s*$/iu, '').replace(/^[\s,.:;–-]+|[\s,.:;–-]+$/gu, '')
  out.rest = clean.trim()
  return out
}
const pretty = (input: string) => { const title = input.replace(/^[„“"]([^„“”"]+)[“”"]$/u, '$1').replace(/^ans?\s+(?=\p{Lu})/u, '').replace(/^(?:die|den|das|der|dem|meine[nmr]?|mein)\s+(?=\p{Lu})/u, ''); return title.charAt(0).toLocaleUpperCase('de-DE') + title.slice(1) }
const isDeadline = (title: string) => /frist|anmeldung|kündig|abgabe|bis zum|rückmeldung/iu.test(title)
/** Klingt nach etwas Regelmäßigem (dann fragt Pilot „Einmalig oder als Serie?“). */
const regular = (title: string) => { const t = fold(title); return !/abhol|kauf|bestell|besorg|rezept/u.test(t) && /tablette|medikament|vitamin|pille|einnehmen|mull|tonne|giessen|blumen|training|sport/u.test(t) }

/** „Erinner mich morgen um 9 an die Prüfungsanmeldung“ → Titel, Tag, Uhrzeit (lokal, ohne Modell). Nur ein vollständiger Satz. */
export function reminderFromText(text: string, today = dateInBerlin()) {
  const match = intent.exec(text.trim())
  if (!match?.[1]) return null
  const found = bits(match[1], today)
  if (!found.rest) return null
  const title = pretty(found.rest)
  return { title, due_date: found.due ?? today, time: found.time ?? null, repeat: found.repeat ?? 'none', deadline: isDeadline(title) }
}

export type ReminderDraft = NonNullable<ReturnType<typeof reminderFromText>>
/**
 * Erinnerung im Chat Schritt für Schritt: Satz mit „Erinner mich …“ beginnt; fehlt der Titel, der Tag oder die Uhrzeit,
 * fragt Pilot gezielt nach (mit passenden Antwort-Knöpfen). Bei Regelmäßigem fragt er „Einmalig oder als Serie?“.
 * `messages` ist der Gesprächsverlauf (älteste zuerst). `start` = Index der Nachricht, mit der die Erinnerung begann.
 */
/** „Remind me to call the bank tomorrow at 10 am“ in die deutsche Form bringen; der Inhalt bleibt, wie er geschrieben wurde. */
function fromEnglish(text: string): string {
  const m = /^(?:please\s+)?remind me\s+(.+)$/iu.exec(text.trim())
  if (!m) return text
  let rest = ' ' + m[1]!.replace(/[.!]+$/u, '') + ' ', when = ''
  for (const [pattern, word] of [[/\s(?:the\s+)?day after tomorrow(?=\s)/iu, 'übermorgen'], [/\s(?:tomorrow)(?=\s)/iu, 'morgen'], [/\s(?:today|tonight)(?=\s)/iu, 'heute'], [/\snext week(?=\s)/iu, 'nächste Woche'], [/\severy day(?=\s)/iu, 'täglich'],
    ...['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day, n) => [new RegExp(`\\s(?:on\\s+|next\\s+)?${day}(?=\\s)`, 'iu'), 'am ' + ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][n]] as [RegExp, string])] as [RegExp, string][]) // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
    if (pattern.test(rest)) { rest = rest.replace(pattern, ' '); when += word + ' ' }
  const time = /\sat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?(?=\s)/iu.exec(rest)
  if (time) { rest = rest.replace(time[0], ' '); when += `um ${Number(time[1]) % 12 + (/pm/iu.test(time[3] ?? '') ? 12 : 0) || (time[3] ? 0 : Number(time[1]))}:${time[2] ?? '00'} Uhr ` }
  return `Erinner mich ${when}an ${rest.trim().replace(/^to\s+/iu, '')}`
}

export function reminderDialog(input: string[], today = dateInBerlin()):
  { start: number, ask: string, choices: string[] } | { start: number, draft: ReminderDraft } | null {
  const messages = input.map(fromEnglish)
  let start = -1
  for (let i = messages.length - 1; i >= 0 && i >= messages.length - 5; i--) if (intent.test(messages[i]!.trim())) { start = i; break }
  if (start < 0 || severalRequests(messages[start]!)) return null
  const answers = messages.slice(start + 1)
  // Nach dem Anfang nur kurze Antworten; eine lange neue Frage beendet den Ablauf.
  if (answers.some(text => text.length > 80 || /\?\s*$/u.test(text) && !/^(?:um|am|ja|nein)/iu.test(text))) return null
  const first = bits(intent.exec(messages[start]!.trim())![1] ?? '', today)
  let title = first.rest, due = first.due, time = first.time, repeat = first.repeat
  for (const answer of answers) {
    const got = bits(answer, today)
    if (got.due !== undefined) due = got.due
    if (got.time !== undefined) time = got.time
    if (got.repeat !== undefined) repeat = got.repeat
    if (!title && got.rest) title = got.rest
  }
  if (!title) return { start, ask: 'Woran soll ich dich erinnern?', choices: [] }
  const name = pretty(title)
  if (due === undefined && repeat === undefined) return { start, ask: `Wann soll ich dich an „${name}“ erinnern?`, choices: ['Heute', 'Morgen', 'Übermorgen', 'Nächste Woche'] }
  if (time === undefined) return { start, ask: `Um wie viel Uhr soll die Erinnerung kommen?`, choices: ['Um 08:00 Uhr', 'Um 09:00 Uhr', 'Um 18:00 Uhr', 'Ohne Uhrzeit'] }
  if (repeat === undefined && regular(name)) return { start, ask: 'Einmalig oder als Serie?', choices: ['Einmalig', 'Täglich', 'Wöchentlich', 'Monatlich'] }
  return { start, draft: { title: name, due_date: due ?? today, time: time ?? null, repeat: repeat ?? 'none', deadline: isDeadline(name) } }
}

/**
 * Übernommene Erinnerung (aus einer Kalenderserie oder der App „Erinnerungen“ am Mac): Die Quelle bleibt führend für Titel, Tag,
 * Uhrzeit und Wiederholung; Hinweise und Notiz darf man selbst ändern. Selbst entfernte bleiben entfernt.
 * Gibt es schon eine Erinnerung aus der App „Erinnerungen“ mit demselben Titel, wird die Kalenderserie nicht zusätzlich angelegt.
 */
export function syncImportedReminder(store: Store, source: string, entry: { title: string, due_date: string, time: string | null, repeat: ReminderRepeat, note: string }, today = dateInBerlin()) {
  const row = store.db.prepare('SELECT * FROM reminders WHERE source=?').get(source) as Row | undefined
  if (source.startsWith('import:')) {
    const same = (store.db.prepare("SELECT title FROM reminders WHERE source LIKE 'macrem:%' AND status='open'").all() as { title: string }[])
      .some(other => head(other.title) === head(entry.title))
    if (same) { if (row?.status === 'open') store.db.prepare("UPDATE reminders SET status='archived',revision=revision+1,updated_at=? WHERE id=?").run(now(), row.id); return }
  }
  if (!row) { addReminder(store, { ...entry, source }, today); return }
  if (row.status === 'archived') return
  if (row.title !== entry.title || row.due_date !== entry.due_date || row.time !== entry.time || row.repeat !== entry.repeat || row.status !== 'open' && row.due_date !== entry.due_date)
    store.db.prepare(`UPDATE reminders SET title=?,kind=?,due_date=?,time=?,repeat=?,status='open',sent=CASE WHEN due_date<>? OR coalesce(time,'')<>coalesce(?,'') THEN '[]' ELSE sent END,
      revision=revision+1,updated_at=? WHERE id=?`).run(entry.title, reminderKind(entry.title), entry.due_date, entry.time, entry.repeat, entry.due_date, entry.time, now(), row.id)
}
/** Erinnerungen aus der App „Erinnerungen“ am Mac übernehmen; dort erledigte oder gelöschte erledigen sich hier. */
export function syncMacReminders(store: Store, items: { id: string, title: string, due: string, timed: boolean, repeat: ReminderRepeat }[], today = dateInBerlin()) {
  const clock = (iso: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
  const wanted = new Set<string>()
  for (const item of items) {
    wanted.add(item.id)
    syncImportedReminder(store, item.id, { title: item.title, due_date: dateInBerlin(new Date(item.due)), time: item.timed ? clock(item.due) : null, repeat: item.repeat, note: 'Aus der App „Erinnerungen“' }, today)
  }
  for (const row of store.db.prepare("SELECT id,source FROM reminders WHERE source LIKE 'macrem:%' AND status='open'").all() as { id: string, source: string }[])
    if (!wanted.has(row.source)) store.db.prepare("UPDATE reminders SET status='done',revision=revision+1,updated_at=? WHERE id=?").run(now(), row.id)
  // Kalenderserien mit gleichem Titel treten zurück.
  for (const row of store.db.prepare("SELECT id,title FROM reminders WHERE source LIKE 'import:%' AND status='open'").all() as { id: string, title: string }[])
    if (items.some(item => head(item.title) === head(row.title)))
      store.db.prepare("UPDATE reminders SET status='archived',revision=revision+1,updated_at=? WHERE id=?").run(now(), row.id)
}

/**
 * Verknüpfte Erinnerungen aus anderen Bereichen: Rückgabefristen offener Bestellungen und Kündigungsfristen von Abos.
 * Quelle bleibt führend für Titel und Tag; Uhrzeit, Hinweise und Notiz darf man selbst ändern. Entfernte bleiben entfernt.
 */
export function syncLinkedReminders(store: Store, today = dateInBerlin()) {
  const wanted = new Map<string, { title: string, due: string, kind: ReminderKind, note: string }>()
  // Retouren: solange eine Frist steht und noch ein Teil offen oder zur Rückgabe markiert ist (und die Erinnerung nicht abgeschaltet wurde).
  for (const row of store.db.prepare(`SELECT o.id,o.merchant,o.deadline FROM clothing_orders o WHERE o.deadline IS NOT NULL AND o.cancelled_on IS NULL AND o.reminder=1
    AND EXISTS (SELECT 1 FROM clothing_order_items i WHERE i.order_id=o.id AND i.decision IN ('pending','return'))`).all() as { id: string, merchant: string, deadline: string }[])
    if (isDate(row.deadline)) wanted.set('order:' + row.id, { title: 'Retoure abgeben · ' + row.merchant, due: row.deadline, kind: 'errand', note: 'Aus Bestellungen' })
  for (const row of store.db.prepare(`SELECT id,data,month,until_month FROM finance_entries WHERE kind='subscription'`).all() as { id: string | number, data: string, month: string, until_month: string | null }[]) {
    const data = JSON.parse(row.data) as { title?: string, renewal?: string, noticeDays?: number }
    if (!isDate(data.renewal) || !Number.isSafeInteger(data.noticeDays)) continue
    const due = shiftDay(data.renewal, -data.noticeDays!)
    if (row.until_month && due.slice(0, 7) > row.until_month || due < shiftDay(today, -1)) continue
    wanted.set('abo:' + row.id, { title: 'Abo kündigen? · ' + (data.title ?? 'Abo'), due, kind: 'contract', note: 'Verlängert sich am ' + dm(data.renewal) + data.renewal.slice(0, 4) + ' · aus Finanzen & Abos' })
  }
  const existing = new Map((store.db.prepare("SELECT * FROM reminders WHERE source LIKE 'order:%' OR source LIKE 'abo:%'").all() as Row[]).map(row => [row.source!, row]))
  for (const [source, entry] of wanted) {
    const row = existing.get(source)
    if (!row) { addReminder(store, { title: entry.title, due_date: entry.due, kind: entry.kind, deadline: true, note: entry.note, source }, today); continue }
    if (row.status === 'archived') continue
    if (row.title !== entry.title || row.due_date !== entry.due)
      store.db.prepare(`UPDATE reminders SET title=?,due_date=?,status=CASE WHEN due_date<>? THEN 'open' ELSE status END,sent=CASE WHEN due_date<>? THEN '[]' ELSE sent END,
        revision=revision+1,updated_at=? WHERE id=?`).run(entry.title, entry.due, entry.due, entry.due, now(), row.id)
  }
  // Quelle weg (zurückgeschickt, behalten, Abo beendet): offene verknüpfte Erinnerung erledigt sich.
  for (const [source, row] of existing) if (!wanted.has(source) && row.status === 'open')
    store.db.prepare("UPDATE reminders SET status='done',revision=revision+1,updated_at=? WHERE id=?").run(now(), row.id)
}
