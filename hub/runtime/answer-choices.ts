/*
 * Antwortvorschläge (Bubbles) für Rückfragen in allen Bereichen, am Mac und am iPhone gleich.
 * Reihenfolge: allgemeine Regeln (Ja/Nein, A oder B, Uhrzeit, Dauer …), dann echte Namen aus den eigenen Daten
 * („Welche Reise meinst du?“ → deine Reisen). Nichts davon geht an ein Modell; es sind nur Knöpfe zum Antippen.
 */
import type { Store } from './store.ts'
import type { Result } from '../../agents/lifepilot/tools/validate.ts'
import { quickReplyFor } from './quick-replies.ts'
import { questionKind } from './choice-rules.ts'
import { listProjects } from './projects.ts'
import { trips } from './trips.ts'
import { applicationOverview } from './applications.ts'
import { clothingOrders } from './clothing-orders.ts'
import { groceryOverview } from './grocery.ts'
import { financeOverview } from './finance.ts'
import { outfitOverview } from './outfits.ts'
import { dateInBerlin, shiftDay } from './values.ts'

const safe = <T>(read: () => T, fallback: T) => { try { return read() } catch { return fallback } }
const short = (text: string) => text.replace(/\s+/gu, ' ').trim().slice(0, 58)
const unique = (items: string[]) => [...new Set(items.map(short).filter(Boolean))].slice(0, 4)
const dm = (day: string) => day.slice(8, 10) + '.' + day.slice(5, 7) + '.'

/** Letzter Fragesatz eines längeren Textes („Ich habe X gefunden. Soll ich es eintragen?“). */
export function lastQuestion(text: string) {
  const parts = text.trim().split(/(?<=[.!?])\s+/u).filter(part => part.endsWith('?'))
  return parts.at(-1) ?? text.trim()
}

/** Regeln ohne eigene Daten. */
export function ruleChoices(question: string): string[] | undefined {
  const sentence = lastQuestion(question)
  for (const candidate of [question, sentence]) {
    const reply = quickReplyFor([candidate])
    if (reply?.kind === 'choices') return reply.choices
    if (reply?.kind === 'date-range') return undefined
  }
  const text = sentence.toLocaleLowerCase('de-DE')
  // „Welche Kategorie: Arbeit, Uni oder Freizeit?“ → genau diese drei.
  const list = /(?:^|[:\s])([^,:?]{1,40}),\s*([^,:?]{1,40})(?:,\s*([^,:?]{1,40}))?\s+oder\s+([^,:?]{1,40})\?\s*$/u.exec(sentence)
  if (list) {
    const items = [list[1], list[2], list[3], list[4]].filter((item): item is string => !!item)
      .map(item => item.trim().split(/\s+/u).slice(-3).join(' ').replace(/^\p{Ll}/u, letter => letter.toLocaleUpperCase('de-DE')))
    if (items.every(item => item.length <= 40)) return unique(items)
  }
  if (questionKind(sentence) === 'duration') return ['30 Minuten', '60 Minuten', '90 Minuten']
  if (/\bpriorit/u.test(text) && /\b(?:welche|wie hoch|wie wichtig)\b/u.test(text)) return ['Hoch', 'Mittel', 'Niedrig']
  if (/\b(?:kategorie|bereich)\b/u.test(text) && /\b(?:welche[nrm]?|in welche|zu welche)/u.test(text)) return ['Arbeit', 'Uni', 'Freizeit']
  if (/\bwie oft\b|\bwiederhol/u.test(text)) return ['Einmalig', 'Jede Woche', 'Alle zwei Wochen', 'Jeden Monat']
  if (/^(?:sollen|soll|möchtest|willst|darf|kann|brauchst|hast|ist|sind|passt|stimmt|gefällt|reicht|bleibt|nimmst|magst)\b[^?]*\?$/u.test(text) && !/\boder\b/u.test(text) && !/\b(?:welche[rsnm]?|wann|wie|was|wo|wer|wohin|warum)\b/u.test(text)) return ['Ja', 'Nein']
  return undefined
}

/** Echte Namen aus den eigenen Daten, wenn die Rückfrage nach einem bestimmten Eintrag fragt. */
export function contextChoices(store: Store, question: string, today = dateInBerlin()): string[] | undefined {
  const text = lastQuestion(question).toLocaleLowerCase('de-DE')
  const asks = (noun: string) => new RegExp(`\\b(?:welche[nrsm]?|meinst du|welches|um welche[nrsm]?|für welche[nrsm]?|zu welche[nrsm]?)\\b[^?]{0,30}\\b${noun}`, 'u').test(text) // nosemgrep: javascript.lang.security.audit.detect-non-literal-regexp.detect-non-literal-regexp
  if (asks('(?:reise|urlaub|trip)')) return unique(safe(() => trips(store, today), []).map(item => `${item.destination.split(',')[0]} · ${dm(item.start)}`))
  if (asks('projekt')) return unique(safe(() => listProjects(store, today), []).filter(item => item.status === 'active').map(item => item.title))
  if (asks('(?:bewerbung|stelle|firma)')) return unique(safe(() => applicationOverview(store).items, []).filter(item => !['rejected', 'withdrawn'].includes(item.status)).map(item => item.company + ' · ' + item.role))
  if (asks('(?:bestellung|paket|lieferung)')) return unique(safe(() => clothingOrders(store), []).filter(item => item.status !== 'closed' && item.status !== 'cancelled').map(item => item.merchant + ' ' + item.reference))
  if (asks('(?:abo|abonnement)')) return unique(safe(() => financeOverview(store, today.slice(0, 7), today).entries, []).filter(item => item.kind === 'subscription').map(item => item.title))
  if (asks('(?:vertrag|fixkost)')) return unique(safe(() => financeOverview(store, today.slice(0, 7), today).entries, []).filter(item => item.kind === 'subscription' || item.kind === 'fixed').map(item => item.title))
  if (asks('(?:artikel|lebensmittel|zutat)')) return unique(safe(() => groceryOverview(store).shopping.filter(item => !item.checked).map(item => item.name), []))
  if (asks('(?:teil|kleidungsstück)')) {
    // Je eine Auswahl aus Oberteil, Hose, Jacke und Schuhen statt vier ähnlicher Teile.
    const items = safe(() => outfitOverview(store).wardrobe, []).filter(item => !item.orderState && !item.saleState)
    return unique([/hemd|pullover|shirt|strick|oberteil|sweat/iu, /hose|jeans/iu, /jacke|mantel/iu, /schuh|sneaker|stiefel/iu].flatMap(kind => items.find(item => kind.test(item.category))?.name ?? []))
  }
  if (asks('(?:termin|aufgabe|frist|abgabe)')) {
    const until = shiftDay(today, 14), appointment = /termin/u.test(text)
    return unique(store.workspace.list().filter(task => task.status === 'open' && (appointment ? task.kind === 'appointment' : task.kind !== 'appointment') &&
      task.due_date && task.due_date >= today && task.due_date <= until).sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? '')).map(task => task.title))
  }
  return undefined
}

/** Ergänzt fehlende Antwortvorschläge zu einer Rückfrage. Eigene Vorschläge des Modells bleiben unverändert. */
export function suggestChoices(store: Store, result: Result): string[] | undefined {
  if (!result.questions.length || result.choices?.length) return undefined
  const question = result.questions[0]
  const own = safe(() => contextChoices(store, question), undefined)
  if (own && own.length >= 2) return own
  if (own?.length === 1) return own
  return ruleChoices(question)
}
