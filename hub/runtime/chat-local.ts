/*
 * Sätze im Pilot-Chat, die der Hub selbst versteht: Aufgaben und Termine ändern, Erinnerungen, Noten, Einstellungen, Rückgängig,
 * Bereiche öffnen. Antwort sofort und ohne Modell; Erinnerungen, Noten und Angaben zur Gesundheit verlassen so nie den Mac.
 * Jede Änderung wird nur vorbereitet (`ops`) und braucht dein OK. Erkennt eine Regel den Satz nicht sicher, kommt null zurück
 * und das Modell liest die Nachricht wie gewohnt.
 */
import { berlinInstant, type Result } from '../../agents/lifepilot/tools/validate.ts'
import type { Store } from './store.ts'
import type { TaskRow } from './workspace.ts'
import type { LocalOp } from './chat-apply.ts'
import { lastUndo } from './chat-apply.ts'
import type { LocalView } from './chat-local-types.ts'
import { directoryWords, similarWord, titleMatch } from './agent-directory.ts'
import { mentionedDates, severalRequests } from './message-analysis.ts'
import { listReminders, reminderKinds, reminderRepeats, remindersBetween, type Reminder } from './reminders.ts'
import { financeChatResult, financeOverview } from './finance.ts'
import type { FinanceChat } from './finance-types.ts'
import { suggestCategory } from './categories.ts'
import { loadUni } from './uni.ts'
import { formatGrade, goalStatus, neededAverage, parseGrade, summarize } from './uni-calc.ts'
import { planningSettings } from './planning-settings.ts'
import { groceryAllergies, groceryDiets, grocerySettings } from './grocery-settings.ts'
import { personalProfile } from './personal-profile.ts'
import { holidayRegion } from './calendar-series.ts'
import { publicHoliday } from './trip-windows.ts'
import { clothingOrders } from './clothing-orders.ts'
import { outfitOverview } from './outfits.ts'
import { trip, trips } from './trips.ts'
import { applicationOverview } from './applications.ts'
import { listListings, loadJobProfile } from './jobs.ts'
import { listReplies } from './reply-mail.ts'
import { loadNews } from './news.ts'
import { overview } from './chat-overview.ts'
import { presetOf, typedQuestion } from './chat-presets.ts'
import { dateInBerlin, isDate, shiftDay } from './values.ts'

export type LocalData = LocalView & { ops?: LocalOp[], /** Austausch geht nicht als Verlauf an das Modell. */ private?: boolean,
  /** Satz, in den die nächste Antwort eingesetzt wird („Verschieb „{}“ auf morgen“). */ compose?: string,
  /** Terminvorschlag, zu dem gerade nachgefragt wird. */ draft?: Result }
export type LocalReply = { result: Result, local: LocalData, /** Baut auf dem offenen Vorschlag dieses Vorgangs auf und ersetzt ihn (Ort und Weg bleiben). */ replaces?: string }
export type Previous = { run: string, state: string, result: Result | null, local?: LocalData }
export type LocalTurn = { store: Store, text: string, today?: string, now?: Date, /** Frühere Nachrichten des Gesprächs, älteste zuerst. */ earlier?: string[], previous?: Previous, /** Satz stammt vom Modell oder ist ein fertiger Knopf: alle Regeln gelten. */ direct?: boolean }

