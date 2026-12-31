import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { routeSteps, upcoming, type DayPlan, type Transit } from '../runtime/day-plan-shared.ts'
import type { Routine, WeekReview } from '../runtime/day-plan.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
type Overview = { today: DayPlan, tomorrow: DayPlan, week: WeekReview, sunday: boolean, places: boolean, routine: Routine, incomplete: boolean }

const clock = (iso: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
const weekday = (day: string) => new Intl.DateTimeFormat('de-DE', { weekday: 'short', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z')).replace('.', '')
const shortDay = (day: string) => weekday(day) + ' ' + day.slice(8, 10) + '.' + day.slice(5, 7) + '.'
const count = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many)

function useOverview(api: Api, refreshKey: string) {
  const [overview, setOverview] = useState<Overview>()
  useEffect(() => {
    let active = true
    void api<Overview>('/day-plan', undefined, 25_000).then(value => { if (active) setOverview(value) }, () => {})
    return () => { active = false }
  }, [api, refreshKey])
  return overview
}

/** „Wann muss ich los?“: tagsüber für heute, ab 17 Uhr für morgen samt Aufstehzeit. */
export function DepartureNote({ api, refreshKey, onSettings, both = false }: { api: Api, refreshKey: string, onSettings: () => void, both?: boolean }) {
  const overview = useOverview(api, refreshKey)
  if (!overview) return null
  if (!overview.places) return both ? <p className="departure-empty">Hinterlege unter <button type="button" className="link" onClick={onSettings}>Einstellungen → Planung</button> dein Zuhause und Uni oder Arbeit, dann sagt LifePilot, wann du los musst.</p> : null
  const now = Date.now(), evening = new Date().getHours() >= 17
  const next = upcoming(overview.today, new Date(now))
  const rows: { key: string, label: string, detail: string, route?: Transit }[] = []
  if (both || !evening) for (const item of next) rows.push({ key: 'h' + item.start, label: `Los um ${clock(item.leave)} ${item.to}`, detail: (item.later ? 'Falls du noch zu Hause bist · ' : '') + `${item.title} um ${clock(item.start)} · ${item.minutes} Min. Weg`, route: item.route })
  if (both || evening) {
    const plan = overview.tomorrow, first = plan.departures.find(item => !item.later)
    if (plan.wake) rows.push({ key: 'w', label: `Morgen aufstehen um ${clock(plan.wake)}`, detail: (first ? `Los um ${clock(first.leave)} ${first.to} · ${first.title} um ${clock(first.start)}`
      : plan.first ? `${plan.first.title} um ${clock(plan.first.start)}` : '') + ` · ${overview.routine.ready} Min. Morgenroutine`, route: first?.route })
    else if (both) rows.push({ key: 'w', label: 'Morgen kein früher Termin', detail: '' })
  }
  if (!rows.length) return null
  return <ul className="departure-note" aria-label="Wann muss ich los?">{rows.map(row => <li key={row.key}><strong>{row.label}</strong>{row.detail ? <small>{row.detail}</small> : null}
    {row.route ? <details className="departure-route"><summary>Verbindung mit Bus und Bahn</summary><ol>{routeSteps(row.route).map((step, n) => <li key={n}>{step}</li>)}</ol></details> : null}</li>)}</ul>
}

type Now = { day: string, events: { start: string, end: string, title: string, now: boolean, category: string | null }[], allDay: string[],
  holiday: string | null,
  tomorrow: { count: number, first: { start: string, title: string } | null } }

const minutesOf = (clock: string) => { const [hour = 0, minute = 0] = clock.split(':').map(Number); return hour * 60 + minute }
/** Restzeit in Worten: „in 2 Std. 5 Min.“, „in 40 Min.“, „jetzt“. */
export const countdown = (minutes: number) => minutes <= 0 ? 'jetzt' : 'in ' + (minutes >= 60 ? Math.floor(minutes / 60) + ' Std.' + (minutes % 60 ? ' ' + minutes % 60 + ' Min.' : '') : minutes + ' Min.')

/** Was gerade ansteht: der nächste Termin, und wann du los musst. Das Wetter steht daneben. */
export function NowCard({ api, refreshKey, onCalendar, children }: { api: Api, refreshKey: string, onCalendar: () => void, children?: ReactNode }) {
  const [now, setNow] = useState<Now>()
  useEffect(() => {
    let active = true
    const load = () => void api<Now>('/now', undefined, 25_000).then(value => { if (active) setNow(value) }, () => {})
    load()
    // Der nächste Termin wandert mit der Uhr mit.
    const timer = setInterval(() => { if (!document.hidden) load() }, 300_000)
    return () => { active = false; clearInterval(timer) }
  }, [api, refreshKey])
  // Die Restzeit läuft ohne neue Abfrage weiter.
  const [, tick] = useState(0)
  useEffect(() => { const timer = setInterval(() => { if (!document.hidden) tick(value => value + 1) }, 30_000); return () => clearInterval(timer) }, [])
  if (!now) return <section className="card now-card" aria-label="Was ansteht" aria-busy="true"><div className="now-main"><small>Als Nächstes</small><strong>Wird geladen …</strong></div></section>
  const event = now.events[0], later = event ? undefined : now.tomorrow.first
  const minute = minutesOf(new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }))
  const running = event && minutesOf(event.start) <= minute, length = event?.end ? minutesOf(event.end) - minutesOf(event.start) : 0
  const left = event?.end ? minutesOf(event.end) - minute : 0
  const rest = !event ? '' : !running ? countdown(minutesOf(event.start) - minute) : length > 0 && left > 0 ? 'noch ' + countdown(left).slice(3) : ''
  return <section className="card now-card" data-event={event ? 'true' : undefined} aria-label="Was ansteht">
    <div className="now-main">
      <small>{running ? 'Läuft gerade' : 'Als Nächstes'}</small>
      <button type="button" className="link now-title" onClick={onCalendar}>{event ? event.title : later ? later.title : now.allDay[0] ?? 'Nichts mehr geplant'}</button>
      <span>{event ? running ? event.end ? 'bis ' + event.end + ' Uhr' : 'seit ' + event.start + ' Uhr' : 'heute um ' + event.start + ' Uhr' : later ? 'morgen um ' + later.start + ' Uhr' : now.allDay.length ? 'heute ganztägig' : 'Heute und morgen ist frei.'}</span>
      {rest ? <strong className="now-rest">{rest}</strong> : null}
      {running && length > 0 && left > 0 ? <progress className="now-progress" max={length} value={length - left} aria-label="Fortschritt des Termins"/> : null}
      {children}
    </div>
  </section>
}

