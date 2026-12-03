import { useEffect, useState, type FormEvent } from 'react'
import { areaNames, areas, type Area } from '../runtime/mobile-areas.ts'
import type { MobileStatus } from '../runtime/mobile.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
const when = (iso: string) => new Date(iso).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export function PhonePanel({ api }: { api: Api }) {
  const [status, setStatus] = useState<MobileStatus>()
  const [host, setHost] = useState('')
  const [chosen, setChosen] = useState<Area[]>([...areas])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [key, setKey] = useState('')
  const [locked, setLocked] = useState<Area[]>([])
  const [code, setCode] = useState('')
  const [repeat, setRepeat] = useState('')
  const accept = (next: MobileStatus) => { setStatus(next); setHost(next.host); setChosen(next.areas); setLocked(next.locked ?? []) }
  useEffect(() => { api<MobileStatus>('/mobile').then(accept, () => setError('Der iPhone-Zugriff konnte nicht geladen werden.')) }, [])

  async function act(label: string, value: object, done: string, timeout = 20_000) {
    setBusy(label); setError(''); setNote('')
    try { accept(await api<MobileStatus>('/mobile', { ...value, confirm: true }, timeout)); setNote(done); return true }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Das hat nicht geklappt.'); return false }
    finally { setBusy('') }
  }
  const update = () => act('update', { action: 'update', areas: chosen }, 'Aktualisiert. Öffne die App am iPhone, sie holt den neuen Stand.', 90_000)
  async function setup(event: FormEvent) {
    event.preventDefault()
    if (await act('setup', { action: 'setup', host }, 'Eingerichtet.', 30_000)) await update()
  }
  async function copyKey() {
    setError(''); setNote('')
    try {
      const { key } = await api<{ key: string }>('/mobile', { action: 'key', confirm: true })
      try { await navigator.clipboard.writeText(key); setKey(''); setNote('Schlüssel kopiert. Füge ihn am iPhone ein.') }
      catch { setKey(key) }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Der Schlüssel konnte nicht geladen werden.') }
  }
  async function saveLock(event: FormEvent) {
    event.preventDefault()
    if (code !== repeat) { setError('Die beiden Codes sind verschieden.'); return }
    if (!locked.length) { if (await act('lock', { action: 'lock', areas: [] }, 'Code-Sperre aufgehoben.', 60_000)) { setCode(''); setRepeat('') }; return }
    if (await act('lock', { action: 'lock', areas: locked, ...(code && { code }) }, 'Gespeichert. Gesperrte Bereiche öffnen sich am iPhone erst mit dem Code.', 60_000)) { setCode(''); setRepeat('') }
  }
  if (!status) return <div className="card settings"><h2>iPhone</h2><p role={error ? 'alert' : 'status'}>{error || 'Wird geladen …'}</p></div>

  const form = <form className="phone-form" onSubmit={event => void setup(event)}>
    <label>Tailscale-Adresse deines Macs<input value={host} onChange={event => setHost(event.target.value)} placeholder="mac.beispiel.ts.net" autoComplete="off" spellCheck={false} required /></label>
    <button className="primary phone-main" disabled={Boolean(busy)}>{status.enabled ? 'Neu speichern' : 'Einrichten'}</button>
  </form>

  return <div className="phone-panel">
    <div className="card settings">
      <h2>iPhone</h2>
      {status.enabled ? <>
        <p>{status.updated ? 'Letzter Stand: ' + when(status.updated) : 'Noch kein Stand erzeugt.'}</p>
        <button type="button" className="primary phone-main" disabled={Boolean(busy) || !chosen.length} onClick={() => void update()}>{busy === 'update' ? 'Wird aktualisiert …' : 'Fürs iPhone aktualisieren'}</button>
        {status.incomplete.length ? <p className="phone-hint">Beim letzten Mal unvollständig: {status.incomplete.join(', ')}.</p> : null}
        {!status.serving ? <p role="alert">Der Zugriff läuft gerade nicht. Starte LifePilot neu.</p> : null}
      </> : <><p>Dein iPhone zeigt eine verschlüsselte Kopie, auch ohne Netz. Voraussetzung ist Tailscale auf Mac und iPhone.</p>{form}</>}
      {note ? <p role="status">{note}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
    {status.enabled ? <>
      <details className="card settings phone-details"><summary>Bereiche auf dem iPhone</summary>
        <ul className="phone-areas">{areas.map(area => <li key={area}><label><input type="checkbox" checked={chosen.includes(area)}
          onChange={event => setChosen(areas.filter(item => item === area ? event.target.checked : chosen.includes(item)))} /><span>{areaNames[area]}</span></label></li>)}</ul>
        <p className="phone-hint">Die Auswahl gilt ab dem nächsten Aktualisieren. Das iPhone kann den Einkauf ändern und bei Aufgaben und Reiselisten abhaken, soweit diese Bereiche dabei sind.</p>
      </details>
      <details className="card settings phone-details"><summary>Code-Sperre{status.locked.length ? <span className="jobs-count">{status.locked.length}</span> : null}</summary>
        <form className="phone-form" onSubmit={event => void saveLock(event)}>
          <p className="phone-hint">Wähle, welche Bereiche am iPhone erst nach Eingabe eines Codes lesbar sind. Sie werden zusätzlich mit dem Code verschlüsselt; der Code selbst wird nirgends gespeichert.</p>
          <ul className="phone-areas">{chosen.map(area => <li key={area}><label><input type="checkbox" checked={locked.includes(area)}
            onChange={event => setLocked(areas.filter(item => item === area ? event.target.checked : locked.includes(item)))} /><span>{areaNames[area]}</span></label></li>)}</ul>
          {locked.length ? <div className="phone-codes">
            <label>{status.locked.length ? 'Neuer Code (leer lassen, um ihn zu behalten)' : 'Code'}<input type="password" value={code} onChange={event => setCode(event.target.value)} minLength={6} maxLength={64} autoComplete="new-password" required={!status.locked.length} /></label>
            <label>Code wiederholen<input type="password" value={repeat} onChange={event => setRepeat(event.target.value)} minLength={6} maxLength={64} autoComplete="new-password" required={Boolean(code)} /></label>
          </div> : null}
          <p className="phone-hint">Mindestens 6 Zeichen; Buchstaben und Zahlen gemischt schützen deutlich besser. Ohne Code bleiben gesperrte Bereiche auch für dich am iPhone unlesbar; hier am Mac kannst du jederzeit einen neuen festlegen.</p>
          <button className="phone-main" disabled={Boolean(busy)}>{busy === 'lock' ? 'Wird gespeichert …' : locked.length ? 'Code-Sperre speichern' : status.locked.length ? 'Code-Sperre aufheben' : 'Speichern'}</button>
        </form>
      </details>
      <details className="card settings phone-details"><summary>iPhone koppeln</summary>
        <ol><li>Am iPhone <strong>https://{status.host}</strong> in Safari öffnen und „Zum Home-Bildschirm“ wählen.</li><li>LifePilot über das neue Symbol öffnen.</li><li>Schlüssel kopieren und dort einfügen.</li></ol>
        <button type="button" onClick={() => void copyKey()}>Schlüssel kopieren</button>
        {key ? <input readOnly value={key} aria-label="Kopplungsschlüssel" onFocus={event => event.target.select()} /> : null}
      </details>
      <details className="card settings phone-details"><summary>Adresse und Ausschalten</summary>
        {form}
        <button type="button" className="quiet phone-off" disabled={Boolean(busy)} onClick={() => { if (window.confirm('iPhone-Zugriff ausschalten und die Kopie auf diesem Mac löschen?')) void act('off', { action: 'disable' }, 'Ausgeschaltet. Lösche die Daten auch in der iPhone-App.') }}>iPhone-Zugriff ausschalten</button>
      </details>
    </> : null}
  </div>
}
