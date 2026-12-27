/** Liest Buchungsbestätigungen lokal aus: Unterkunft oder Fahrt, Zeitraum, Uhrzeit, Adresse und Nummer. Es geht nichts an ein Modell. */
import { isDate } from './values.ts'
import type { MailBooking } from './trip-extra-types.ts'

export type TravelMail = { from: string, subject: string, text: string, reservations?: MailBooking[] }
export type ReadBooking = { bookings: MailBooking[], cancelled?: string }
const confirmed = /buchungsbestätigung|reservierungsbestätigung|reisebestätigung|(?:buchung|reservierung|aufenthalt|unterkunft)[^\n]{0,40}\bbestätigt\b|(?:booking|reservation|stay|trip) (?:is |has been )?confirm(?:ed|ation)|confirmed:? your (?:booking|reservation|stay)|\be-?ticket\b|itinerary|flugbestätigung/iu
const cancelled = /storniert|stornierung|cancell?ed|cancell?ation/iu
/** Nur solche Betreffzeilen rechtfertigen es, die ganze Mail zu lesen. */
export const travelSubject = (subject: string) => confirmed.test(subject) || cancelled.test(subject) && /buchung|reservierung|booking|reservation/iu.test(subject)

const months = ['jan', 'feb', 'mär', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez']
const english: Record<string, number> = { mar: 3, may: 5, oct: 10, dec: 12, mrz: 3, mae: 3 }
const two = (value: string | number) => String(value).padStart(2, '0')
const monthOf = (word: string) => { const start = word.toLowerCase().slice(0, 3); return english[start] ?? months.indexOf(start) + 1 }
export function mailDate(value: string) {
  const iso = /\b(20\d\d)-(\d\d)-(\d\d)/u.exec(value), dotted = /\b(\d{1,2})[./](\d{1,2})[./](20\d\d)\b/u.exec(value)
  const written = /\b(\d{1,2})\.?\s+(\p{L}{3,10})\.?,?\s+(20\d\d)\b/u.exec(value), american = /\b(\p{L}{3,10})\.?\s+(\d{1,2}),?\s+(20\d\d)\b/u.exec(value)
  const day = iso ? iso[0] : dotted ? `${dotted[3]}-${two(dotted[2]!)}-${two(dotted[1]!)}` : written && monthOf(written[2]!) ? `${written[3]}-${two(monthOf(written[2]!))}-${two(written[1]!)}`
    : american && monthOf(american[1]!) ? `${american[3]}-${two(monthOf(american[1]!))}-${two(american[2]!)}` : ''
  return isDate(day) ? day : ''
}
const clock = (value: string) => { const match = /\b([01]?\d|2[0-3])[:.]([0-5]\d)(?!\d|\.\d)/u.exec(value); return match ? two(match[1]!) + ':' + match[2] : '' }
const squeeze = (value: string, limit: number) => value.replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, limit)

let countries: string[] | undefined
/** Booking.com nennt erst Ort und Land, dann die Straße. Für die Karte steht die Straße vorn. */
export function streetFirst(address: string) {
  countries ??= (() => { const names = [new Intl.DisplayNames(['de'], { type: 'region' }), new Intl.DisplayNames(['en'], { type: 'region' })], found: string[] = []
    for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const code = String.fromCharCode(a, b); for (const name of names) { const label = name.of(code); if (label && label !== code) found.push(label) } }
    return found.sort((x, y) => y.length - x.length) })()
  const comma = address.indexOf(', ')
  if (comma < 0) return address
  const rest = address.slice(comma + 2), country = countries.find(name => rest.toLowerCase().startsWith(name.toLowerCase() + ' '))
  return country ? `${rest.slice(country.length + 1).trim()}, ${address.slice(0, comma)}, ${country}` : address
}

/** Fluggesellschaften, Bahn und Hotels legen oft maschinenlesbare Reservierungen (schema.org) in die Mail. */
export function reservationsFromMarkup(html: string): MailBooking[] {
  const found: MailBooking[] = []
  const visit = (node: unknown, depth = 0): void => {
    if (depth > 4 || found.length >= 8 || !node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.slice(0, 20).forEach(entry => visit(entry, depth + 1))
    const row = node as Record<string, any>, type = String(row['@type'] ?? ''), target = row.reservationFor ?? {}
    if (row['@graph']) visit(row['@graph'], depth + 1)
    if (/cancel/iu.test(String(row.reservationStatus ?? ''))) return
    const name = (value: any) => squeeze(typeof value === 'string' ? value : String(value?.name ?? value?.iataCode ?? ''), 100)
    const reference = squeeze(String(row.reservationNumber ?? row.reservationId ?? ''), 40)
    if (/^(?:Lodging|Hotel)Reservation$/u.test(type)) {
      const from = String(row.checkinTime ?? row.checkinDate ?? ''), to = String(row.checkoutTime ?? row.checkoutDate ?? ''), a = target.address
      const location = typeof a === 'string' ? a : [a?.streetAddress, [a?.postalCode, a?.addressLocality].filter(Boolean).join(' '), typeof a?.addressCountry === 'string' ? a.addressCountry : a?.addressCountry?.name].filter(Boolean).join(', ')
      if (mailDate(from) && mailDate(to) && name(target)) found.push({ kind: 'stay', name: name(target), date: mailDate(from), until: mailDate(to), time: /T/u.test(from) ? clock(from.split('T')[1]!) : '', location: squeeze(location, 200), reference })
    } else if (/^(?:Flight|Train|Bus)Reservation$/u.test(type)) {
      const start = String(target.departureTime ?? ''), number = squeeze([target.airline?.iataCode, target.flightNumber ?? target.trainNumber ?? target.busNumber].filter(Boolean).join(' '), 30)
      const origin = name(target.departureAirport ?? target.departureStation ?? target.departureBusStop), location = name(target.arrivalAirport ?? target.arrivalStation ?? target.arrivalBusStop)
      if (mailDate(start) && origin && location) found.push({ kind: 'transport', name: squeeze(`${type.startsWith('Flight') ? 'Flug' : type.startsWith('Train') ? 'Zug' : 'Bus'} ${number}`.trim() + ' nach ' + location, 120), date: mailDate(start), time: clock(start.split('T')[1] ?? ''), origin, location, reference })
    }
  }
  for (const match of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/giu)) { try { visit(JSON.parse(match[1]!)) } catch { /* unlesbar: Text reicht */ } }
  return found
}