/* ——— Bausteine ——— */
const fold = (text: string) => text.toLocaleLowerCase('de-DE').replace(/ß/gu, 'ss').normalize('NFD').replace(/[̀-ͯ]/gu, '').replace(/[„“"»«]/gu, '"').replace(/\s+/gu, ' ').trim()
const empty = (extra: Partial<Result> = {}): Result => ({ tasks: [], questions: [], ...extra })
const say = (summary: string, local: LocalData = {}): LocalReply => ({ result: empty({ summary }), local })
const ask = (question: string, choices: string[], local: LocalData = {}, summary?: string): LocalReply => ({ result: empty({ questions: [question], ...(choices.length && { choices: choices.slice(0, 5) }), ...(summary && { summary }) }), local })
const propose = (title: string, lines: string[], ops: LocalOp[], yes: string, local: LocalData = {}): LocalReply => ({ result: empty(), local: { title, lines, ops, yes, ...local } })
const quoted = (title: string) => `„${title}“`
const clock = (at: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(at))
export const longDay = (day: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(day + 'T12:00:00Z'))
export const shortDay = (day: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(day + 'T12:00:00Z'))
const near = (day: string, today: string) => day === today ? 'heute' : day === shiftDay(today, 1) ? 'morgen' : day === shiftDay(today, 2) ? 'übermorgen' : longDay(day)
const numbers: Record<string, number> = { ein: 1, eine: 1, einen: 1, einer: 1, einem: 1, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, halbe: 0.5, halben: 0.5, anderthalb: 1.5 }
const amount = (word: string) => numbers[word] ?? Number(word.replace(',', '.'))
const n = '(\\d+(?:,\\d+)?|eine[nrm]?|ein|zwei|drei|vier|funf|sechs|halben?|anderthalb)'

/** Uhrzeit im Satz („um 9“, „18 Uhr“, „19:30“, „halb acht“ bleibt dem Modell). */
export function timeIn(text: string): string | undefined {
  // „halb acht“ ist 07:30; abends sagt man es dazu.
  const half = /\bhalb\s+(\p{L}+|\d{1,2})\b/u.exec(fold(text)), late = /\b(?:abends?|nachmittags?)\b/u.test(fold(text))
  if (half) { const hour = /^\d/u.test(half[1]!) ? Number(half[1]) : hours.indexOf(half[1]!); if (hour > 0 && hour < 25) return String((hour + 23 + (late && hour < 12 ? 12 : 0)) % 24).padStart(2, '0') + ':30' }
  // „um acht“, „um neun Uhr“; „um eine Stunde“ und „um drei Tage“ sind keine Uhrzeit.
  const word = /\b(?:um|ab|gegen) (eins|zwei|drei|vier|funf|sechs|sieben|acht|neun|zehn|elf|zwolf)\b(?!\s*(?:tag|woche|stund|minut|monat))/u.exec(fold(text))
  if (word) return String((hours.indexOf(word[1]!) + (late && hours.indexOf(word[1]!) < 12 ? 12 : 0)) % 24).padStart(2, '0') + ':00'
  const m = /\b(\d{1,2})[:.](\d{2})(?!\.?\d)(?:\s*uhr)?\b|\b(\d{1,2})\s*uhr(?:\s*(\d{2}))?\b|\b(?:um|ab|gegen)\s+(\d{1,2})\b(?![:.]\d)(?!\s*(?:tag|woche|stund|minut|\.|,))/u.exec(fold(text))
  if (!m) return
  const hour = Number(m[1] ?? m[3] ?? m[5]), minute = Number(m[2] ?? m[4] ?? 0)
  return hour < 24 && minute < 60 ? String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0') : undefined
}
const hours = ['', 'eins', 'zwei', 'drei', 'vier', 'funf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwolf']
/** Genau ein genannter Tag; bei mehreren gilt der nach „auf“. */
export function dayIn(text: string, today: string): string | undefined {
  // „20.30 Uhr“ ist keine Datumsangabe.
  const found = Object.entries(mentionedDates(text.replace(/\b\d{1,2}\.\d{2}\s*uhr\b/giu, ' '), today)).filter(([, day]) => isDate(day))
  const days = [...new Set(found.map(([, day]) => day))]
  if (days.length <= 1) return days[0]
  const lower = text.toLocaleLowerCase('de-DE')
  return found.find(([phrase]) => lower.includes('auf ' + phrase) || lower.includes('auf den ' + phrase))?.[1]
}
/** „um eine Woche nach hinten“, „2 Tage später“, „eine Stunde früher“. */
function shiftIn(text: string): { days: number, minutes: number } | undefined {
  const t = fold(text), m = new RegExp(`\\b${n}\\s+(tage?n?|wochen?|stunden?|minuten?)\\b`, 'u').exec(t) // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  if (!m || !/\b(?:spater|fruher|nach hinten|nach vorne?|vorziehen|verschieb\w*|schieb\w*|verleg\w*)\b/u.test(t)) return
  const sign = /\b(?:fruher|nach vorne?|vorziehen)\b/u.test(t) ? -1 : 1, value = amount(m[1]!) * sign
  return /^tag/u.test(m[2]!) ? { days: value, minutes: 0 } : /^woche/u.test(m[2]!) ? { days: value * 7, minutes: 0 } : { days: 0, minutes: value * (/^stunde/u.test(m[2]!) ? 60 : 1) }
}

/** Wörter, die eine Änderung beschreiben, aber nie einen Eintrag benennen. */
const filler = new Set(['mach', 'mache', 'machen', 'kannst', 'konntest', 'verschieb', 'verschiebe', 'verschieben', 'schieb', 'verleg', 'verlege', 'losch', 'losche', 'loschen', 'entfern', 'entferne', 'streich', 'streiche', 'setz', 'setze',
  'fertig', 'erledigt', 'hab', 'habe', 'schon', 'gerade', 'gestern', 'endlich', 'uhr', 'das', 'es', 'wieder', 'doch', 'lieber', 'erst', 'sag', 'ab', 'um', 'nach', 'hinten', 'vorne', 'hak', 'du', 'mal', 'erinnerung', 'erinnerungen', 'alle', 'jetzt', 'eintrag', 'beginnt', 'fangt', 'fängt', 'startet', 'findet', 'geht', 'los', 'statt', 'nun', 'verlanger', 'verlangere', 'verlängere', 'verlängern', 'verkurze', 'verkürze', 'verkürzen', 'künftig', 'kunftig', 'sofort', 'zukunft', 'fallt', 'fällt', 'aus', 'stunde', 'stunden', 'minuten', 'draussen', 'draußen', 'raus', 'weg', 'durch', 'tisch', 'kasten'])
const nameWords = (text: string) => directoryWords(text).filter(word => !filler.has(word))
type Hit<T> = { item: T, score: number }
/** Beste Treffer; mehrere, wenn sie gleich gut passen. */
function best<T extends { title: string }>(items: T[], words: string[], loose = false): T[] {
  const rated: Hit<T>[] = items.map(item => {
    const score = titleMatch(words, item.title)
    if (score || !loose) return { item, score }
    const own = directoryWords(item.title).filter(word => word.length >= 4)
    return { item, score: own.some(word => words.some(other => similarWord(word, other))) ? 0.4 : 0 }
  }).filter(hit => hit.score >= (loose ? 0.4 : 0.5)).sort((a, b) => b.score - a.score)
  return rated.filter(hit => hit.score >= rated[0]!.score - 0.15).map(hit => hit.item)
}
const openTasks = (store: Store) => store.workspace.list().filter(task => task.status === 'open')
type Slot = { id: string, at: string, ends_at: string }
const slotsOf = (store: Store, id: string, now: Date) => store.db.prepare("SELECT id,at,ends_at FROM schedule WHERE task_id=? AND kind='slot' AND state<>'dismissed' AND ends_at>? ORDER BY at").all(id, now.toISOString()) as Slot[]
const inGoogle = (store: Store, id: string) => Boolean(store.db.prepare('SELECT 1 FROM google_appointment_sync g JOIN schedule s ON s.id=g.slot_id WHERE s.task_id=? AND g.removed=0').get(id))
const dayOf = (at: string) => dateInBerlin(new Date(at))
const describe = (store: Store, task: TaskRow, now: Date, today: string) => {
  const slot = slotsOf(store, task.id, now)[0]
  return slot ? `${near(dayOf(slot.at), today)}, ${clock(slot.at)}–${clock(slot.ends_at)} Uhr` : task.due_date ? `${task.kind === 'appointment' ? '' : 'Frist '}${near(task.due_date, today)}` : 'ohne Datum'
}

type Verb = 'done' | 'move' | 'delete'
const participle = /\b(?:erledigt|fertig|abgegeben|abgeschickt|abgehakt|eingereicht|gemacht|geschafft|genommen|eingenommen|angerufen|abgeholt|ge\p{L}{3,}(?:t|en)|(?:ab|an|auf|aus|ein|vor|weg|raus|mit|nach|zuruck)ge\p{L}{2,}(?:t|en)|\p{L}{3,}iert)\b/u
/** Was soll mit einem vorhandenen Eintrag geschehen? */
function verbOf(text: string): Verb | undefined {
  const t = fold(text)
  if (/\b(?:nicht|noch kein\w*|nie)\b/u.test(t) || /€|\beuro\b|\d,\d{2}\b/u.test(t)) return
  if (/\b(?:verschieb\w*|schiebe?|verlege?|verlegen|vorziehen|nach hinten|nach vorne?)\b/u.test(t)) return 'move'
  if (/\b(?:ab jetzt|ab sofort|kunftig|in zukunft)\b.*\bum\b/u.test(t) || /\b(?:verlanger|verkurz)\w*\b/u.test(t)) return 'move'
  if (/\bfallt\b.*\baus\b/u.test(t)) return 'delete'
  if (/\b(?:beginnt|fangt|startet|ist|findet|geht)\b.*\b(?:erst|doch|jetzt|schon|nun)\b.*\b(?:um|am|ab)\b/u.test(t) && !/\?\s*$/u.test(t) && !participle.test(t)) return 'move'
  if (/\b(?:losche?|loschen|entferne?|entfernen|streiche?|storniere?)\b/u.test(t) || /\bsag\w*\b.*\bab\b|\babsagen\b/u.test(t)) return 'delete'
  if (/\b(?:hake?|mache?|setze?|markiere?|melde)\b.*\b(?:ab|fertig|erledigt)\b/u.test(t) || /^(?:erledigt|fertig)\b/u.test(t)) return 'done'
  if (/\?\s*$/u.test(t) || /\b(?:muss|soll\w*|will|mochte|werde|wenn|bis)\b/u.test(t)) return
  if (/\b(?:hab|habe|haben|ist|sind|wurde)\b/u.test(t) && (participle.test(t) || /\b(?:draussen|raus|weg|durch|vom tisch|im kasten)[.!]*$/u.test(t))) return 'done'
  if (/\b(?:mache?|lege?|setze?)\b.*\b(?:auf|erst|lieber|doch)\b/u.test(t)) return 'move'
  return
}

const other = /\b(?:liste|einkaufsliste|vorrat|reise|urlaub|trip|packliste|projekt|abo|depot|rezept|serie|bewerbung|bestellung|mail|note|priorit\w*|kategorie|umbenenn\w*|benenn\w*)\b/u

/* ——— Einzelne Themen ——— */
function cancelled({ text, previous }: LocalTurn): LocalReply | null {
  if (!previous?.result?.questions.length && !previous?.local?.compose) return null
  return /^(?:ach\s+)?(?:egal|vergiss (?:es|das)|abbrechen|abbruch|schon gut|lass (?:es|mal|gut sein)|doch nicht|nicht mehr notig|hat sich erledigt)\b[^?]{0,30}$/u.test(fold(text)) ? say('Alles klar. Ich habe nichts eingetragen oder geändert.', { private: previous.local?.private }) : null
}

function takeBack({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 90 || !/\b(?:ruckgangig|undo|zurucknehmen)\b|\b(?:nimm|nehm)\b.*\bzuruck\b/u.test(t)) return null
  const last = lastUndo(store)
  if (!last) return say('Aus den letzten sieben Tagen gibt es keine Änderung aus dem Chat, die ich zurücknehmen kann. Was du direkt in einem Bereich geändert hast, nimmst du auch dort zurück.')
  return propose('Letzte Änderung zurücknehmen?', [last.title, `Übernommen ${near(dayOf(last.at), today)} um ${clock(last.at)} Uhr`], [{ op: 'undo', id: last.id }], 'Zurücknehmen', { private: true })
}

const reminderLine = (day: string, item: Reminder, today: string) => `${reminderKinds[item.kind][1]} ${item.title} · ${near(day, today)}${item.time ? ', ' + item.time + ' Uhr' : ''}${item.repeat === 'none' ? '' : ' · ' + reminderRepeats[item.repeat].toLocaleLowerCase('de-DE')}`
function reminders({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text), named = /\berinnerung(?:en)?\b/u.test(t), secret = { private: true }
  if (/\bvorher\b/u.test(t)) return null
  const all = listReminders(store)
  if (named && (/^(?:welche|was fur|zeig|liste|habe? ich|gibt es|wann|was)\b/u.test(t) || /^(?:meine |alle )?erinnerungen\??$/u.test(t)) && !/\b(?:erstell|anleg|setz)/u.test(t)) {
    const day = dayIn(text, today), week = /\b(?:nachste|kommende)\s+woche\b/u.test(t), weekday = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7
    const [first, last, label] = week ? [shiftDay(today, 7 - weekday), shiftDay(today, 13 - weekday), 'nächste Woche'] : day ? [day, day, near(day, today)]
      : /\bwoche\b/u.test(t) ? [today, shiftDay(today, 6 - weekday), 'diese Woche'] : [today, shiftDay(today, 30), 'in den nächsten 30 Tagen']
    const seen = new Set<string>(), lines: string[] = []
    if (first === today) for (const item of all) if (item.due_date < today) { seen.add(item.id); lines.push(reminderLine(item.due_date, item, today) + ' · überfällig') }
    for (const entry of remindersBetween(store, first, last).sort((a, b) => (a.day + (a.item.time ?? '99')).localeCompare(b.day + (b.item.time ?? '99')))) if (!seen.has(entry.item.id)) { seen.add(entry.item.id); lines.push(reminderLine(entry.day, entry.item, today)) }
    if (!lines.length) { const next = all.find(item => item.due_date > last); return say(`Für ${label} ist keine Erinnerung eingetragen.${next ? ` Die nächste ist ${quoted(next.title)} ${near(next.due_date, today)}.` : ''}`, { ...secret, more: ['Neue Erinnerung anlegen'] }) }
    return { result: empty(), local: { ...secret, title: `${lines.length === 1 ? 'Eine Erinnerung' : lines.length + ' Erinnerungen'} ${label}`, lines: lines.slice(0, 14), open: { page: 'Kalender', tab: 'Erinnerungen', label: 'Erinnerungen öffnen' } } }
  }
  const verb = verbOf(text)
  if (!verb || t.length > 160 || other.test(t)) return null
  const words = nameWords(text)
  if (!words.length) return named ? ask('Welche Erinnerung meinst du?', all.slice(0, 4).map(item => item.title), { ...secret, compose: verb === 'done' ? 'Erinnerung „{}“ ist erledigt' : `${verb === 'move' ? 'Verschieb' : 'Lösch'} die Erinnerung „{}“` }) : null
  const due = all.filter(item => item.due_date <= today)
  let hits = best(all, words, named)
  if (!hits.length && verb === 'done') hits = best(due, words, true)
  if (!hits.length) return named ? ask(`Ich finde keine Erinnerung, die dazu passt. Welche meinst du?`, all.slice(0, 4).map(item => item.title), { ...secret, compose: verb === 'done' ? 'Erinnerung „{}“ ist erledigt' : `${verb === 'move' ? 'Verschieb' : 'Lösch'} die Erinnerung „{}“${afterAuf(text)}` }) : null
  // Ohne das Wort „Erinnerung“ gewinnt eine ebenso gut passende Aufgabe.
  if (!named && best(openTasks(store), words).length) return null
  if (hits.length > 1) return ask('Welche Erinnerung meinst du?', hits.slice(0, 4).map(item => item.title), { ...secret, compose: verb === 'done' ? 'Erinnerung „{}“ ist erledigt' : `${verb === 'move' ? 'Verschieb' : 'Lösch'} die Erinnerung „{}“${afterAuf(text)}` })
  const item = hits[0]!, was = reminderLine(item.due_date, item, today)
  if (verb === 'done') return propose(`Erinnerung abhaken?`, [was, ...(item.repeat === 'none' ? [] : ['Danach meldet sie sich beim nächsten Mal wieder.'])], [{ op: 'reminder-done', id: item.id, revision: item.revision }], 'Abhaken', secret)
  if (verb === 'delete') return propose('Erinnerung entfernen?', [was, ...(item.repeat === 'none' ? [] : ['Das gilt für alle weiteren Male.'])], [{ op: 'reminder-remove', id: item.id, revision: item.revision }], 'Entfernen', secret)
  const shift = shiftIn(text), day = dayIn(text, today) ?? (shift?.days ? shiftDay(item.due_date, shift.days) : undefined), time = timeIn(text)
  if (!day && !time) return ask(`Auf wann soll ich ${quoted(item.title)} verschieben?`, ['Morgen', 'Übermorgen', 'Nächste Woche'], { ...secret, compose: `Verschieb die Erinnerung „${item.title}“ auf {}` })
  return propose('Erinnerung verschieben?', [`${reminderKinds[item.kind][1]} ${item.title}`, `Neu: ${near(day ?? item.due_date, today)}${time ?? item.time ? ', ' + (time ?? item.time) + ' Uhr' : ''}`, `Bisher: ${near(item.due_date, today)}${item.time ? ', ' + item.time + ' Uhr' : ''}`],
    [{ op: 'reminder', id: item.id, revision: item.revision, patch: { ...(day && { due_date: day }), ...(time && { time }) } }], 'Verschieben', secret)
}
/** Ziel eines Verschiebens für den Satz nach der Auswahl erhalten. */
const afterAuf = (text: string) => { const m = /\s(?:auf|um)\s+.+$/iu.exec(text); return m ? m[0].replace(/[.!?]+$/u, '') : '' }

function moveOps(store: Store, task: TaskRow, slot: Slot | undefined, day: string | undefined, time: string | undefined, minutes: number, now: Date): { op: LocalOp, text: string } | null {
  if (!slot) return day ? { op: { op: 'task', id: task.id, revision: task.revision, patch: { due_date: day } }, text: longDay(day) } : null
  const length = Date.parse(slot.ends_at) - Date.parse(slot.at), local = dayOf(slot.at)
  let at: string
  try { at = minutes && !time ? new Date(Date.parse(slot.at) + minutes * 60_000).toISOString() : berlinInstant((day ?? local) + 'T' + (time ?? clock(slot.at))) } catch { return null }
  const endsAt = new Date(Date.parse(at) + length).toISOString()
  // Über Mitternacht oder in der Vergangenheit: das klärt weiter das Modell.
  if (at <= now.toISOString() || dayOf(endsAt) !== dayOf(at)) return null
  return { op: { op: 'move', id: task.id, revision: task.revision, slot: slot.id, from: { day: local, start: clock(slot.at) }, date: dayOf(at), start: clock(at), end: clock(endsAt), at, endsAt }, text: `${longDay(dayOf(at))}, ${clock(at)}–${clock(endsAt)} Uhr` }
}

function bulk({ store, text, today = dateInBerlin(), now = new Date() }: LocalTurn): LocalReply | null {
  const t = fold(text), sick = /\bkrank\b/u.test(t)
  if (t.length > 160 || !/\balle[sn]?\b/u.test(t) || other.test(t) || /\berinnerung/u.test(t)) return null
  const verb = verbOf(text), overdue = /\buberfallig\w*\b/u.test(t)
  if (!verb) return null
  const open = openTasks(store)
  if (overdue) {
    const items = open.filter(task => task.kind === 'task' && task.due_date && task.due_date < today)
    if (!items.length) return say('Gerade ist keine Aufgabe überfällig.')
    const day = dayIn(text, today)
    if (verb === 'move' && !day) return ask(`Auf wann soll ich die ${items.length} überfälligen Aufgaben verschieben?`, ['Morgen', 'Übermorgen', 'Nächste Woche'], { compose: 'Verschieb alle überfälligen Aufgaben auf {}' })
    if (items.length > 30) return null
    const patch = verb === 'move' ? { due_date: day! } : { status: verb === 'done' ? 'done' as const : 'archived' as const }
    return propose(`${items.length === 1 ? 'Eine überfällige Aufgabe' : items.length + ' überfällige Aufgaben'} ${verb === 'move' ? 'auf ' + near(day!, today) + ' verschieben' : verb === 'done' ? 'abhaken' : 'entfernen'}?`,
      items.map(task => `${task.title} · seit ${shortDay(task.due_date!)}`), items.map(task => ({ op: 'task', id: task.id, revision: task.revision, patch })), verb === 'move' ? 'Alle verschieben' : verb === 'done' ? 'Alle abhaken' : 'Alle entfernen')
  }
  const from = Object.values(mentionedDates(text, today)), day = from[0]
  if (!day) return null
  const target = verb === 'move' ? dayIn(text, today) : undefined
  const entries = open.flatMap((task): { task: TaskRow, slot: Slot | undefined, only: boolean }[] => {
    const slots = slotsOf(store, task.id, now), here = slots.filter(slot => dayOf(slot.at) === day)
    return here.length ? here.map(slot => ({ task, slot, only: slots.length === 1 })) : task.due_date === day && (task.kind === 'task' || !slots.length) ? [{ task, slot: undefined, only: true }] : []
  })
  if (!entries.length || entries.length > 30 || entries.some(entry => entry.slot && inGoogle(store, entry.task.id))) return null
  const ops: LocalOp[] = [], lines: string[] = []
  for (const { task, slot, only } of entries) {
    const base = { id: task.id, revision: task.revision }
    if (verb === 'move' || sick && !slot) {
      const next = sick ? shiftDay(day, 2) : target
      if (!next || next === day) return null
      const move = moveOps(store, task, slot, next, undefined, 0, now)
      if (!move) return null
      ops.push(move.op); lines.push(`${task.title} · neu ${move.text}`)
    } else if (verb === 'done') { if (task.kind === 'task') { ops.push({ op: 'task', ...base, patch: { status: 'done' } }); lines.push(`${task.title} · erledigt`) } }
    else { ops.push(slot && !only ? { op: 'drop-slot', ...base, slot: slot.id } : { op: 'task', ...base, patch: { status: 'archived' } }); lines.push(`${task.title}${slot ? ' · ' + clock(slot.at) + ' Uhr' : ''} · entfällt`) }
  }
  if (!ops.length) return null
  const title = `${near(day, today)[0]!.toLocaleUpperCase('de-DE')}${near(day, today).slice(1)} ${verb === 'move' ? 'verschieben' : verb === 'done' ? 'abhaken' : 'freiräumen'}?`
  return { ...propose(title, lines, ops, verb === 'move' ? 'Alle verschieben' : verb === 'done' ? 'Alle abhaken' : 'Freiräumen'), result: empty(sick ? { summary: 'Gute Besserung! Absagen an andere musst du selbst verschicken; Termine aus dem Google-Kalender bleiben dort stehen.' } : {}) }
}

function rename({ store, text, today = dateInBerlin(), now = new Date() }: LocalTurn): LocalReply | null {
  const m = /^(?:bitte\s+)?(?:be|um)?nenne?\s+(?:bitte\s+)?(.+?)\s+(?:in|zu|auf)\s+(.+?)\s+um[.!]*$/iu.exec(text.trim()) ?? /^(?:bitte\s+)?benenne?\s+(.+?)\s+(?:in|zu|auf)\s+(.+?)(?:\s+um)?[.!]*$/iu.exec(text.trim())
  if (!m || text.length > 200) return null
  const title = m[2]!.replace(/^[„"‚']|[“"‘']$/gu, '').trim(), hits = best(openTasks(store), nameWords(m[1]!).filter(word => !/^(?:aufgabe|termin)/u.test(word)))
  if (!hits.length || title.length < 2) return null
  if (hits.length > 1) return ask('Welchen Eintrag meinst du?', hits.slice(0, 4).map(task => task.title), { compose: `Benenn „{}“ in „${title}“ um` })
  const task = hits[0]!
  if (inGoogle(store, task.id)) return null
  return propose('Umbenennen?', [`Neu: ${title}`, `Bisher: ${task.title}`, describe(store, task, now, today)], [{ op: 'task', id: task.id, revision: task.revision, patch: { title } }], 'Umbenennen')
}

function changeTask({ store, text, today = dateInBerlin(), now = new Date() }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 160 || other.test(t) || /\berinner/u.test(t) || /\balle[sn]?\b/u.test(t)) return null
  // Zwei Anliegen in einem Satz trennt weiterhin das Modell.
  if (/\b(?:und|dann|ausserdem)\b.*\b(?:trag|erstell|plan|setz|mach|schreib|leg|kauf|verschieb|losch|sag)\w*\b/u.test(t)) return null
  const verb = verbOf(text), pronoun = /\b(?:kannst|konntest) du (?:das|es)\b|^(?:mach|verschieb|leg) (?:das|es)\b/u.test(t)
  const words = nameWords(text), day = dayIn(text, today)
  // Vergangene Termine sind nicht mehr gemeint.
  const open = openTasks(store).filter(task => task.kind === 'task' || slotsOf(store, task.id, now).length)
  let hits = words.length ? best(open, words) : []
  // „Die Steuer ist erledigt“: ein einziger lose passender Eintrag reicht, du siehst ihn vor dem OK.
  if (!hits.length && verb && words.length) { const loose = best(open, words, true); if (loose.length === 1) hits = loose }
  if (hits.length > 1) { const days = Object.values(mentionedDates(text, today)), dated = hits.filter(task => days.some(value => slotsOf(store, task.id, now).some(slot => dayOf(slot.at) === value) || task.due_date === value)); if (dated.length === 1) hits = dated }
  const twins = new Set(hits.map(task => task.title)).size < hits.length, label = (task: TaskRow) => { const slot = slotsOf(store, task.id, now)[0], on = slot ? dayOf(slot.at) : task.due_date; return twins && on ? `${task.title} · ${longDay(on)}` : task.title }
  if (!hits.length) {
    if (!pronoun || words.length || !day && !verb) return null
    const dated = open.filter(task => task.kind === 'task').sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
    if (!dated.length) return null
    return ask(verb === 'done' ? 'Was hast du erledigt?' : verb === 'delete' ? 'Was soll ich entfernen?' : `Welche Aufgabe soll ich auf ${near(day!, today)} legen?`, dated.slice(0, 4).map(task => task.title),
      { compose: verb === 'done' ? '„{}“ ist erledigt' : verb === 'delete' ? 'Lösch „{}“' : `Verschieb „{}“ auf ${day!.split('-').reverse().join('.')}` })
  }
  if (!verb) return null
  if (hits.length > 1) return ask('Welchen Eintrag meinst du?', hits.slice(0, 4).map(label), { compose: verb === 'done' ? '„{}“ ist erledigt' : verb === 'delete' ? 'Lösch „{}“' : `Verschieb „{}“${afterAuf(text)}` })
  const task = hits[0]!, slots = slotsOf(store, task.id, now), when = describe(store, task, now, today)
  if (inGoogle(store, task.id)) return null
  const base = { id: task.id, revision: task.revision }
  if (verb === 'done') return task.kind === 'appointment' ? null : propose('Aufgabe abhaken?', [`${task.title} · ${when}`], [{ op: 'task', ...base, patch: { status: 'done' } }], 'Abhaken')
  // Bei Serien ist unklar, ob ein Termin oder alle gemeint sind.
  if (slots.length > 1) {
    const wanted = slots.find(slot => dayOf(slot.at) === (verb === 'delete' ? day : Object.values(mentionedDates(text, today)).find(value => slots.some(item => dayOf(item.at) === value))))
    if (verb === 'delete' && wanted) return propose('Diesen Termin entfernen?', [`${task.title} · ${longDay(dayOf(wanted.at))}, ${clock(wanted.at)} Uhr`, 'Die übrigen Termine der Serie bleiben.'], [{ op: 'drop-slot', ...base, slot: wanted.id }], 'Entfernen')
    if (verb === 'delete') return ask(`${quoted(task.title)} hat mehrere Termine. Welchen soll ich entfernen?`, slots.slice(0, 4).map(slot => longDay(dayOf(slot.at))), { compose: `Lösch „${task.title}“ am {}` })
    // „Verschieb das Volleyball am Samstag auf 20 Uhr“: nur dieser eine Termin der Serie.
    if (!wanted) return ask(`${quoted(task.title)} hat mehrere Termine. Welchen meinst du?`, slots.slice(0, 4).map(slot => longDay(dayOf(slot.at))), /\d/u.test(t) || day || shiftIn(text) ? { compose: `Verschieb „${task.title}“ am {}${afterAuf(text)}` } : {})
    slots.splice(0, slots.length, wanted)
  }
  if (verb === 'delete') return propose(`${task.kind === 'appointment' ? 'Termin' : 'Aufgabe'} entfernen?`, [`${task.title} · ${when}`], [{ op: 'task', ...base, patch: { status: 'archived' } }], 'Entfernen')
  const own = slots[0], stretch = /\b(verlanger|verkurz)\w*\b/u.exec(t)?.[1]
  if (stretch) {
    const by = shiftIn(text.replace(/\b(?:verlänger|verkürz)\w*/iu, 'später'))?.minutes
    if (!own || !by) return null
    const endsAt = new Date(Date.parse(own.ends_at) + by * (stretch === 'verkurz' ? -1 : 1)  * 60_000).toISOString(), on = dayOf(own.at)
    if (endsAt <= own.at || dayOf(endsAt) !== on) return null
    return propose(stretch === 'verkurz' ? 'Termin verkürzen?' : 'Termin verlängern?', [task.title, `Neu: ${longDay(on)}, ${clock(own.at)}–${clock(endsAt)} Uhr`, `Bisher: ${clock(own.at)}–${clock(own.ends_at)} Uhr`],
      [{ op: 'move', ...base, slot: own.id, from: { day: on, start: clock(own.at) }, date: on, start: clock(own.at), end: clock(endsAt), at: own.at, endsAt }], stretch === 'verkurz' ? 'Verkürzen' : 'Verlängern')
  }
  let time = timeIn(text)
  // „Dune ist schon um halb acht“ zu einem Abendtermin meint 19:30 Uhr; „07:30“ bleibt wörtlich.
  if (time && own && clock(own.at) >= '13:00' && time > '00:59' && time < '12:00' && !/\d{1,2}[:.]\d{2}|\b(?:fruh|morgens|vormittags?)\b/u.test(t)) time = String(Number(time.slice(0, 2)) + 12) + time.slice(2)
  // Der genannte Tag kann auch nur sagen, welcher Termin gemeint ist.
  const shift = shiftIn(text), wanted = day && /\bnachste[nr]?\s+(?:\p{L}+tag|mittwoch)\b/u.test(t) && day === (slots[0] ? dayOf(slots[0].at) : task.due_date) ? shiftDay(day, 7) : day, next = wanted ?? (shift?.days ? shiftDay(slots[0] ? dayOf(slots[0].at) : task.due_date ?? today, shift.days) : undefined)
  if (!next && !time && !shift) return ask(`Auf wann soll ich ${quoted(task.title)} verschieben?`, ['Morgen', 'Übermorgen', 'Nächste Woche'], { compose: `Verschieb „${task.title}“ auf {}` })
  if (task.kind === 'appointment' && !slots.length && time) return null
  const move = moveOps(store, task, slots[0], next, time, shift?.minutes ?? 0, now)
  if (!move) return null
  return propose(`${task.kind === 'appointment' ? 'Termin' : slots.length ? 'Zeitblock' : 'Frist'} verschieben?`, [task.title, 'Neu: ' + move.text, 'Bisher: ' + when], [move.op], 'Verschieben')
}

/** „und erinner mich eine Stunde vorher“ zum gerade besprochenen oder genannten Termin. */
function alert({ store, text, previous, now = new Date(), today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text), m = new RegExp(`\\berinner\\w*\\b.*?\\b${n}\\s+(minuten?|stunden?|tage?)\\s+(?:vorher|davor|vor\\b)`, 'u').exec(t) // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  if (!m || t.length > 120) return null
  const minutes = Math.round(amount(m[1]!) * (/^m/u.test(m[2]!) ? 1 : /^s/u.test(m[2]!) ? 60 : 1440))
  if (!(minutes > 0) || minutes > 14 * 1440) return null
  const label = minutes % 1440 === 0 ? `${minutes / 1440 === 1 ? 'einen Tag' : minutes / 1440 + ' Tage'} vorher` : minutes % 60 === 0 ? `${minutes === 60 ? 'eine Stunde' : minutes / 60 + ' Stunden'} vorher` : `${minutes} Minuten vorher`
  const draft = previous?.state === 'review' && previous.result?.tasks.length && previous.result.tasks.every(task => task.kind === 'appointment' && task.blocks?.length) ? previous.result : null
  const series = previous?.state === 'review' && previous.result?.skill === 'calendar_series' && !previous.result.questions.length ? previous.result : null
  if (draft || series) {
    const ops = [...(previous!.local?.ops ?? []).filter(op => op.op !== 'alert' || op.task), { op: 'alert' as const, task: null, minutes }]
    return { result: { ...(draft ?? series)!, summary: null }, local: { title: 'Mit Erinnerung', lines: [`Mitteilung ${label}`], ops, yes: 'Eintragen' }, replaces: previous!.run }
  }
  const own = previous?.state === 'accepted' ? openTasks(store).filter(task => task.run_id === previous.run && task.kind === 'appointment') : []
  const named = best(openTasks(store).filter(task => task.kind === 'appointment' && slotsOf(store, task.id, now).length), nameWords(text.replace(/\bvorher\b.*$/iu, '')).filter(word => !/^(?:erinner|stund|minut|tag|mich)/u.test(word)))
  const task = own.length === 1 ? own[0] : named.length === 1 ? named[0] : undefined
  if (!task) return null
  return propose('Erinnerung zum Termin?', [`${task.title} · ${describe(store, task, now, today)}`, `Mitteilung ${label}`], [{ op: 'alert', task: task.id, minutes }], 'Erinnern')
}

/** Was bei einem neuen Termin auffällt: Feiertag oder ein eigener Termin zur selben Zeit. */
function noticed(store: Store, start: string, minutes: number): string | null {
  const from = Date.parse(berlinInstant(start)), day = start.slice(0, 10), notes: string[] = []
  const holiday = publicHoliday(day, holidayRegion(personalProfile(store).fields.location) ?? 'HE')
  if (holiday) notes.push(`${longDay(day)} ist ein Feiertag: ${holiday}.`)
  const other = store.db.prepare("SELECT t.title,s.at,s.ends_at FROM schedule s JOIN tasks t ON t.id=s.task_id WHERE s.kind='slot' AND s.state<>'dismissed' AND t.status NOT IN ('archived','done') AND s.at<? AND s.ends_at>? ORDER BY s.at LIMIT 1").get(new Date(from + minutes * 60_000).toISOString(), new Date(from).toISOString()) as { title: string, at: string, ends_at: string } | undefined
  if (other) notes.push(`Zur selben Zeit steht schon ${quoted(other.title)} (${clock(other.at)}–${clock(other.ends_at)} Uhr).`)
  return notes.join(' ') || null
}

/** „doch lieber 11 Uhr“ zum offenen Terminvorschlag: nur Uhrzeit oder Tag ändern, die Dauer bleibt. */
function tweak({ store, text, previous, today = dateInBerlin(), now = new Date() }: LocalTurn): LocalReply | null {
  const t = fold(text), result = previous?.result, task = result?.tasks[0], block = task?.blocks?.[0]
  if (previous?.state !== 'review' || !result || result.questions.length || result.tasks.length !== 1 || task?.kind !== 'appointment' || task.blocks?.length !== 1 || !block?.minutes || block.weeks > 1 || t.length > 50) return null
  if (!/^(?:(?:ach|nein|ne|doch|lieber|besser|mach|es|das|um|auf|erst|bitte|am|heute|morgen|ubermorgen|nachste[nr]?|\p{L}+tag|mittwoch|\d{1,2}(?:[:.]\d\d)?|\d{1,2}\.\d{1,2}\.|uhr)[\s,.!]*)+$/u.test(t) || !/\b(?:doch|lieber|besser|nein|mach|auf)\b/u.test(t)) return null
  const time = timeIn(text) ?? (/\d/u.test(t) ? undefined : block.start.slice(11, 16)), day = dayIn(text, today) ?? block.start.slice(0, 10), start = `${day}T${time}`
  try { if (!time || start === block.start || berlinInstant(start) <= now.toISOString()) return null } catch { return null }
  return { result: { ...result, summary: noticed(store, start, block.minutes), tasks: [{ ...task, date: day, blocks: [{ ...block, start }] }] }, local: previous.local?.ops ? { ops: previous.local.ops, title: previous.local.title, lines: previous.local.lines, yes: previous.local.yes } : {}, replaces: previous.run }
}

const monthEnd = (day: string) => new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)), 0)).toISOString().slice(0, 10)
/** Sinnvolle Enden einer Serie als Antwortknöpfe: in drei und sechs Monaten zum Monatsende, dann ein Jahr. */
export function untilChoices(from: string): string[] {
  const label = (day: string) => 'Bis ' + new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(day + 'T12:00:00Z'))
  return [90, 180, 364].map(days => label(days === 364 ? shiftDay(from, 364) : monthEnd(shiftDay(from, days))))
}
/** „und trag das jede Woche ein“ zum offenen Terminvorschlag. */
function weekly({ text, previous, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text), result = previous?.local?.draft ?? previous?.result, task = result?.tasks[0], block = task?.blocks?.[0]
  if (previous?.state !== 'review' || !result || result.tasks.length !== 1 || !block?.minutes || task?.kind !== 'appointment' || t.length > 120) return null
  if (!/\b(?:jede woche|wochentlich|jeden (?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag))\b/u.test(t) || /\bneue?n? (?:termin|aufgabe)\b/u.test(t)) return null
  const end = dayIn(/\bbis\b(.*)$/iu.exec(text)?.[1] ?? '', today), day = block.start.slice(0, 10)
  if (!end) return { replaces: previous.run, ...ask(`Bis wann soll ${quoted(task.title)} jede Woche stattfinden?`, untilChoices(day), { compose: 'trag das jede Woche ein, {}', draft: result, ops: previous.local?.ops, title: previous.local?.title, lines: previous.local?.lines }, `${task.title} · ab ${longDay(day)}, ${block.start.slice(11, 16)} Uhr`) }
  const start = block.start.slice(11, 16), total = Number(start.slice(0, 2)) * 60 + Number(start.slice(3)) + block.minutes
  if (total >= 1440) return null
  const ops = previous.local?.ops
  return { result: empty({ skill: 'calendar_series', skillData: { seriesIntent: 'create', title: task.title, seriesKind: 'appointment', weekdays: [new Date(day + 'T12:00:00Z').getUTCDay()], startDate: day, endDate: end, startTime: start,
    endTime: String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0'), category: task.category ?? 'leisure', excludeHolidays: false, region: null } }),
    local: ops?.length ? { ops, title: previous.local?.title, lines: previous.local?.lines } : {}, replaces: previous.run }
}

function grades({ store, text }: LocalTurn): LocalReply | null {
  const t = fold(text), secret = { private: true }, open = { page: 'Unirechner', label: 'Unirechner öffnen' }
  if (t.length > 160) return null
  const credits = /\bects\b|\bcredits?\b|\bcreditpoints?\b|\bleistungspunkte\b/u.test(t) && /^(?:wie viele?|was|welche)\b/u.test(t)
  const about = credits || /\b(?:noten\w*|schnitt|durchschnittsnote|gesamtnote)\b/u.test(t)
  const got = /\b(\d(?:[.,]\d)?)\b(?!\s*(?:uhr|euro|stunden?|minuten?|liter|kg|tage?))/u.exec(t.replace(/\(.*?\)/gu, ' '))
  const enters = got && /\b(?:bekommen|geschrieben|bestanden|erhalten|note|eine|ne)\b/u.test(t) && /\b(?:in|fur)\s+[„"“‚']?\p{L}/u.test(t) && !/\b(?:brauche?|brauch|schnitt)\b/u.test(t) && !/\?$/u.test(t) && /\b(?:hab|habe|note|bekommen|trag)\b/u.test(t)
  if (!about && !enters) return null
  const { data, revision } = loadUni(store), now = summarize(data)
  if (enters) {
    const value = parseGrade(got[1]!, data.scale, false)
    const name = /(?:in|für)\s+(?:der |dem |das |die )?[„"]?(.+?)[“"]?\s*(?:\((\d+)\s*ects\)\s*)?(?:hab(?:e)?\s+ich\s+|hatte\s+ich\s+)?(?:(?:eine?|ne|die|note)\s+)*\d(?:[.,]\d)?/iu.exec(text)
    if (!name || typeof value !== 'number') return null
    const title = name[1]!.replace(/\s+(?:hab|habe|die|eine?)$/iu, '').trim(), ects = Number(/\((\d{1,2})\s*ects\)/iu.exec(text)?.[1] ?? 0)
    if (!title || title.length > 80) return null
    const hits = best(data.modules.filter(item => !item.replaced).map(item => ({ ...item, title: item.name })), directoryWords(title))
    if (hits.length > 1) return ask('Welches Modul meinst du?', hits.slice(0, 4).map(item => item.name), { ...secret, compose: `Ich hab in „{}“ eine ${got[1]} bekommen` })
    const known = hits[0]
    if (!known && !ects) return ask(`${quoted(title)} steht noch nicht im Unirechner. Wie viele ECTS hat das Modul?`, ['5 ECTS', '6 ECTS', '10 ECTS'], { ...secret, compose: `Ich hab in „${title}“ ({}) eine ${got[1]} bekommen` })
    const draft = structuredClone(data), own = draft.modules.find(item => item.id === known?.id)
    if (own) { own.grade = value; own.graded = true; own.passed = false } else draft.modules.push({ id: 'neu', name: title, ects, group: draft.groups[0]!.id, semester: 1, grade: value, graded: true, elective: false, planned: null, replaced: false, average: false, passed: false })
    const next = summarize(draft)
    return propose('Note eintragen?', [`${known?.name ?? title} · ${known?.ects ?? ects} ECTS · Note ${formatGrade(value)}`, ...(known?.grade ? [`Bisher eingetragen: ${formatGrade(known.grade)}`] : []), `Dein Schnitt: ${now.official === null ? '' : formatGrade(now.official) + ' → '}${formatGrade(next.official)}`],
      [{ op: 'grade', revision, module: known?.id ?? null, name: known?.name ?? title, ects: known?.ects ?? ects, grade: value }], 'Eintragen', secret)
  }
  if (credits && data.modules.length) return say(`Dir fehlen noch ${now.ectsOpen} ECTS. Benotet sind bisher ${now.gradedEcts} ECTS${now.official === null ? '' : ` mit einem Schnitt von ${formatGrade(now.official)}`}.`, { ...secret, open })
  if (!data.modules.length || now.official === null) return say('Im Unirechner sind noch keine Noten eingetragen. Lade dort deine Leistungsübersicht hoch oder nenn mir eine Note, zum Beispiel „In Statistik hab ich eine 1,7“.', { ...secret, open })
  const wish = /\b(?:schnitt|note|auf|von)\b.*?\b([1-4](?:[.,]\d)?)\b/u.exec(t), target = wish && /\b(?:brauch\w*|fur|ziel|schaff\w*|erreich\w*|noch)\b/u.test(t) ? Number(wish[1]!.replace(',', '.')) : /\bbrauch\w*\b/u.test(t) ? data.goal : null
  if (/\bbrauch\w*\b/u.test(t) && target === null) return ask('Welchen Schnitt möchtest du erreichen?', ['1,5', '2,0', '2,5'], { ...secret, compose: 'Welche Noten brauche ich für einen Schnitt von {}?' })
  if (target) {
    const status = goalStatus(data, target, 'actual'), needed = neededAverage(data, target, 'actual'), goal = formatGrade(target)
    return say(status === 'reached' ? needed === null || needed >= 4 ? `Der Schnitt ${goal} ist dir sicher, auch wenn du die offenen ${now.ectsOpen} ECTS nur bestehst. Aktuell stehst du bei ${formatGrade(now.official)}.` : `Du liegst mit ${formatGrade(now.official)} schon besser als ${goal}. Damit das so bleibt, brauchst du in den offenen ${now.ectsOpen} ECTS im Schnitt eine ${formatGrade(needed, 2)} oder besser.` : status === 'impossible' || needed === null
      ? `Ein Schnitt von ${goal} ist mit den offenen ${now.ectsOpen} ECTS rechnerisch nicht mehr erreichbar. Du stehst bei ${formatGrade(now.official)}.`
      : `Für ${goal} brauchst du in den offenen ${now.ectsOpen} ECTS im Schnitt eine ${formatGrade(needed, 2)} oder besser. Aktuell stehst du bei ${formatGrade(now.official)}.`, { ...secret, open })
  }
  return say(`Dein aktueller Schnitt ist ${formatGrade(now.official)}${now.exact === null ? '' : ` (genau ${formatGrade(now.exact, 2)})`}, berechnet aus ${now.gradedEcts} benoteten ECTS. Offen sind noch ${now.ectsOpen} ECTS.`, { ...secret, open, more: ['Welche Noten brauche ich für einen Schnitt von 2,0?'] })
}

function settings({ store, text }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 120) return null
  const briefing = /\b(morgen|abend|tages)?[- ]?(?:briefing|ubersicht)\b/u.exec(t)
  if (briefing && /\b(?:stell|setz|mach|schalt|verschieb|ander|andere|schick)\w*\b/u.test(t)) {
    const kind = briefing[1] === 'abend' || /\babends?\b/u.test(t) ? 'evening' as const : briefing[1] || /\bmorgens?\b/u.test(t) ? 'morning' as const : null
    const time = /\b(?:aus|ab)\b/u.test(t) && !timeIn(text) ? '' : timeIn(text)
    const word = kind === 'evening' ? 'Abendbriefing' : 'Morgenbriefing'
    if (!kind) return ask('Welches Briefing meinst du?', ['Morgenbriefing', 'Abendbriefing'], { compose: `Stell das {} ${/\b(?:auf|um)\s.+$/iu.exec(text)?.[0] ?? (time === '' ? 'aus' : 'um')}` })
    if (time === undefined) return ask(`Auf welche Uhrzeit soll ich das ${word} stellen?`, kind === 'morning' ? ['07:00 Uhr', '07:30 Uhr', '08:00 Uhr'] : ['19:00 Uhr', '20:00 Uhr', '21:00 Uhr'], { compose: `Stell das ${word} auf {}` })
    const { routine, revision } = planningSettings(store), was = routine[kind]
    if (was === time) return say(`Das ${word} ist schon ${time ? 'auf ' + time + ' Uhr eingestellt' : 'aus'}.`)
    return propose(`${word} ${time ? 'umstellen' : 'ausschalten'}?`, [`Neu: ${time ? time + ' Uhr' : 'aus'}`, `Bisher: ${was ? was + ' Uhr' : 'aus'}`], [{ op: 'briefing', revision, kind, time }], time ? 'Umstellen' : 'Ausschalten')
  }
  if (/\b(?:mach|stell|schalt|wechsel|aktivier)\w*\b/u.test(t) && /\b(?:app|design|modus|mode|lifepilot|darstellung|erscheinungsbild|oberflache)\b/u.test(t) || /^(?:bitte )?(?:mach|stell)\w* (?:es |alles |das |bitte )*(?:wieder )?(?:auf )?(?:hell|dunkel)[.!]*$/u.test(t) || /\b(?:dunkelmodus|dark ?mode|nachtmodus|hellmodus|light ?mode)\b/u.test(t)) {
    const off = /\baus\b/u.test(t), dark = /\b(?:dunkel\w*|dark|nacht\w*)\b/u.test(t), light = /\b(?:hell\w*|light)\b/u.test(t)
    if (dark === light) return null
    const theme = dark !== off ? 'dark' as const : 'light' as const
    return say(theme === 'dark' ? 'Die dunkle Darstellung ist eingeschaltet.' : 'Die helle Darstellung ist eingeschaltet.', { theme, more: [theme === 'dark' ? 'Mach die App wieder hell' : 'Mach die App wieder dunkel'] })
  }
  return null
}

function remember({ store, text }: LocalTurn): LocalReply | null {
  const t = fold(text), wants = /^(?:bitte )?(?:merke? dir|behalte?|denk (?:bitte )?dran|speicher\w*)\b[:,]?\s*/u
  const diet = (Object.keys(groceryDiets) as (keyof typeof groceryDiets)[]).find(key => key && key !== 'alles' && new RegExp(`\\b(?:${key}|${key === 'vegetarisch' ? 'vegetarier\\w*' : key === 'vegan' ? 'veganer\\w*' : key})\\b`, 'u').test(t)) // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  const me = /\bich\b/u.test(t) && !/\?$/u.test(t) && t.length <= 160
  if (!me && !wants.test(t) || /\b(?:rezept|koch\w*|outfit)\b/u.test(t)) return null
  const allergy = /\b(?:allergi\w*|unvertraglich\w*|intoleran\w*|vertrage? (?:kein\w*|nicht))\b/u.test(t) ? groceryAllergies.filter(name => t.includes(fold(name).replace(/e?n?$/u, ''))) : []
  if (diet && /\b(?:esse|bin|ernahre)\b/u.test(t) || allergy.length) {
    const now = grocerySettings(store), label = diet ? groceryDiets[diet] : ''
    if ((!diet || now.diet === diet) && allergy.every(name => now.allergies.includes(name))) return say('Das ist schon in deinen Einkaufs-Einstellungen gespeichert.', { private: true })
    return propose('In Vorrat & Einkauf speichern?', [...(diet ? [`Ernährung: ${label}`] : []), ...(allergy.length ? [`Allergien: ${allergy.join(', ')}`] : []), 'Gilt für Rezepte und Einkaufsvorschläge.'], [{ op: 'diet', revision: now.revision, ...(diet && { diet }), ...(allergy.length && { allergies: allergy }) }], 'Speichern', { private: true })
  }
  const m = /^(?:bitte\s+)?(?:merke?\s+dir|speicher\w*|behalte?)[:,]?\s*(?:bitte\s*)?[,:]?\s*(?:dass\s+)?(.+?)[.!]*$/iu.exec(text.trim())
  if (!m || !wants.test(t) || m[1]!.length < 5) return null
  // Einmaliges („Merk dir, morgen …“) ist eine Erinnerung oder Aufgabe, keine Vorliebe.
  if (Object.keys(mentionedDates(m[1]!, dateInBerlin())).length || timeIn(m[1]!) || /\b(?:passwor\w*|pin|iban|kennwort|kreditkarte)\b/u.test(t)) return /\b(?:passwor\w*|pin|iban|kennwort|kreditkarte)\b/u.test(t) ? say('Zugangsdaten und Kontonummern speichere ich nicht. Nutze dafür die App „Passwörter“ auf deinem Mac.', { private: true }) : null
  const { fields, revision } = personalProfile(store)
  if ((fields.preferences + '\n' + m[1]).length > 600) return say('In deinem Profil ist bei „Vorlieben“ kein Platz mehr. Kürze dort etwas, dann merke ich es mir.', { private: true, open: { page: 'Einstellungen', label: 'Einstellungen öffnen' } })
  // „dass ich kein Fleisch esse“ → „Ich esse kein Fleisch“
  const clause = /\bdass\s+ich\b/iu.test(text) ? /^ich\s+(.+)\s+(\p{Ll}+)$/u.exec(m[1]!) : null
  if (clause) m[1] = `Ich ${clause[2]} ${clause[1]}`
  const note = m[1]![0]!.toLocaleUpperCase('de-DE') + m[1]!.slice(1)
  return propose('In deinem Profil merken?', [note, 'Steht dann unter Profil bei „Vorlieben“.'], [{ op: 'prefer', revision, text: note }], 'Merken', { private: true })
}

const areas: [RegExp, string, string?][] = [[/\b(?:start|startseite|ubersicht)\b/u, 'Start'], [/\bkalender\b/u, 'Kalender'], [/\berinnerungen\b/u, 'Kalender', 'Erinnerungen'], [/\baufgaben\b/u, 'Aufgaben'], [/\b(?:posteingang|mails?|e-mails?|postfach)\b/u, 'Posteingang'], [/\bnews|nachrichten\b/u, 'News'],
  [/\bunirechner|noten(?:rechner)?\b/u, 'Unirechner'], [/\bprojekte?\b/u, 'Projekte'], [/\b(?:stellensuche|stellenangebote)\b/u, 'Bewerbungen', 'jobs'], [/\bbewerbungen\b/u, 'Bewerbungen'], [/\b(?:urlaubsplaner|reisen?|urlaub)\b/u, 'Urlaubsplaner'], [/\b(?:finanzen|abos|depot)\b/u, 'Finanzen & Abos'],
  [/\b(?:einkaufsliste|einkauf|vorrat)\b/u, 'Vorrat & Einkauf'], [/\bkleiderschrank\b/u, 'Outfit-Assistent', 'Kleiderschrank'], [/\b(?:outfits?|outfit-assistent|styling)\b/u, 'Outfit-Assistent'], [/\b(?:bestellungen|bestellungstracker|pakete?)\b/u, 'Bestellungstracker'], [/\beinstellungen\b/u, 'Einstellungen']]
const sections: [RegExp, string, string][] = [[/\b(?:adresse|wohnort|startpunkt|verkehrsmittel|arbeitsweg|briefings?|aufstehzeit|tagesplan)\b/u, 'Planung', 'Dort stehen Adresse, Wege und Briefing-Zeiten.'], [/\b(?:google|gmail|verbindung\w*|kalender verbinden|anmeldung)\b/u, 'Verbindungen', 'Dort verbindest du Google und siehst, ob alles läuft.'],
  [/\b(?:iphone|handy|koppel\w*|mitteilungen)\b/u, 'iPhone', 'Dort koppelst du dein iPhone und wählst, was es zeigt.'], [/\b(?:dunkel\w*|darstellung|design|modell|claude|codex|updates?|backup|sicherung)\b/u, 'Allgemein', 'Dort stehen Darstellung, KI-Anbieter und Sicherung.'], [/\b(?:profil|name|geburtstag|vorlieben|interessen|sprachen)\b/u, 'Profil', 'Dort stehen deine persönlichen Angaben.'], [/\bskills?|funktionen\b/u, 'Skills', 'Dort steht alles, was Pilot kann.']]
function navigate({ text }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length <= 90 && /^(?:wo|wie) (?:stelle?|ander\w*|finde?|trage?|sehe?|kann|andre|verbinde?|kopple?)\b/u.test(t) && !/\b(?:in|nach|zum|zur) \p{L}+(?:stadt|burg|heim)\b/u.test(t)) {
    const hit = sections.filter(([words]) => words.test(t))
    if (hit.length === 1) return say(`Das findest du in den Einstellungen unter „${hit[0]![1]}“. ${hit[0]![2]}`, { open: { page: 'Einstellungen', tab: hit[0]![1], label: `${hit[0]![1]} öffnen` } })
  }
  if (t.length > 60 || !/^(?:bitte )?(?:offne|offnen|geh(?:e)? (?:zu|zum|zur|auf|in)|spring|wechsel\w* (?:zu|zum|zur|in)|bring mich|zeig mir (?:den bereich|die seite))\b/u.test(t)) return null
  const found = areas.filter(([words]) => words.test(t))
  if (found.length !== 1) return null
  const [, page, tab] = found[0]!
  return say(`Ich habe ${quoted(tab === 'jobs' ? 'Stellensuche' : tab ?? page)} geöffnet.`, { open: { page, ...(tab && { tab }), label: `${tab === 'jobs' ? 'Stellensuche' : tab ?? page} öffnen`, now: true } })
}

function orders({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 140) return null
  const list = () => clothingOrders(store).filter(order => order.status !== 'closed' && order.status !== 'cancelled')
  if (/^(?:wo (?:ist|sind|bleib\w*)|wann komm\w*)\b.*\b(?:paket\w*|bestellung\w*|lieferung\w*|sendung\w*)\b/u.test(t)) {
    const open = list().filter(order => order.status === 'ordered' || order.status === 'shipping')
    if (!open.length) return say('Gerade ist keine Bestellung unterwegs.', { private: true, open: { page: 'Bestellungstracker', label: 'Bestellungen öffnen' } })
    return { result: empty(), local: { private: true, title: open.length === 1 ? 'Eine Bestellung ist unterwegs' : `${open.length} Bestellungen sind unterwegs`, lines: open.slice(0, 6).map(order => `${order.merchant} · ${order.items.map(item => item.draft.name).slice(0, 2).join(', ') || 'Bestellung ' + order.reference} · ${order.status === 'shipping' ? 'verschickt' : 'bestellt, noch nicht verschickt'}${order.estimatedOn ? ' · erwartet ' + near(order.estimatedOn, today) : ''}`),
      open: { page: 'Bestellungstracker', label: 'Sendungen verfolgen' } } }
  }
  if (/^(?:wo (?:ist|sind|bleib\w*)|wann (?:komm\w*|ist|sind))\b/u.test(t) || /^(?:ist|sind|kommt|kommen)\b.*\b(?:da|angekommen|unterwegs|geliefert|verschickt|heute|morgen)\b[^\p{L}]*$/u.test(t)) {
    const own = best(list().flatMap(order => order.items.map(item => ({ order, item, title: item.draft.name }))), nameWords(text).filter(word => !/^(?:wo|wann|komm|bleib|mein|endlich|angekomm|unterwegs|geliefert|verschickt|heute|morgen|da$|an$)/u.test(word)))
    if (!own.length) return null
    return { result: empty(), local: { private: true, title: own.length === 1 ? own[0]!.title : 'Deine Bestellungen', lines: own.slice(0, 4).map(({ order, item }) => `${own.length > 1 ? item.draft.name + ' · ' : ''}${order.merchant} · ${item.arrived ? 'schon angekommen' : order.status === 'shipping' ? 'verschickt' : 'bestellt'}${!item.arrived && order.estimatedOn ? ' · erwartet ' + near(order.estimatedOn, today).replace(/^am /u, '') : !item.arrived ? ' · noch kein Liefertag bekannt' : ''}`), open: { page: 'Bestellungstracker', label: 'Sendung verfolgen' } } }
  }
  const keeps = /\bbehalt\w*\b/u.test(t) && !/\?$|\bnicht\b/u.test(t)
  if (!keeps && !/\b(?:schick\w*|sende|bring\w*|geb\w*|geht|gehen)\b.*\b(?:zuruck|retour\w*)\b|\bretournier\w*\b|\bzuruckschick\w*\b/u.test(t) || /\?$/u.test(t)) return null
  const items = list().flatMap(order => order.items.filter(item => (keeps ? item.decision !== 'kept' : item.decision !== 'return' && item.decision !== 'returned' as string)).map(item => ({ order, item, title: item.draft.name })))
  if (!items.length) return null
  const words = nameWords(text).filter(word => !/^(?:schick|send|zuruck|retour|bring|geb|behalt)/u.test(word))
  const hits = words.length ? best(items, words, true) : []
  if (hits.length !== 1) return ask(`${hits.length ? '' : 'Dieses Teil finde ich in keiner offenen Bestellung. '}${keeps ? 'Welches Teil behältst du?' : 'Welches Teil schickst du zurück?'}`, (hits.length ? hits : items).slice(0, 4).map(entry => entry.title), { private: true, compose: keeps ? 'Ich behalte „{}“' : 'Ich schick „{}“ zurück' })
  const { order, item } = hits[0]!
  if (!item.arrived) return say(`${quoted(item.draft.name)} von ${order.merchant} ist noch nicht als angekommen markiert. Sobald es da ist, merke ich ${keeps ? 'deine Entscheidung' : 'die Rücksendung'} vor.`, { private: true, open: { page: 'Bestellungstracker', label: 'Bestellung öffnen' } })
  return { result: empty({ skill: 'orders', skillData: { orderIntent: 'decide', order: order.id, item: item.id, decision: keeps ? 'kept' : 'return' } }), local: { private: true } }
}

const garments: [RegExp, RegExp, string][] = [[/\b(?:jacken?|mantel|mantel\w*)\b/u, /outer/u, 'Jacken & Mäntel'], [/\bschuhe?\b|\bsneaker\b/u, /shoes/u, 'Schuhe'], [/\bhosen?\b|\bjeans\b|\brocke?\b/u, /bottom/u, 'Hosen & Röcke'],
  [/\b(?:oberteile?|pullover|hemden?|t-?shirts?|shirts)\b/u, /top/u, 'Oberteile'], [/\b(?:accessoires?|uhren?|gurtel|mutzen?|taschen?)\b/u, /accessory/u, 'Accessoires']]
function wardrobe({ store, text }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 100 || !/^(?:welche|was fur|zeig|wie viele)\b/u.test(t) || !/\b(?:hab|habe|besitze|schrank|kleiderschrank|meine)\b/u.test(t) || /\b(?:anziehen|passt|passen|kaufen|fehlt|reise|wetter)\b/u.test(t)) return null
  const kind = garments.find(([words]) => words.test(t))
  if (!kind) return null
  const all = outfitOverview(store).wardrobe.filter(item => !item.orderState && !item.saleState && kind[1].test(item.category))
  const narrow = /\b(pullover|hemd|jeans|t-?shirt|sneaker|mantel|uhr|gurtel|mutze|tasche)/u.exec(t)?.[1]?.replace('-', ''), fit = narrow ? all.filter(item => fold(item.name + ' ' + (item.garmentType ?? '')).replace(/-/gu, '').includes(narrow)) : all
  const items = fit.length ? fit : all, open = { page: 'Outfit-Assistent', tab: 'Kleiderschrank', label: 'Kleiderschrank öffnen' }
  if (!items.length) return say(`Unter ${quoted(kind[2])} ist noch nichts eingetragen.`, { private: true, open })
  return { result: empty(), local: { private: true, title: `${items.length} ${items.length === 1 ? 'Teil' : 'Teile'} · ${kind[2]}`, lines: [...items.slice(0, 12).map(item => [item.name, item.brand].filter(Boolean).join(' · ')), ...(items.length > 12 ? [`und ${items.length - 12} weitere`] : [])], open } }
}

const ordinals: Record<string, number> = { ersten: 1, zweiten: 2, dritten: 3, vierten: 4, funften: 5, sechsten: 6, siebten: 7, letzten: -1 }
function tripDay({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text), m = /\b(ersten|zweiten|dritten|vierten|funften|sechsten|siebten|letzten|\d{1,2}\.)\s+(?:reise)?tag\b/u.exec(t)
  const weekday = /\b(?:am )?(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/u.exec(t)?.[1]
  if (t.length > 140 || !m && !weekday || !/^(?:was|zeig|wie|welche)\b/u.test(t) || /\b(?:wetter|warm|kalt|anziehen|kostet?)\b/u.test(t)) return null
  const all = trips(store, today), named = all.filter(item => t.includes(fold(item.destination.split(',')[0]!))), hit = named[0] ?? (m && all.length === 1 ? all[0] : undefined)
  if (!hit) return null
  const plan = trip(store, hit.id), count = m ? ordinals[m[1]!] ?? Number.parseInt(m[1]!, 10) : plan.days.findIndex(item => fold(longDay(item.date)).startsWith(weekday!)) + 1, day = count === -1 ? plan.days.at(-1) : plan.days[count - 1], open = { page: 'Urlaubsplaner', label: 'Reiseplan öffnen' }
  if (!day && !m) return null
  if (!day) return say(`Dein Plan für ${hit.destination.split(',')[0]} hat ${plan.days.length} Tage.`, { private: true, open })
  if (!day.activities.length) return say(`Für ${longDay(day.date)} in ${hit.destination.split(',')[0]} ist noch nichts geplant.`, { private: true, open })
  return { result: empty(), local: { private: true, title: `${longDay(day.date)}: ${day.title}`, lines: day.activities.map(item => `${item.period}: ${item.text}`), open } }
}

function jobs({ store, text }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 200) return null
  const open = { page: 'Bewerbungen', tab: 'jobs', label: 'Stellensuche öffnen' }
  if (/\b(?:such\w*|find\w*|zeig\w*|gibt es)\b.*\b(?:\p{L}*stellen?|jobs?|praktik\w+|werkstud\w+)\b/u.test(t) && !/\b(?:bewerbung\w*|haltestelle)\b/u.test(t)) {
    const profile = loadJobProfile(store), found = listListings(store).filter(item => item.source === 'search').slice(0, 4)
    if (!profile.revision) return say('Dafür brauche ich einmal deine Suchkriterien: Art der Stelle, Ort und Umkreis. Du trägst sie in der Stellensuche ein, danach startest du die Suche auch von hier.', { open })
    const place = profile.criteria.mode === 'radius' && profile.criteria.place ? `im Umkreis von ${profile.criteria.place}` : 'landesweit'
    return { result: empty({ summary: `Ich suche mit deinen gespeicherten Kriterien ${place}. Die Suche läuft im Netz und startet erst mit deinem Klick.` }), local: { ...(found.length && { title: 'Zuletzt gefunden', lines: found.map(item => `${item.title} · ${item.company}${item.location ? ' · ' + item.location : ''}`) }), search: 'jobs', open } }
  }
  if (/\b(?:anschreiben|motivationsschreiben|bewerbungsschreiben)\b/u.test(t) && /\b(?:schreib\w*|erstell\w*|mach\w*|brauch\w*|verfass\w*)\b/u.test(t)) {
    const words = directoryWords(text), listing = listListings(store).find(item => titleMatch(words, item.company) >= 0.5), application = applicationOverview(store).items.find(item => titleMatch(words, item.company) >= 0.5)
    const firm = listing?.company ?? application?.company
    return say(listing ? `Die Stelle ${quoted(listing.title)} bei ${listing.company} ist schon in deiner Stellensuche. Dort erstellst du das Anschreiben aus deinem Lebenslauf mit einem Klick und lädst es als PDF oder Word-Datei.`
      : `Das Anschreiben erstellt die Stellensuche aus deinem Lebenslauf und der Ausschreibung. Füg dort den Link oder Text der Stelle${firm ? ' bei ' + firm : ''} ein, dann ist es mit einem Klick fertig.`, { open: { ...open, label: 'Anschreiben erstellen' } })
  }
  return null
}

function mailReply({ store, text }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 140 || !/\b(?:antwort\w*|beantwort\w*)\b/u.test(t) || !/\b(?:mails?|e-mails?|nachricht)\b/u.test(t) || /\b(?:welche|wer|wartet|warten)\b/u.test(t)) return null
  const all = listReplies(store), words = nameWords(text).filter(word => !/^(?:schreib|antwort|beantwort|mail|letzt|wichtig|nachricht|entwurf)/u.test(word)), open = { page: 'Posteingang', label: 'Posteingang öffnen' }
  if (!all.length) return say('Gerade wartet keine Mail auf eine Antwort von dir. Neue Mails erkenne ich nach dem nächsten Abruf.', { private: true, open, more: ['Prüf meine Mails'] })
  const hits = words.length ? all.filter(item => words.some(word => directoryWords(item.sender + ' ' + item.subject).some(other => similarWord(word, other)))) : [], item = hits[0] ?? all[0]!
  if (words.length && !hits.length) return ask('Welche Mail meinst du?', all.slice(0, 4).map(entry => `${entry.sender}: ${entry.subject}`.slice(0, 58)), { private: true, compose: 'Schreib eine Antwort auf die Mail „{}“' })
  return { result: empty(), local: { private: true, title: 'Antwort vorbereiten', lines: [`Von ${item.sender}`, item.subject], mail: { id: item.id, subject: item.subject, sender: item.sender, suggestions: item.suggestions }, open } }
}

