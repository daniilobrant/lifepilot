import type { BatchResult } from './bulk-approval.tsx'
import type { Dispatch, SetStateAction } from 'react'
import { Icon } from './icon.tsx'
import { PlanningPanel } from './planning-settings.tsx'
import { PhonePanel } from './phone-settings.tsx'
import { BulkApproval } from './bulk-approval.tsx'
import { ModelSettings } from './model-settings.tsx'
import type { CalendarConfirmation } from '../runtime/calendar-conflicts.ts'
import { ProfilePanel } from './personal-profile.tsx'
import { api } from './server-api.ts'
import { type Page } from './pages.ts'
import { type Run,type Snapshot } from './app-types.ts'
import { RunRow,Section } from './common.tsx'
import { GoogleSettings,PersonalAccountOverview } from './google-settings.tsx'
import { AppearanceSettings } from './appearance.tsx'

type Props = {
  approvePilotProposals: (items: readonly { id: string; title: string; approval: string; }[]) => Promise<BatchResult>
  builderStatus: string
  busy: boolean
  clearInboxFeed: () => void
  improvement: string
  mutate: <T>(path: string, payload: object) => Promise<(T & { calendarConfirmation?: CalendarConfirmation; }) | undefined>
  navigate: (name: Page) => void
  offline: string
  openDraft: (message: string) => void
  pendingAdoptions: { id: string; title: string; approval: string; }[]
  setBuilderStatus: Dispatch<SetStateAction<string>>
  setFinanceTab: Dispatch<SetStateAction<"Finanzen" | "Depot">>
  setImprovement: Dispatch<SetStateAction<string>>
  setSettingsSection: Dispatch<SetStateAction<"Skills" | "Allgemein" | "Profil" | "Planung" | "iPhone" | "Verbindungen">>
  settingsSection: "Skills" | "Allgemein" | "Profil" | "Planung" | "iPhone" | "Verbindungen"
  show: (id: string) => void
  snapshot: Snapshot
  waiting: Run[]
}
/** Einstellungen mit allen Unterbereichen. */
export function SettingsPage({ approvePilotProposals, builderStatus, busy, clearInboxFeed, improvement, mutate, navigate, offline, openDraft, pendingAdoptions, setBuilderStatus, setFinanceTab, setImprovement, setSettingsSection, settingsSection, show, snapshot, waiting }: Props) {
  return <>
            <nav className="segmented" aria-label="Einstellungsbereiche">
              {(['Profil','Planung','Allgemein','Verbindungen','iPhone','Skills'] as const).map(item=><button type="button" key={item} aria-pressed={settingsSection===item}
                onClick={()=>setSettingsSection(item)}>{item}</button>)}
            </nav>
            {settingsSection==='Skills' ? <>
              {waiting.length ? <Section title="Freigaben" icon="check">{waiting.map(run => <RunRow key={run.id} run={run} onClick={() => { show(run.id); document.getElementById('agent-chat')?.focus() }} />)}<BulkApproval items={pendingAdoptions} disabled={busy||!!offline} approve={approvePilotProposals}
                description="LifePilot übernimmt die offenen Pilot-Vorschläge. Kalenderänderungen werden lokal ausgeführt."/></Section> : null}
              {(()=>{
                // Nur echte Skills: Pilot-Skills im Chat (agents/lifepilot/skills) oder Abläufe, die ein Modell nutzen. Reine Funktionen stehen in ihrem Bereich.
                const list = ([
                  ['Kalenderplanung','calendar','Plant Termine, Zeitfenster und Serien, mit Ort, Weg und Verbindung.','Kalender',()=>navigate('Kalender')],
                  ['Erinnerungen','bell','Erinnert pünktlich an Tabletten, Fristen und Retouren.','Kalender',()=>navigate('Kalender')],
                  ['Freie Zeiten','wand','Findet Lücken zwischen Terminen und Aufgaben.','Fragen',()=>openDraft('Welche freien Zeitfenster habe ich diese Woche?')],
                  ['Fristenwächter','clock','Zeigt offene und überfällige Fristen.','Fragen',()=>openDraft('Welche Fristen sind offen oder überfällig?')],
                  ['Mail-Manager','envelope','Ordnet Mails und schlägt Termine, Fristen und Ausgaben vor.','Posteingang',()=>navigate('Posteingang')],
                  ['Antwortvorschläge','chat','Schreibt drei Antwortentwürfe zum Kopieren.','Start',()=>navigate('Start')],
                  ['Mail-Tiefenprüfung','scan','Liest bei Zahlung, Bestellung oder Frist die ganze Mail.','Posteingang',()=>navigate('Posteingang')],
                  ['News-Briefing','news','Fasst deine Themen mit Quellen zusammen.','News',()=>navigate('News')],
                  ['Wetter & Feiertage','sun','Kennt Wetter und Feiertage an deinem Wohnort.','Fragen',()=>openDraft('Wie wird das Wetter morgen?')],
                  ['Projektplaner','folder','Plant Projekte mit Schritten und Fristen.','Projekte',()=>navigate('Projekte')],
                  ['Unirechner','cap','Rechnet Schnitt, Ziel und benötigte Noten lokal aus.','Unirechner',()=>navigate('Unirechner')],
                  ['Bewerbungsmanager','briefcase','Ordnet Bewerbungen, Rückmeldungen und Gespräche.','Bewerbungen',()=>navigate('Bewerbungen')],
                  ['Stellensuche','search','Findet Stellen und schreibt Anschreiben und Lebenslauf.','Bewerbungen',()=>navigate('Bewerbungen')],
                  ['Urlaubsplaner','plane','Plant Tage, Buchungen, Packliste und Reiseguide.','Reisen',()=>navigate('Urlaubsplaner')],
                  ['Finanzen & Abos','wallet','Führt dein Monatsbudget und erkennt Abos.','Finanzen',()=>navigate('Finanzen & Abos')],
                  ['Abo-Prüfung','refresh','Sucht günstigere Alternativen und Kündigungsfristen.','Finanzen',()=>{setFinanceTab('Finanzen');navigate('Finanzen & Abos')}],
                  ['PayPal-Zahlungen','card','Ordnet Belege Ausgaben zu, erst nach deinem OK.','Finanzen',()=>{setFinanceTab('Finanzen');navigate('Finanzen & Abos')}],
                  ['Depot & Sparplan','trend','Beantwortet Fragen zu Depot und Sparplan.','Depot',()=>{setFinanceTab('Depot');navigate('Finanzen & Abos')}],
                  ['Vorrat & Einkauf','basket','Pflegt Vorrat und Einkaufsliste, liest Kassenbons.','Einkauf',()=>navigate('Vorrat & Einkauf')],
                  ['Kochassistent','chef','Schlägt Rezepte aus deinem Vorrat vor.','Fragen',()=>openDraft('Was kann ich heute aus meinem Vorrat kochen?')],
                  ['Outfit-Assistent','shirt','Kombiniert Kleidung und Duft passend zum Anlass.','Outfit',()=>navigate('Outfit-Assistent')],
                  ['Bestellungstracker','parcel','Verfolgt Lieferungen, Retouren und Erstattungen.','Bestellungen',()=>navigate('Bestellungstracker')],
                ] as const)
                // Reihenfolge wie die linke Leiste.
                const groups: Array<[string, string[]]> = [
                  ['Übersicht', ['Kalenderplanung','Erinnerungen','Freie Zeiten','Fristenwächter','Mail-Manager','Antwortvorschläge','Mail-Tiefenprüfung','News-Briefing','Wetter & Feiertage']],
                  ['Planen', ['Projektplaner','Unirechner','Bewerbungsmanager','Stellensuche','Urlaubsplaner']],
                  ['Persönlich', ['Finanzen & Abos','Abo-Prüfung','PayPal-Zahlungen','Depot & Sparplan','Vorrat & Einkauf','Kochassistent','Outfit-Assistent','Bestellungstracker']],
                ]
                const placed = new Set(groups.flatMap(([, titles]) => titles))
                const rest = list.filter(([title]) => !placed.has(title)).map(([title]) => title)
                return [...groups, ...(rest.length ? [['Weitere', rest] as [string, string[]]] : [])].map(([group, titles]) =>
                  <section className="skill-group" key={group} aria-label={group}>
                    <h2 className="skill-group-title">{group}</h2>
                    <div className="skill-grid">
                      {titles.map(name => list.find(([title]) => title === name)).filter(Boolean).map(entry => {
                        const [title,icon,description,label,action] = entry!
                        return <button type="button" className="card skill-row" key={title} onClick={action}>
                          <span className="skill-icon"><Icon name={icon}/></span><span><strong>{title}</strong><small>{description}</small></span><em>{label==='Fragen'?'Pilot fragen':label} ›</em>
                        </button>
                      })}
                    </div>
                  </section>)
              })()}
            </> : null}
            {settingsSection==='Profil' ? <><ProfilePanel api={api} /></> : null}
            {settingsSection==='Planung' ? <PlanningPanel api={api} /> : null}
            {settingsSection==='iPhone' ? <PhonePanel api={api} /> : null}
            {settingsSection==='Verbindungen' && !snapshot.acceptance ? <GoogleSettings onMailConnectionChange={clearInboxFeed} /> : null}
            {settingsSection==='Verbindungen' && snapshot.acceptance ? <p>Google-Verbindungen sind im persönlichen Profil verfügbar.</p> : null}
            {settingsSection==='Allgemein' ? <>
            <PersonalAccountOverview version={snapshot.version} testMode={snapshot.acceptance}/>
            <AppearanceSettings/>
            {snapshot.chatMode==='private' ? null : <div className="card settings"><h2>KI-Modelle</h2><p>{snapshot.chatMode==='disabled' ? 'Wartet auf Freigabe' : 'Bereit für Testdaten'}</p></div>}
            {snapshot.chatMode==='private'&&snapshot.modelChoice ? <ModelSettings provider={snapshot.modelProvider??'claude'} choice={snapshot.modelChoice} busy={busy} installed={{claude:!!snapshot.claudeInstalled,codex:!!snapshot.codexInstalled}}
              change={(path,input)=>void mutate(path,input)}/> : null}
            {snapshot.backup ? <div className="card settings"><h2>Datensicherung</h2>
              {snapshot.backup.failed ? <p role="alert">Die heutige Sicherung hat nicht geklappt. LifePilot versucht es in zehn Minuten erneut. Prüfe, ob auf dem Mac genug Speicher frei ist.</p> : null}
              <p>{snapshot.backup.last ? 'Zuletzt am '+new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'}).format(new Date(snapshot.backup.last+'T12:00Z'))+' gesichert und geprüft.' : 'Die erste Sicherung entsteht kurz nach dem Start.'}</p>
              <small>LifePilot sichert jeden Tag automatisch auf diesem Mac: sieben Tage und je eine Kopie der vier Wochen davor.</small></div> : null}
            <details className="card settings"><summary>Verbesserung anfragen</summary>
              <form onSubmit={async event => {
                event.preventDefault()
                const answer = await mutate<{ reason: string }>('/improvements', { content: improvement })
                if (answer) { setBuilderStatus(answer.reason); setImprovement('') }
              }}>
                <label>Dein Vorschlag<textarea value={improvement} onChange={event => setImprovement(event.target.value)} maxLength={1200} required /></label>
                <button disabled={busy || !improvement.trim()}>Vorschlag speichern</button>
                {builderStatus ? <p role="status">{builderStatus}</p> : null}
              </form>
            </details>
            </> : null}
          </>
}
