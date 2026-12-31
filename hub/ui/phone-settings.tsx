import {ask} from './dialog.tsx'
import { useEffect, useState, type FormEvent } from 'react'
import { areaNames, areas, optIn, type Area } from '../runtime/mobile-areas.ts'
import type { MobileStatus } from '../runtime/mobile.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
const when = (iso: string) => new Date(iso).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export function PhonePanel({ api }: { api: Api }) {
  const [status, setStatus] = useState<MobileStatus>()
  const [host, setHost] = useState('')
  const [chosen, setChosen] = useState<Area[]>(areas.filter(area => !optIn.includes(area)))
  const [shortcut, setShortcut] = useState('')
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
  async function copyShortcut() {
    setError(''); setNote('')
    try {
      const { url } = await api<{ url: string }>('/mobile', { action: 'shortcut-url', confirm: true })
      try { await navigator.clipboard.writeText(url); setShortcut(''); setNote('Adresse kopiert. Füge sie im Kurzbefehl bei „Inhalte von URL abrufen“ ein.') }
      catch { setShortcut(url) }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Die Adresse konnte nicht geladen werden.') }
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
        <p>{status.updated ? 'Letzter Stand: ' + when(status.updated) : 'Noch kein Stand erzeugt.'}{status.auto && status.updated ? '. Aktualisiert sich automatisch.' : ''}</p>
        <button type="button" className="primary phone-main" disabled={Boolean(busy) || !chosen.length} onClick={() => void update()}>{busy === 'update' ? 'Wird aktualisiert …' : 'Fürs iPhone aktualisieren'}</button>
        {status.incomplete.length ? <p className="phone-hint">Beim letzten Mal unvollständig: {status.incomplete.join(', ')}.</p> : null}
        {!status.serving ? <p role="alert">Der Zugriff läuft gerade nicht. Starte LifePilot neu.</p> : null}
        {status.conflicts.length ? <div className="phone-conflicts" role="alert">
          <h3>Vom iPhone: {status.conflicts.length === 1 ? 'eine Änderung wartet' : status.conflicts.length + ' Änderungen warten'} auf dich</h3>
          <p className="phone-hint">Der Eintrag wurde am Mac geändert, nachdem das iPhone ihn zuletzt gesehen hat. Wähle, welcher Stand gilt.</p>
          <ul>{status.conflicts.map(conflict => <li key={conflict.id}><strong>{conflict.title}</strong>
            <span>iPhone: {conflict.phone}</span><span>Mac: {conflict.mac}</span>
            <span className="actions"><button type="button" disabled={Boolean(busy)} onClick={() => void act('resolve', { action: 'resolve', id: conflict.id, choice: 'phone' }, 'iPhone-Änderung übernommen.')}>iPhone übernehmen</button>
              <button type="button" className="quiet" disabled={Boolean(busy)} onClick={() => void act('resolve', { action: 'resolve', id: conflict.id, choice: 'mac' }, 'Mac-Stand behalten.')}>Mac behalten</button></span></li>)}</ul>
        </div> : null}
      </> : <><p>Dein iPhone zeigt eine verschlüsselte Kopie, auch ohne Netz. Voraussetzung ist Tailscale auf Mac und iPhone.</p>{form}</>}
      {note ? <p role="status">{note}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
    {status.enabled ? <>
      <details className="card settings phone-details"><summary>Bereiche auf dem iPhone</summary>
        <ul className="phone-areas">{areas.map(area => <li key={area}><label><input type="checkbox" checked={chosen.includes(area)}
          onChange={event => setChosen(areas.filter(item => item === area ? event.target.checked : chosen.includes(item)))} /><span>{areaNames[area]}</span></label></li>)}</ul>
        <p className="phone-hint">Die Auswahl gilt ab dem nächsten Aktualisieren. Vom iPhone zurück gehen, soweit der Bereich dabei ist: Einkauf, Vorrat und Rezepte; Aufgaben; Reisen; Ausgaben, Kassenbons und Finanzeinträge; Terminwünsche; Bestellungen (angekommen, behalten, zurückschicken); Bewerbungen (Status, Nachfassen, neu); Projektschritte. „Pilot-Chat und Aufträge“ öffnet am iPhone den Pilot-Chat über diesen Mac; Texte gehen wie Chat-Nachrichten an das gewählte Modell, Bestätigungen gehen auch am iPhone.</p>
      </details>
      <details className="card settings phone-details"><summary>Abgleich und Siri</summary>
        <label className="phone-toggle"><input type="checkbox" checked={status.auto} disabled={Boolean(busy)} onChange={event => void act('options', { action: 'options', auto: event.target.checked }, event.target.checked ? 'Der iPhone-Stand aktualisiert sich jetzt automatisch.' : 'Automatisch aus. Aktualisiere mit dem Knopf oben.')} />
          <span><strong>Automatisch aktualisieren</strong><small>Nach Änderungen am Mac (etwa 20 Sekunden später) und alle 15 Minuten für Kalender und News, solange LifePilot läuft. Das iPhone holt nur, was sich geändert hat.</small></span></label>
        <label className="phone-toggle"><input type="checkbox" checked={status.push.enabled} disabled={Boolean(busy)} onChange={event => void act('options', { action: 'options', push: event.target.checked }, event.target.checked ? 'Eingeschaltet. Tippe jetzt am iPhone unter Einstellungen auf „Mitteilungen einschalten“.' : 'Mitteilungen ans iPhone ausgeschaltet.')} />
          <span><strong>Mitteilungen ans iPhone</strong><small>Erinnerungen, Morgen- und Abendbriefing, Losgehzeit, fällige Aufgaben, Bestellungen und Pilot als Mitteilung am iPhone, je Art abschaltbar. Sie laufen über Apples Push-Dienst; der Text ist Ende-zu-Ende verschlüsselt, Apple sieht nur Zeitpunkt und Größe. Uhrzeiten unter Einstellungen → Planung → Morgen und Briefing.</small>
          {status.push.enabled ? <small>{status.push.connected ? 'iPhone gekoppelt.' : 'Noch nicht gekoppelt: am iPhone (über das Symbol auf dem Home-Bildschirm geöffnet) unter Einstellungen „Mitteilungen einschalten“ tippen.'}</small> : null}</span></label>
        {status.push.connected ? <button type="button" disabled={Boolean(busy)} onClick={() => void act('push-test', { action: 'push-test' }, 'Testmitteilung gesendet.')}>Testmitteilung senden</button> : null}
        {status.push.enabled ? <div className="notify-kinds" role="group" aria-label="Welche Mitteilungen kommen">
          <p className="muted">Welche Mitteilungen kommen (auch am iPhone unter Einstellungen → Mitteilungen):</p>
          {status.notifyCatalog.map(group => <fieldset key={group.title}><legend>{group.title}</legend>
            {group.items.map(item => { const on = status.notify?.kinds[item.key as keyof NonNullable<MobileStatus['notify']>['kinds']] ?? item.on
              return <label className="phone-toggle" key={item.key}><input type="checkbox" checked={on} disabled={Boolean(busy)}
                onChange={event => void act('notify', { action: 'notify', notify: { kinds: { [item.key]: event.target.checked } } }, 'Gespeichert.')} />
                <span><strong>{item.label}</strong><small>{item.detail}</small></span></label> })}
          </fieldset>)}
          <fieldset><legend>Ruhezeit</legend>
            <label className="phone-toggle"><input type="checkbox" checked={Boolean(status.notify?.quiet.on)} disabled={Boolean(busy)}
              onChange={event => void act('notify', { action: 'notify', notify: { quiet: { ...(status.notify?.quiet ?? { from: '22:00', to: '07:00' }), on: event.target.checked } } }, 'Gespeichert.')} />
              <span><strong>Nachts nicht stören</strong><small>{status.notify?.quiet.from ?? '22:00'}–{status.notify?.quiet.to ?? '07:00'} Uhr: Bestellungen, Posteingang und Aufgaben warten bis morgens. Erinnerungen mit eigener Uhrzeit kommen trotzdem.</small></span></label>
          </fieldset>
        </div> : null}
        <label className="phone-toggle"><input type="checkbox" checked={status.widget} disabled={Boolean(busy)} onChange={event => void act('options', { action: 'options', widget: event.target.checked }, event.target.checked ? 'Widget eingeschaltet. Richte es am iPhone unter Einstellungen → Widget ein.' : 'Widget ausgeschaltet; die alte Widget-Adresse funktioniert nicht mehr.')} />
          <span><strong>Widget für den Home-Bildschirm</strong><small>Ein Widget „Heute“ über die kostenlose App Scriptable: Termine (auch Google), Fristen bis morgen, nächster Weg und Wetter. Eigene Adresse im Tailnet mit eigenem Schlüssel; liefert nur Titel und Uhrzeiten, keine Orte, und kann nichts ändern. Einrichten am iPhone unter Einstellungen → Widget.</small></span></label>
        <label className="phone-toggle"><input type="checkbox" checked={status.shortcut} disabled={Boolean(busy)} onChange={event => void act('options', { action: 'options', shortcut: event.target.checked }, event.target.checked ? 'Kurzbefehl eingeschaltet.' : 'Kurzbefehl ausgeschaltet; die alte Adresse funktioniert nicht mehr, bis du ihn wieder einschaltest.')} />
          <span><strong>Siri-Kurzbefehl „Wann muss ich los?“</strong><small>Eine eigene Adresse im Tailnet antwortet mit einem Satz wie „Los um 10:17 zur Uni, für Vorlesung um 11:10“, ohne Orte. Sie gibt sonst nichts preis und kann nichts ändern.</small></span></label>
        {status.shortcut ? <>
          <ol><li>Kurzbefehle-App am iPhone: neuer Kurzbefehl „Wann muss ich los“.</li><li>Aktion „Inhalte von URL abrufen“ mit der kopierten Adresse.</li><li>Aktion „Text sprechen“ (oder „Ergebnis anzeigen“).</li><li>„Hey Siri, wann muss ich los?“</li></ol>
          <button type="button" onClick={() => void copyShortcut()}>Adresse für den Kurzbefehl kopieren</button>
          {shortcut ? <input readOnly value={shortcut} aria-label="Adresse für den Kurzbefehl" onFocus={event => event.target.select()} /> : null}
        </> : null}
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
        <button type="button" className="quiet phone-off" disabled={Boolean(busy)} onClick={() => { void ask({title:'iPhone-Zugriff ausschalten?',text:'iPhone-Zugriff ausschalten und die Kopie auf diesem Mac löschen?',action:'Ausschalten',danger:true}).then(yes => { if (yes) void act('off', { action: 'disable' }, 'Ausgeschaltet. Lösche die Daten auch in der iPhone-App.') }) }}>iPhone-Zugriff ausschalten</button>
      </details>
    </> : null}
  </div>
}
