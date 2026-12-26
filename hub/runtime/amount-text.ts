/**
 * Beträge so lesen, wie man sie tippt: „12,50“, „12.50“, „1.250“, „1.250,00“ und „12,50 €“.
 * Ein einzelner Punkt mit genau drei Ziffern danach trennt Tausender, sonst ist er ein Komma.
 */
export function amountNumber(value: unknown): number {
  const raw = String(value ?? '').replace(/[\s€']/gu, '')
  if (raw.includes(',')) return /^-?[\d.]+(?:,\d+)?$|^-?,\d+$/u.test(raw) ? Number(raw.replace(/\./gu, '').replace(',', '.')) : NaN
  if (/^-?\d{1,3}(?:\.\d{3})+$/u.test(raw)) return Number(raw.replace(/\./gu, ''))
  return /^-?\d+(?:\.\d+)?$/u.test(raw) ? Number(raw) : NaN
}
