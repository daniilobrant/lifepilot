import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { financeSettings, saveFinanceSettings } from '../../../hub/runtime/finance.ts'
import { financeInsights } from '../../../hub/runtime/finance-insights.ts'
import { financeKnowledge } from '../../../hub/runtime/chat-knowledge.ts'

test('Finanz-Einstellungen: Prüfung, Speichern mit Revision, Auswertung und Chat-Wissen', () => {
  const store = new Store(':memory:', 'private')
  try {
    assert.equal(financeSettings(store).payday, null)
    const saved = saveFinanceSettings(store, { savingsPlan: 15000, payday: 28, savingsRate: 20, emergencyMonths: 3, emergencyFund: 100000,
      goals: [{ name: 'Urlaub', target: 120000, saved: 20000, due: '2027-03' }], limits: { Shopping: 5000, 'Lebensmittel & Einkauf': 30000 } }, 0)
    assert.deepEqual([saved.payday, saved.savingsRate, saved.emergencyMonths, saved.goals.length, saved.limits.Shopping, saved.savingsPlan], [28, 20, 3, 1, 5000, 15000])
    assert.throws(() => saveFinanceSettings(store, { payday: 40 }, 1), { status: 400 })
    assert.throws(() => saveFinanceSettings(store, { goals: [{ name: '', target: 5 }] }, 1), { status: 400 })
    assert.throws(() => saveFinanceSettings(store, { goals: [{ name: 'x', target: 500, due: '2027-13' }] }, 1), { status: 400 })
    assert.throws(() => saveFinanceSettings(store, { limits: { Unbekannt: 100 } }, 1), { status: 400 })
    assert.throws(() => saveFinanceSettings(store, { payday: 5 }, 0), { status: 409 })
    const kept = saveFinanceSettings(store, { savingsPlan: 15000 }, 1)
    assert.equal(kept.payday, 28)
    const insights = financeInsights(store, '2026-11-29')
    assert.equal(financeInsights(store, '2026-11-27').tageBisZahltag, 1)
    assert.equal(financeInsights(store, '2026-11-29').tageBisZahltag, 29)
    const goal = insights.sparziele[0]
    assert.equal(goal.fehlt, 1000); assert.equal(goal.proMonatNötig, 250); assert.equal(goal.fortschrittProzent, 17)
    assert.ok(insights.naechsteSchritte.some(step => step.includes('Urlaub')))
    assert.ok(financeKnowledge(store, '2026-11-29').einstellungen.sparziele.length === 1)
  } finally { store.db.close() }
})
