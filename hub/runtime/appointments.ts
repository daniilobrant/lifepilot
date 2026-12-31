/*
 * Termin anlegen wie im Apple Kalender: Titel, Ort, ganztägig oder mit Beginn und Ende, Wiederholen (bis zu einem Datum),
 * Hinweis 1 und 2, Startpunkt und Verkehrsmittel für den Weg, Kategorie und Notiz. Gilt nur in LifePilot (kein Zurückschreiben).
 * Wiederkehrende Termine mit Uhrzeit nutzen die vorhandenen Kalenderserien; ganztägige Wiederholungen werden einzeln angelegt.
 */
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { categoryLabels, suggestCategory, type Category } from './categories.ts'
import { dateInBerlin, isDate, shiftDay } from './values.ts'
import { reminderAlerts } from './reminders.ts'
import { saveEventPlace } from './event-places.ts'
import { planningSettings } from './planning-settings.ts'
import { adoptSeries, prepareSeries } from './calendar-series.ts'
import { holidayName, homeRegion, restsOnHolidays } from './holiday-rule.ts'

export const appointmentRepeats = { none: 'Nie', daily: 'Täglich', weekdays: 'An Werktagen', weekly: 'Wöchentlich' } as const
type Repeat = keyof typeof appointmentRepeats
const clock = (value: unknown) => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(value) ? value : ''
const line = (value: unknown, limit: number) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/gu, ' ').trim().slice(0, limit) : ''
const alertOk = (value: unknown) => value === null || value === undefined || reminderAlerts.some(([minutes]) => minutes === value)

export type AppointmentInput = { title?: unknown, date?: unknown, allDay?: unknown, start?: unknown, end?: unknown, repeat?: unknown, until?: unknown,
  alert1?: unknown, alert2?: unknown, category?: unknown, note?: unknown, place?: unknown, origin?: unknown, originPlace?: unknown, mode?: unknown }

/** Legt den Termin (oder die Serie) an und gibt die Kennung des Termins zurück. */
export function createAppointment(store: Store, input: AppointmentInput, actor = 'ui', today = dateInBerlin()) {
  const title = line(input.title, 120)
  if (!title) throw new Problem(400, 'Der Termin braucht einen Titel.')
  const date = input.date
  if (!isDate(date)) throw new Problem(400, 'Wähle einen gültigen Tag.')
  const allDay = input.allDay === true
  const start = allDay ? '' : clock(input.start), end = allDay ? '' : clock(input.end)
  if (!allDay && (!start || !end || end <= start)) throw new Problem(400, 'Das Ende muss nach dem Beginn liegen.')
  const repeat: Repeat = typeof input.repeat === 'string' && Object.hasOwn(appointmentRepeats, input.repeat) ? input.repeat as Repeat : 'none'
  const until = repeat === 'none' ? null : input.until
  if (repeat !== 'none' && (!isDate(until) || until < date || Date.parse(until) - Date.parse(date) > 366 * 86_400_000)) throw new Problem(400, 'Wähle, bis wann sich der Termin wiederholt (höchstens ein Jahr).')
  if (!alertOk(input.alert1) || !alertOk(input.alert2)) throw new Problem(400, 'Wähle einen gültigen Hinweis.')
  const category: Category | null = typeof input.category === 'string' && Object.hasOwn(categoryLabels, input.category) ? input.category as Category : suggestCategory(title, '')
  const note = line(input.note, 360)
  return store.transaction(() => {
    let taskIds: string[] = []
    if (repeat !== 'none' && !allDay) {
      const weekday = new Date(date + 'T12:00:00Z').getUTCDay()
      const weekdays = repeat === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : repeat === 'weekdays' ? [1, 2, 3, 4, 5] : [weekday]
      const change = prepareSeries(store, { seriesIntent: 'create', title, seriesKind: 'appointment', weekdays, startDate: date, endDate: until as string,
        startTime: start, endTime: end, category: category ?? 'leisure', excludeHolidays: false, region: null }, today)
      const made = adoptSeries(store, null as never, change, actor, true)!
      taskIds = [made]
      if (note) { const task = store.workspace.get(made); store.workspace.update(task.id, task.revision, { detail: note }, actor) }
    } else {
      const days: string[] = [date]
      if (repeat !== 'none') for (let day = shiftDay(date, 1); day <= (until as string) && days.length < 120; day = shiftDay(day, 1)) {
        const weekday = new Date(day + 'T12:00:00Z').getUTCDay()
        if (repeat === 'daily' || repeat === 'weekdays' && weekday >= 1 && weekday <= 5 || repeat === 'weekly' && weekday === new Date(date + 'T12:00:00Z').getUTCDay()) days.push(day)
      }
      // Ganztägige Serien für Arbeit und Uni: Feiertage bleiben frei.
      if (repeat !== 'none' && restsOnHolidays(category)) {
        const region = homeRegion(store), open = days.filter(day => !holidayName(day, region))
        if (!open.length) throw new Problem(400, 'In diesem Zeitraum liegen nur Feiertage.')
        days.splice(0, days.length, ...open)
      }
      for (const day of days) {
        const task = store.workspace.add(null, { title, detail: note, kind: 'appointment', date: day, category }, actor)
        if (!allDay) store.workspace.addSchedule(task.id, 'slot', berlinInstant(day + 'T' + start), berlinInstant(day + 'T' + end), actor, true)
        taskIds.push(task.id)
      }
    }
    // Hinweise: Zeitpunkt minus Vorlauf (ganztägig: 9 Uhr am Tag), nur in der Zukunft.
    const alerts = [input.alert1, input.alert2].filter((value): value is number => typeof value === 'number')
    if (alerts.length) {
      const insert = store.db.prepare('INSERT OR IGNORE INTO event_alerts (task_id,at,minutes) VALUES (?,?,?)')
      for (const id of taskIds) {
        const slots = store.db.prepare("SELECT at FROM schedule WHERE task_id=? AND kind='slot' AND state<>'dismissed'").all(id) as { at: string }[]
        const moments = slots.length ? slots.map(slot => slot.at) : [berlinInstant(store.workspace.get(id).due_date + 'T09:00')]
        for (const moment of moments) for (const minutes of alerts) {
          const at = new Date(Date.parse(moment) - minutes * 60_000).toISOString()
          if (at > new Date().toISOString()) insert.run(id, at, minutes)
        }
      }
    }
    const place = input.place as { label?: unknown } | null | undefined
    if (place && typeof place === 'object' && line(place.label, 160))
      for (const id of taskIds) saveEventPlace(store, planningSettings(store), id, { place, origin: input.origin, originPlace: input.originPlace, mode: input.mode })
    return { id: taskIds[0]!, count: taskIds.length }
  })
}

