// Rückweg vom Handy: ausschließlich die hier aufgezählten Änderungen. Alles andere wird abgewiesen.
// Einkauf, Vorrat und Rezepte; Erinnerungen; Profil und Planung (feldweise, mit Konfliktprüfung); Mitteilungs-Schalter; Aufgaben (abhaken, anlegen, ändern, entfernen); Reisen (Häkchen, Tagespunkte verschieben,
// entfernen, Tagestitel); schnelle Ausgaben; Termine und Aufträge an Pilot (werden am Mac zu einer normalen Chat-Anfrage mit Bestätigung).
import { loadUni, saveUni } from './uni.ts'
import { formatGrade, parseGrade } from './uni-calc.ts'
import { acceptGroceryRows, normalizeGrocery, checkGrocery, checkRecipe, checkout, groceryOverview, groceryKey, putGrocery, removeGrocery, removeRecipe, editRecipe, saveRecipe, updateRecipePortions } from './grocery.ts'
import { updateClothingTask } from './clothing-orders.ts'
import { deleteFinance, saveFinance } from './finance.ts'
import { changeClothingOrder } from './clothing-orders.ts'
import { deleteApplication, saveApplication } from './applications.ts'
import { listProjects } from './projects.ts'
import type { Area } from './mobile-areas.ts'
import { applyProjectChange, manualProjectPlan, prepareProjectChange } from './projects.ts'
import { Problem } from './settings.ts'
import type { Store } from './store.ts'
import { changeBoardSource, taskBoard } from './tasks-board.ts'
import { areaCategory } from './tasks-board-types.ts'
import { tripPeriods } from './trip-types.ts'
import { addReminder, completeReminder, editReminder, reminder, removeReminder } from './reminders.ts'
import { personalProfile, savePersonalProfile } from './personal-profile.ts'
import { planningSettings, savePlanningSettings } from './planning-settings.ts'
import { saveEventPlace } from './event-places.ts'
import { createAppointment, moveAppointment } from './appointments.ts'
import { changeTrip, previewTrip, saveTrip, trip } from './trips.ts'
import { attachOutfitPhoto, outfitOverview, removeOutfitData, restoreOutfitPhoto, saveWardrobe, voteLook } from './outfits.ts'
import { changeResale, resaleList, saveTravelWardrobe, travelWardrobe, updateFragrance } from './wardrobe-extras.ts'
import { garmentTitle } from './garment-title.ts'
import { displayColor } from './garment-color.ts'
import { phoneWardrobe } from './mobile-snapshot.ts'

/** Eine Änderung vom iPhone, die am Mac inzwischen anders bearbeitet wurde. Sie wartet auf deine Entscheidung. */
export type Conflict = { id: string, at: string, area: string, title: string, phone: string, mac: string, op: Op }
export type SyncMemory = { done: string[], ids: Record<string, string>, conflicts?: Conflict[], asks?: { run: string, text: string, at: string }[],
  /** Welche Revision eine iPhone-Änderung erzeugt hat: weitere Änderungen auf demselben gesehenen Stand sind dann kein Konflikt. */
  revs?: Record<string, number>,
  /** Chat-Aufträge, die das iPhone selbst begonnen hat (nur diese darf es sehen und bestätigen). */
  chats?: string[] }
export type SyncResult = { applied: number, skipped: string[], rejected?: string[], conflicts?: number }
export type SyncHooks = { ask?: (text: string) => string, /** Mitteilungs-Schalter in der Kopplung speichern. */ notify?: (value: unknown) => void, /** Zuvor am Mac freigestelltes Foto abholen (einmalig, nur im Arbeitsspeicher). */ garment?: (token: string) => { photo: Uint8Array, origin: 'own' | 'web', original?: Uint8Array } | undefined,
  /** Gezeigten Look-Vorschlag oder Dufttreffer übernehmen. */ saveLook?: (proposal: string, own?: { pieces: string[], occasion: string, style: string }) => void, saveScent?: (token: string) => void, /** Hinweis fürs iPhone, ohne die Änderung zu verwerfen. */ hint?: (message: string) => void,
  /** Ist der Kleiderschrank freigegeben? */ closet?: boolean,
  /** Ein Look wurde bewertet: das Outfit des Tages neu wählen. */ voted?: () => void,
  /** Artikel eines Kassenbons dürfen in den Vorrat (Einkauf freigegeben). */ stock?: boolean }
type Op = Record<string, unknown>

const known = ['shop.add', 'shop.edit', 'shop.check', 'shop.remove', 'shop.checkout', 'stock.add', 'stock.edit', 'stock.remove', 'recipe.add', 'recipe.check',
  'recipe.servings', 'recipe.remove', 'task.check', 'task.add', 'task.edit', 'task.remove', 'trip.check', 'trip.move', 'trip.remove', 'trip.title',
  'money.add', 'money.receipt', 'money.edit', 'money.remove', 'event.add', 'event.edit', 'pilot.ask', 'order.decide', 'job.edit', 'job.add', 'project.step', 'project.add',
  'reminder.add', 'reminder.edit', 'reminder.done', 'reminder.remove', 'profile.set', 'planning.set', 'notify.set', 'place.set', 'event.create',
  'trip.create', 'project.create', 'recipe.edit', 'job.remove',
  'wardrobe.add', 'wardrobe.edit', 'wardrobe.photo', 'wardrobe.original', 'look.vote', 'wardrobe.sort', 'wardrobe.restore',
  'look.save', 'look.remove', 'scent.add', 'scent.tags', 'scent.remove', 'sale.start', 'sale.save', 'sale.sold', 'sale.stop', 'trip.pack', 'trip.add', 'uni.grade']
