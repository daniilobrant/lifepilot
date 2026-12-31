import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

/** Tägliche Sicherung: Kopie schreiben, wieder öffnen und prüfen, alte eigene Tageskopien aufräumen. Andere Sicherungen bleiben unberührt. */
export type BackupState = { last: string, ok: boolean }
const daily = /^auto-(\d{4}-\d{2}-\d{2})\.sqlite3$/u
const tables = (db: DatabaseSync) => (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]).map(row => row.name)
const counts = (db: DatabaseSync) => tables(db).map(name => name + ':' + db.prepare(`SELECT COUNT(*) AS n FROM "${name.replaceAll('"', '""')}"`).get()!.n).join()

/** Behält die letzten sieben Tage und je eine Kopie der vier Wochen davor. */
export function surplus(names: string[]): string[] {
  const own = names.filter(name => daily.test(name)).sort().reverse(), weeks = new Set<number>()
  return own.slice(7).filter(name => {
    const week = Math.floor((Date.parse(daily.exec(name)![1]) / 86_400_000 + 3) / 7)
    if (weeks.has(week) || weeks.size >= 4) return true
    weeks.add(week)
    return false
  })
}
/** Von Hand oder vor einem Update angelegte Kopien: die zehn neuesten bleiben. Ältere Dateien ohne „hand-“ im Namen rührt LifePilot nicht an. */
const manual = /^hand-\d{4}-\d{2}-\d{2}T[\dZ-]+-[0-9a-f-]{36}\.sqlite3$/u
export const surplusManual = (names: string[], keep = 10) => names.filter(name => manual.test(name)).sort().reverse().slice(keep)
export function tidyManual(directory: string) {
  for (const name of surplusManual(readdirSync(directory))) if (statSync(join(directory, name)).isFile()) rmSync(join(directory, name))
}
export function backupState(directory: string): BackupState {
  const last = existsSync(directory) ? readdirSync(directory).flatMap(name => daily.exec(name)?.[1] ?? []).sort().at(-1) ?? '' : ''
  return { last, ok: Boolean(last) }
}
/** Legt die Kopie des Tages an, falls sie fehlt. Eine Kopie zählt nur, wenn sie sich öffnen lässt und denselben Inhalt hat. */
export function dailyBackup(db: DatabaseSync, directory: string, day: string): boolean {
  const target = join(directory, `auto-${day}.sqlite3`), draft = target + '.neu'
  if (existsSync(target)) return false
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  rmSync(draft, { force: true })
  try {
    db.prepare('VACUUM INTO ?').run(draft)
    const copy = new DatabaseSync(draft, { readOnly: true })
    try {
      if (copy.prepare('PRAGMA quick_check').get()?.quick_check !== 'ok' || counts(copy) !== counts(db)) throw Error('Sicherung unvollständig.')
    } finally { copy.close() }
    renameSync(draft, target)
  } finally { rmSync(draft, { force: true }) }
  for (const name of surplus(readdirSync(directory))) if (statSync(join(directory, name)).isFile()) rmSync(join(directory, name))
  return true
}