const labelled = (lines: string[], label: RegExp) => {
  const index = lines.findIndex(line => label.test(line))
  return index < 0 ? undefined : { index, value: (lines[index]!.replace(label, '').trim() || lines[index + 1] || '').trim() }
}
export function readBookingMail(mail: TravelMail): ReadBooking | undefined {
  if (!travelSubject(mail.subject)) return
  const lines = mail.text.split(/\r?\n/u).map(line => squeeze(line, 400)).filter(line => line && !line.startsWith('>')), flat = lines.join(' ')
  const reference = /(?:bestätigungs|buchungs|reservierungs|auftrags)[- ]?(?:nummer|code|nr\.?)\s*[:#]?\s*([A-Z0-9][A-Z0-9.-]{4,24})\b|(?:confirmation|booking|reservation) (?:number|code|reference|id)\s*[:#]?\s*([A-Z0-9][A-Z0-9.-]{4,24})\b|\bReservierung:\s*([A-Z0-9]{6})\b/iu.exec(flat)?.slice(1).find(Boolean) ?? ''
  if (cancelled.test(mail.subject)) return reference ? { bookings: [], cancelled: reference } : undefined
  if (mail.reservations?.length) return { bookings: mail.reservations }
  // Ryanair: „Nach Porto FR1234 Berlin - Porto 10/12/2026 Abflugzeit - 13:20 …“
  if (/@(?:[a-z0-9-]+\.)*ryanair(?:mail|email)?\.com>?\s*$/iu.test(mail.from)) {
    const flights = [...flat.matchAll(/(?:Nach|To) (.{2,60}?) (FR ?\d{2,4}|RK ?\d{2,4}) (.{2,60}?) - (.{2,60}?) (\d{1,2}\/\d{1,2}\/20\d\d) (?:Abflugzeit|Departure time) - (\d\d:\d\d)/giu)]
    const bookings = flights.flatMap((flight): MailBooking[] => mailDate(flight[5]!) ? [{ kind: 'transport', name: `Flug ${flight[2]} nach ${squeeze(flight[4]!, 70)}`, date: mailDate(flight[5]!), time: flight[6]!, origin: 'Flughafen ' + squeeze(flight[3]!, 80), location: 'Flughafen ' + squeeze(flight[4]!, 80), reference }] : [])
    if (bookings.length) return { bookings: bookings.filter((entry, index) => bookings.findIndex(other => other.name === entry.name && other.date === entry.date) === index) }
  }
  // Unterkünfte: An- und Abreise stehen mit fester Bezeichnung im Text (Booking.com, Airbnb, viele Hotels).
  const arrival = labelled(lines, /^(?:anreise|check-?in|ankunft|arrival)\b\s*:?/iu), departure = labelled(lines, /^(?:abreise|check-?out|departure)\b\s*:?/iu)
  const date = arrival && mailDate(arrival.value), until = departure && mailDate(departure.value)
  if (!date || !until || until <= date) return
  const place = labelled(lines, /^(?:lage|adresse|address|location|standort)\b\s*:?/iu)
  const more = place ? lines.slice(lines[place.index]!.replace(/^(?:lage|adresse|address|location|standort)\b\s*:?/iu, '').trim() ? place.index : place.index + 1).slice(0, 3) : []
  const stop = more.findIndex((line, index) => index > 0 && /^(?:telefon|phone|kontakt|contact|e-?mail|stornier|cancell|karte|map|route)/iu.test(line))
  const address = streetFirst(squeeze((stop > 0 ? more.slice(0, stop) : more.slice(0, 1)).join(' ').replace(/^(?:lage|adresse|address|location|standort)\b\s*:?/iu, ''), 200))
  const title = squeeze(/bestätigt\s*[:–-]\s*(.+)$|confirmed\s*[:–-]\s*(.+)$/iu.exec(mail.subject)?.slice(1).find(Boolean) ?? /^(.{3,80}?)\s+[-–]\s+(?:buchungs|reservierungs)bestätigung/iu.exec(mail.subject)?.[1] ?? '', 120)
  return { bookings: [{ kind: 'stay', name: title || 'Unterkunft', date, until, time: clock(arrival.value.replace(/.*20\d\d/u, '')), location: address, reference }] }
}