/** Welcher freigegebene Bereich eine Änderung erlaubt. */
const areaOf = (type: string): Area | 'notify' => type.startsWith('notify.') ? 'notify' : type.startsWith('uni.') ? 'uni' : /^(?:wardrobe|look|scent|sale)\./u.test(type) ? 'wardrobe' : type.startsWith('reminder.') ? 'reminders' : type.startsWith('profile.') || type.startsWith('planning.') ? 'profile' : type.startsWith('task.') ? 'tasks' : type.startsWith('trip.') ? 'travel' : type.startsWith('money.') ? 'money'
  : type.startsWith('event.') || type.startsWith('place.') ? 'calendar' : type.startsWith('pilot.') ? 'pilot' : type.startsWith('order.') ? 'orders' : type.startsWith('job.') ? 'jobs'
  : type.startsWith('project.') ? 'projects' : 'shop'
export const writableAreas: readonly Area[] = ['shop', 'tasks', 'reminders', 'travel', 'money', 'calendar', 'pilot', 'orders', 'jobs', 'projects', 'profile', 'wardrobe', 'uni']
const word = (value: unknown) => typeof value === 'string' && /^[A-Za-z0-9-]{1,60}$/u.test(value) ? value : ''
const line = (value: unknown, limit: number) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/gu, ' ').trim().slice(0, limit) : ''
const day = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value) ? value : ''
const clock = (value: unknown) => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/u.test(value) ? value : ''
const revision = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : -1

export function phoneOps(value: unknown): Op[] {
  if (!Array.isArray(value) || value.length > 300 || value.some(op => !op || typeof op !== 'object' || !/^[A-Za-z0-9-]{8,60}$/u.test(String((op as Op).op)) || !/^[a-z]{2,20}\.[a-z]{2,20}$/u.test(String((op as Op).type))))
    throw new Problem(400, 'Ungültige Änderungen.')
  return value as Op[]
}

/** Passt der vom iPhone gesehene Stand, auch über eigene, schon übernommene iPhone-Änderungen hinweg? */
function fits(memory: SyncMemory, name: string, seen: number, current: number) {
  let value = seen
  for (let step = 0; step < 50 && value !== current && memory.revs?.[name + '@' + value] !== undefined; step++) value = memory.revs[name + '@' + value]
  return value === current
}
const advance = (memory: SyncMemory, name: string, before: number, after: number) => {
  if (before === after) return
  const next = { ...(memory.revs ?? {}), [name + '@' + before]: after }
  memory.revs = Object.fromEntries(Object.entries(next).slice(-500))
}

/** Der Mac hat denselben Eintrag inzwischen geändert: nichts überschreiben, sondern zur Entscheidung vormerken. */
class Clash extends Error {
  readonly title: string
  readonly phone: string
  readonly mac: string
  constructor(title: string, phone: string, mac: string) { super('Konflikt'); this.title = title; this.phone = phone; this.mac = mac }
}

/** Nur Teile, die das iPhone auch sieht. */
function garment(store: Store, id: string) {
  const item = phoneWardrobe(store).find(entry => entry.id === id)
  if (!item) throw new Problem(404, 'Das Teil ist am Mac nicht mehr im Kleiderschrank.')
  return item
}
function garmentPhoto(store: Store, id: string, token: unknown, hooks: SyncHooks) {
  const found = hooks.garment?.(word(token))
  if (found) attachOutfitPhoto(store, id, found.photo, 'image/png', found.origin, found.original)
  else hooks.hint?.('Ein Foto war am Mac schon abgelaufen. Fotografiere das Teil bitte noch einmal.')
}

function boardItem(store: Store, ref: unknown) {
  const item = taskBoard(store).find(entry => entry.source_ref === ref)
  if (!item) throw new Problem(404, 'Die Aufgabe ist am Mac nicht mehr offen.')
  return item
}
const itemRevision = (item: ReturnType<typeof boardItem>) => item.taskId ? item.revision : item.sourceRevision ?? item.revision

/** Hakt eine Aufgabe oder Frist genauso ab wie das Board am Mac, je nach ihrer Herkunft. */
function checkTask(store: Store, ref: unknown, done: boolean) {
  const item = boardItem(store, ref)
  if (item.completed === done) return
  if (item.taskId) return void updateClothingTask(store, item.taskId, item.revision, { status: done ? 'done' : 'open' }, 'ui')
  if (item.projectId) {
    const plan = manualProjectPlan(item.stepId ? { projectIntent: 'update_step', completed: done } : { projectIntent: 'update', deadlineCompleted: done })
    return void applyProjectChange(store, prepareProjectChange(store, plan, { id: item.projectId, revision: item.revision, ...(item.stepId && { stepId: item.stepId }) }))
  }
  changeBoardSource(store, item.source_ref, item.sourceRevision ?? item.revision, { completed: done })
}

/** Titel, Datum oder Bereich einer Aufgabe ändern bzw. sie entfernen. Projektschritte bleiben dem Projekt am Mac vorbehalten. */
function editTask(store: Store, op: Op, force: boolean, removing: boolean, memory: SyncMemory) {
  const item = boardItem(store, op.ref)
  if (item.projectId) throw new Problem(409, 'Projektschritte änderst du im Projekt am Mac.')
  const seen = revision(op.rev)
  const describe = (title: string, due: string | null) => `„${title}“${due ? ' bis ' + due.split('-').reverse().join('.') : ''}`
  const wanted = removing ? 'entfernen' : describe(line(op.title, 120) || item.title, op.due === undefined ? item.due_date : day(op.due) || null)
  const before = itemRevision(item), name = 'task:' + item.source_ref
  if (!force && !fits(memory, name, seen, before)) throw new Clash(item.title, wanted, describe(item.title, item.due_date))
  const title = line(op.title, 120), due = op.due === undefined ? undefined : day(op.due) || null
  const area = typeof op.area === 'string' && Object.hasOwn(areaCategory, op.area) ? op.area as keyof typeof areaCategory : undefined
  const priority: 'high' | 'medium' | 'low' | undefined = op.priority === 'high' || op.priority === 'medium' || op.priority === 'low' ? op.priority : undefined
  if (item.taskId) {
    const patch = removing ? { status: 'archived' as const } : { ...(title && { title }), ...(due !== undefined && { due_date: due }), ...(area && { category: areaCategory[area] }), ...(priority && { priority: priority === 'medium' ? 'normal' as const : priority === 'high' ? 'high' as const : 'low' as const }) }
    updateClothingTask(store, item.taskId, item.revision, patch, 'ui')
  } else changeBoardSource(store, item.source_ref, item.sourceRevision ?? item.revision,
    removing ? { dismissed: true } : { ...(title && { title }), ...(due !== undefined && { due_date: due }), ...(area && { area }), ...(priority && { priority }) })
  const after = removing ? undefined : taskBoard(store).find(entry => entry.source_ref === item.source_ref)
  if (after) advance(memory, name, before, itemRevision(after))
}