/**
 * Tag oder Uhrzeit eines eigenen Termins ändern. Bei Serien zählt nur der gezeigte Tag („from“ ist der gesehene Beginn).
 * Termine, die LifePilot nach Google übertragen hat, verschiebt weiterhin Pilot, damit beide Kalender gleich bleiben.
 */
export function moveAppointment(store: Store, id: string, input: { from?: unknown, date?: unknown, start?: unknown, end?: unknown }, actor = 'ui') {
  const task = store.workspace.get(id), from = input.from as { day?: unknown, start?: unknown } | undefined
  const date = input.date, start = clock(input.start), end = clock(input.end)
  if (!isDate(date)) throw new Problem(400, 'Wähle einen gültigen Tag.')
  if ((start || end) && (!start || !end || end <= start)) throw new Problem(400, 'Das Ende muss nach dem Beginn liegen.')
  const slots = store.db.prepare("SELECT id,at,ends_at FROM schedule WHERE task_id=? AND kind='slot' AND state<>'dismissed' ORDER BY at").all(id) as { id: string, at: string, ends_at: string }[]
  store.transaction(() => {
    if (!slots.length) {
      if (task.due_date !== date) store.workspace.update(id, task.revision, { due_date: date }, actor)
      if (start) store.workspace.addSchedule(id, 'slot', berlinInstant(date + 'T' + start), berlinInstant(date + 'T' + end), actor, true)
      return
    }
    if (!start) throw new Problem(400, 'Gib Beginn und Ende an.')
    const seen = isDate(from?.day) && clock(from?.start) ? berlinInstant(from.day + 'T' + clock(from.start)) : ''
    const slot = slots.length === 1 ? slots[0]! : slots.find(row => Date.parse(row.at) === Date.parse(seen))
    if (!slot) throw new Problem(409, 'Dieser Termin wurde am Mac inzwischen verschoben.')
    if (store.db.prepare("SELECT 1 FROM google_appointment_sync WHERE slot_id=? AND event_id IS NOT NULL AND removed=0").get(slot.id)) throw new Problem(409, 'Dieser Termin steht auch in Google. Verschieb ihn mit Pilot, dann ändern sich beide.')
    const at = berlinInstant(date + 'T' + start), until = berlinInstant(date + 'T' + end)
    if (at === slot.at && until === slot.ends_at) return
    store.workspace.moveSlot(slot.id, id, slot.at, slot.ends_at, at, until, actor, true)
    if (slots.length === 1 && task.due_date !== date) store.workspace.update(id, store.workspace.get(id).revision, { due_date: date }, actor)
    // Hinweise wandern mit: gleicher Vorlauf, neuer Zeitpunkt, nur in der Zukunft.
    const alerts = store.db.prepare('SELECT minutes FROM event_alerts WHERE task_id=?').all(id) as { minutes: number }[]
    for (const minutes of new Set(alerts.map(row => row.minutes))) {
      store.db.prepare('DELETE FROM event_alerts WHERE task_id=? AND at=? AND sent=0').run(id, new Date(Date.parse(slot.at) - minutes * 60_000).toISOString())
      const next = new Date(Date.parse(at) - minutes * 60_000).toISOString()
      if (next > new Date().toISOString()) store.db.prepare('INSERT OR IGNORE INTO event_alerts (task_id,at,minutes) VALUES (?,?,?)').run(id, next, minutes)
    }
  })
}

/** Fällige Termin-Hinweise (für die Mitteilungen). */
export function dueEventAlerts(store: Store, at = new Date()) {
  return store.db.prepare(`SELECT a.task_id,a.at,a.minutes,t.title,
      (SELECT s.at FROM schedule s WHERE s.task_id=t.id AND s.kind='slot' AND s.at>a.at ORDER BY s.at LIMIT 1) AS start
    FROM event_alerts a JOIN tasks t ON t.id=a.task_id WHERE a.sent=0 AND a.at<=? AND t.status='open'`).all(at.toISOString()) as
    { task_id: string, at: string, minutes: number, title: string, start: string | null }[]
}
export const markEventAlert = (store: Store, taskId: string, at: string) => store.db.prepare('UPDATE event_alerts SET sent=1 WHERE task_id=? AND at=?').run(taskId, at)
