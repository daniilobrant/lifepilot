/*
 * Rückgabefrist einer Bestellung selbst ermitteln:
 * 1. ausdrückliche Frist in einer Mail („Rückgabe bis 05.01.2027“) – wird schon beim Mailabgleich gelesen,
 * 2. Rückgabedauer aus dem Mailtext („30 Tage Rückgaberecht“),
 * 3. bekannte Rückgaberegel des Shops (Liste unten oder einmalige Websuche nur mit Shopname und Domain),
 * jeweils ab dem Lieferdatum. Eine selbst eingetragene Frist hat immer Vorrang und wird nie überschrieben.
 */
import type { Store } from './store.ts'
import { dateInBerlin, shiftDay } from './values.ts'

export type ReturnPolicy = { days: number, basis: 'delivery' | 'order', source: string }

/** Übliche Rückgabedauer großer Shops (ab Lieferung). Bitte im Zweifel in den Shopbedingungen prüfen. */
const known: Record<string, number> = {
  'zalando.de': 100, 'zalando.com': 100, 'amazon.de': 30, 'amazon.com': 30, 'hm.com': 30, 'zara.com': 30, 'uniqlo.com': 30,
  'aboutyou.de': 30, 'aboutyou.com': 30, 'asos.com': 28, 'otto.de': 30, 'mango.com': 30, 'cos.com': 30, 'arket.com': 30,
  'weekday.com': 30, 'nike.com': 30, 'adidas.de': 30, 'adidas.com': 30,
}

/** „30 Tage Rückgaberecht“, „100 Tage kostenloser Rückversand“, „30-day returns“ → Anzahl Tage. */
export function returnDaysFromText(text: string): number | null {
  const match = /(\d{2,3})\s*(?:-\s*)?(?:tage|tagen|days?)\b[^\n.]{0,30}?(?:rückgabe|rückgaberecht|rückversand|retoure|rücksendung|umtausch|returns?)/iu.exec(text)
    ?? /(?:rückgabe(?:recht|frist)?|rückversand|retoure|rücksendung|returns?)[^\n.]{0,40}?(\d{2,3})\s*(?:tage|tagen|days?)\b/iu.exec(text)
  const days = match ? Number(match[1]) : NaN
  return Number.isInteger(days) && days >= 7 && days <= 365 ? days : null
}

export function knownPolicy(domain: string): ReturnPolicy | null {
  const days = known[domain.toLowerCase()]
  return days ? { days, basis: 'delivery', source: 'übliche Rückgaberegel des Shops' } : null
}

export function storedPolicy(store: Store, domain: string): ReturnPolicy | null {
  const row = store.db.prepare('SELECT days,basis,source FROM shop_return_policies WHERE domain=?').get(domain) as { days: number | null, basis: string | null, source: string | null } | undefined
  return row?.days ? { days: row.days, basis: row.basis === 'order' ? 'order' : 'delivery', source: row.source || 'Shopbedingungen' } : null
}

export function savePolicy(store: Store, domain: string, policy: ReturnPolicy | null) {
  store.db.prepare(`INSERT INTO shop_return_policies (domain,days,basis,source,checked_at) VALUES (?,?,?,?,?)
    ON CONFLICT(domain) DO UPDATE SET days=excluded.days,basis=excluded.basis,source=excluded.source,checked_at=excluded.checked_at`)
    .run(domain, policy?.days ?? null, policy?.basis ?? null, policy?.source ?? null, dateInBerlin())
}

/** Wurde für diese Domain schon (auch erfolglos) gesucht? Erfolglose Suchen werden nach 30 Tagen wiederholt. */
export function policyChecked(store: Store, domain: string, today = dateInBerlin()) {
  const row = store.db.prepare('SELECT days,checked_at FROM shop_return_policies WHERE domain=?').get(domain) as { days: number | null, checked_at: string } | undefined
  return Boolean(row && (row.days || row.checked_at > shiftDay(today, -30)))
}

const dm = (day: string) => day.split('-').reverse().join('.')
/** Frist und Erklärung aus Rückgabedauer und Bestell- bzw. Lieferdatum. Ohne Lieferdatum bei „ab Lieferung“ noch keine Frist. */
export function deadlineFrom(policy: ReturnPolicy, ordered: string, delivered: string | null, shop: string) {
  const base = policy.basis === 'order' ? ordered : delivered
  const basis = policy.basis === 'order' ? 'ab Bestellung' : 'ab Lieferung'
  if (!base) return { deadline: null, note: `${policy.days} Tage ${basis} (${policy.source} ${shop}); Frist folgt mit der Lieferung.` }
  return { deadline: shiftDay(base, policy.days), note: `${policy.days} Tage ${basis} am ${dm(base)} (${policy.source} ${shop}).` }
}
