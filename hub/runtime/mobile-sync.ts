// Rückweg vom Handy: ausschließlich diese Änderungen an Einkauf, Vorrat und Rezepten sowie Häkchen bei Aufgaben und Reiselisten.
// Alles andere wird abgewiesen.
import { checkGrocery, checkRecipe, checkout, groceryOverview, groceryKey, putGrocery, removeGrocery, removeRecipe, saveRecipe, updateRecipePortions } from './grocery.ts'
import { updateClothingTask } from './clothing-orders.ts'
import type { Area } from './mobile-areas.ts'
import { applyProjectChange, manualProjectPlan, prepareProjectChange } from './projects.ts'
import { Problem } from './settings.ts'
import type { Store } from './store.ts'
import { changeBoardSource, taskBoard } from './tasks-board.ts'
import { changeTrip, trip } from './trips.ts'

export type SyncMemory = { done: string[], ids: Record<string, string> }
export type SyncResult = { applied: number, skipped: string[] }
type Op = Record<string, unknown>

const known = ['shop.add', 'shop.edit', 'shop.check', 'shop.remove', 'shop.checkout', 'stock.add', 'stock.edit', 'stock.remove', 'recipe.add', 'recipe.check', 'recipe.servings', 'recipe.remove', 'task.check', 'trip.check']
/** Welcher freigegebene Bereich eine Änderung erlaubt. */
const areaOf = (type: string): Area => type.startsWith('task.') ? 'tasks' : type.startsWith('trip.') ? 'travel' : 'shop'
export const writableAreas: readonly Area[] = ['shop', 'tasks', 'travel']
const word = (value: unknown) => typeof value === 'string' && /^[A-Za-z0-9-]{1,60}$/u.test(value) ? value : ''

export function phoneOps(value: unknown): Op[] {
  if (!Array.isArray(value) || value.length > 300 || value.some(op => !op || typeof op !== 'object' || !/^[A-Za-z0-9-]{8,60}$/u.test(String((op as Op).op)) || !known.includes(String((op as Op).type))))
    throw new Problem(400, 'Ungültige Änderungen.')
  return value as Op[]
}

/** Hakt eine Aufgabe oder Frist genauso ab wie das Board am Mac, je nach ihrer Herkunft. */
function checkTask(store: Store, ref: unknown, done: boolean) {
  const item = taskBoard(store).find(entry => entry.source_ref === ref)
  if (!item) throw new Problem(404, 'Die Aufgabe ist am Mac nicht mehr offen.')
  if (item.completed === done) return
  if (item.taskId) return void updateClothingTask(store, item.taskId, item.revision, { status: done ? 'done' : 'open' }, 'ui')
  if (item.projectId) {
    const plan = manualProjectPlan(item.stepId ? { projectIntent: 'update_step', completed: done } : { projectIntent: 'update', deadlineCompleted: done })
    return void applyProjectChange(store, prepareProjectChange(store, plan, { id: item.projectId, revision: item.revision, ...(item.stepId && { stepId: item.stepId }) }))
  }
  changeBoardSource(store, item.source_ref, item.sourceRevision ?? item.revision, { completed: done })
}

