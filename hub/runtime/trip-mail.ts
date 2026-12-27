import { createHash, randomUUID } from 'node:crypto'
import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { dateInBerlin } from './values.ts'
import { changeTrip, trip, trips } from './trips.ts'
import type { Trip } from './trip-types.ts'
import { readBookingMail, type TravelMail } from './booking-mail.ts'
import type { MailBooking, OpenMailBooking } from './trip-extra-types.ts'

type Row = { id: string, data: string, trip_id: string | null, booking_id: string | null, state: 'open' | 'added' | 'dismissed' }
const inside = (current: Pick<Trip, 'draft'>, entry: MailBooking) => entry.date >= current.draft.start && (entry.until ?? entry.date) <= current.draft.end
/** Passt eine Buchung zu genau einer Reise, steht sie dort. Bei mehreren möglichen Reisen entscheidest du selbst. */
export function matchTrip(store: Store, entry: MailBooking) {
  const fitting = trips(store).map(row => trip(store, row.id)).filter(current => inside(current, entry))
  return fitting.length === 1 ? fitting[0] : undefined
}
function attach(store: Store, row: Row, entry: MailBooking, target: Trip) {
  const same = target.bookings.find(old => old.kind === entry.kind && (entry.reference && old.reference === entry.reference && old.date === entry.date || old.name.toLowerCase() === entry.name.toLowerCase() && old.date === entry.date))
  let booking = same?.id
  if (!same) {
    // Hin- und Rückflug teilen sich eine Buchungsnummer; damit beide Platz haben, trägt der zweite einen Zusatz.
    const taken = Boolean(entry.reference) && target.bookings.some(old => old.kind === entry.kind && old.reference === entry.reference)
    const next = changeTrip(store, target.id, target.revision, { kind: 'booking', booking: { ...entry, reference: taken ? entry.reference + ' (' + entry.date + ')' : entry.reference, status: 'confirmed' } }, undefined, 'mail')
    booking = next.bookings.at(-1)!.id
  }
  store.db.prepare("UPDATE trip_mail_bookings SET state='added',trip_id=?,booking_id=? WHERE id=?").run(target.id, booking!, row.id)
}
/** Trägt offene Buchungen ein, sobald es eine passende Reise gibt, auch wenn die Reise erst später angelegt wird. */
export function attachMailBookings(store: Store) {
  let added = 0
  for (const row of store.db.prepare("SELECT * FROM trip_mail_bookings WHERE state='open'").all() as Row[]) {
    const entry = JSON.parse(row.data) as MailBooking, target = matchTrip(store, entry)
    if (!target) continue
    try { attach(store, row, entry, target); added++ } catch (error) { if (!(error instanceof Problem)) throw error }
  }
  return added
}
export function scanBookingMails(store: Store, mails: TravelMail[], account: string, today = dateInBerlin()) {
  let found = 0
  for (const mail of mails) {
    const read = readBookingMail(mail)
    if (!read) continue
    if (read.cancelled) {
      for (const row of store.db.prepare("SELECT * FROM trip_mail_bookings WHERE json_extract(data,'$.reference')=?").all(read.cancelled) as Row[]) {
        if (row.state === 'added' && row.trip_id && row.booking_id) {
          const current = trip(store, row.trip_id), booking = current.bookings.find(entry => entry.id === row.booking_id)
          if (booking && booking.status !== 'cancelled') changeTrip(store, current.id, current.revision, { kind: 'booking-status', item: booking.id, status: 'cancelled' })
        }
        store.db.prepare("UPDATE trip_mail_bookings SET state='dismissed' WHERE id=?").run(row.id)
      }
      // Gmail liefert Neues zuerst: Die Stornierung muss sich merken lassen, bevor die Bestätigung gelesen wird.
      const key = createHash('sha256').update(JSON.stringify(['cancelled', account, read.cancelled])).digest('hex')
      store.db.prepare("INSERT OR IGNORE INTO trip_mail_bookings (id,source_key,data,state,created) VALUES (?,?,?,'dismissed',?)").run(randomUUID(), key, JSON.stringify({ cancelled: read.cancelled }), new Date().toISOString())
      continue
    }
    for (const entry of read.bookings) {
      if ((entry.until ?? entry.date) < today) continue
      if (entry.reference && store.db.prepare("SELECT 1 FROM trip_mail_bookings WHERE json_extract(data,'$.cancelled')=?").get(entry.reference)) continue
      const source = createHash('sha256').update(JSON.stringify(['booking', account, entry.kind, entry.reference || entry.name.toLowerCase(), entry.date])).digest('hex')
      found += Number(store.db.prepare("INSERT OR IGNORE INTO trip_mail_bookings (id,source_key,data,state,created) VALUES (?,?,?,'open',?)").run(randomUUID(), source, JSON.stringify(entry), new Date().toISOString()).changes)
    }
  }
  return { found, added: attachMailBookings(store) }
}
export function openMailBookings(store: Store, today = dateInBerlin()): OpenMailBooking[] {
  return (store.db.prepare("SELECT * FROM trip_mail_bookings WHERE state='open' ORDER BY json_extract(data,'$.date')").all() as Row[])
    .map(row => ({ id: row.id, ...JSON.parse(row.data) as MailBooking })).filter(entry => (entry.until ?? entry.date) >= today).slice(0, 30)
}
export function decideMailBooking(store: Store, id: string, target?: string) {
  const row = store.db.prepare("SELECT * FROM trip_mail_bookings WHERE id=? AND state='open'").get(id) as Row | undefined
  if (!row) throw new Problem(404, 'Diese Buchung ist nicht mehr offen.')
  if (target) attach(store, row, JSON.parse(row.data) as MailBooking, trip(store, target))
  else store.db.prepare("UPDATE trip_mail_bookings SET state='dismissed' WHERE id=?").run(id)
  return openMailBookings(store)
}
export const searchedRecently = (store: Store, id: string) => String(store.db.prepare('SELECT searched FROM trip_mail_searches WHERE trip_id=?').get(id)?.searched ?? '') > new Date(Date.now() - 12 * 3_600_000).toISOString()
export const markSearched = (store: Store, id: string) => { store.db.prepare('INSERT INTO trip_mail_searches (trip_id,searched) VALUES (?,?) ON CONFLICT(trip_id) DO UPDATE SET searched=excluded.searched').run(id, new Date().toISOString()) }