/** Reiseänderungen gelten nur für den Stand, den das iPhone gesehen hat. */
function tripChange(store: Store, op: Op, force: boolean, ref: (value: unknown) => string, describe: string, patch: object, memory: SyncMemory) {
  const current = trip(store, ref(op.trip)), name = 'trip:' + current.id
  if (!force && !fits(memory, name, revision(op.rev), current.revision)) throw new Clash(current.draft.destination, describe, 'Die Reise wurde am Mac inzwischen geändert.')
  advance(memory, name, current.revision, changeTrip(store, current.id, current.revision, patch).revision)
}

function apply(store: Store, op: Op, memory: SyncMemory, hooks: SyncHooks, force: boolean) {
  // Auf dem Handy neu angelegte Einträge haben eine vorläufige Kennung, die hier zur echten wird.
  const ref = (value: unknown) => { const id = word(value); if (!id) throw new Problem(400, 'Ungültige Kennung.'); return Object.hasOwn(memory.ids, id) ? memory.ids[id] : id }
  const row = (place: 'stock' | 'shopping', id: string) => {
    const found = groceryOverview(store)[place].find(item => item.id === id)
    if (!found) throw new Problem(404, 'Der Artikel ist am Mac nicht mehr vorhanden.')
    return found
  }
  const remember = (made: { id: string }) => { const temporary = word(op.id); if (temporary.startsWith('new-')) memory.ids[temporary] = made.id }
  const optional = (...names: string[]) => Object.fromEntries(names.filter(name => typeof op[name] === 'string').map(name => [name, op[name]]))
  // Menge: hat der Mac sie seit dem gesehenen Stand selbst geändert, entscheidet der Nutzer.
  const quantityClash = (item: { name: string, quantity: string | null }) => {
    if (!force && typeof op.was === 'string' && op.was !== (item.quantity ?? '') && op.quantity !== (item.quantity ?? ''))
      throw new Clash(item.name, `Menge ${String(op.quantity) || '–'}`, `Menge ${item.quantity || '–'}`)
  }
  switch (op.type) {
    case 'shop.add': return remember(putGrocery(store, 'shopping', optional('name', 'quantity', 'category')))
    case 'shop.edit': { const id = ref(op.id), item = row('shopping', id); quantityClash(item); return void putGrocery(store, 'shopping', { ...item, ...optional('quantity', 'category', 'name') }, id) }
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
      const input = optional('name', 'quantity', 'location', 'category', 'status', 'expiry')
      const existing = groceryOverview(store).stock.find(item => groceryKey(item.name) === groceryKey(String(input.name ?? '')))
      return remember(putGrocery(store, 'stock', existing ? { ...existing, ...input, name: existing.name, quantity: input.quantity || existing.quantity, status: 'stocked' } : input))
    }
    case 'stock.edit': { const id = ref(op.id), item = row('stock', id); quantityClash(item); return void putGrocery(store, 'stock', { ...item, ...optional('quantity', 'status', 'location', 'category', 'expiry', 'name') }, id) }
    case 'stock.remove': return void removeGrocery(store, 'stock', ref(op.id))
    case 'recipe.add': return remember(saveRecipe(store, { title: op.title, ingredients: op.ingredients, steps: op.steps, servings: op.servings, baseServings: op.servings }))
    case 'recipe.edit': return void editRecipe(store, ref(op.id), { title: op.title, ingredients: op.ingredients, steps: op.steps, servings: op.servings, baseServings: op.servings })
    case 'recipe.check': return void checkRecipe(store, ref(op.id), op.part === 'steps' ? 'steps' : 'ingredients', Number(op.index), op.checked === true)
    case 'recipe.servings': return void updateRecipePortions(store, ref(op.id), Number(op.servings))
    case 'recipe.remove': return void removeRecipe(store, ref(op.id))
    case 'task.check': {
      const target = typeof op.ref === 'string' && Object.hasOwn(memory.ids, op.ref) ? memory.ids[op.ref] : op.ref
      const before = taskBoard(store).find(entry => entry.source_ref === target)
      checkTask(store, target, op.done === true)
      const after = before && taskBoard(store).find(entry => entry.source_ref === target)
      if (before && after) advance(memory, 'task:' + before.source_ref, itemRevision(before), itemRevision(after))
      return
    }
    case 'task.add': {
      const title = line(op.title, 120), area = typeof op.area === 'string' && Object.hasOwn(areaCategory, op.area) ? op.area as keyof typeof areaCategory : 'privat'
      if (!title) throw new Problem(400, 'Die Aufgabe braucht einen Titel.')
      // Priorität und Notiz wie am Mac (Board kennt hoch/mittel/niedrig, Aufgaben hoch/normal/niedrig).
      const level = op.priority === 'high' ? 'high' : op.priority === 'low' ? 'low' : 'normal'
      // Jede Aufgabe hat eine Frist: ohne Angabe in einer Woche.
      const made = store.workspace.add(null, { title, detail: line(op.detail, 500), date: day(op.due) || new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10), kind: 'task', category: areaCategory[area], priority: level }, 'ui')
      // Das Board kennt Aufgaben unter „task:<id>“; spätere Häkchen oder Änderungen vom iPhone treffen damit dieselbe Aufgabe.
      const temporary = word(op.id); if (temporary.startsWith('new-')) memory.ids[temporary] = 'task:' + made.id
      // Spätere Änderungen vom iPhone beziehen sich auf „Stand 0“ dieser neuen Aufgabe.
      advance(memory, 'task:task:' + made.id, 0, made.revision)
      return
    }
    case 'task.edit': return editTask(store, { ...op, ref: typeof op.ref === 'string' && Object.hasOwn(memory.ids, op.ref) ? memory.ids[op.ref] : op.ref }, force, false, memory)
    case 'task.remove': return editTask(store, { ...op, ref: typeof op.ref === 'string' && Object.hasOwn(memory.ids, op.ref) ? memory.ids[op.ref] : op.ref }, force, true, memory)
    case 'trip.check': {
      const current = trip(store, ref(op.trip)), entry = [...current.checklist, ...current.packing, ...current.extra].find(row => row.id === op.item)
      if (!entry) throw new Problem(404, 'Der Reiseeintrag ist am Mac nicht mehr vorhanden.')
      if (entry.done !== (op.done === true)) changeTrip(store, current.id, current.revision, { kind: 'toggle', item: entry.id, done: op.done === true })
      return
    }
    case 'trip.create': {
      // Neue Reise vom iPhone: lokale Grundlage wie am Mac (Packliste, Checkliste). Den Reiseführer schreibt Pilot erst, wenn du ihn am Mac anforderst.
      const preview = previewTrip({ destination: line(op.destination, 100), departure: line(op.departure, 100) || 'Zuhause', start: op.start, end: op.end, people: Number(op.people) || 1,
        interests: '', exclusions: '', stay: '', transport: op.transport, luggage: op.luggage }, undefined, undefined, store)
      const made = saveTrip(store, preview.id), temporary = word(op.id)
      if (temporary.startsWith('new-')) memory.ids[temporary] = made.id
      return
    }
    case 'trip.move': {
      const items = Array.isArray(op.items) ? op.items.map(word).filter(Boolean).slice(0, 20) : [], period = tripPeriods.find(entry => entry === op.period) ?? null
      if (!items.length || !day(op.date)) throw new Problem(400, 'Ungültige Verschiebung.')
      return tripChange(store, op, force, ref, `${items.length === 1 ? 'Tagespunkt' : items.length + ' Tagespunkte'} auf den ${day(op.date).split('-').reverse().join('.')}`, { kind: 'moves', items, date: day(op.date), period }, memory)
    }
    case 'trip.add': {
      const title = line(op.text, 150), period = tripPeriods.find(entry => entry === op.period)
      if (!title || !day(op.date) || !period) throw new Problem(400, 'Ungültiger Tagespunkt.')
      return tripChange(store, op, force, ref, `„${title}“ am ${day(op.date).split('-').reverse().join('.')} einplanen`, { kind: 'activity', date: day(op.date), period, text: title, place: line(op.place, 150) }, memory)
    }
    case 'trip.remove': {
      const items = Array.isArray(op.items) ? op.items.map(word).filter(Boolean).slice(0, 20) : []
      if (!items.length) throw new Problem(400, 'Ungültige Änderung.')
      return tripChange(store, op, force, ref, 'Tagespunkt entfernen', { kind: 'remove', items }, memory)
    }
    case 'trip.title': {
      const title = line(op.title, 95)
      if (!title || !day(op.date)) throw new Problem(400, 'Ungültiger Tagestitel.')
      return tripChange(store, op, force, ref, `Titel „${title}“`, { kind: 'titles', titles: [{ date: day(op.date), title }] }, memory)
    }
    case 'money.add': {
      const cents = Number(op.cents)
      if (!Number.isSafeInteger(cents) || cents < 1 || cents > 10_000_000) throw new Problem(400, 'Ungültiger Betrag.')
      const date = day(op.date) || new Date().toISOString().slice(0, 10)
      return void saveFinance(store, { kind: 'expense', title: line(op.title, 120) || 'Ausgabe', cents, date, category: line(op.category, 80) || 'Sonstiges', note: 'Vom iPhone' }, date.slice(0, 7))
    }
    case 'money.receipt': {
      // Kassenbon vom iPhone, nach deiner Prüfung dort: Ausgabe buchen und (falls Einkauf freigegeben) Artikel in den Vorrat.
      const cents = Number(op.cents), operation = typeof op.operation === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(op.operation) ? op.operation : ''
      if (!operation || !Number.isSafeInteger(cents) || cents < 1 || cents > 1_000_000) throw new Problem(400, 'Ungültiger Kassenbon.')
      if (store.db.prepare('SELECT 1 FROM grocery_receipts WHERE operation=?').get(operation)) throw new Problem(409, 'Dieser Kassenbon ist schon gebucht.')
      const rows = hooks.stock && Array.isArray(op.rows) ? op.rows.map(name => line(name, 90)).filter(Boolean).slice(0, 30).map(name => normalizeGrocery({ name })) : []
      const date = day(op.date) || new Date().toISOString().slice(0, 10)
      acceptGroceryRows(store, 'stock', rows, { title: line(op.title, 120) || 'Einkauf', cents, date })
      store.db.prepare('INSERT INTO grocery_receipts VALUES (?,?)').run(operation, 'iphone')
      return
    }
    case 'order.decide': {
      const action = ['received', 'kept', 'kept_other', 'return', 'returned', 'deadline', 'reminder'].includes(String(op.action)) ? String(op.action) : ''
      if (!action) throw new Problem(400, 'Ungültige Bestellaktion.')
      // Rückgabefrist am iPhone ändern: gilt danach als selbst eingetragen.
      if (action === 'reminder') return void changeClothingOrder(store, ref(op.order), 'reminder', undefined, op.value === true)
      if (action === 'deadline') { if (!day(op.value)) throw new Problem(400, 'Ungültige Rückgabefrist.'); return void changeClothingOrder(store, ref(op.order), 'deadline', undefined, day(op.value)) }
      return void changeClothingOrder(store, ref(op.order), action, action === 'received' ? undefined : word(op.item))
    }
    case 'wardrobe.add': {
      // Teil vom iPhone, dort geprüft und bestätigt. Das Foto wurde vorher am Mac freigestellt; ohne Foto gibt es ein Symbolbild.
      const made = saveWardrobe(store, { name: line(op.name, 120), category: op.category, garmentType: line(op.garmentType, 45), color: line(op.color, 60), brand: line(op.brand, 70), size: line(op.size, 40) })
      const temporary = word(op.id); if (temporary.startsWith('new-')) memory.ids[temporary] = made.id
      if (op.token !== undefined) garmentPhoto(store, made.id, op.token, hooks)
      return
    }
    case 'wardrobe.edit': {
      const id = ref(op.id), item = garment(store, id), was = (op.was && typeof op.was === 'object' ? op.was : {}) as Record<string, unknown>
      const title = garmentTitle(item), now: Record<string, string> = { name: title, category: item.category, garmentType: item.garmentType ?? '', color: displayColor(item.color).label, brand: item.brand ?? '', size: item.size ?? '' }
      const limits: Record<string, number> = { name: 120, category: 20, garmentType: 45, color: 60, brand: 70, size: 40 }, next: Record<string, string> = {}
      for (const key of Object.keys(limits)) {
        if (op[key] === undefined) continue
        const value = line(op[key], limits[key])
        if (value === now[key]) continue
        if (!force && typeof was[key] === 'string' && was[key] !== now[key]) throw new Clash(title, value || 'leer', now[key] || 'leer')
        next[key] = value
      }
      // Nur wirklich geänderte Felder; der vollständige Produktname und alles Übrige bleiben, wie sie am Mac stehen.
      if (Object.keys(next).length) saveWardrobe(store, { ...item, ...next }, id)
      return
    }
    case 'wardrobe.photo': { const id = ref(op.id); garment(store, id); return garmentPhoto(store, id, op.token, hooks) }
    case 'wardrobe.restore': { const id = ref(op.id); if (outfitOverview(store).wardrobe.find(item => item.id === id)?.saleState !== 'sorted') return; return void changeResale(store, id, 'restore', undefined) }
    case 'wardrobe.original': { const id = ref(op.id); garment(store, id); return void restoreOutfitPhoto(store, id) }
    case 'look.vote': { voteLook(store, op.pieces, op.vote); hooks.voted?.(); return }
    case 'look.save': if (!hooks.saveLook) throw new Problem(423, 'Looks lassen sich am Mac gerade nicht speichern.'); {
      // Die Teile reisen mit: So lässt sich der Look auch sichern, wenn der Vorschlag am Mac längst abgelaufen ist.
      const pieces = Array.isArray(op.pieces) ? op.pieces.slice(0, 12).map(id => ref(id)) : []
      return hooks.saveLook(ref(op.proposal), pieces.length > 1 ? { pieces, occasion: line(op.occasion, 110), style: line(op.style, 30) } : undefined)
    }
    case 'look.remove': return void removeOutfitData(store, 'look', ref(op.id))
    case 'scent.add': if (!hooks.saveScent) throw new Problem(423, 'Düfte lassen sich am Mac gerade nicht speichern.'); return hooks.saveScent(ref(op.token))
    case 'scent.tags': {
      const { occasions, seasons, times, intensity, character, purpose, notes, pairing } = op
      return void updateFragrance(store, ref(op.id), { occasions, seasons, times, intensity, character, purpose, notes, pairing })
    }
    case 'scent.remove': return void store.db.prepare('DELETE FROM wardrobe_fragrances WHERE id=?').run(ref(op.id))
    case 'sale.start': { const id = ref(op.id); garment(store, id); return void changeResale(store, id, 'start', undefined) }
    case 'sale.save': case 'sale.sold': case 'sale.stop': {
      // Nur Teile, die am Mac noch zum Verkauf stehen; Endgültig entfernen bleibt dem Mac vorbehalten.
      const id = ref(op.id), row = resaleList(store).find(entry => entry.id === id)
      if (row?.state !== 'selling') throw new Problem(409, 'Das Teil steht am Mac nicht mehr zum Verkauf.')
      if (op.type !== 'sale.save') return void changeResale(store, id, op.type === 'sale.sold' ? 'sold' : 'restore', undefined)
      return void changeResale(store, id, 'selling', { condition: op.condition, flaws: line(op.flaws, 350), originalPrice: op.original ?? null, priceClass: op.priceClass, quantity: op.quantity, estimate: op.estimate === true, askingPriceCents: op.asking ?? null })
    }
    case 'trip.pack': {
      if (hooks.closet === false) throw new Problem(403, 'Der Kleiderschrank ist nicht für das iPhone freigegeben.')
      const id = trip(store, ref(op.trip)).id, item = ref(op.item), packed = travelWardrobe(store, id)
      if (op.on === true) { garment(store, item); return void saveTravelWardrobe(store, id, [...packed, item]) }
      return void saveTravelWardrobe(store, id, packed.filter(entry => entry !== item))
    }
    case 'wardrobe.sort': { const id = ref(op.id); garment(store, id); return void changeResale(store, id, 'sorted', undefined) }
    case 'job.add': {
      const company = line(op.company, 120), role = line(op.role, 120)
      if (!company || !role) throw new Problem(400, 'Firma und Stelle fehlen.')
      const made = saveApplication(store, { company, role, location: line(op.location, 120), status: 'applied', applied_on: day(op.applied) || null })
      const temporary = word(op.id); if (temporary.startsWith('new-')) memory.ids[temporary] = made.id
      return
    }
    case 'uni.grade': {
      // Nur die Note eines vorhandenen, benoteten Kurses. Alles andere am Unirechner bleibt dem Mac vorbehalten.
      const state = loadUni(store), course = state.data.modules.find(m => m.id === op.id)
      if (!course || !course.graded || course.average) throw new Problem(404, 'Den Kurs gibt es im Unirechner nicht mehr.')
      const grade = parseGrade(line(op.grade, 5), state.data.scale, false)
      if (grade === undefined) throw new Problem(400, 'Diese Note passt nicht, zum Beispiel 1,7.')
      const now = course.grade === null ? '' : formatGrade(course.grade)
      if (!force && now !== line(op.was, 5) && grade !== course.grade) throw new Clash(course.name, `Note ${line(op.grade, 5) || 'leer'}`, `Note ${now || 'leer'}`)
      return void saveUni(store, { ...state.data, modules: state.data.modules.map(m => m === course ? { ...m, grade } : m) }, state.revision)
    }
    case 'job.edit': {
      const id = ref(op.id), row = store.db.prepare('SELECT * FROM applications WHERE id=?').get(id) as Record<string, string | number | null> | undefined
      if (!row) throw new Problem(404, 'Die Bewerbung gibt es am Mac nicht mehr.')
      const status = ['applied', 'reply', 'interview', 'offer', 'rejected', 'withdrawn'].includes(String(op.status)) ? String(op.status) : String(row.status)
      const followUp = op.followUp === undefined ? row.follow_up : day(op.followUp) || null
      const name = 'job:' + id, before = Number(row.revision)
      if (!force && !fits(memory, name, revision(op.rev), before)) throw new Clash(`${row.company} · ${row.role}`, `Status ${status}`, 'Am Mac inzwischen geändert.')
      const saved = saveApplication(store, { company: row.company, role: row.role, location: row.location ?? '', salary: row.salary ?? '', description: row.description ?? '', notes: row.notes ?? '',
        link: row.link ?? '', applied_on: row.applied_on, follow_up: followUp, status }, { id, revision: before })
      return advance(memory, name, before, Number(saved.revision))
    }
    case 'job.remove': {
      const id = ref(op.id), row = store.db.prepare('SELECT company,role,revision FROM applications WHERE id=?').get(id) as { company: string, role: string, revision: number } | undefined
      if (!row) return
      if (!force && !fits(memory, 'job:' + id, revision(op.rev), Number(row.revision))) throw new Clash(`${row.company} · ${row.role}`, 'Löschen', 'Am Mac inzwischen geändert.')
      return void deleteApplication(store, id, Number(row.revision))
    }
    case 'project.create': {
      const title = line(op.title, 160), area = typeof op.area === 'string' && Object.hasOwn(areaCategory, op.area) ? op.area : 'privat'
      if (!title) throw new Problem(400, 'Das Projekt braucht einen Namen.')
      const steps = (Array.isArray(op.steps) ? op.steps : []).map(step => line(step, 120)).filter(Boolean).slice(0, 20).map(step => ({ title: step }))
      const known = new Set(listProjects(store).map(item => item.id))
      applyProjectChange(store, prepareProjectChange(store, manualProjectPlan({ projectIntent: 'create', title, area, description: line(op.description, 600) || null, steps, ...(day(op.date) ? { date: day(op.date), scheduleMode: 'deadline' } : {}) })))
      const made = listProjects(store).find(item => !known.has(item.id)), temporary = word(op.id)
      if (made && temporary.startsWith('new-')) { memory.ids[temporary] = made.id; advance(memory, 'project:' + made.id, 0, made.revision) }
      return
    }
    case 'project.step': case 'project.add': {
      const project = listProjects(store).find(item => item.id === ref(op.project))
      if (!project) throw new Problem(404, 'Das Projekt gibt es am Mac nicht mehr.')
      const name = 'project:' + project.id
      if (!force && !fits(memory, name, revision(op.rev), project.revision)) throw new Clash(project.title, op.type === 'project.add' ? `Neuer Schritt „${line(op.title, 120)}“` : 'Schritt abhaken', 'Das Projekt wurde am Mac inzwischen geändert.')
      if (op.type === 'project.add') {
        const title = line(op.title, 120)
        if (!title) throw new Problem(400, 'Der Schritt braucht einen Titel.')
        const plan = manualProjectPlan({ projectIntent: 'add_step', steps: [{ title, ...(day(op.date) && { date: day(op.date), scheduleMode: 'deadline' }) }] })
        applyProjectChange(store, prepareProjectChange(store, plan, { id: project.id, revision: project.revision }))
      } else {
        const step = project.steps.find(item => item.id === word(op.step))
        if (!step) throw new Problem(404, 'Diesen Schritt gibt es am Mac nicht mehr.')
        if (Boolean(step.completed) !== (op.done === true)) applyProjectChange(store, prepareProjectChange(store, manualProjectPlan({ projectIntent: 'update_step', completed: op.done === true }), { id: project.id, revision: project.revision, stepId: step.id }))
      }
      const after = listProjects(store).find(item => item.id === project.id)
      if (after) advance(memory, name, project.revision, after.revision)
      return
    }
    case 'money.edit': case 'money.remove': {
      const id = ref(op.id), row = store.db.prepare('SELECT revision,month,data FROM finance_entries WHERE id=?').get(id) as { revision: number, month: string, data: string } | undefined
      if (!row) throw new Problem(404, 'Der Finanzeintrag ist am Mac nicht mehr vorhanden.')
      const name = 'money:' + id, draft = JSON.parse(row.data) as Record<string, unknown>
      if (!force && !fits(memory, name, revision(op.rev), Number(row.revision))) throw new Clash(String(draft.title ?? 'Eintrag'), op.type === 'money.remove' ? 'Löschen' : `${line(op.title, 120) || draft.title}: ${(Number(op.cents) / 100).toFixed(2)} €`, 'Am Mac inzwischen geändert.')
      const month = typeof op.month === 'string' && /^\d{4}-\d{2}$/u.test(op.month) ? op.month : row.month
      if (op.type === 'money.remove') return void deleteFinance(store, id, Number(row.revision), month)
      const cents = Number(op.cents)
      if (!Number.isSafeInteger(cents) || cents < 1) throw new Problem(400, 'Ungültiger Betrag.')
      const saved = saveFinance(store, { ...draft, title: line(op.title, 120) || draft.title, cents, ...(day(op.date) && draft.date ? { date: day(op.date) } : {}), ...(line(op.category, 80) && { category: line(op.category, 80) }) }, month, { id, revision: Number(row.revision) })
      return advance(memory, name, Number(row.revision), saved.id === id ? saved.revision : Number(row.revision))
    }
    case 'event.edit': {
      // Nur eigene LifePilot-Termine: abschließen, umbenennen oder entfernen. Google-Termine ändert Pilot im Chat.
      const id = ref(op.ref), current = store.workspace.get(id), name = 'event:' + id
      if (current.kind !== 'appointment' || current.status === 'archived') throw new Problem(404, 'Der Termin ist am Mac nicht mehr vorhanden.')
      const title = line(op.title, 120), status = op.status === 'done' || op.status === 'archived' || op.status === 'open' ? op.status : undefined
      const moving = op.date !== undefined
      if (!title && !status && !moving) throw new Problem(400, 'Keine Änderung.')
      const describe = status === 'archived' ? 'Termin entfernen' : status === 'done' ? 'Termin abschließen' : moving ? `${title || current.title} am ${day(op.date).split('-').reverse().join('.')}${clock(op.start) ? ' um ' + clock(op.start) : ''}` : `Titel „${title}“`
      if (!force && !fits(memory, name, revision(op.rev), current.revision)) throw new Clash(current.title, describe, 'Der Termin wurde am Mac inzwischen geändert.')
      if (moving) moveAppointment(store, id, { from: op.from, date: op.date, start: op.start, end: op.end }, 'iphone')
      const saved = title || status ? store.workspace.update(id, store.workspace.get(id).revision, { ...(title && { title }), ...(status && { status }) }, 'iphone') : store.workspace.get(id)
      return advance(memory, name, current.revision, status === 'archived' ? current.revision : saved.revision)
    }
    case 'reminder.add': {
      const made = addReminder(store, { title: op.title, due_date: day(op.due) || undefined, time: clock(op.time) || null, kind: op.kind, repeat: op.repeat,
        deadline: op.deadline === true, ...(op.alert1 !== undefined && { alert1: op.alert1 }), ...(op.alert2 !== undefined && { alert2: op.alert2 }), note: op.note })
      remember(made)
      return advance(memory, 'reminder:' + made.id, 0, made.revision)
    }
    case 'reminder.edit': {
      const current = reminder(store, ref(op.id)), name = 'reminder:' + current.id
      const patch = Object.fromEntries(['title', 'due_date', 'time', 'kind', 'repeat', 'deadline', 'alert1', 'alert2', 'note'].filter(key => op[key] !== undefined).map(key => [key, op[key]]))
      if (!force && !fits(memory, name, revision(op.rev), current.revision)) throw new Clash(current.title, `„${line(op.title, 120) || current.title}“`, 'Die Erinnerung wurde am Mac inzwischen geändert.')
      return advance(memory, name, current.revision, editReminder(store, current.id, undefined, patch).revision)
    }
    case 'reminder.done': {
      const current = reminder(store, ref(op.id)), done = op.done !== false
      if (done ? current.status === 'open' : current.status === 'done') return advance(memory, 'reminder:' + current.id, current.revision, completeReminder(store, current.id, done).revision)
      return
    }
    case 'reminder.remove': return void removeReminder(store, ref(op.id))
    case 'profile.set': {
      // Feldweise: nur, was am iPhone geändert wurde. Hat der Mac dasselbe Feld inzwischen anders geändert, entscheidest du.
      const changes = op.fields && typeof op.fields === 'object' && !Array.isArray(op.fields) ? op.fields as Record<string, { value?: unknown, was?: unknown }> : {}
      const current = personalProfile(store), next: Record<string, string> = { ...current.fields }
      for (const [key, change] of Object.entries(changes).slice(0, 30)) {
        if (!Object.hasOwn(current.fields, key) || typeof change?.value !== 'string') throw new Problem(400, 'Prüfe deine Profilangaben.')
        const mac = current.fields[key as keyof typeof current.fields]
        if (!force && typeof change.was === 'string' && change.was !== mac && change.value !== mac) throw new Clash('Profil', `${key}: ${line(change.value, 60)}`, `${key}: ${line(mac, 60)}`)
        next[key] = change.value
      }
      return void savePersonalProfile(store, next, current.revision)
    }
    case 'planning.set': {
      const current = planningSettings(store), { revision: rev, ...values } = current
      const routine = op.routine && typeof op.routine === 'object' ? op.routine as Record<string, unknown> : undefined
      const was = op.was && typeof op.was === 'object' ? op.was as Record<string, unknown> : {}
      if (!force && routine) for (const [key, value] of Object.entries(routine)) {
        const mac = (current.routine as Record<string, unknown>)[key]
        if (key in was && was[key] !== mac && value !== mac) throw new Clash('Planung', `${key}: ${String(value)}`, `${key}: ${String(mac)}`)
      }
      const blocks = Array.isArray(op.blocks) ? op.blocks : undefined
      if (!force && blocks && revision(op.rev) !== rev && JSON.stringify(op.blocksWas) !== JSON.stringify(current.blocks)) throw new Clash('Wochenrhythmus', `${blocks.length} feste Zeiten`, 'Am Mac inzwischen geändert.')
      return void savePlanningSettings(store, { ...values, ...(routine && { routine: { ...current.routine, ...routine } }), ...(blocks && { blocks }) }, rev)
    }
    case 'event.create': {
      // Termin direkt vom iPhone (wie am Mac): Titel, Zeit, Wiederholung, Hinweise, Ort. Gilt nur in LifePilot.
      const made = createAppointment(store, { title: op.title, date: op.date, allDay: op.allDay === true, start: op.start, end: op.end, repeat: op.repeat, until: op.until,
        alert1: op.alert1 ?? null, alert2: op.alert2 ?? null, category: op.category, note: op.note, place: op.place, origin: op.origin, originPlace: op.originPlace, mode: op.mode }, 'iphone')
      const temporary = word(op.id); if (temporary.startsWith('new-')) memory.ids[temporary] = made.id
      return advance(memory, 'event:' + made.id, 0, store.workspace.get(made.id).revision)
    }
    case 'place.set': {
      // Ort und Weg eines eigenen Termins (gesucht am iPhone, gespeichert am Mac).
      const id = ref(op.ref)
      return void saveEventPlace(store, planningSettings(store), id, { place: op.place, origin: op.origin, originPlace: op.originPlace, mode: op.mode })
    }
    case 'notify.set': {
      if (!hooks.notify) throw new Problem(423, 'Mitteilungen lassen sich gerade nicht ändern.')
      return void hooks.notify({ ...(op.kinds !== undefined && { kinds: op.kinds }), ...(op.quiet !== undefined && { quiet: op.quiet }) })
    }
    case 'event.add': case 'pilot.ask': {
      if (!hooks.ask) throw new Problem(423, 'Pilot ist am Mac gerade nicht verfügbar.')
      let text = ''
      if (op.type === 'event.add') {
        const title = line(op.title, 120), date = day(op.day), start = clock(op.start), end = clock(op.end)
        if (!title || !date) throw new Problem(400, 'Der Termin braucht Titel und Tag.')
        text = `Trag bitte einen Termin ein: „${title}“ am ${date.split('-').reverse().join('.')}${start ? ' von ' + start + (end ? ' bis ' + end : '') : ' ganztägig'}.`
      } else text = line(op.text, 600)
      if (!text) throw new Problem(400, 'Der Auftrag ist leer.')
      const run = hooks.ask(text)
      memory.asks = [...(memory.asks ?? []), { run, text, at: new Date().toISOString() }].slice(-20)
      return
    }
  }
}

