import { randomUUID } from 'node:crypto'
import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { trip } from './trips.ts'
import type { TripDocument } from './trip-extra-types.ts'

/** Unterlagen zu Buchungen liegen nur in der lokalen Datenbank, werden mitgesichert und nie an ein Modell oder ins Netz gegeben. */
export const documentLimit = 10 * 1024 * 1024
const total = 60 * 1024 * 1024
export function documentType(data: Buffer) {
  return data.subarray(0, 5).toString('ascii') === '%PDF-' ? 'application/pdf' : data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff ? 'image/jpeg'
    : data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'image/png' : ''
}
export function tripDocuments(store: Store, id: string): TripDocument[] {
  return store.db.prepare('SELECT id,booking_id AS booking,name,type,size FROM trip_documents WHERE trip_id=? ORDER BY created').all(id) as TripDocument[]
}
export function addTripDocument(store: Store, id: string, booking: string, name: string, data: Buffer) {
  const current = trip(store, id), type = documentType(data)
  if (booking && !current.bookings.some(entry => entry.id === booking)) throw new Problem(404, 'Buchung nicht gefunden.')
  if (!type) throw new Problem(415, 'Wähle ein PDF, JPEG oder PNG.')
  if (data.length > documentLimit) throw new Problem(413, 'Die Datei darf höchstens 10 MB groß sein.')
  const used = store.db.prepare('SELECT count(*) AS count, coalesce(sum(size),0) AS size FROM trip_documents WHERE trip_id=?').get(id)
  if (Number(used?.count) >= 40 || Number(used?.size) + data.length > total) throw new Problem(409, 'Für diese Reise sind höchstens 40 Unterlagen mit zusammen 60 MB möglich.')
  const clean = name.replace(/[\p{Cc}\p{Cf}/\\:"<>|?*]+/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 120) || 'Unterlage'
  store.db.prepare('INSERT INTO trip_documents (id,trip_id,booking_id,name,type,size,data,created) VALUES (?,?,?,?,?,?,?,?)').run(randomUUID(), id, booking, clean, type, data.length, data, new Date().toISOString())
  return tripDocuments(store, id)
}
export function tripDocument(store: Store, id: string) {
  const row = store.db.prepare('SELECT name,type,data FROM trip_documents WHERE id=?').get(id)
  if (!row) throw new Problem(404, 'Unterlage nicht gefunden.')
  return { name: String(row.name), type: String(row.type), data: Buffer.from(row.data as Uint8Array) }
}
export function removeTripDocument(store: Store, id: string, item: string) {
  if (!store.db.prepare('DELETE FROM trip_documents WHERE trip_id=? AND id=?').run(id, item).changes) throw new Problem(404, 'Unterlage nicht gefunden.')
  return tripDocuments(store, id)
}
