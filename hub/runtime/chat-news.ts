/* News im Pilot-Chat: Ist der Stand nicht von heute, holt LifePilot zuerst neue Meldungen und antwortet dann. */
import { strip } from './chat-topics.ts'
import { presetOf } from './chat-presets.ts'
import { severalRequests } from './message-analysis.ts'
import { loadNews } from './news.ts'
import { newsCategories, newsTitles } from './news-types.ts'
import { longDay, type LocalReply } from './chat-local.ts'
import type { Store } from './store.ts'
import { dateInBerlin } from './values.ts'

const news = /\b(?:news(?:-?briefing)?|nachrichten|schlagzeilen?|neuigkeiten)\b|\bneues (?:in|im|aus|beim?|von)\b.*\b(?:technik|politik|wirtschaft|sport|welt|borse|region|deutschland|ki)\b|\bwelt\b.*\b(?:passiert|los)\b|\b(?:passiert|los)\b.*\b(?:in der|auf der) welt\b|\blos\b.*\bdraussen\b/u
const other = /\b(?:e-?mails?|mails?|posteingang|postfach|whatsapp|depot|position\w*|meine[nr]? aktien|bestellung\w*|projekt\w*|bewerbung\w*|termin\w*|erinner\w*|kalender|einstellung\w*|themen|trag\w*|schreib\w*|schick\w*|antwort\w*|aufgaben?|offne|geh)\b/u
const renew = /\b(?:aktualisier\w*|refresh\w*|update\w*|hole?|lade?|abrufen|neu laden)\b/u
const filler = new Set('was sind die der das den aktuell aktuelle aktuellen neu neue neues neuen neueste neuesten neuste neusten heutige heutigen heute von gibt gibts es s an mir bitte zeig zeige gib sag nenn mal ey hey hallo pilot so denn gerade jetzt meine und wie welche lauten auch noch uber pilot chat news nachrichten schlagzeile schlagzeilen neuigkeiten briefing newsbriefing'.split(' '))

/** „refresh“ = ausdrücklich aktualisieren, „show“ = allgemeine Frage, „ask“ = bestimmte Frage, die das Modell aus den Meldungen beantwortet. */
export function newsWish(text: string): 'refresh' | 'show' | 'ask' | null {
  const key = presetOf(text), t = strip(text)
  if (key === 'news' || key === 'newsTech') return 'show'
  if (key || t.length > 300 || !news.test(t) || other.test(t)) return null
  if (severalRequests(text)) return 'ask'
  if (renew.test(t)) return 'refresh'
  return (t.match(/[\p{L}\d]+/gu) ?? []).every(word => filler.has(word)) ? 'show' : 'ask'
}

export const newsStale = (store: Store, today = dateInBerlin()) => { const created = loadNews(store)?.created; return !created || dateInBerlin(new Date(created)) !== today }

/** Vorgänge, die gerade auf neue Meldungen warten; nur für den Hinweis im Chat. */
export const waitingForNews = new Set<string>()

export function newsCard(store: Store, text: string, error = ''): LocalReply {
  const briefing = loadNews(store), tech = presetOf(text) === 'newsTech'
  const lines = (tech ? ['technik'] as const : newsCategories).flatMap(name => (briefing?.categories[name] ?? []).slice(0, tech ? 5 : 2).map(item => `${tech ? '' : newsTitles[name] + ': '}${item.headline} · ${item.source}`))
  const at = briefing ? new Date(briefing.created) : null, day = at ? dateInBerlin(at) : ''
  const stand = at ? `Stand ${day === dateInBerlin() ? 'heute' : longDay(day)}, ${at.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })} Uhr.` : ''
  const summary = [error && `Das Aktualisieren hat nicht geklappt. ${error}`, lines.length ? stand : briefing ? 'Im letzten Briefing steht dazu nichts.' : error ? '' : 'Dein News-Briefing ist noch leer.'].filter(Boolean).join(' ')
  return { result: { tasks: [], questions: [], ...(summary && { summary }) }, local: { private: true, ...(lines.length && { title: tech ? 'Neues aus der Technik' : 'Aktuelle News', lines }), open: { page: 'News', label: 'News öffnen' }, more: ['News aktualisieren'] } }
}