/** Wendet jede Änderung einzeln an. Bereits Verarbeitetes wird nicht wiederholt; Unmögliches wird gemeldet und verworfen; Konflikte warten. */
export function applyPhoneOps(store: Store, ops: Op[], memory: SyncMemory, allowed: readonly Area[] = writableAreas, hooks: SyncHooks = {}): SyncResult {
  const result: SyncResult = { applied: 0, skipped: [] }
  hooks = { ...hooks, closet: allowed.includes('wardrobe'), hint: message => { result.skipped.push(message) } }
  for (const op of ops) {
    const key = String(op.op)
    if (memory.done.includes(key)) continue
    try {
      // Unbekanntes (etwa von einer neueren App-Fassung) wird verworfen und gemeldet, hält aber die übrigen Änderungen nicht auf.
      if (!known.includes(String(op.type))) throw new Problem(400, 'Eine Änderung kennt der Mac nicht.')
      const area = areaOf(String(op.type))
      if (area !== 'notify' && !allowed.includes(area)) throw new Problem(403, 'Dieser Bereich ist nicht für das iPhone freigegeben.')
      store.transaction(() => apply(store, op, memory, hooks, false))
      result.applied++
    } catch (error) {
      if (error instanceof Clash) {
        memory.conflicts = [...(memory.conflicts ?? []), { id: key, at: new Date().toISOString(), area: String(areaOf(String(op.type))), title: error.title.slice(0, 120),
          phone: error.phone.slice(0, 160), mac: error.mac.slice(0, 160), op }].slice(-50)
        result.conflicts = (result.conflicts ?? 0) + 1
      } else if (error instanceof Problem) { result.skipped.push(error.message); result.rejected = [...(result.rejected ?? []), key] }
      else throw error
    }
    memory.done.push(key)
  }
  memory.done = memory.done.slice(-3000)
  memory.ids = Object.fromEntries(Object.entries(memory.ids).slice(-500))
  return result
}

/** Entscheidung über einen Konflikt: „phone“ übernimmt die iPhone-Änderung trotzdem, „mac“ verwirft sie. */
export function resolveConflict(store: Store, memory: SyncMemory, id: string, choice: 'phone' | 'mac', allowed: readonly Area[] = writableAreas) {
  const conflict = (memory.conflicts ?? []).find(entry => entry.id === id)
  if (!conflict) throw new Problem(404, 'Dieser Konflikt ist schon entschieden.')
  if (choice === 'phone') {
    const area = areaOf(String(conflict.op.type))
    if (area !== 'notify' && !allowed.includes(area)) throw new Problem(403, 'Dieser Bereich ist nicht für das iPhone freigegeben.')
    store.transaction(() => apply(store, conflict.op, memory, {}, true))
  }
  memory.conflicts = (memory.conflicts ?? []).filter(entry => entry.id !== id)
}
