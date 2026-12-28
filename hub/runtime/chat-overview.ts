/* Feste Antworten auf die Fragen zum Antippen: aus den eigenen Daten gerechnet, ohne Modell. */
import type { Result } from '../../agents/lifepilot/tools/validate.ts'
import { shortDay, longDay, type LocalData, type LocalReply, type LocalTurn } from './chat-local.ts'
import { presetOf, type Preset } from './chat-presets.ts'
import { depotKnowledge } from './chat-knowledge.ts'
import { loadDepotNews } from './depot-news.ts'
import { financeOverview } from './finance.ts'
import { listHoldings } from './depot.ts'
import { groceryOverview } from './grocery.ts'
import { clothingOrders } from './clothing-orders.ts'
import { applicationOverview } from './applications.ts'
import { applicationStatuses } from './application-types.ts'
import { listProjects } from './projects.ts'
import { listReminders } from './reminders.ts'
import { taskBoard } from './tasks-board.ts'
import { trips } from './trips.ts'
import { loadNews } from './news.ts'
import { newsCategories, newsTitles } from './news-types.ts'
import type { Store } from './store.ts'
import { dateInBerlin, isDate, shiftDay } from './values.ts'

type Area = LocalData['area']
const reply = (area: Area, page: string, label: string, title: string | undefined, lines: string[], summary?: string, extra: LocalData = {}): LocalReply => ({
  result: { tasks: [], questions: [], ...(summary && { summary }) } as Result,
  local: { private: true, ...(area && { area }), ...(title && { title }), ...(lines.length && { lines }), open: { page, label }, ...extra },
})
const euro = (cents: number) => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
const percent = (value: number) => value.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' %'
const signed = (value: number, text: string) => (value > 0 ? '+' : '') + text
const cut = (lines: string[], limit: number, word = 'weitere') => lines.length > limit ? [...lines.slice(0, limit), `und ${lines.length - limit} ${word === 'weitere' ? word : 'weitere ' + word}`] : lines
const when = (day: string, today: string) => day === today ? 'heute' : day === shiftDay(today, 1) ? 'morgen' : day.slice(0, 4) === today.slice(0, 4) ? shortDay(day) : `${shortDay(day)} ${day.slice(0, 4)}`

/** Echte Fristen: offene Aufgaben mit Datum, Projektziele, Fristen aus Erinnerungen und Abgabetermine. Vergangene Termine sind keine Fristen. */
export function openDeadlines(store: Store, today = dateInBerlin()): { title: string, date: string, late: boolean }[] {
  const found = taskBoard(store, today).filter(item => !item.completed && item.due_date && item.source_type !== 'travel').map(item => ({ title: item.source_type === 'project' && item.source_label && item.source_label !== item.title ? `${item.source_label}: ${item.title}` : item.title, date: item.due_date! }))
  for (const item of listReminders(store)) if (item.deadline) found.push({ title: item.title, date: item.due_date })
  const slots = store.db.prepare(`SELECT t.id,t.title,t.due_date,(SELECT min(s.at) FROM schedule s WHERE s.task_id=t.id AND s.kind='slot' AND s.state<>'dismissed' AND s.at>=?) AS at
    FROM tasks t WHERE t.kind='appointment' AND t.status='open'`).all(new Date().toISOString()) as { id: string, title: string, due_date: string | null, at: string | null }[]
  for (const item of slots) {
    const date = item.at ? dateInBerlin(new Date(item.at)) : item.due_date
    if (date && date >= today && /abgabe|frist|deadline|klausur|prüfung|präsentation|\bpräsi\b|einreich/iu.test(item.title)) found.push({ title: item.title, date })
  }
  const seen = new Set<string>()
  return found.filter(item => isDate(item.date) && !seen.has(item.title + item.date) && seen.add(item.title + item.date)).sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'de')).map(item => ({ ...item, late: item.date < today }))
}

function deadlines(store: Store, today: string): LocalReply {
  const all = openDeadlines(store, today), late = all.filter(item => item.late), next = all.filter(item => !item.late)
  if (!all.length) return reply('tasks', 'Aufgaben', 'Aufgaben öffnen', undefined, [], 'Gerade ist keine Frist offen.')
  return reply('tasks', 'Aufgaben', 'Aufgaben öffnen', next.length ? `${next.length === 1 ? 'Eine Frist kommt' : next.length + ' Fristen kommen'}${late.length ? `, ${late.length} überfällig` : ''}` : late.length === 1 ? 'Eine Frist ist überfällig' : `${late.length} Fristen sind überfällig`,
    [...cut(late.map(item => `${item.title} · ${when(item.date, today)} · überfällig`), 3, 'überfällig'), ...cut(next.map(item => `${item.title} · ${when(item.date, today)}`), 5)])
}

