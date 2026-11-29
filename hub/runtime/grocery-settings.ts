import type { Store } from './store.ts'
import { Problem } from './settings.ts'
import { personalProfile } from './personal-profile.ts'
import type { RecipePreference } from './grocery-types.ts'

/*
 * Eigene Einstellungen für Vorrat & Einkauf. Alles hier wird wirklich ausgewertet:
 * Ernährung und Allergien filtern Rezeptvorschläge, „Mag ich nicht“ schließt Zutaten aus, die Haushaltsgröße ist die Standard-Portionszahl.
 * Beim ersten Öffnen werden Ernährung, Haushalt und Allergien aus dem bisherigen Profil übernommen.
 */
export const groceryDiets = { '': 'Keine Angabe', alles: 'Alles', vegetarisch: 'Vegetarisch', vegan: 'Vegan', pescetarisch: 'Pescetarisch', halal: 'Halal', koscher: 'Koscher' } as const
export const groceryAllergies = ['Gluten', 'Laktose', 'Nüsse', 'Erdnüsse', 'Eier', 'Soja', 'Fisch', 'Schalentiere', 'Sellerie', 'Senf', 'Sesam', 'Lupinen']
export const groceryDislikes = ['Koriander', 'Pilze', 'Oliven', 'Rosenkohl', 'Zwiebeln', 'Knoblauch', 'Paprika', 'Aubergine', 'Fenchel', 'Rote Bete', 'Tomaten', 'Kürbis', 'Spinat', 'Blumenkohl', 'Brokkoli', 'Ingwer', 'Chili', 'Rosinen', 'Leber', 'Innereien', 'Thunfisch', 'Lachs', 'Garnelen', 'Tofu', 'Rosmarin', 'Kümmel', 'Ananas', 'Sardellen']
export type GrocerySettings = { diet: string, household: string, allergies: string[], dislikes: string[], revision: number }
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/gu, '').trim().slice(0, limit) : ''
const list = (value: unknown, max: number) => {
  const seen = new Set<string>()
  return (Array.isArray(value) ? value : []).map(item => text(item, 40).replace(/,/gu, ' ')).filter(item => { const key = item.toLowerCase(); if (!item || seen.has(key)) return false; seen.add(key); return true }).slice(0, max)
}
const clean = (raw: Record<string, unknown>): Omit<GrocerySettings, 'revision'> => {
  const diet = text(raw.diet, 20), household = text(raw.household, 2)
  if (!Object.hasOwn(groceryDiets, diet)) throw new Problem(400, 'Prüfe deine Angabe zur Ernährung.')
  if (household && (!/^\d{1,2}$/u.test(household) || Number(household) < 1 || Number(household) > 12)) throw new Problem(400, 'Prüfe die Haushaltsgröße.')
  return { diet, household, allergies: list(raw.allergies, 20), dislikes: list(raw.dislikes, 40) }
}
export function grocerySettings(store: Store): GrocerySettings {
  const row = store.db.prepare('SELECT details, revision FROM grocery_settings WHERE id=1').get() as { details: string, revision: number } | undefined
  if (row) { try { return { ...clean(JSON.parse(row.details) as Record<string, unknown>), revision: Number(row.revision) } } catch { /* fällt auf das Profil zurück */ } }
  const fields = personalProfile(store).fields
  const safe = (action: () => Omit<GrocerySettings, 'revision'>) => { try { return action() } catch { return { diet: '', household: '', allergies: [], dislikes: [] } } }
  return { ...safe(() => clean({ diet: fields.diet, household: fields.household, allergies: fields.allergies.split(',') })), revision: 0 }
}
export function saveGrocerySettings(store: Store, value: unknown, revision: unknown): GrocerySettings {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Number.isSafeInteger(revision)) throw new Problem(400, 'Prüfe deine Einstellungen.')
  const input = value as Record<string, unknown>
  if (Object.keys(input).some(key => !['diet', 'household', 'allergies', 'dislikes'].includes(key))) throw new Problem(400, 'Prüfe deine Einstellungen.')
  const details = clean(input)
  return store.transaction(() => {
    const current = grocerySettings(store)
    if (current.revision !== revision) throw new Problem(409, 'Deine Einstellungen wurden inzwischen geändert. Lade neu.')
    if (current.revision === 0) store.db.prepare('INSERT INTO grocery_settings (id,details) VALUES (1,?)').run(JSON.stringify(details))
    else store.db.prepare("UPDATE grocery_settings SET details=?,revision=revision+1,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=1").run(JSON.stringify(details))
    return grocerySettings(store)
  })
}
/** Ergänzt die im Chat genannten Wünsche um die gespeicherten Einstellungen. */
export function withGrocerySettings(preference: RecipePreference, settings: GrocerySettings): RecipePreference {
  const meat = settings.diet === 'halal' || settings.diet === 'koscher' ? ['Schweinefleisch'] : []
  const excluded = [...new Map([...preference.excluded, ...settings.allergies, ...settings.dislikes, ...meat].map(item => [item.toLowerCase(), item])).values()]
  const mode = preference.mode ?? (settings.diet === 'vegan' ? 'vegan' as const : settings.diet === 'vegetarisch' ? 'vegetarian' as const : undefined)
  return { ...preference, excluded, ...(mode && { mode }), allergy: preference.allergy || settings.allergies.length > 0 }
}
