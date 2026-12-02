/**
 * Kalendereinladungen (text/calendar, invite.ics): Beginn, Ende, Titel, Ort und Beitritts-Link,
 * Zeiten in Europe/Berlin umgerechnet. Nur lesen, nichts ausführen.
 */
import { meetingLink } from './mail-thread.ts'

export type CalendarInvite = { title: string, date: string, time: string, endDate: string, end: string, location: string, link: string, cancelled: boolean }

const windowsZones: Record<string, string> = {
  'W. Europe Standard Time': 'Europe/Berlin', 'Central Europe Standard Time': 'Europe/Budapest', 'Romance Standard Time': 'Europe/Paris',
  'Central European Standard Time': 'Europe/Warsaw', 'GMT Standard Time': 'Europe/London', 'Greenwich Standard Time': 'Atlantic/Reykjavik',
  'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago', 'Mountain Standard Time': 'America/Denver',
  'Pacific Standard Time': 'America/Los_Angeles', 'US Mountain Standard Time': 'America/Phoenix', 'Alaskan Standard Time': 'America/Anchorage',
  'Hawaiian Standard Time': 'Pacific/Honolulu', 'Atlantic Standard Time': 'America/Halifax', 'E. South America Standard Time': 'America/Sao_Paulo',
  'India Standard Time': 'Asia/Kolkata', 'China Standard Time': 'Asia/Shanghai', 'Tokyo Standard Time': 'Asia/Tokyo', 'Singapore Standard Time': 'Asia/Singapore',
  'AUS Eastern Standard Time': 'Australia/Sydney', 'Arabian Standard Time': 'Asia/Dubai', 'Russian Standard Time': 'Europe/Moscow',
  'FLE Standard Time': 'Europe/Kiev', 'GTB Standard Time': 'Europe/Bucharest', 'E. Europe Standard Time': 'Europe/Chisinau', 'UTC': 'UTC',
}

/** Zeilen entfalten (RFC 5545: Fortsetzungszeilen beginnen mit Leerzeichen oder Tab). */
function unfold(raw: string) { return raw.replace(/\r\n/gu, '\n').replace(/\n[ \t]/gu, '').split('\n') }
const unescape = (value: string) => value.replace(/\\n/giu, '\n').replace(/\\([,;\\])/gu, '$1').trim()

function zoneOffset(ms: number, zone: string): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(new Date(ms)).map(part => [part.type, part.value]))
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second)) - ms
}
function validZone(zone: string) { try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); return true } catch { return false } }

/** Lokale Wanduhrzeit in einer Zone → Zeitpunkt. Ohne bekannte Zone: feste Verschiebung aus VTIMEZONE. */
function instant(value: string, tzid: string, fallbackOffset: (month: number) => number | undefined): number | undefined {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/u.exec(value.trim())
  if (!match) return
  const [, y, mo, d, h = '00', mi = '00', s = '00', utc] = match
  const wall = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s))
  if (utc) return wall
  const zone = windowsZones[tzid] ?? (validZone(tzid) ? tzid : '')
  if (zone) { let guess = wall - zoneOffset(wall, zone); guess = wall - zoneOffset(guess, zone); return guess }
  const offset = fallbackOffset(Number(mo))
  return offset === undefined ? wall - zoneOffset(wall, 'Europe/Berlin') : wall - offset
}

function berlinParts(ms: number) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(ms)).map(part => [part.type, part.value]))
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

export function parseInvite(raw: string): CalendarInvite | undefined {
  if (!/BEGIN:VEVENT/iu.test(raw) || raw.length > 400_000) return
  const lines = unfold(raw)
  const method = lines.find(line => /^METHOD:/iu.test(line))?.slice(7).trim().toUpperCase() ?? ''
  // Verschiebungen aus VTIMEZONE (STANDARD/DAYLIGHT) als Ersatz, falls die Zone unbekannt ist.
  const offsets: { kind: string, minutes: number }[] = []
  let block = ''
  for (const line of lines) {
    if (/^BEGIN:(STANDARD|DAYLIGHT)/iu.test(line)) block = line.slice(6).toUpperCase()
    else if (/^END:(STANDARD|DAYLIGHT)/iu.test(line)) block = ''
    else if (block && /^TZOFFSETTO:/iu.test(line)) {
      const m = /([+-])(\d{2})(\d{2})/u.exec(line)
      if (m) offsets.push({ kind: block, minutes: (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) })
    }
  }
  const fallback = (month: number) => {
    const daylight = offsets.find(item => item.kind === 'DAYLIGHT'), standard = offsets.find(item => item.kind === 'STANDARD')
    const pick = daylight && month >= 4 && month <= 10 ? daylight : standard ?? daylight
    return pick ? pick.minutes * 60_000 : undefined
  }
  const start = lines.findIndex(line => /^BEGIN:VEVENT/iu.test(line))
  const end = lines.findIndex((line, index) => index > start && /^END:VEVENT/iu.test(line))
  const event = lines.slice(start + 1, end < 0 ? undefined : end)
  const field = (name: string) => event.find(line => { const head = line.slice(0, name.length + 1).toUpperCase(); return head === name + ':' || head === name + ';' })
  const value = (line?: string) => line ? unescape(line.slice(line.indexOf(':') + 1)) : ''
  const tz = (line?: string) => /TZID=("?)([^;:"]+)\1/iu.exec(line ?? '')?.[2] ?? ''
  const startLine = field('DTSTART'), endLine = field('DTEND')
  if (!startLine) return
  const begin = instant(value(startLine), tz(startLine), fallback)
  if (begin === undefined) return
  const finish = endLine ? instant(value(endLine), tz(endLine), fallback) : undefined
  const from = berlinParts(begin), to = finish !== undefined && finish > begin ? berlinParts(finish) : { date: from.date, time: '' }
  const description = value(field('DESCRIPTION'))
  const link = value(field('X-MICROSOFT-SKYPETEAMSMEETINGURL')) || meetingLink(description) || meetingLink(value(field('LOCATION'))) || ''
  return {
    title: value(field('SUMMARY')).slice(0, 100), date: from.date, time: /T/u.test(value(startLine)) ? from.time : '', endDate: to.date, end: to.time,
    location: value(field('LOCATION')).slice(0, 120), link: /^https:\/\//u.test(link) ? link.slice(0, 600) : '',
    cancelled: method === 'CANCEL' || /^STATUS:CANCELLED/imu.test(event.join('\n')),
  }
}