function money(store: Store, key: Preset, today: string): LocalReply {
  const view = financeOverview(store, today.slice(0, 7), today), t = view.totals, page = (title: string | undefined, lines: string[], summary?: string, more?: string[]) => reply('money', 'Finanzen & Abos', 'Finanzen öffnen', title, lines, summary, more ? { more } : {})
  if (!t.income) return page(undefined, [], 'Für diesen Monat ist noch kein Einkommen eingetragen. Trag es unter Finanzen ein, dann rechne ich das für dich aus.')
  const base = t.base || t.income, costs = [`Einnahmen · ${euro(t.income)}`, `Fixkosten · ${euro(t.fixed)}`, `Abos · ${euro(t.subscriptions)}`, ...(t.savings ? [`Sparplan · ${euro(t.savings)}`] : [])]
  if (key === 'left') return page(t.balance < 0 ? `${euro(-t.balance)} über dem Budget` : `${euro(t.balance)} übrig diesen Monat`, [...costs, `Ausgaben bisher · ${euro(t.variable)}`], undefined, ['Wie hoch ist meine Sparquote?', 'Wie steht mein Depot?'])
  if (key === 'room') return page(`${euro(t.room)} nach Fixkosten, Abos und Sparplan`, [`Gehalt · ${euro(t.base)}`, ...costs.slice(1)], undefined, ['Was bleibt mir übrig?', 'Wie hoch ist meine Sparquote?'])
  if (key === 'savings') return t.savings ? page(`${percent(t.savings / base * 100)} Sparquote`, [`Sparplan · ${euro(t.savings)} im Monat`, `Gehalt · ${euro(base)}`, `Im Jahr · ${euro(t.savings * 12)}`], undefined, ['Was bleibt mir übrig?', 'Wie steht mein Depot?']) : page(undefined, [], 'Du hast noch keinen Sparplan eingetragen, deshalb gibt es keine Sparquote.')
  if (key === 'fixedShare') return page(`${percent((t.fixed + t.subscriptions) / base * 100)} vom Gehalt`, [`Fixkosten · ${euro(t.fixed)}`, `Abos · ${euro(t.subscriptions)}`, `Gehalt · ${euro(base)}`], undefined, ['Was bleibt mir übrig?', 'Wie hoch ist meine Sparquote?'])
  if (view.investable === null) return page(`${euro(Math.max(0, t.room))} rechnerisch frei`, [], 'Mit geplanten variablen Ausgaben und Puffer unter Finanzen rechne ich es genauer.')
  return page(`${euro(view.investable)} im Monat möglich`, [...costs, ...(view.plannedVariable === null ? [] : [`Geplante Ausgaben · ${euro(view.plannedVariable)}`]), `Puffer · ${euro(view.settings.buffer ?? 0)}`], 'Rechnerischer Spielraum, keine Anlageberatung.')
}