function apply(store: Store, op: Op, memory: SyncMemory) {
  // Auf dem Handy neu angelegte Einträge haben eine vorläufige Kennung, die hier zur echten wird.
  const ref = (value: unknown) => { const id = word(value); if (!id) throw new Problem(400, 'Ungültige Kennung.'); return Object.hasOwn(memory.ids, id) ? memory.ids[id] : id }
  const row = (place: 'stock' | 'shopping', id: string) => {
    const found = groceryOverview(store)[place].find(item => item.id === id)
    if (!found) throw new Problem(404, 'Der Artikel ist am Mac nicht mehr vorhanden.')
    return found
  }
  const remember = (made: { id: string }) => { const temporary = word(op.id); if (temporary.startsWith('new-')) memory.ids[temporary] = made.id }
  const optional = (...names: string[]) => Object.fromEntries(names.filter(name => typeof op[name] === 'string').map(name => [name, op[name]]))
  switch (op.type) {
    case 'shop.add': return remember(putGrocery(store, 'shopping', optional('name', 'quantity')))
    case 'shop.edit': { const id = ref(op.id); return void putGrocery(store, 'shopping', { ...row('shopping', id), ...optional('quantity') }, id) }
    case 'shop.check': return void checkGrocery(store, ref(op.id), op.checked === true)
    case 'shop.remove': return void removeGrocery(store, 'shopping', ref(op.id))
    case 'shop.checkout': {
      if (!Array.isArray(op.ids) || !op.ids.length || op.ids.length > 500) throw new Problem(400, 'Ungültiger Einkauf.')
      const list = groceryOverview(store).shopping, bought = op.ids.map(ref).filter(id => list.some(item => item.id === id))
      if (!bought.length) throw new Problem(409, 'Dieser Einkauf ist am Mac schon abgeschlossen.')
      // Am Mac zusätzlich Abgehaktes bleibt unberührt: nur was auf dem Handy im Wagen lag, wandert in den Vorrat.
      const others = list.filter(item => item.checked && !bought.includes(item.id)).map(item => item.id)
      for (const id of others) checkGrocery(store, id, false)
      for (const id of bought) checkGrocery(store, id, true)
      checkout(store, bought)
      for (const id of others) checkGrocery(store, id, true)
      return
    }
    case 'stock.add': {
      const input = optional('name', 'quantity', 'location')
      const existing = groceryOverview(store).stock.find(item => groceryKey(item.name) === groceryKey(String(input.name ?? '')))
      return remember(putGrocery(store, 'stock', existing ? { ...existing, ...input, name: existing.name, quantity: input.quantity || existing.quantity, status: 'stocked' } : input))
    }
    case 'stock.edit': { const id = ref(op.id); return void putGrocery(store, 'stock', { ...row('stock', id), ...optional('quantity', 'status', 'location') }, id) }
    case 'stock.remove': return void removeGrocery(store, 'stock', ref(op.id))
    case 'recipe.add': return remember(saveRecipe(store, { title: op.title, ingredients: op.ingredients, steps: op.steps, servings: op.servings, baseServings: op.servings }))
    case 'recipe.check': return void checkRecipe(store, ref(op.id), op.part === 'steps' ? 'steps' : 'ingredients', Number(op.index), op.checked === true)
    case 'recipe.servings': return void updateRecipePortions(store, ref(op.id), Number(op.servings))
    case 'recipe.remove': return void removeRecipe(store, ref(op.id))
    case 'task.check': return checkTask(store, op.ref, op.done === true)
    case 'trip.check': {
      const current = trip(store, ref(op.trip)), entry = [...current.checklist, ...current.packing, ...current.extra].find(row => row.id === op.item)
      if (!entry) throw new Problem(404, 'Der Reiseeintrag ist am Mac nicht mehr vorhanden.')
      if (entry.done !== (op.done === true)) changeTrip(store, current.id, current.revision, { kind: 'toggle', item: entry.id, done: op.done === true })
      return
    }
  }
}

/** Wendet jede Änderung einzeln an. Bereits Verarbeitetes wird nicht wiederholt; Unmögliches wird gemeldet und verworfen. */
export function applyPhoneOps(store: Store, ops: Op[], memory: SyncMemory, allowed: readonly Area[] = writableAreas): SyncResult {
  const result: SyncResult = { applied: 0, skipped: [] }
  for (const op of ops) {
    const key = String(op.op)
    if (memory.done.includes(key)) continue
    try {
      if (!allowed.includes(areaOf(String(op.type)))) throw new Problem(403, 'Dieser Bereich ist nicht für das iPhone freigegeben.')
      store.transaction(() => apply(store, op, memory))
      result.applied++
    } catch (error) {
      if (!(error instanceof Problem)) throw error
      result.skipped.push(error.message)
    }
    memory.done.push(key)
  }
  memory.done = memory.done.slice(-3000)
  memory.ids = Object.fromEntries(Object.entries(memory.ids).slice(-500))
  return result
}
