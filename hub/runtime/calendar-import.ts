/*
 * Termine aus Google und dem Mac-Kalender als eigene LifePilot-Termine übernehmen (Import, nur in eine Richtung).
 * Danach sind sie in LifePilot bearbeitbar wie jeder eigene Termin; Änderungen gehen nie zurück an Google oder den Mac.
 * Doppelte (gleicher Termin aus mehreren Quellen oder schon in LifePilot, auch mit anderem Titel) werden nur einmal geführt.
 * Ändert sich ein unbearbeiteter Termin an der Quelle, zieht LifePilot nach; selbst bearbeitete oder entfernte bleiben, wie du sie hast.
 */
import { randomUUID } from 'node:crypto'
import type { Store } from './store.ts'
import { suggestCategory, type Category } from './categories.ts'
import { dateInBerlin, shiftDay } from './values.ts'
import { trips } from './trips.ts'
import { addReminder, looksLikeReminder } from './reminders.ts'

export type ExternalItem = { source: 'google' | 'mac', id: string, title: string, start: string, end: string, allDay: boolean, location?: string }
type ImportRow = { key: string, task_id: string, fingerprint: string, revision: number, at: string | null, ends_at: string | null, state: string, location: string | null }

const words = (title: string) => new Set(title.toLocaleLowerCase('de-DE').normalize('NFD').replace(/[̀-ͯ]/gu, '')
  .split(/[^\p{L}\p{N}]+/u).filter(word => word.length >= 3 && !['und', 'der', 'die', 'das', 'mit', 'von', 'vorlesung', 'termin', 'sws', 'immer', 'wise', 'sose'].includes(word)))
const minute = (iso: string) => new Date(iso).toISOString().slice(0, 16)
/** Gleicher Termin? Gleicher Beginn und (gleiches Ende oder ein gemeinsames Wort im Titel). „Arbeit“ 8–16 Uhr = „Werkstudent · Arbeit“ 8–16 Uhr. */
export function sameAppointment(a: { title: string, start: string, end?: string | null }, b: { title: string, start: string, end?: string | null }) {
  if (minute(a.start) !== minute(b.start)) return false
  if (a.end && b.end && minute(a.end) === minute(b.end)) return true
  const left = words(a.title), right = words(b.title)
  return [...left].some(word => right.has(word)) || a.title.trim().toLocaleLowerCase('de-DE') === b.title.trim().toLocaleLowerCase('de-DE')
}
const sameDay = (a: { title: string, day: string }, b: { title: string, day: string }) => a.day === b.day && [...words(a.title)].some(word => words(b.title).has(word))

export function guessCategory(title: string, location = ''): Category {
  const found = suggestCategory(title, location)
  if (found) return found
  if (/\b(?:werkstudent|arbeit|meeting|büro|schicht)/iu.test(title)) return 'work'
  if (/\b(?:vorlesung|übung|tutorium|thesis|bachelor|master|hochschule|klausur)/iu.test(title)) return 'university'
  return 'leisure'
}

/** Tage eines ganztägigen Termins (Ende ist bei Google exklusiv), höchstens 21. */
function allDays(item: ExternalItem) {
  const first = item.start.slice(0, 10), last = item.end.slice(0, 10) > first ? shiftDay(item.end.slice(0, 10), -1) : first
  const days: string[] = []
  for (let day = first; day <= last && days.length < 21; day = shiftDay(day, 1)) days.push(day)
  return days
}

/**
 * Gleicht die Termine im Zeitraum ab. `items` sind alle Termine aus Google und dem Mac in diesem Zeitraum.
 * Gibt zurück, welche Quell-Schlüssel jetzt in LifePilot vertreten sind (für die Anzeige: diese nicht zusätzlich als fremde Termine zeigen).
 */
