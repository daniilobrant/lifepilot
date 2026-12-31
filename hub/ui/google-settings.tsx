import { ask,FilePick } from './dialog.tsx'
import { useEffect,useState } from 'react'
import type { GoogleService,GoogleStatus } from '../connectors/google.ts'
import { api } from './server-api.ts'

export const signInFormat = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' })
export const googlePurpose = { calendar: 'Termine im Kalender anzeigen', 'calendar-write': 'Ausgefallene Vorlesungen im Hauptkalender anpassen', gmail: 'Betreff und Absender lesen', 'gmail-content': 'Posteingang, Fristen und Bestellungen lesen',
  'calendar-test': 'Bestätigte Termine in Google speichern', 'gmail-sort': 'LifePilot-Labels an Mails setzen' }
export const googleNames = { calendar: 'Google Kalender', 'calendar-write':'Google-Hauptkalender · Vorlesungsausfälle', gmail: 'Gmail · Nur Kopfzeilen', 'gmail-content': 'Gmail',
  'calendar-test': 'Google Kalender · Termine speichern', 'gmail-sort': 'Gmail · Labels verwalten' }
export function PersonalAccountOverview({version,testMode}:{version:string,testMode:boolean}){
  const [gmail,setGmail]=useState<string>()
  const [labels,setLabels]=useState(false)
  useEffect(()=>{
    if(testMode) return
    let active=true
    void api<{gmail:string|null}>('/google/account').then(result=>{
      if(active && result.gmail) setGmail(result.gmail)
    }).catch(()=>{})
    void api<{enabled:boolean}>('/inbox/categorization').then(result=>{
      if(active) setLabels(result.enabled)
    }).catch(()=>{})
    return ()=>{active=false}
  },[testMode])
  return <section className="card settings">
    <h2>LifePilot {version === '1.0.0' ? '1.0' : version}</h2>
    <p>{testMode?'Testprofil':gmail?'Persönliches Konto · '+gmail:'Persönliches Profil'}</p>
    {labels ? <p>Automatische Gmail-Kategorien aktiv</p>:null}
  </section>
}
/** Öffnet genau eine Google-Anmeldeseite für den angegebenen Dienst (nie mehrere). */
export let googleSignInOpening = false
export async function openGoogleSignIn(service: GoogleService) {
  if (googleSignInOpening) return
  googleSignInOpening = true
  try {
    const result = await api<{ url: string }>('/google/connect', { service, confirm: true })
    const target = new URL(result.url)
    if (target.origin !== 'https://accounts.google.com' || target.pathname !== '/o/oauth2/v2/auth') throw new Error('Die Google-Anmeldung konnte nicht geöffnet werden.')
    window.location.assign(target.href)
  } finally { setTimeout(() => { googleSignInOpening = false }, 4000) }
}
export function GoogleSettings({onMailConnectionChange}: {onMailConnectionChange:()=>void}) {
  const [status, setStatus] = useState<GoogleStatus[]>()
  const [gmailAccount, setGmailAccount] = useState<string | null>()
  useEffect(() => {
    if (!status?.some(item=>item.connected && (item.service==='gmail' || item.service==='gmail-content'))) {
      setGmailAccount(null)
      return
    }
    let current = true
    void api<{gmail:string|null}>('/google/account',undefined,15000).then(result=>{
      if (current) setGmailAccount(result.gmail)
    },()=>{ if (current) setGmailAccount(null) })
    return ()=>{current=false}
  },[status])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(() => new URLSearchParams(location.search).get('google') === 'cancelled'
    ? 'Die Google-Anmeldung wurde nicht abgeschlossen. Du kannst es erneut versuchen.' : '')
  useEffect(() => {
    let active = true
    const load = () => api<GoogleStatus[]>('/google/status').then(entries => {
      if (!active) return
      setStatus(entries)
      void api<GoogleStatus[]>('/google/check', {}, 20000).then(checked => { if (active) setStatus(checked) }, () => {})
    }, cause => { if (active) setError(cause instanceof Error ? cause.message : 'Verbindungen konnten nicht geladen werden.') })
    void load()
    // Wurde in einem anderen Tab angemeldet, ist der Stand beim Zurückkehren aktuell.
    const back = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', back)
    return () => { active = false; document.removeEventListener('visibilitychange', back) }
  }, [])
  const expired = status?.filter(entry => entry.expired).length ?? 0
  const open = status?.filter(entry => !entry.connected && entry.configured && entry.service !== 'gmail').length ?? 0
  async function act(action: () => Promise<void>) {
    setBusy(true); setError('')
    try { await action() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Google-Aktion fehlgeschlagen.') }
    finally { setBusy(false) }
  }
  function configure(service: GoogleService, file: File) {
    return act(async () => {
      if (!/\.json$/i.test(file.name) || file.size > 16000) throw new Error('Wähle die von Google heruntergeladene JSON-Datei.')
      let credentials: unknown
      try {
        const parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()))
        const client = parsed?.installed
        if (typeof client?.client_id !== 'string' || typeof client?.client_secret !== 'string') throw new Error()
        credentials = { installed: { client_id: client.client_id, client_secret: client.client_secret } }
      } catch { throw new Error('Die Datei muss ein Google-OAuth-Client vom Typ Desktop-App sein.') }
      setStatus(await api('/google/configure', { service, credentials, confirm: true }))
      if (service === 'gmail' || service === 'gmail-content') onMailConnectionChange()
    })
  }
  function connect(service: GoogleService) {
    return act(() => openGoogleSignIn(service))
  }
  const [trips, setTrips] = useState<{ id: string, destination: string, start: string, end: string }[]>([])
  useEffect(() => { void api<typeof trips>('/google/trips').then(setTrips, () => {}) }, [status])
  const writable = status?.some(entry => entry.service === 'calendar-test' && entry.connected)
  return <section className="card settings google-connections" aria-label="Google-Verbindungen">
    <h2>Google-Verbindungen</h2>
    {gmailAccount && <p className="google-account"><small>Verbundenes Gmail-Konto</small><strong>{gmailAccount}</strong></p>}
    {new URLSearchParams(location.search).get('google') === 'linked' ? <p role="status" className="google-summary" data-state="ok">Anmeldung bei Google erfolgreich.</p> : null}
    {status?.some(entry => entry.connected || entry.configured) ? <p className="google-summary" data-state={expired ? 'expired' : undefined}>{expired ? expired + (expired === 1 ? ' Anmeldung ist abgelaufen.' : ' Anmeldungen sind abgelaufen.')
      : open ? open + (open === 1 ? ' Anmeldung ist offen.' : ' Anmeldungen sind offen.') : 'Alle eingerichteten Verbindungen sind angemeldet. Du musst nichts tun.'}</p> : null}
    {!status && !error && <p role="status">Verbindungen werden geladen …</p>}
    {error && <p role="alert">{error}</p>}
    {!status && error && <button type="button" disabled={busy} onClick={()=>void act(async()=>setStatus(await api('/google/status')))}>Erneut versuchen</button>}
    {status?.filter(entry=>entry.service!=='gmail'||entry.connected||!status.some(other=>other.service==='gmail-content'&&(other.connected||other.configured)))
      .map(entry=><article className="google-connection" key={entry.service}>
        <div><h3>{googleNames[entry.service]}</h3><p className="google-purpose">{googlePurpose[entry.service]}</p><span className="status" data-state={entry.expired?'expired':undefined}>{entry.expired?'Abgelaufen':entry.connected?'Verbunden':entry.configured?'Anmeldung offen':'Einrichtung offen'}</span>
          {entry.connected&&entry.since?<small className="google-since">Angemeldet am {signInFormat.format(new Date(entry.since))}</small>:null}</div>
        {entry.expired ? <button type="button" className="primary" disabled={busy} onClick={()=>void connect(entry.service)}>Neu anmelden</button> : null}
        {entry.connected ? <details className="google-manage"><summary>Verwalten</summary><div className="google-actions"><button type="button" disabled={busy} onClick={()=>void connect(entry.service)}>Erneut anmelden</button><button type="button" disabled={busy} onClick={()=>void act(async()=>{
          if (!await ask({title:googleNames[entry.service]+' trennen?',text:'LifePilot verliert den Zugriff auf diesem Mac. Die Berechtigung bei Google kannst du in deinem Google-Konto widerrufen.',action:'Trennen',danger:true})) return
          setStatus(await api('/google/disconnect',{service:entry.service,confirm:true}))
          if (entry.service==='gmail'||entry.service==='gmail-content') onMailConnectionChange()
        })}>Trennen</button></div></details> : entry.configured ?
          <button type="button" disabled={busy} onClick={()=>void connect(entry.service)}>Mit Google anmelden</button> :
          <details className="google-setup"><summary>Einrichten</summary><p>Einmalig nötig: Lade die Zugangsdatei aus deinem Google-Projekt herunter und wähle sie hier aus. <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener noreferrer">Google-Projekt öffnen</a></p>
            <FilePick label="Zugangsdatei auswählen" accept=".json,application/json" disabled={busy} onPick={files=>void configure(entry.service,files[0])}/></details>}
        {!entry.connected && entry.configured && <details className="google-setup"><summary>Zugangsdatei ersetzen</summary>
          <FilePick label="Zugangsdatei auswählen" accept=".json,application/json" disabled={busy} onPick={files=>void configure(entry.service,files[0])}/></details>}
      </article>)}
    {status && trips.map(item => <article className="google-connection" key={item.id}>
      <div><h3>Reise nach {item.destination}</h3><p className="google-purpose">{writable ? 'Der Eintrag in Google Kalender fehlt noch. LifePilot versucht es alle zehn Minuten.' : 'Wird eingetragen, sobald „' + googleNames['calendar-test'] + '“ verbunden ist.'}</p></div>
      {writable ? <button type="button" disabled={busy} onClick={() => void act(async () => {
        await api('/trips/google', { tripId: item.id, confirm: true }, 45000)
        const left = await api<typeof trips>('/google/trips'); setTrips(left)
        if (left.some(entry => entry.id === item.id)) throw new Error('Google hat den Eintrag noch nicht angenommen. LifePilot versucht es weiter.')
      })}>Jetzt eintragen</button> : null}
    </article>)}
  </section>
}
