/*
 * Vorbereitete Änderungen aus dem Chat ausführen und zurücknehmen. Jede Änderung prüft den gesehenen Stand (Revision);
 * vor der Übernahme merkt sich LifePilot die betroffenen Zeilen, damit „Mach das rückgängig“ genau diese wiederherstellt.
 */
import { randomUUID } from 'node:crypto'
import type { SQLInputValue } from 'node:sqlite'
import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { moveAppointment } from './appointments.ts'
import { addReminder, completeReminder, editReminder, reminder, removeReminder, type ReminderDraft } from './reminders.ts'
import { loadUni, saveUni } from './uni.ts'
import { planningSettings, savePlanningSettings } from './planning-settings.ts'
import { grocerySettings, saveGrocerySettings } from './grocery-settings.ts'
import { personalProfile, savePersonalProfile } from './personal-profile.ts'
import type { TaskPatch } from './workspace.ts'

export type LocalOp =
  | { op: 'task', id: string, revision: number, patch: Pick<TaskPatch, 'status' | 'due_date' | 'title'> }
  | { op: 'move', id: string, revision: number, slot: string, from: { day: string, start: string }, date: string, start: string, end: string, at: string, endsAt: string }
  | { op: 'drop-slot', id: string, revision: number, slot: string }
  | { op: 'block', id: string, revision: number, at: string, endsAt: string }
  | { op: 'reminder', id: string, revision: number, patch: { due_date?: string, time?: string | null } }
  | { op: 'reminder-done' | 'reminder-remove', id: string, revision: number }
  | { op: 'reminder-new', draft: ReminderDraft }
  | { op: 'alert', task: string | null, minutes: number }
  | { op: 'grade', revision: number, module: string | null, name: string, ects: number, grade: number }
  | { op: 'briefing', revision: number, kind: 'morning' | 'evening', time: string }
  | { op: 'diet', revision: number, diet?: string, allergies?: string[], dislikes?: string[] }
  | { op: 'prefer', revision: number, text: string }
  | { op: 'undo', id: string }

const changed = () => new Problem(409, 'Der Stand hat sich inzwischen geändert. Frag mich einfach noch einmal.')

/** Vorlauf zu allen künftigen Zeiten eines Termins eintragen. */
function addAlert(store: Store, task: string, minutes: number) {
  const slots = store.db.prepare("SELECT at FROM schedule WHERE task_id=? AND kind='slot' AND state<>'dismissed'").all(task) as { at: string }[]
  const now = new Date().toISOString()
  for (const slot of slots) {
    const at = new Date(Date.parse(slot.at) - minutes * 60_000).toISOString()
    if (at > now) store.db.prepare('INSERT OR IGNORE INTO event_alerts (task_id,at,minutes) VALUES (?,?,?)').run(task, at, minutes)
  }
}

export function applyLocal(store: Store, ops: LocalOp[], actor: string, created: string[] = [], allowOverlap = false) {
  for (const op of ops) {
    if (op.op === 'task' || op.op === 'move' || op.op === 'drop-slot' || op.op === 'block') {
      const task = store.workspace.get(op.id)
      // Mehrere Zeitblöcke derselben Aufgabe ändern die Revision nicht; nur echte Bearbeitungen tun es.
      if (task.revision !== op.revision || task.status !== 'open') throw changed()
      if (op.op === 'task') store.workspace.update(op.id, op.revision, op.patch, actor)
      else if (op.op === 'move') moveAppointment(store, op.id, { from: op.from, date: op.date, start: op.start, end: op.end }, actor)
      else if (op.op === 'drop-slot') store.workspace.dismiss(op.slot, actor)
      else store.workspace.addSchedule(op.id, 'slot', op.at, op.endsAt, actor, allowOverlap)
    } else if (op.op === 'reminder') editReminder(store, op.id, op.revision, op.patch)
    else if (op.op === 'reminder-done' || op.op === 'reminder-remove') {
      if (reminder(store, op.id).revision !== op.revision) throw changed()
      if (op.op === 'reminder-done') completeReminder(store, op.id); else removeReminder(store, op.id)
    } else if (op.op === 'reminder-new') addReminder(store, op.draft)
    else if (op.op === 'alert') { for (const task of op.task ? [op.task] : created) addAlert(store, task, op.minutes) }
    else if (op.op === 'grade') {
      const state = loadUni(store)
      if (state.revision !== op.revision) throw changed()
      const data = structuredClone(state.data), known = data.modules.find(item => item.id === op.module)
      if (known) { known.grade = op.grade; known.graded = true; known.passed = false }
      else data.modules.push({ id: 'm' + randomUUID().slice(0, 8), name: op.name, ects: op.ects, group: data.groups[0]!.id, semester: Math.max(1, ...data.modules.map(item => item.semester)),
        grade: op.grade, graded: true, elective: false, planned: null, replaced: false, average: false, passed: false })
      saveUni(store, data, state.revision)
    } else if (op.op === 'briefing') {
      const { revision, ...values } = planningSettings(store)
      if (revision !== op.revision) throw changed()
      savePlanningSettings(store, { ...values, routine: { ...values.routine, [op.kind]: op.time } }, revision)
    } else if (op.op === 'diet') {
      const { revision, ...values } = grocerySettings(store)
      if (revision !== op.revision) throw changed()
      saveGrocerySettings(store, { ...values, ...(op.diet && { diet: op.diet }), allergies: [...new Set([...values.allergies, ...(op.allergies ?? [])])], dislikes: [...new Set([...values.dislikes, ...(op.dislikes ?? [])])] }, revision)
    } else if (op.op === 'prefer') {
      const { revision, fields } = personalProfile(store)
      if (revision !== op.revision) throw changed()
      savePersonalProfile(store, { ...fields, preferences: [fields.preferences, op.text].filter(Boolean).join('\n') }, revision)
    } else if (op.op === 'undo') undo(store, op.id)
  }
}