function news({ store, text }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 100 || !/\b(?:news|nachrichten|neues|schlagzeilen|neuigkeiten)\b/u.test(t) || /\b(?:depot|aktien?|position\w*|mail\w*|bestellung|projekt\w*)\b/u.test(t) || Object.values(loadNews(store)?.categories ?? {}).some(items => items.length)) return null
  return say('Dein News-Briefing ist noch leer. Im Bereich News wählst du deine Themen und holst mit einem Klick die aktuellen Meldungen; danach beantworte ich Fragen dazu auch hier.', { open: { page: 'News', label: 'News holen' } })
}

function cancelSubscription({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (t.length > 100 || !/\bkundig\w*\b/u.test(t) || !/\b(?:abo\w*|vertrag|mitgliedschaft)\b/u.test(t) || /\?$/u.test(t)) return null
  const entries = financeOverview(store, today.slice(0, 7), today).entries.filter(item => item.kind === 'subscription'), words = nameWords(text).filter(word => !/^(?:kundig|abo|vertrag|mitglied)/u.test(word)), open = { page: 'Finanzen & Abos', label: 'Abos öffnen' }
  const hit = best(entries, words, true)[0]
  if (!words.length && entries.length > 1) return ask('Welches Abo meinst du?', entries.slice(0, 4).map(item => item.title), { compose: 'Kündige das Abo {}' })
  if (!hit) return say(`${words.length ? 'Dieses Abo steht nicht in deinen Finanzen. ' : ''}Kündigen musst du beim Anbieter selbst, das kann ich nicht für dich abschicken. Trag das Abo ein, dann erinnere ich dich rechtzeitig an die Frist.`, { open, more: ['Erinner mich morgen an die Kündigung'] })
  const cost = (hit.cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
  return { result: empty({ summary: 'Kündigen musst du beim Anbieter selbst, das kann ich nicht für dich abschicken. Das weiß ich über das Abo:' }), local: { title: hit.title, lines: [`${cost} ${hit.cycle === 'yearly' ? 'im Jahr' : 'im Monat'}`, ...(hit.renewal ? [`Verlängert sich am ${longDay(hit.renewal)}`] : []), ...(hit.noticeDays ? [`Kündigungsfrist ${hit.noticeDays} Tage`] : [])], open, more: [`Erinner mich morgen an die Kündigung von ${hit.title}`], private: true } }
}

const units: Record<string, string> = { l: 'l', liter: 'l', ml: 'ml', g: 'g', gramm: 'g', kg: 'kg', kilo: 'kg', packung: 'Packung', packungen: 'Packungen', flasche: 'Flasche', flaschen: 'Flaschen', dose: 'Dose', dosen: 'Dosen', becher: 'Becher', stuck: 'Stück', glas: 'Glas', glaser: 'Gläser', beutel: 'Beutel', bund: 'Bund' }
/** „Setz 2 Liter Milch, 6 Eier und Butter auf die Liste“. Beim kleinsten Zweifel liest das Modell. */
function shopping({ text }: LocalTurn): LocalReply | null {
  const m = /^(?:bitte\s+)?(?:setz\p{L}*|schreib\p{L}*|pack\p{L}*|tu)\s+(?:bitte\s+|noch\s+|mir\s+)*(.+?)\s+auf\s+(?:die|meine)\s+(?:einkaufs)?liste[.!]*$/iu.exec(text)
  if (!m || /\b(?:alles|zutaten|rezept|fehlt|fehlende|das|es|packliste|wieder|weg)\b/iu.test(m[1]!)) return null
  const items = m[1]!.split(/\s*,\s*(?=\D|\d+\s)|\s+und\s+/iu).map(part => {
    const found = /^(?:(\d+(?:,\d+)?|eine?n?|zwei|drei|vier)\s*(?:x\s*)?)?(?:(\p{L}+)\s+)?(.+)$/iu.exec(part.trim())
    if (!found) return null
    const unit = found[2] && units[fold(found[2])], name = (unit ? found[3]! : [found[2], found[3]].filter(Boolean).join(' ')).trim(), count = found[1] && (/^\d/u.test(found[1]) ? found[1] : String(numbers[fold(found[1])] ?? ''))
    return !name || name.length > 40 || name.split(' ').length > 3 || /\d/u.test(name) ? null : { name: name[0]!.toLocaleUpperCase('de-DE') + name.slice(1), quantity: count ? `${count} ${unit || 'Stück'}` : null, status: null }
  })
  if (!items.length || items.length > 20 || items.some(item => !item)) return null
  return { result: empty({ skill: 'grocery', skillData: { groceryIntent: 'shop_add', title: null, items: items as NonNullable<typeof items[number]>[], steps: [], totalCents: null, onHand: [] } }), local: {} }
}

/** „Was soll ich morgen in der Uni anziehen?“ führt direkt ins Styling-Studio; nur die eine übliche Rückfrage bleibt. */
function outfit({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  // „an“ allein genügt nur nach „ziehe ich“; „Was steht heute an?“ ist keine Kleiderfrage.
  const m = /^was\s+(?:(?:soll|kann|könnte)\s+)?(?:ich\s+)?(.*?)\s*(?:anziehen|tragen)\s*\?*$/iu.exec(text) ?? /^was\s+zieh\p{L}*\s+ich\s+(.*?)\s*an\s*\?*$/iu.exec(text)
  if (!m || text.length > 80) return null
  let day = dayIn(text, today)
  const occasion = m[1]!.replace(/(?<!\p{L})(?:heute|morgen|übermorgen|am\s+\p{L}+tag|am\s+mittwoch|früh|abend)(?!\p{L})/giu, ' ').replace(/\s+/gu, ' ').trim().replace(/^(?:in\s+(?:der|die)|im|ins|zum|zur|für\s+(?:den|die|das)|auf\s+(?:der|die|dem)|bei\s+(?:der|dem))\s+/iu, '')
  if (/\d|\b(?:bei|wenn|mit|und|reise|urlaub)\b/iu.test(occasion) || occasion.split(' ').length > 2) return null
  // Ohne genannten Tag zählt der nächste passende Termin („zum Vorstellungsgespräch“).
  if (!day && occasion) day = openTasks(store).filter(task => task.kind === 'appointment' && titleMatch(directoryWords(occasion), task.title) >= 0.5).flatMap(task => slotsOf(store, task.id, new Date()).map(slot => dayOf(slot.at))).sort()[0]
  day ??= today
  return { result: empty({ skill: 'outfit', skillData: { place: null, date: day, occasion: occasion || null, anchorStep: 'decision', anchor: null, daypart: null }, questions: ['Willst du ein bestimmtes Teil anziehen?'], choices: ['Ja', 'Nein'] }), local: {} }
}

/** „Was hab ich dieses Jahr für Tanken ausgegeben?“ aus den eigenen Buchungen, ohne sie an ein Modell zu geben. */
function spending({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const t = fold(text), m = /^(?:was|wie ?viel(?: geld)?) (?:hab|habe|haben)\b.*\bfur (.+?) (?:ausgegeben|bezahlt)\b/u.exec(t) ?? /^(?:was|wie ?viel(?: geld)?) (?:hab|habe)\b.*\bausgegeben\b.*\bfur (.+?)\??$/u.exec(t)
  const total = !m && /^(?:was|wie ?viel(?: geld)?) (?:hab|habe|haben) (?:ich|wir)(?: (?:schon|bisher|insgesamt|denn))*(?: (?:(im|diesen|letzten) (\p{L}+)))?(?: (?:schon|bisher|insgesamt))* ausgegeben\??$/u.exec(t)
  if (total) {
    const now = today.slice(0, 7), named = ['januar', 'februar', 'marz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'].indexOf(total[2] ?? '') + 1
    if (total[2] && !named && !/^monat$/u.test(total[2])) return null
    const own = `${today.slice(0, 4)}-${String(named).padStart(2, '0')}`, month = named ? own > now ? `${Number(today.slice(0, 4)) - 1}${own.slice(4)}` : own : total[1] === 'letzten' ? shiftDay(now + '-01', -1).slice(0, 7) : now
    return say(financeChatResult(store, { financeIntent: 'budget', month } as FinanceChat, today), { private: true, open: { page: 'Finanzen & Abos', label: 'Finanzen öffnen' } })
  }
  if (!m || t.length > 110) return null
  const year = /\b(?:dieses|diesem|im) jahr\b/u.test(t), before = /\bletzte[nrms]* monat\b/u.test(t), month = today.slice(0, 7), last = shiftDay(month + '-01', -1).slice(0, 7)
  const months = year ? Array.from({ length: Number(month.slice(5)) }, (_, i) => `${month.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`) : [before ? last : month]
  const words = directoryWords(m[1]!).filter(word => !/^(?:dies|letzt|monat|jahr|bisher|mein)/u.test(word))
  if (!words.length || /\b(?:reise|urlaub|depot|sparplan)\b/u.test(t)) return null
  const hits = months.flatMap(key => financeOverview(store, key, today).entries.filter(item => item.kind !== 'income' && directoryWords(item.title + ' ' + item.category).some(own => words.some(word => similarWord(word, own)))).map(item => ({ item, key })))
  const label = year ? 'dieses Jahr' : before ? 'im letzten Monat' : 'diesen Monat', name = m[1]!.replace(/\b(?:dieses|diesen|letzten)\b.*$/u, '').trim(), open = { page: 'Finanzen & Abos', label: 'Finanzen öffnen' }
  const euro = (cents: number) => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }), shown = new RegExp(`(?<!\\p{L})${name.replace(/[^\p{L} -]/gu, '').slice(0, 40)}(?!\\p{L})`, 'iu').exec(text)?.[0] ?? name // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  if (!hits.length) return say(`Für ${quoted(shown)} ist ${label} keine Ausgabe eingetragen.`, { private: true, open })
  const cost = ({ item }: typeof hits[number]) => item.cycle === 'yearly' && !item.date ? Math.round(item.cents / 12) : item.cents
  return { result: empty(), local: { private: true, title: `${euro(hits.reduce((sum, hit) => sum + cost(hit), 0))} für ${shown} ${label}`, lines: [...hits.slice(-8).map(hit => `${hit.item.date ? hit.item.date.split('-').reverse().join('.') : hit.key.split('-').reverse().join('.')} · ${hit.item.title} · ${euro(cost(hit))}`), ...(hits.length > 8 ? [`und ${hits.length - 8} weitere`] : [])], open } }
}

function help({ text }: LocalTurn): LocalReply | null {
  if (!/^(?:was kannst du(?: alles| so| fur mich tun)?|hilfe|was geht hier|wobei kannst du (?:mir )?helfen)[?! .]*$/u.test(fold(text))) return null
  return { result: empty({ summary: 'Schreib einfach, was ansteht, auch mehrere Dinge auf einmal. Bevor sich etwas ändert, frage ich nach deinem OK.' }), local: { title: 'Das kann ich für dich erledigen', lines: ['Termine, Serien und Aufgaben anlegen, verschieben, abhaken, entfernen', 'Erinnerungen und deinen Tag planen', 'Wege mit Bus und Bahn, Auto oder Rad heraussuchen', 'Einkaufsliste, Vorrat und Rezepte', 'Ausgaben, Abos und Depot', 'Noten und Schnitt, Projekte und Bewerbungen', 'Mails prüfen und Antworten entwerfen', 'Reisen, Outfits und Rücksendungen'],
    more: ['Was steht heute an?', 'Plan mir morgen den Tag', 'Welche Erinnerungen habe ich diese Woche?'] } }
}

const privateLife = /^(?:zahnarzt|arzt|hausarzt|hautarzt|augenarzt|frauenarzt|physio\p{L}*|friseur|frisor|massage|sport|joggen|laufen|schwimmen|yoga|training|fussball|tennis|kino|konzert|theater|brunch|fruhstuck|mittagessen|abendessen|essen|kaffee|treffen|party|geburtstag|spieleabend|einkaufen|putzen|kochen|besichtigung|werkstatt)\b/u
/** „Morgen 15 Uhr Friseur“: Tag, Uhrzeit und ein kurzer Titel. Alles mit Ort, Betrag, Verb oder zweitem Wunsch liest weiter das Modell. */
function appointment({ store, text, today = dateInBerlin(), now = new Date() }: LocalTurn): LocalReply | null {
  if (text.length > 110 || /[?€\n;]|https?:/u.test(text)) return null
  let rest = ' ' + text.trim().replace(/[.!]+$/u, '').replace(/^(?:bitte\s+)?trag\p{L}*\s+(?:mir\s+|bitte\s+)*(.+?)\s+ein$/iu, '$1') + ' ', minutes: number | undefined
  const cut = (pattern: RegExp) => { const m = pattern.exec(rest); if (m) rest = rest.slice(0, m.index) + ' ' + rest.slice(m.index + m[0].length); return m }
  const at = (hour: string, minute?: string) => Number(hour) < 24 && Number(minute ?? 0) < 60 ? Number(hour) * 60 + Number(minute ?? 0) : undefined
  const span = cut(/\s(?:von\s+)?(\d{1,2})(?::(\d{2}))?(?:\s*uhr)?\s*(?:bis|–|-)\s*(\d{1,2})(?::(\d{2}))?\s*uhr(?=\s)/iu)
  let start = span ? at(span[1]!, span[2]) : undefined
  if (span) { const end = at(span[3]!, span[4]); if (start === undefined || end === undefined || end <= start) return null; minutes = end - start }
  else {
    const length = cut(/\s(?:für\s+)?(?:(eine\s+halbe|halbe|eine\s+dreiviertel|anderthalb|eineinhalb|eine|\d{1,3}(?:,5)?|zwei|drei|vier)\s+(stunden?|minuten?|std\.?|min\.?))(?=\s)/iu)
    if (length) { const n = fold(length[1]!), hour = /^s/iu.test(length[2]!), value = /halbe$/u.test(n) ? 0.5 : /dreiviertel/u.test(n) ? 0.75 : /^(?:anderthalb|eineinhalb)$/u.test(n) ? 1.5 : n === 'eine' ? 1 : ({ zwei: 2, drei: 3, vier: 4 } as Record<string, number>)[n] ?? Number(n.replace(',', '.')); minutes = Math.round(value * (hour ? 60 : 1)) }
    const until = cut(/\s(?:für\s+)?bis\s+(?:um\s+)?(\d{1,2})(?::(\d{2}))?(?:\s*uhr)?(?=\s)/iu), clockwise = cut(/\s(?:um\s+|ab\s+)?(\d{1,2})(?::(\d{2}))?\s*uhr(?=\s)|\sum\s+(\d{1,2})(?::(\d{2}))?(?=\s)/iu)
    if (!clockwise) return null
    start = at(clockwise[1] ?? clockwise[3]!, clockwise[2] ?? clockwise[4])
    if (until) { const end = at(until[1]!, until[2]); if (start === undefined || end === undefined || end <= start) return null; minutes = end - start }
  }
  const day = dayIn(rest, today)
  if (!day || start === undefined || minutes !== undefined && (minutes < 5 || minutes > 720)) return null
  for (const phrase of Object.keys(mentionedDates(rest, today)).sort((a, b) => b.length - a.length)) { const i = rest.toLocaleLowerCase('de-DE').indexOf(phrase.toLocaleLowerCase('de-DE')); if (i >= 0) rest = rest.slice(0, i) + ' ' + rest.slice(i + phrase.length) }
  const title = rest.replace(/\s+(?:am|den|um)(?=\s)/giu, ' ').replace(/\s+/gu, ' ').replace(/^[\s,]+|[\s,]+$/gu, '')
  // Nur ein Hauptwort, höchstens mit „mit Name“; alles andere ist mehr als ein einfacher Termin.
  if (!/^\p{Lu}[\p{L}-]{2,}(?:\s+mit\s+\p{Lu}[\p{L}-]+)?$/u.test(title) || /^(?:Erinner|Klausur|Prüfung|Vorstellungsgespräch|Flug|Reise|Urlaub|Abgabe|Frist|Wecker|Verschieb|Lösch)/u.test(title)) return null
  const category = suggestCategory(title, '') ?? (privateLife.test(fold(title)) ? 'leisure' as const : null)
  if (!category) return null
  const from = `${day}T${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`
  try { if (berlinInstant(from) <= now.toISOString()) return null } catch { return null }
  if (!minutes) return ask(`Wie lange dauert ${quoted(title)} am ${longDay(day)}?`, ['30 Minuten', '45 Minuten', '1 Stunde', '2 Stunden'], { compose: `${title} am ${day.split('-').reverse().join('.')} um ${from.slice(11)} Uhr für {}` })
  return { result: empty({ skill: 'appointment', summary: noticed(store, from, minutes), tasks: [{ title, doneWhen: 'Termin wahrgenommen', steps: [], evidence: title, kind: 'appointment', date: day, category, blocks: [{ start: from, minutes, weeks: 1 }] }] }), local: {} }
}

function bare({ text }: LocalTurn): LocalReply | null {
  const t = fold(text)
  if (/^(?:bitte )?(?:trag|leg|erstell|mach)\w* (?:mir )?(?:bitte )?(?:einen|nen|einen neuen|neuen) termin(?: ein| an)?[.!]*$/u.test(t)) return ask('Was für ein Termin ist es, und wann?', ['Arzttermin', 'Treffen', 'Lernen', 'Sport'])
  if (/^neue erinnerung(?: anlegen)?[.!]*$/u.test(t)) return ask('Woran soll ich dich erinnern, und wann?', [], { private: true, compose: 'Erinner mich {}' })
  return null
}

/** Selbst getippte Fragen dazu versteht das Modell besser als eine feste Regel. */
const byModel = new Set<(turn: LocalTurn) => LocalReply | null>([orders, outfit])
const handlers: [(turn: LocalTurn) => LocalReply | null, LocalView['area']?][] = [[cancelled], [takeBack, 'tasks'], [help], [navigate], [settings], [alert, 'calendar'], [weekly, 'calendar'], [tweak, 'calendar'], [grades, 'uni'], [rename, 'tasks'], [bulk, 'tasks'], [reminders, 'reminders'], [orders, 'orders'], [changeTask, 'tasks'], [remember, 'profile'], [wardrobe, 'wardrobe'], [tripDay, 'travel'], [jobs, 'jobs'], [mailReply, 'inbox'], [news], [cancelSubscription, 'money'], [spending, 'money'], [shopping, 'shop'], [outfit], [appointment, 'calendar'], [bare]]

/** Antwort ohne Modell oder null. */
export function localReply(turn: LocalTurn): LocalReply | null {
  const text = turn.text.trim()
  if (!text || text.length > 200 || text.includes('\n')) return null
  const run = (input: string) => { for (const [handler, area] of handlers) { if (byModel.has(handler) && !turn.direct && input === text && typedQuestion(text)) continue; const reply = handler({ ...turn, text: input }); if (reply) return area ? { ...reply, local: { ...reply.local, area } } : reply } return null }
  if (presetOf(text)) { const fixed = overview(turn); if (fixed) return fixed }
  const compose = turn.previous?.local?.compose
  if (compose) {
    const stop = cancelled(turn)
    if (stop) return stop
    if (text.length <= 80 && !/\?$/u.test(text)) { const filled = run(compose.replace('{}', () => text.replace(/[.!]+$/u, ''))); if (filled) return keepPrivate(filled, turn) }
  }
  if (severalRequests(text)) return null
  const reply = run(text)
  return reply && keepPrivate(reply, turn)
}
const keepPrivate = (reply: LocalReply, turn: LocalTurn): LocalReply => turn.previous?.local?.private && turn.previous.local.compose ? { ...reply, local: { ...reply.local, private: true } } : reply
