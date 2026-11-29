import type { Store } from './store.ts'
import { financeOverview } from './finance.ts'
import { budgetCategories, budgetCategory, money, monthlyCents } from './finance-types.ts'
import { dateInBerlin } from './values.ts'

/*
 * Auswertung der Finanz-Einstellungen: Zahltag, Sparquote, Notgroschen, Sparziele und Kategorie-Limits.
 * Alles wird lokal berechnet. Die Oberfläche zeigt die „nächsten Schritte“, der Pilot-Chat bekommt dieselben Zahlen.
 */
const monthsBetween = (from: string, to: string) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5)) - Number(from.slice(5))
const euros = (cents: number) => Math.round(cents) / 100

export function financeInsights(store: Store, today = dateInBerlin()) {
  const month = today.slice(0, 7), view = financeOverview(store, month, today), plan = view.settings, totals = view.totals
  const base = totals.base || totals.income, fixedMonthly = totals.fixed + totals.subscriptions
  const steps: string[] = []

  let paydayIn: number | null = null
  if (plan.payday) {
    const year = Number(today.slice(0, 4)), monthIndex = Number(today.slice(5, 7)) - 1, day = Number(today.slice(8))
    const lastOf = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
    const next = day <= Math.min(plan.payday, lastOf(year, monthIndex)) ? Date.UTC(year, monthIndex, Math.min(plan.payday, lastOf(year, monthIndex)))
      : Date.UTC(year, monthIndex + 1, Math.min(plan.payday, lastOf(year, monthIndex + 1)))
    paydayIn = Math.round((next - Date.UTC(year, monthIndex, day)) / 86_400_000)
  }

  const quote = base > 0 ? Math.round(totals.savings / base * 1000) / 10 : null
  if (plan.savingsRate !== null && base > 0 && quote !== null && quote < plan.savingsRate) {
    const missing = Math.ceil(base * plan.savingsRate / 100) - totals.savings
    steps.push(`Sparquote ${quote} % liegt unter deinem Ziel von ${plan.savingsRate} %. Mit ${money(missing)} mehr im Sparplan erreichst du es.`)
  }

  let emergency: { zielMonate: number, soll: number, rücklage: number, abgedeckteMonate: number | null, fehlbetrag: number } | null = null
  if (plan.emergencyMonths && fixedMonthly > 0) {
    const need = plan.emergencyMonths * fixedMonthly, fund = plan.emergencyFund ?? 0
    emergency = { zielMonate: plan.emergencyMonths, soll: euros(need), rücklage: euros(fund), abgedeckteMonate: Math.round(fund / fixedMonthly * 10) / 10, fehlbetrag: euros(Math.max(0, need - fund)) }
    if (fund < need) {
      const monthly = totals.room > 0 ? Math.min(totals.room, Math.ceil((need - fund) / 6)) : 0
      steps.push(`Notgroschen: ${money(need - fund)} fehlen bis ${plan.emergencyMonths} Monate Fixkosten.` + (monthly > 0 ? ` Mit ${money(monthly)} im Monat bist du in etwa ${Math.ceil((need - fund) / monthly)} Monaten dort.` : ''))
    }
  }

  const goals = plan.goals.map(goal => {
    const missing = Math.max(0, goal.target - goal.saved)
    const left = goal.due ? Math.max(1, monthsBetween(month, goal.due)) : null
    const monthly = left && missing > 0 ? Math.ceil(missing / left) : null
    if (missing > 0 && monthly) steps.push(`Sparziel „${goal.name}“: ${money(missing)} fehlen bis ${goal.due}, das sind ${money(monthly)} pro Monat.`)
    else if (missing > 0) steps.push(`Sparziel „${goal.name}“: ${money(missing)} fehlen noch. Lege einen Zielmonat fest, um die Monatsrate zu sehen.`)
    return { name: goal.name, ziel: euros(goal.target), gespart: euros(goal.saved), fehlt: euros(missing), zielMonat: goal.due, proMonatNötig: monthly === null ? null : euros(monthly),
      fortschrittProzent: Math.min(100, Math.round(goal.saved / goal.target * 100)) }
  })

  const spent = new Map<string, number>()
  for (const entry of view.entries) if (entry.kind === 'fixed' || entry.kind === 'subscription' || entry.kind === 'expense') {
    const key = budgetCategory(entry); spent.set(key, (spent.get(key) ?? 0) + monthlyCents(entry))
  }
  const limits = budgetCategories.filter(category => plan.limits[category]).map(category => {
    const limit = plan.limits[category], used = spent.get(category) ?? 0
    if (used > limit) steps.push(`${category}: ${money(used - limit)} über dem Monatslimit von ${money(limit)}.`)
    else if (used > limit * 0.85) steps.push(`${category}: ${money(limit - used)} bis zum Monatslimit von ${money(limit)}.`)
    return { kategorie: category, limit: euros(limit), ausgegeben: euros(used), rest: euros(limit - used), überschritten: used > limit }
  })

  if (!plan.payday && !plan.savingsRate && !plan.emergencyMonths && !plan.goals.length && !limits.length)
    steps.push('Lege in den Einstellungen deinen Zahltag, ein Sparziel oder Monatslimits fest, dann zeigt LifePilot hier die nächsten Schritte.')
  return { monat: month, zahltag: plan.payday, tageBisZahltag: paydayIn, sparquoteIstProzent: quote, sparquoteZielProzent: plan.savingsRate,
    fixkostenProMonat: euros(fixedMonthly), notgroschen: emergency, sparziele: goals, kategorieLimits: limits, naechsteSchritte: steps.slice(0, 6) }
}
