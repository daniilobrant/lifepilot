import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { savePersonalProfile } from '../../../hub/runtime/personal-profile.ts'
import { grocerySettings, saveGrocerySettings, withGrocerySettings } from '../../../hub/runtime/grocery-settings.ts'
import { groceryIdeas } from '../../../hub/runtime/grocery.ts'

test('Einstellungen für Vorrat & Einkauf: Übernahme aus dem Profil, Speichern mit Revision, Prüfung', () => {
  const store = new Store(':memory:', 'private')
  try {
    savePersonalProfile(store, { diet: 'vegetarisch', household: '2', allergies: 'Nüsse, Gluten' }, 0)
    const first = grocerySettings(store)
    assert.deepEqual([first.diet, first.household, first.allergies, first.revision], ['vegetarisch', '2', ['Nüsse', 'Gluten'], 0])
    const saved = saveGrocerySettings(store, { diet: 'vegan', household: '3', allergies: ['Soja', 'soja', 'Sesam'], dislikes: ['Koriander'] }, 0)
    assert.deepEqual([saved.diet, saved.household, saved.allergies, saved.dislikes, saved.revision], ['vegan', '3', ['Soja', 'Sesam'], ['Koriander'], 1])
    assert.throws(() => saveGrocerySettings(store, { diet: 'vegan' }, 0), { status: 409 })
    assert.throws(() => saveGrocerySettings(store, { diet: 'unbekannt' }, 1), { status: 400 })
    assert.throws(() => saveGrocerySettings(store, { household: '40' }, 1), { status: 400 })
    assert.throws(() => saveGrocerySettings(store, { extra: 'x' }, 1), { status: 400 })
    const merged = withGrocerySettings({ excluded: ['Pilze'] }, saved)
    assert.deepEqual(merged.excluded, ['Pilze', 'Soja', 'Sesam', 'Koriander'])
    assert.equal(merged.mode, 'vegan'); assert.equal(merged.allergy, true)
    assert.equal(withGrocerySettings({ excluded: [], mode: 'meat' }, saved).mode, 'meat')
    assert.ok(Array.isArray(groceryIdeas(store)))
  } finally { store.db.close() }
})