function depot(store: Store, key: Preset, today: string): LocalReply {
  const page = (title: string | undefined, lines: string[], summary?: string, more?: string[]) => reply('money', 'Finanzen & Abos', 'Depot öffnen', title, lines, summary, { open: { page: 'Finanzen & Abos', tab: 'Depot', label: 'Depot öffnen' }, ...(more && { more }) })
  if (!listHoldings(store).length) return page(undefined, [], 'Im Depot ist noch keine Position eingetragen.')
  if (key === 'depotNews' || key === 'depotOutlook') {
    const news = loadDepotNews(store), date = news ? 'Stand ' + longDay(news.created.slice(0, 10)) + '.' : ''
    const lines = key === 'depotNews' ? news?.headlines.slice(0, 5).map(item => `${item.position}: ${item.headline} · ${item.source}`) : news?.outlook.slice(0, 3).map(item => `${item.title}: ${item.reason}`)
    return lines?.length ? page(key === 'depotNews' ? 'Meldungen zu deinen Positionen' : 'Ausblick für dein Depot', lines, date + (key === 'depotOutlook' ? ' Keine Anlageberatung.' : ''), [key === 'depotNews' ? 'Was ist der Ausblick für mein Depot?' : 'Gibt es Meldungen zu meinen Positionen?'])
      : page(undefined, [], 'Dazu liegen noch keine Meldungen vor. Im Depot holst du sie mit „Überblick erstellen“.')
  }
  const info = depotKnowledge(store, today)
  if (!('gesamtwert' in info) || info.gesamtwert === undefined) return page(undefined, [], 'Im Depot ist noch keine Position eingetragen.')
  const amount = (value: number) => euro(Math.round(value * 100)), total = amount(info.gesamtwert), trend = info.verlauf?.trend.dreissig, date = info.kurseVom ? 'Kurse vom ' + longDay(info.kurseVom) + '.' : undefined
  if (key === 'depotSplit') return page('So ist dein Depot verteilt', cut(info.nachKategorie!.map(item => `${item.name} · ${percent(item.anteilProzent)} · ${amount(item.wert)}`), 8), date, ['Wie steht mein Depot?', 'Wie hat sich mein Depot in 30 Tagen entwickelt?'])
  if (key === 'depotTrend') return trend ? page(`${signed(trend.veraenderungEuro, amount(trend.veraenderungEuro))} in 30 Tagen`, [`Heute · ${total}`, ...(trend.veraenderungProzent === null ? [] : [`Veränderung · ${signed(trend.veraenderungProzent, percent(trend.veraenderungProzent))}`])], trend.hinweis, ['Wie steht mein Depot?', 'Wie ist mein Depot verteilt?'])
    : page(undefined, [], `Für 30 Tage gibt es noch nicht genug Aufzeichnungen. Aktuell steht dein Depot bei ${total}.`)
  if (key === 'depotSalaries') {
    const base = financeOverview(store, today.slice(0, 7), today).totals.base
    return base ? page(`${(info.gesamtwert * 100 / base).toLocaleString('de-DE', { maximumFractionDigits: 1 })} Monatsgehälter`, [`Depot · ${total}`, `Gehalt · ${euro(base)}`]) : page(undefined, [], 'Dafür fehlt dein Gehalt unter Finanzen.')
  }
  const gain = info.gewinnVerlust
  return page(`${total} im Depot`, [...(gain ? [`Gewinn/Verlust · ${signed(gain.euro, amount(gain.euro))}${gain.prozent === null ? '' : ` (${signed(gain.prozent, percent(gain.prozent))})`}`] : []), ...(trend ? [`30 Tage · ${signed(trend.veraenderungEuro, amount(trend.veraenderungEuro))}`] : []), ...cut(info.positionen!.map(item => `${item.name} · ${amount(item.wert)}`), 5)], date, ['Wie hat sich mein Depot in 30 Tagen entwickelt?', 'Wie ist mein Depot verteilt?'])
}

function news(store: Store, key: Preset): LocalReply {
  const briefing = loadNews(store), wanted = key === 'newsTech' ? ['technik'] as const : newsCategories
  const lines = wanted.flatMap(name => (briefing?.categories[name] ?? []).slice(0, key === 'newsTech' ? 5 : 2).map(item => `${key === 'newsTech' ? '' : newsTitles[name] + ': '}${item.headline} · ${item.source}`))
  if (!lines.length) return reply(undefined, 'News', 'News holen', undefined, [], key === 'newsTech' && briefing ? 'Im letzten Briefing steht nichts zur Technik.' : 'Dein News-Briefing ist noch leer. Im Bereich News holst du mit einem Klick die aktuellen Meldungen.')
  return reply(undefined, 'News', 'News öffnen', key === 'newsTech' ? 'Neues aus der Technik' : 'Aktuelle News', lines, `Stand ${longDay(briefing!.created.slice(0, 10))}.`)
}

