// Outfit-Bereich am iPhone: Was nur der Mac kann (Looks zusammenstellen, Produkte und Düfte suchen), läuft über diese Anfragen.
import { Problem } from './settings.ts'
import { isDate } from './values.ts'
import { outfitDayparts, outfitStyles } from './outfit-types.ts'

export type PhoneOutfitRequest =
  | { op: 'looks', occasion: string, date: string, daypart?: string, style?: string, required: string[], trip?: string, weather: boolean, event?: { title: string, start?: string, category?: string } }
  | { op: 'find', name: string, brand: string } | { op: 'link', address: string } | { op: 'scents', query: string }
  /** Ein Teil im Vorschlag tauschen; Produktbild aus einem bereitgelegten oder gespeicherten Foto zeichnen. */
  | { op: 'swap', proposal: string, item: string } | { op: 'paint', token: string, item: string, part: string }
/** Ein Treffer der Suche. Das Bild wird vor dem Versand verkleinert; `token` verweist auf das Original im Arbeitsspeicher des Macs. */
export type PhoneFound = { token: string, photo?: Uint8Array, name: string, brand: string, detail: string, draft: Record<string, string> }
export type PhoneLook = { proposal: string, look: Record<string, unknown> }

const word = (value: unknown) => typeof value === 'string' && /^[A-Za-z0-9-]{1,60}$/u.test(value) ? value : ''
const line = (value: unknown, limit: number) => {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string' || value.length > limit || /[\u0000-\u001f\u007f]/u.test(value)) throw new Problem(400, 'Bitte prüfe die Eingaben.')
  return value.trim()
}

export function phoneOutfitRequest(value: unknown): PhoneOutfitRequest {
  const input = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>
  if (input.op === 'find') {
    const name = line(input.name, 120), brand = line(input.brand, 70)
    if (name.length < 3) throw new Problem(400, 'Gib mindestens drei Zeichen ein.')
    return { op: 'find', name, brand }
  }
  if (input.op === 'link') {
    const address = line(input.address, 2000)
    if (!/^https:\/\//iu.test(address)) throw new Problem(400, 'Der Link beginnt mit https://.')
    return { op: 'link', address }
  }
  if (input.op === 'scents') {
    const query = line(input.query, 300)
    if (query.length < 3) throw new Problem(400, 'Gib den Duftnamen ein.')
    return { op: 'scents', query }
  }
  if (input.op === 'swap') {
    const proposal = word(input.proposal), item = word(input.item)
    if (!proposal || !item) throw new Problem(400, 'Ungültige Auswahl.')
    return { op: 'swap', proposal, item }
  }
  if (input.op === 'paint') {
    const token = word(input.token), item = word(input.item)
    if (!token === !item) throw new Problem(400, 'Ungültiges Foto.')
    return { op: 'paint', token, item, part: line(input.part, 160) }
  }
  if (input.op !== 'looks') throw new Problem(400, 'Ungültige Outfit-Anfrage.')
  const daypart = outfitDayparts.find(part => part === input.daypart), style = outfitStyles.find(entry => entry === input.style)
  if (!isDate(input.date)) throw new Problem(400, 'Wähle ein gültiges Datum.')
  if (!Array.isArray(input.required) || input.required.length > 8 || input.required.some(entry => !word(entry))) throw new Problem(400, 'Ungültige Auswahl.')
  const event = input.event && typeof input.event === 'object' ? input.event as Record<string, unknown> : undefined, title = event ? line(event.title, 200) : ''
  return { op: 'looks', occasion: line(input.occasion, 110), date: String(input.date), required: input.required.map(word), weather: input.weather === true,
    ...(daypart && { daypart }), ...(style && { style }), ...(input.trip !== undefined && { trip: word(input.trip) }),
    ...(title && { event: { title, ...(/^\d{2}:\d{2}$/u.test(String(event!.start ?? '')) && { start: String(event!.start) }), ...(word(event!.category) && { category: word(event!.category) }) } }) }
}