/* ——— Rückgängig ——— */
// Tabellen, die eine Übernahme aus dem Chat verändern kann, mit ihrem Schlüssel. Reihenfolge: Eltern vor Kindern.
const tables: [string, string[]][] = [['projects', ['id']], ['tasks', ['id']], ['schedule', ['id']], ['event_alerts', ['task_id', 'at']], ['event_places', ['task_id']], ['reminders', ['id']],
  ['uni_calc', ['id']], ['planning_settings', ['id']], ['grocery_settings', ['id']], ['personal_profile', ['singleton']], ['grocery_shopping', ['id']], ['grocery_stock', ['id']],
  ['finance_entries', ['id']], ['applications', ['id']]]
type Row = Record<string, SQLInputValue>
type Change = { table: string, before: Row | null, after: Row | null }
const keyOf = (keys: string[], row: Row) => JSON.stringify(keys.map(key => row[key]))
const read = (store: Store) => new Map(tables.map(([table, keys]) => [table, new Map((store.db.prepare(`SELECT * FROM ${table}`).all() as Row[]).map(row => [keyOf(keys, row), row]))] as const))
const same = (a: Row | null | undefined, b: Row | null | undefined) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
export const undoLimit = 20

/** Führt eine Änderung aus und merkt sich, was sie verändert hat. */
export function withUndo(store: Store, run: string, title: string, change: () => void) {
  const before = read(store)
  change()
  const changes: Change[] = []
  for (const [table, rows] of read(store)) {
    const old = before.get(table)!
    for (const [key, row] of rows) if (!same(old.get(key), row)) changes.push({ table, before: old.get(key) ?? null, after: row })
    for (const [key, row] of old) if (!rows.has(key)) changes.push({ table, before: row, after: null })
  }
  if (!changes.length) return
  store.db.prepare('INSERT INTO chat_undo (id,run_id,title,data,at) VALUES (?,?,?,?,?)').run(randomUUID(), run, title.slice(0, 200), JSON.stringify(changes), new Date().toISOString())
  store.db.prepare('DELETE FROM chat_undo WHERE id NOT IN (SELECT id FROM chat_undo ORDER BY at DESC, rowid DESC LIMIT ?)').run(undoLimit)
}

export type UndoEntry = { id: string, run_id: string, title: string, at: string }
export const lastUndo = (store: Store) => store.db.prepare('SELECT id,run_id,title,at FROM chat_undo WHERE undone=0 AND at>? ORDER BY at DESC, rowid DESC LIMIT 1')
  .get(new Date(Date.now() - 7 * 86_400_000).toISOString()) as UndoEntry | undefined

export function undo(store: Store, id: string) {
  const entry = store.db.prepare('SELECT * FROM chat_undo WHERE id=? AND undone=0').get(id) as { run_id: string, data: string } | undefined
  if (!entry) throw new Problem(409, 'Diese Änderung ist schon zurückgenommen.')
  if (store.db.prepare('SELECT 1 FROM google_appointment_sync WHERE run_id=? AND removed=0').get(entry.run_id)) throw new Problem(409, 'Dieser Termin steht auch in Google. Entferne ihn beim Termin unter „Google-Termin bearbeiten“.')
  const changes = JSON.parse(entry.data) as Change[], now = read(store)
  for (const { table, before, after } of changes) {
    const keys = tables.find(([name]) => name === table)?.[1]
    if (!keys) throw changed()
    const current = now.get(table)!.get(keyOf(keys, (after ?? before)!)) ?? null
    if (!same(current, after)) throw new Problem(409, 'Seitdem wurde daran etwas geändert. Ich nehme nichts zurück, damit keine neuere Angabe verloren geht.')
  }
  const where = (keys: string[]) => keys.map(key => `${key}=?`).join(' AND ')
  const forward = changes.filter(change => change.before), added = changes.filter(change => !change.before).reverse()
  for (const { table, before, after } of forward) {
    const keys = tables.find(([name]) => name === table)![1], columns = Object.keys(before!)
    // Der Stand zählt weiter hoch, damit iPhone und offene Fenster die Rücknahme bemerken.
    const row: Row = { ...before!, ...('revision' in before! && { revision: Math.max(Number(before!.revision), Number(after?.revision ?? 0)) + 1 }), ...('updated_at' in before! && { updated_at: new Date().toISOString() }) }
    if (after) store.db.prepare(`UPDATE ${table} SET ${columns.map(column => `${column}=?`).join(',')} WHERE ${where(keys)}`).run(...columns.map(column => row[column]!), ...keys.map(key => row[key]!))
    else store.db.prepare(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`).run(...columns.map(column => row[column]!))
  }
  for (const { table, after } of added) {
    const keys = tables.find(([name]) => name === table)![1]
    // Neue Aufgaben und Termine werden wie sonst archiviert; ihr Verlauf bleibt nachvollziehbar.
    if (table === 'tasks') { store.workspace.update(String(after!.id), store.workspace.get(String(after!.id)).revision, { status: 'archived' }, 'ui'); continue }
    if (table === 'reminders') { store.db.prepare("UPDATE reminders SET status='archived',revision=revision+1 WHERE id=?").run(after!.id!); continue }
    store.db.prepare(`DELETE FROM ${table} WHERE ${where(keys)}`).run(...keys.map(key => after![key]!))
  }
  store.db.prepare('UPDATE chat_undo SET undone=1 WHERE id=?').run(id)
}
