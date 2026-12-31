import { applicationOverview } from './applications.ts'
import { clothingOrders } from './clothing-orders.ts'
import { groceryOverview } from './grocery.ts'
import { outfitOverview } from './outfits.ts'
import { listReminders } from './reminders.ts'
import { trips } from './trips.ts'
import { fragranceList } from './wardrobe-extras.ts'
import type { QuickArea, QuickItem } from './quick-index-types.ts'
import type { Store } from './store.ts'

const day = (value?: string | null) => value ? value.slice(0, 10).split('-').reverse().join('.') : ''
const line = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(' · ')

/**
 * Einträge aller Bereiche für ⌘K. Bleibt auf dem Mac: nur Titel und eine kurze Zeile, keine Notizen, Beträge oder Buchungsnummern.
 * Fällt ein Bereich aus, findet die Suche die übrigen trotzdem.
 */
export function quickIndex(store: Store): QuickItem[] {
  const areas: [QuickArea, () => Omit<QuickItem, 'area'>[]][] = [
    ['trip', () => trips(store).map(item => ({ id: item.id, title: item.destination, detail: line('Reise', day(item.start) + '–' + day(item.end)) }))],
    ['order', () => clothingOrders(store).map(item => ({ id: item.id, title: item.merchant, detail: line('Bestellung', day(item.orderedOn)), words: item.items.map(entry => entry.draft.name).join(' ') }))],
    ['application', () => applicationOverview(store).items.map(item => ({ id: item.id, title: line(item.company, item.role), detail: 'Bewerbung', words: item.location }))],
    ['reminder', () => listReminders(store).map(item => ({ id: item.id, title: item.title, detail: line('Erinnerung', day(item.due_date)) }))],
    ['shopping', () => groceryOverview(store).shopping.map(item => ({ id: item.id, title: item.name, detail: line('Einkaufsliste', item.quantity) }))],
    ['stock', () => groceryOverview(store).stock.map(item => ({ id: item.id, title: item.name, detail: line('Vorrat', item.quantity) }))],
    ['recipe', () => (store.db.prepare('SELECT id,title FROM grocery_recipes ORDER BY title').all() as { id: string, title: string }[]).map(item => ({ id: item.id, title: item.title, detail: 'Rezept' }))],
    ['finance', () => (store.db.prepare(`SELECT id,json_extract(data,'$.title') AS title,json_extract(data,'$.category') AS category,max(month) AS month
      FROM finance_entries GROUP BY kind,title ORDER BY title`).all() as { id: string, title: string, category: string, month: string }[]).map(item => ({ id: item.id, title: item.title, detail: line('Finanzen', item.category) }))],
    ['wardrobe', () => outfitOverview(store).wardrobe.map(item => ({ id: item.id, title: item.name, detail: line('Kleiderschrank', item.brand) }))],
    ['fragrance', () => fragranceList(store).map(item => ({ id: item.id, title: line(item.brand, item.name), detail: 'Parfüm' }))],
  ]
  return areas.flatMap(([area, read]) => { try { return read().map(item => ({ area, ...item })) } catch { return [] } }).slice(0, 2000)
}