/** Antwort auf eine Frage zum Antippen, sonst null. „today“, „free“, „mails“, „weather“ und „recipes“ beantwortet der Arbeiter, weil sie Kalender oder Netz brauchen. */
export function overview({ store, text, today = dateInBerlin() }: LocalTurn): LocalReply | null {
  const key = presetOf(text)
  switch (key) {
    case 'deadlines': return deadlines(store, today)
    case 'left': case 'room': case 'savings': case 'fixedShare': case 'invest': return money(store, key, today)
    case 'depot': case 'depotTrend': case 'depotSplit': case 'depotSalaries': case 'depotNews': case 'depotOutlook': return depot(store, key, today)
    case 'news': case 'newsTech': return news(store, key)
    case 'projects': {
      const all = listProjects(store, today).filter(item => item.status === 'active')
      return reply('tasks', 'Projekte', 'Projekte öffnen', all.length ? all.length === 1 ? 'Ein aktives Projekt' : `${all.length} aktive Projekte` : undefined, cut(all.map(item => {
        const open = item.steps.filter(step => !step.completed), next = [...open].sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))[0]
        return `${item.title} · ${item.steps.length ? `${item.steps.length - open.length} von ${item.steps.length} erledigt` : 'noch ohne Schritte'}${next ? ` · als Nächstes: ${next.title}${next.date ? `, ${when(next.date, today)}${next.date < today ? ' (überfällig)' : ''}` : ''}` : ''}${item.date ? ` · Ziel ${when(item.date, today)}` : ''}`
      }), 6), all.length ? undefined : 'Gerade ist kein Projekt aktiv.')
    }
    case 'jobs': {
      const all = applicationOverview(store).items, open = all.filter(item => item.status !== 'rejected' && item.status !== 'withdrawn')
      return reply('jobs', 'Bewerbungen', 'Bewerbungen öffnen', open.length ? open.length === 1 ? 'Eine laufende Bewerbung' : `${open.length} laufende Bewerbungen` : undefined,
        cut(open.map(item => `${item.company} · ${item.role} · ${applicationStatuses[item.status]}`), 8), open.length ? undefined : all.length ? 'Gerade läuft keine Bewerbung.' : 'Du hast noch keine Bewerbung eingetragen.')
    }
    case 'trip': {
      const next = trips(store, today)[0]
      if (!next) return reply('travel', 'Urlaubsplaner', 'Reise planen', undefined, [], 'Es ist keine Reise geplant.')
      const days = Math.round((Date.parse(next.start) - Date.parse(today)) / 86_400_000)
      return reply('travel', 'Urlaubsplaner', 'Reise öffnen', `${next.destination.split(',')[0]} · ${days <= 0 ? 'läuft gerade' : days === 1 ? 'morgen' : `in ${days} Tagen`}`,
        [`${longDay(next.start)} bis ${longDay(next.end)}`, ...(next.tasks[1] ? [`Vorbereitung · ${next.tasks[0]} von ${next.tasks[1]} erledigt`] : []), ...(next.packed[1] ? [`Packliste · ${next.packed[0]} von ${next.packed[1]} eingepackt`] : []), ...(next.tasks[0] < next.tasks[1] ? [`Als Nächstes: ${next.next}`] : [])])
    }
    case 'shopping': {
      const open = groceryOverview(store).shopping.filter(item => !item.checked)
      return reply('shop', 'Vorrat & Einkauf', 'Einkauf öffnen', open.length ? open.length === 1 ? 'Ein Artikel fehlt' : `${open.length} Artikel fehlen` : undefined, cut(open.map(item => [item.name, item.quantity].filter(Boolean).join(' · ')), 15), open.length ? undefined : 'Deine Einkaufsliste ist leer.')
    }
    case 'returns': {
      const rows = clothingOrders(store).filter(order => order.status !== 'closed' && order.status !== 'cancelled').flatMap(order => {
        const items = order.items.filter(item => item.decision === 'return' || item.arrived && item.decision === 'pending')
        return items.length ? [{ order, items }] : []
      }).sort((a, b) => (a.order.deadline ?? '9999').localeCompare(b.order.deadline ?? '9999'))
      return reply('orders', 'Bestellungstracker', 'Bestellungen öffnen', rows.length ? rows.length === 1 ? 'Eine Rückgabe ist offen' : `${rows.length} Rückgaben sind offen` : undefined, cut(rows.map(({ order, items }) =>
        `${order.merchant} · ${items.map(item => item.draft.name).slice(0, 2).join(', ')}${items.length > 2 ? ` und ${items.length - 2} weitere` : ''} · ${items.some(item => item.decision === 'return') ? 'zurückschicken' : 'noch entscheiden'}${order.deadline ? ` · bis ${when(order.deadline, today)}${order.deadline < today ? ' (abgelaufen)' : ''}` : ''}`), 6), rows.length ? undefined : 'Gerade ist keine Rückgabe offen.')
    }
    default: return null
  }
}
