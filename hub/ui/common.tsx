import { Icon,type IconName } from './icon.tsx'
import { type ReactNode } from 'react'
import { labels,type Run,type State } from './app-types.ts'

export function Loading({ label }: { label: string }) {
  return <div className="loading" role="status"><span>{label}</span><progress aria-label={label} /></div>
}
export function Status({ state }: { state: State }) {
  return <span className={`status ${state}`}><span className="dot" />{labels[state]}</span>
}
export function Section({ title, icon, children, className }: { title: string, icon: IconName, children: ReactNode, className?: string }) {
  return <section className={className ? 'section ' + className : 'section'}><h2><Icon name={icon}/>{title}</h2>{children}</section>
}
export function RunRow({ run, onClick }: { run: Run, onClick: () => void }) {
  return <button className="run-row card" onClick={onClick}>
    <span className="run-title">{run.input}</span><Status state={run.state} /><span className="arrow" aria-hidden>›</span>
  </button>
}
export const clockFormat = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })
export const formatter = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
export function formatDate(date: string) { return formatter.format(new Date(date)) }

const okAreas = { pilot: 'Pilot-Vorschläge', replies: 'Wartet auf Antwort', finance: 'Finanzvorschläge', orders: 'Bestellungen', applications: 'Bewerbungen', slots: 'Terminvorschläge' }
/** Eine Zeile für alle Bereiche, in denen nichts wartet. Welche Namen sichtbar sind, entscheidet das Stylesheet anhand der gefüllten Karten. */
export function OkDone() {
  return <div className="card ok-done"><p><span aria-hidden>✓</span><strong>Alles erledigt</strong></p>
    <ul aria-label="Bereiche ohne offene Punkte">{Object.entries(okAreas).map(([area, name]) => <li key={area} data-for={area}>{name}</li>)}</ul></div>
}
