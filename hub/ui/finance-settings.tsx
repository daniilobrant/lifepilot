import { amountNumber } from '../runtime/amount-text.ts'
import { useState, type FormEvent } from 'react'
import { budgetCategories, type FinanceGoal, type FinanceOverview } from '../runtime/finance-types.ts'

type Api = <T>(path: string, payload?: object, timeout?: number) => Promise<T>
const euroText = (cents: number | null | undefined) => cents ? String(cents / 100).replace('.', ',') : ''
const toCents = (text: string, label: string): number | null => {
  if (text.trim() === '') return null
  const value = amountNumber(text)
  if (!Number.isFinite(value) || value < 0 || value > 1_000_000) throw new Error(`${label}: Gib einen Betrag zwischen 0 und 1.000.000 € ein.`)
  return Math.round(value * 100)
}
type GoalDraft = { name: string, target: string, saved: string, due: string }

/** Einstellungen von Finanzen & Abos: Sparplan, Zahltag, Sparquote, Notgroschen, Monatsplanung, Sparziele und Monatslimits. Pilot nutzt dieselben Werte. */
export function FinanceSettingsForm({ api, settings, insights, onSaved, onClose }: { api: Api, settings: FinanceOverview['settings'], insights: FinanceOverview['insights'], onSaved: () => void, onClose: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [goals, setGoals] = useState<GoalDraft[]>(() => settings.goals.map((goal: FinanceGoal) => ({ name: goal.name, target: euroText(goal.target), saved: euroText(goal.saved), due: goal.due ?? '' })))
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget), field = (name: string) => String(form.get(name) ?? '')
    setBusy(true); setError('')
    try {
      const limits: Record<string, number> = {}
      for (const category of budgetCategories) { const cents = toCents(field('limit-' + category), category); if (cents) limits[category] = cents }
      const numeric = (name: string, label: string, max: number) => {
        const text = field(name).trim(); if (!text) return null
        const value = Number(text); if (!Number.isInteger(value) || value < 0 || value > max) throw new Error(`${label}: Prüfe die Eingabe.`); return value
      }
      const payload = {
        ...settings, savingsPlan: toCents(field('savings'), 'Sparplan') ?? 0, payday: numeric('payday', 'Zahltag', 31) || null,
        savingsRate: numeric('savingsRate', 'Sparquote', 100), emergencyMonths: numeric('emergencyMonths', 'Notgroschen', 24) || null, emergencyFund: toCents(field('emergencyFund'), 'Rücklage'),
        variablePlan: toCents(field('variablePlan'), 'Variable Ausgaben'), buffer: toCents(field('buffer'), 'Puffer'), target: toCents(field('target'), 'Saldo-Ziel'),
        goals: goals.filter(goal => goal.name.trim()).map(goal => ({ name: goal.name.trim(), target: toCents(goal.target, goal.name) ?? 0, saved: toCents(goal.saved, goal.name) ?? 0, due: goal.due || null })), limits,
      }
      if (payload.goals.some(goal => goal.target < 1)) throw new Error('Jedes Sparziel braucht einen Zielbetrag.')
      await api('/finance/settings', { settings: payload, revision: settings.revision, confirm: true })
      onSaved(); onClose()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Die Einstellungen konnten nicht gespeichert werden.') }
    finally { setBusy(false) }
  }
  const setGoal = (index: number, patch: Partial<GoalDraft>) => setGoals(current => current.map((goal, position) => position === index ? { ...goal, ...patch } : goal))
  return <form className="finance-settings" onSubmit={save}>
    <section className="finance-next" aria-label="Nächste Schritte">
      <h3>Nächste Schritte</h3>
      {insights?.naechsteSchritte.length ? <ul>{insights.naechsteSchritte.map(step => <li key={step}>{step}</li>)}</ul> : <p className="muted">Gerade ist nichts offen.</p>}
      {insights?.tageBisZahltag !== null && insights?.tageBisZahltag !== undefined ? <p className="muted">Zahltag in {insights.tageBisZahltag} {insights.tageBisZahltag === 1 ? 'Tag' : 'Tagen'}.</p> : null}
    </section>
    <p className="muted">Pilot kennt diese Angaben und nutzt sie in Antworten zu Budget, Sparen und Zielen. Die Rechnungen macht LifePilot lokal.</p>
    <h3>Sparen</h3>
    <div className="profile-grid">
      <label>Sparplan monatlich (€)<input name="savings" inputMode="decimal" defaultValue={euroText(settings.savingsPlan)} placeholder="0" /></label>
      <label>Sparquote-Ziel (% vom Gehalt)<input name="savingsRate" inputMode="numeric" defaultValue={settings.savingsRate ?? ''} placeholder="z. B. 20" /></label>
    </div>
    <small>Der Sparplan zählt wie Fixkosten und gilt ab dem Monat, in dem du ihn änderst. 0 schaltet ihn aus.</small>
    <h3>Notgroschen</h3>
    <div className="profile-grid">
      <label>Ziel in Monaten Fixkosten<select name="emergencyMonths" defaultValue={settings.emergencyMonths ?? ''}><option value="">Kein Ziel</option>{[1, 2, 3, 4, 5, 6, 9, 12].map(count => <option key={count} value={count}>{count} {count === 1 ? 'Monat' : 'Monate'}</option>)}</select></label>
      <label>Bisherige Rücklage (€)<input name="emergencyFund" inputMode="decimal" defaultValue={euroText(settings.emergencyFund)} placeholder="0" /></label>
    </div>
    <h3>Monatsplanung</h3>
    <div className="profile-grid">
      <label>Zahltag<select name="payday" defaultValue={settings.payday ?? ''}><option value="">Keine Angabe</option>{Array.from({ length: 31 }, (_, index) => <option key={index} value={index + 1}>{index + 1}.</option>)}</select></label>
      <label>Geplante variable Ausgaben (€)<input name="variablePlan" inputMode="decimal" defaultValue={euroText(settings.variablePlan)} placeholder="optional" /></label>
      <label>Puffer (€)<input name="buffer" inputMode="decimal" defaultValue={euroText(settings.buffer)} placeholder="optional" /></label>
      <label>Saldo-Ziel pro Monat (€)<input name="target" inputMode="decimal" defaultValue={euroText(settings.target)} placeholder="optional" /></label>
    </div>
    <h3>Sparziele</h3>
    {goals.map((goal, index) => <div className="finance-goal" key={index}>
      <label>Name<input value={goal.name} maxLength={60} placeholder="z. B. Urlaub" onChange={event => setGoal(index, { name: event.target.value })} /></label>
      <label>Ziel (€)<input value={goal.target} inputMode="decimal" onChange={event => setGoal(index, { target: event.target.value })} /></label>
      <label>Gespart (€)<input value={goal.saved} inputMode="decimal" onChange={event => setGoal(index, { saved: event.target.value })} /></label>
      <label>Bis<input type="month" value={goal.due} onChange={event => setGoal(index, { due: event.target.value })} /></label>
      <button type="button" className="quiet" aria-label={`Sparziel ${goal.name || index + 1} entfernen`} onClick={() => setGoals(current => current.filter((_, position) => position !== index))}>Entfernen</button>
    </div>)}
    {goals.length < 8 ? <button type="button" onClick={() => setGoals(current => [...current, { name: '', target: '', saved: '', due: '' }])}>+ Sparziel</button> : null}
    <h3>Monatslimits</h3>
    <p className="muted">Pilot meldet, wenn eine Kategorie ihr Limit erreicht oder überschreitet.</p>
    <div className="profile-grid">{budgetCategories.filter(category => category !== 'Sonstiges').map(category =>
      <label key={category}>{category} (€)<input name={'limit-' + category} inputMode="decimal" defaultValue={euroText(settings.limits[category])} placeholder="kein Limit" /></label>)}
      <input type="hidden" name="limit-Sonstiges" value="" /></div>
    {error ? <p className="banner" role="alert">{error}</p> : null}
    <div className="actions jobs-sticky"><button type="button" onClick={onClose}>Abbrechen</button><button type="submit" className="primary" disabled={busy}>Speichern</button></div>
  </form>
}