const berlinClock = (iso: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
export function importCalendar(store: Store, items: ExternalItem[], from: string, through: string, now = new Date(), complete = true) {
  const result = { created: 0, updated: 0, archived: 0 }
  store.transaction(() => {
    const rows = new Map((store.db.prepare('SELECT * FROM calendar_imports').all() as ImportRow[]).map(row => [row.key, row]))
    const imported = new Set([...rows.values()].map(row => row.task_id))
    // Eigene LifePilot-Termine (nicht importiert) im Zeitraum: gegen diese wird nicht doppelt importiert.
    const ownTimed = (store.db.prepare(`SELECT t.id, t.title, s.at, s.ends_at FROM schedule s JOIN tasks t ON t.id=s.task_id
      WHERE s.kind='slot' AND s.state<>'dismissed' AND t.kind='appointment' AND t.status<>'archived' AND s.at>=? AND s.at<?`).all(from, through) as { id: string, title: string, at: string, ends_at: string | null }[])
      .filter(row => !imported.has(row.id)).map(row => ({ title: row.title, start: row.at, end: row.ends_at }))
    const ownDays = (store.db.prepare(`SELECT id, title, due_date FROM tasks t WHERE kind='appointment' AND status<>'archived' AND due_date>=? AND due_date<=?
      AND NOT EXISTS (SELECT 1 FROM schedule s WHERE s.task_id=t.id AND s.kind='slot')`).all(dateInBerlin(new Date(from)), dateInBerlin(new Date(through))) as { id: string, title: string, due_date: string }[])
      .filter(row => !imported.has(row.id)).map(row => ({ title: row.title, day: row.due_date }))
    // Reisen aus dem Urlaubsplaner zählen als eigene ganztägige Einträge („Teneriffa Urlaub“).
    try { for (const journey of trips(store, dateInBerlin(now))) for (let day = journey.start; day <= journey.end; day = shiftDay(day, 1)) ownDays.push({ title: journey.destination + ' Urlaub', day }) } catch { /* ohne Reisen */ }
    // Gruppen gleicher Termine aus mehreren Quellen.
    const groups: { item: ExternalItem, keys: string[] }[] = []
    for (const item of [...items].sort((a, b) => a.start.localeCompare(b.start) || (a.source === 'google' ? -1 : 1))) {
      const keys = item.allDay ? allDays(item).map(day => item.source[0] + ':' + item.id + '#' + day) : [item.source[0] + ':' + item.id]
      if (item.allDay) {
        for (const [index, day] of allDays(item).entries()) {
          const one = { ...item, start: day, end: day }
          const group = groups.find(other => other.item.allDay && sameDay({ title: other.item.title, day: other.item.start }, { title: item.title, day }))
          if (group) group.keys.push(keys[index]!); else groups.push({ item: one, keys: [keys[index]!] })
        }
        continue
      }
      const group = groups.find(other => !other.item.allDay && sameAppointment(other.item, item))
      if (group) group.keys.push(keys[0]!); else groups.push({ item, keys })
    }
    const seen = new Set<string>()
    const save = (row: Omit<ImportRow, 'state'> & { state?: string }) => store.db.prepare(`INSERT INTO calendar_imports (key,task_id,fingerprint,revision,at,ends_at,state,location,seen_at)
      VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET task_id=excluded.task_id,fingerprint=excluded.fingerprint,revision=excluded.revision,at=excluded.at,
      ends_at=excluded.ends_at,state=excluded.state,location=excluded.location,seen_at=excluded.seen_at`)
      .run(row.key, row.task_id, row.fingerprint, row.revision, row.at, row.ends_at, row.state ?? 'active', row.location, dateInBerlin(now))
    for (const { item, keys } of groups) {
      keys.forEach(key => seen.add(key))
      const fingerprint = [item.title, item.start, item.end].join('|')
      const existing = keys.map(key => rows.get(key)).find(Boolean)
      const duplicateOfOwn = item.allDay ? ownDays.some(own => sameDay(own, { title: item.title, day: item.start })) : ownTimed.some(own => sameAppointment(own, item))
      if (!existing && duplicateOfOwn) {
        // Steht schon als eigener LifePilot-Termin da: nur merken, damit er nicht zusätzlich als fremder Termin erscheint.
        for (const key of keys) save({ key, task_id: '', fingerprint, revision: 0, at: null, ends_at: null, location: null, state: 'own' })
        continue
      }
      if (existing?.state === 'own') { for (const key of keys) save({ ...existing, key, fingerprint, state: 'own' }); continue }
      // „Tablette nehmen“, „Prüfungsanmeldung“ …: wird eine Erinnerung statt eines Termins (nur die nächsten zwei Wochen, rollierend).
      if (looksLikeReminder(item.title) && (!existing || existing.state === 'active')) {
        const day = item.allDay ? item.start : dateInBerlin(new Date(item.start)), today = dateInBerlin(now)
        if (day < shiftDay(today, -1) || day > shiftDay(today, 14)) { if (!existing) continue }
        else {
          let old; try { old = existing ? store.workspace.get(existing.task_id) : undefined } catch { old = undefined }
          if (old && old.status === 'open' && old.revision === existing!.revision) store.workspace.update(old.id, old.revision, { status: 'archived' }, 'kalender-import')
          if (!old || old.revision === existing!.revision) {
            const source = 'import:' + keys[0]
            if (!store.db.prepare('SELECT 1 FROM reminders WHERE source=?').get(source))
              addReminder(store, { title: item.title, due_date: day, time: item.allDay ? null : berlinClock(item.start), note: item.source === 'mac' ? 'Aus dem Mac-Kalender' : 'Aus dem Google-Kalender', source }, today)
            for (const key of keys) save({ key, task_id: '', fingerprint, revision: 0, at: null, ends_at: null, location: null, state: 'own' })
            continue
          }
        }
      }
      // Früher übernommen, inzwischen aber als eigener Eintrag vorhanden (etwa eine Reise): Übernahme zurücknehmen, solange unbearbeitet.
      if (existing?.state === 'active' && duplicateOfOwn) {
        let task; try { task = store.workspace.get(existing.task_id) } catch { task = undefined }
        if (task && task.status === 'open' && task.revision === existing.revision) { store.workspace.update(task.id, task.revision, { status: 'archived' }, 'kalender-import'); result.archived++ }
        if (!task || task.revision === existing.revision) { for (const key of keys) save({ ...existing, key, task_id: '', fingerprint, state: 'own' }); continue }
      }
      if (existing?.state === 'removed') { for (const key of keys) save({ ...existing, key, state: 'removed' }); continue }
      let task = existing ? (() => { try { return store.workspace.get(existing.task_id) } catch { return undefined } })() : undefined
      const slot = task ? store.db.prepare("SELECT id, at, ends_at FROM schedule WHERE task_id=? AND kind='slot' ORDER BY at LIMIT 1").get(task.id) as { id: string, at: string, ends_at: string | null } | undefined : undefined
      if (existing && task) {
        // Selbst entfernt oder erledigt: nicht wieder anlegen.
        if (task.status !== 'open') { for (const key of keys) save({ ...existing, key, state: 'removed' }); continue }
        const edited = task.revision !== existing.revision || (slot && (slot.at !== existing.at || slot.ends_at !== existing.ends_at))
        if (!edited && existing.fingerprint !== fingerprint) {
          const updated = store.workspace.update(task.id, task.revision, { title: item.title.slice(0, 120), ...(item.allDay ? { due_date: item.start } : {}) }, 'kalender-import')
          if (!item.allDay && slot) store.db.prepare('UPDATE schedule SET at=?, ends_at=? WHERE id=?').run(new Date(item.start).toISOString(), new Date(item.end).toISOString(), slot.id)
          task = updated; result.updated++
          for (const key of keys) save({ key, task_id: task.id, fingerprint, revision: task.revision, at: item.allDay ? null : new Date(item.start).toISOString(),
            ends_at: item.allDay ? null : new Date(item.end).toISOString(), location: item.location ?? existing.location })
        } else for (const key of keys) save({ ...existing, key, location: item.location ?? existing.location })
        continue
      }
      // Neu übernehmen.
      const category = guessCategory(item.title, item.location)
      const made = store.workspace.add(null, { title: item.title.slice(0, 120), detail: item.source === 'mac' ? 'Aus dem Mac-Kalender übernommen.' : 'Aus dem Google-Kalender übernommen.',
        kind: 'appointment', date: item.allDay ? item.start : dateInBerlin(new Date(item.start)), category }, 'kalender-import')
      let at: string | null = null, endsAt: string | null = null
      if (!item.allDay) {
        at = new Date(item.start).toISOString(); endsAt = new Date(item.end).toISOString()
        // Direkt eintragen: Überschneidungen und laufende Termine sind bei übernommenen Terminen erlaubt.
        store.db.prepare("INSERT INTO schedule (id,task_id,kind,at,ends_at,state) VALUES (?,?,'slot',?,?,'pending')").run(randomUUID(), made.id, at, endsAt)
      }
      const fresh = store.workspace.get(made.id)
      for (const key of keys) save({ key, task_id: made.id, fingerprint, revision: fresh.revision, at, ends_at: endsAt, location: item.location ?? null })
      result.created++
    }
    // Verschwunden an der Quelle (im abgeglichenen Zeitraum, noch nicht vorbei): unbearbeitete Übernahmen entfernen.
    const day = dateInBerlin(now)
    for (const row of complete ? rows.values() : []) {
      if (seen.has(row.key) || row.state !== 'active') continue
      const start = row.at ?? (row.key.includes('#') ? row.key.split('#').pop()! + 'T12:00:00.000Z' : null)
      if (!start || start < from || start >= through || dateInBerlin(new Date(start)) < day) continue
      let task; try { task = store.workspace.get(row.task_id) } catch { task = undefined }
      if (task && task.status === 'open' && task.revision === row.revision) { store.workspace.update(task.id, task.revision, { status: 'archived' }, 'kalender-import'); result.archived++ }
      store.db.prepare('DELETE FROM calendar_imports WHERE key=?').run(row.key)
    }
  })
  return result
}

/** Schlüssel, die schon in LifePilot vertreten sind (übernommen, entfernt oder als eigener Termin vorhanden). */
export function importedKeys(store: Store) {
  return new Set((store.db.prepare('SELECT key FROM calendar_imports').all() as { key: string }[]).map(row => row.key))
}
/** Ort eines übernommenen Termins (nur für die lokale Losgehzeit). */
export function importedLocation(store: Store, taskId: string) {
  return (store.db.prepare("SELECT location FROM calendar_imports WHERE task_id=? AND location IS NOT NULL AND location<>'' LIMIT 1").get(taskId) as { location: string } | undefined)?.location
}