/** Sonntags auf Start: Rückblick auf die Woche und Ausblick auf die nächste. */
export function WeekCard({ api, refreshKey }: { api: Api, refreshKey: string }) {
  const overview = useOverview(api, refreshKey)
  if (!overview?.sunday) return null
  const { week } = overview, next = week.next
  return <section className="card week-card" aria-label="Wochenrückblick und Wochenausblick">
    <div>
      <WeekFold title="Deine Woche" lead={(week.done.count ? count(week.done.count, 'Aufgabe', 'Aufgaben') + ' erledigt · ' : '') + count(week.events, 'Termin', 'Termine')}
        rows={week.done.titles.map((title, n) => <li key={n}>{title}</li>)} />
    </div>
    <div>
      <WeekFold title="Nächste Woche" lead={count(next.events, 'Termin', 'Termine') + ' · ' + count(next.deadlines.length, 'Frist', 'Fristen') + (next.wake ? ' · Montag aufstehen um ' + clock(next.wake) : '')}
        hint={next.busiest ? 'Am vollsten: ' + shortDay(next.busiest.day) + ' mit ' + next.busiest.count + ' Terminen' : ''}
        rows={[...next.deadlines.map((item, n) => <li key={'d' + n}><strong>Frist {shortDay(item.day)}</strong> {item.title}</li>),
          ...next.highlights.map((item, n) => <li key={'h' + n}><strong>{shortDay(item.day)} {item.time}</strong> {item.title}</li>)]} />
    </div>
    {overview.incomplete ? <small>Ein Teil des Google-Kalenders fehlt in der Auswertung.</small> : null}
  </section>
}

/** Eine Woche als eine Zeile: Titel und Kurzfassung, der Pfeil rechts öffnet die Einzelheiten. */
function WeekFold({ title, lead, hint = '', rows }: { title: string, lead: string, hint?: string, rows: ReactNode[] }) {
  const head = <span><strong>{title}</strong><span className="week-lead">{lead}</span>{hint ? <span className="week-hint">{hint}</span> : null}</span>
  return rows.length ? <details className="week-fold"><summary>{head}</summary><ul>{rows}</ul></details> : <div className="week-fold">{head}</div>
}
