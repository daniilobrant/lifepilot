/*
 * Termine aus Google und dem Mac-Kalender als eigene LifePilot-Termine übernehmen (Import, nur in eine Richtung).
 * Danach sind sie in LifePilot bearbeitbar wie jeder eigene Termin; Änderungen gehen nie zurück an Google oder den Mac.
 * Doppelte (gleicher Termin aus mehreren Quellen oder schon in LifePilot, auch mit anderem Titel) werden nur einmal geführt.
 * Wiederkehrende Arbeits- und Unitermine an Feiertagen werden nie übernommen (holiday-rule.ts).
 * Ändert sich ein unbearbeiteter Termin an der Quelle, zieht LifePilot nach; selbst bearbeitete oder entfernte bleiben, wie du sie hast.
 */
import { randomUUID } from 'node:crypto'
import type { Store } from './store.ts'
import { guessCategory } from './categories.ts'
import { holidayCheck } from './holiday-rule.ts'
import { dateInBerlin, shiftDay } from './values.ts'
import { trips } from './trips.ts'
import { looksLikeReminder, syncImportedReminder } from './reminders.ts'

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

export { guessCategory }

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
const paused = 'feiertag|'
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
    // Reisen aus dem Urlaubsplaner zählen als eigene ganztägige Einträge („Lissabon Urlaub“).
    try { for (const journey of trips(store, dateInBerlin(now))) for (let day = journey.start; day <= journey.end; day = shiftDay(day, 1)) ownDays.push({ title: journey.destination + ' Urlaub', day }) } catch { /* ohne Reisen */ }
    const seen = new Set<string>(), seenReminder = new Set<string>()
    const save = (row: Omit<ImportRow, 'state'> & { state?: string }) => store.db.prepare(`INSERT INTO calendar_imports (key,task_id,fingerprint,revision,at,ends_at,state,location,seen_at)
      VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET task_id=excluded.task_id,fingerprint=excluded.fingerprint,revision=excluded.revision,at=excluded.at,
      ends_at=excluded.ends_at,state=excluded.state,location=excluded.location,seen_at=excluded.seen_at`)
      .run(row.key, row.task_id, row.fingerprint, row.revision, row.at, row.ends_at, row.state ?? 'active', row.location, dateInBerlin(now))
    // „Vitamine nehmen“, „Prüfungsanmeldung“ …: eine Erinnerung statt vieler Termine. Eine Serie (gleiche Kennung) wird eine
    // wiederkehrende Erinnerung; früher übernommene, unbearbeitete Termine dazu werden entfernt.
    // An Feiertagen fällt die Wiederholung aus: merken, damit sie nirgends als fremder Termin auftaucht; Übernommenes und Unbearbeitetes geht weg.
    const off = holidayCheck(store, items), pausedKeys = new Set<string>()
    items = items.filter(item => {
      if (looksLikeReminder(item.title) || !off(item)) return true
      const key = item.source[0] + ':' + item.id + (item.allDay ? '#' + item.start.slice(0, 10) : ''), row = rows.get(key)
      pausedKeys.add(key)
      if (row?.state === 'removed') return false
      if (row?.state === 'active' && row.task_id) {
        let task; try { task = store.workspace.get(row.task_id) } catch { task = undefined }
        if (task && (task.status !== 'open' || task.revision !== row.revision)) return false
        if (task) { store.workspace.update(task.id, task.revision, { status: 'archived' }, 'kalender-import'); result.archived++ }
      }
      save({ key, task_id: '', fingerprint: paused + [item.title, item.start, item.end].join('|'), revision: 0, at: null, ends_at: null, location: null, state: 'own' })
      return false
    })
    // Gilt die Ausnahme nicht mehr (anderes Bundesland, anderer Bereich), wird der Termin wieder normal übernommen.
    for (const [key, row] of rows) if (row.fingerprint.startsWith(paused) && !pausedKeys.has(key)) rows.delete(key)
    const series = new Map<string, ExternalItem[]>()
    for (const item of items) if (looksLikeReminder(item.title)) {
      const base = item.source[0] + ':' + item.id.split('@')[0]
      series.set(base, [...(series.get(base) ?? []), item])
    }
    const today = dateInBerlin(now)
    for (const [base, list] of series) {
      list.sort((x, y) => x.start.localeCompare(y.start))
      for (const item of list) {
        const keys = item.allDay ? allDays(item).map(day => item.source[0] + ':' + item.id + '#' + day) : [item.source[0] + ':' + item.id]
        for (const key of keys) {
          const row = rows.get(key)
          if (row?.state === 'active' && row.task_id) {
            let task; try { task = store.workspace.get(row.task_id) } catch { task = undefined }
            if (task && task.status === 'open' && task.revision === row.revision) { store.workspace.update(task.id, task.revision, { status: 'archived' }, 'kalender-import'); result.archived++ }
          }
          if (row?.state !== 'removed') save({ key, task_id: '', fingerprint: [item.title, item.start, item.end].join('|'), revision: 0, at: null, ends_at: null, location: null, state: 'own' })
          seenReminder.add(key)
        }
      }
      const day = (item: ExternalItem) => item.allDay ? item.start : dateInBerlin(new Date(item.start))
      const next = list.find(item => day(item) >= today) ?? list.at(-1)!
      const gap = list.length > 1 ? Math.round((Date.parse(day(list[1]!) + 'T12:00:00Z') - Date.parse(day(list[0]!) + 'T12:00:00Z')) / 86_400_000) : 0
      const repeat = gap === 1 ? 'daily' : gap === 7 ? 'weekly' : gap >= 28 && gap <= 31 ? 'monthly' : 'none'
      syncImportedReminder(store, 'import:' + base, { title: next.title, due_date: day(next), time: next.allDay ? null : berlinClock(next.start), repeat,
        note: next.source === 'mac' ? 'Aus dem Mac-Kalender' : 'Aus dem Google-Kalender' }, today)
    }
    // Übernommene, unbearbeitete Termine mit Erinnerungs-Titel (etwa eine inzwischen gelöschte Serie) entfernen, auch bei unvollständigem
    // Abruf: Ihr Inhalt lebt als Erinnerung weiter; steht die Serie noch im Kalender, wird sie oben wieder zur Erinnerung.
    for (const row of rows.values()) {
      if (row.state !== 'active' || !row.task_id || seenReminder.has(row.key)) continue
      let task; try { task = store.workspace.get(row.task_id) } catch { task = undefined }
      if (!task || task.status !== 'open' || task.revision !== row.revision || !looksLikeReminder(task.title)) continue
      store.workspace.update(task.id, task.revision, { status: 'archived' }, 'kalender-import'); result.archived++
      save({ ...row, task_id: '', state: 'own' })
    }
    // Gruppen gleicher Termine aus mehreren Quellen.
    const groups: { item: ExternalItem, keys: string[] }[] = []
    for (const item of [...items].filter(entry => !looksLikeReminder(entry.title)).sort((a, b) => a.start.localeCompare(b.start) || (a.source === 'google' ? -1 : 1))) {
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
    for (const key of [...seenReminder, ...pausedKeys]) seen.add(key)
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
