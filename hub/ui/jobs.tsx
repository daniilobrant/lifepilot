import { useEffect, useRef, useState } from 'react'
import { Chips } from './personal-profile.tsx'
import {
  contractTypes, countries, cvSectionKeys, cvSectionTitles, draftModes, focusSuggestions, radiusOptions, workModels,
  type CvSections, type JobCriteria, type JobDraft, type JobListing, type JobState,
} from '../runtime/job-types.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
const split = (text: string) => text.split(',').map(item => item.trim()).filter(Boolean)
const join = (items: string[]) => items.join(', ')
const taskLabel = { search: 'Passende Stellen werden gesucht …', analyse: 'Die Stelle wird gelesen …', generate: 'Die Unterlagen werden erstellt …' } as const
const dateLabel = (value: string | null) => value ? new Date(value).toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' }) : ''

function download(name: string, mime: string, base64: string) {
  const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([bytes], { type: mime }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}

export function Jobs({ api, onOpenTracker }: { api: Api, onOpenTracker: (id: string) => void }) {
  const [state, setState] = useState<JobState>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [input, setInput] = useState('')
  const [selected, setSelected] = useState<string>()
  const wasRunning = useRef(false)

  const load = async () => { const value = await api<JobState>('/jobs'); setState(value); return value }
  useEffect(() => { void load().catch(cause => setError(cause.message)) }, [api])
  useEffect(() => {
    if (!state?.task.running) {
      if (wasRunning.current && state?.task.error) setError(state.task.error)
      wasRunning.current = false
      return
    }
    wasRunning.current = true
    const timer = setInterval(() => { void load().catch(cause => setError(cause.message)) }, 2000)
    return () => clearInterval(timer)
  }, [state?.task.running, state?.task.finished])

  async function act(action: () => Promise<void>) {
    setBusy(true); setError(''); setNotice('')
    try { await action() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Die Aktion ist fehlgeschlagen.') } finally { setBusy(false) }
  }
  const post = async (path: string, value: object = {}) => api<JobState>(path, { ...value, confirm: true }, 20000)
  const running = Boolean(state?.task.running)
  const listing = state?.listings.find(item => item.id === selected)

  if (!state) return <section className="jobs-space">{error ? <p className="banner" role="alert">{error}</p> : <p role="status">Stellen &amp; Generator wird geladen …</p>}</section>
  const ready = state.model
  const hasProfile = state.profile.revision > 0

  return <section className="jobs-space" aria-label="Stellen und Generator">
    <header className="jobs-head">
      <div><p className="muted">Finde passende Stellen oder füge eine Ausschreibung ein und bereite Anschreiben und Lebenslauf aus deinen belegten Angaben vor.</p></div>
      <button className="primary" type="button" onClick={() => setProfileOpen(true)}>Such- &amp; Bewerbungsprofil</button>
    </header>
    {error ? <p className="banner" role="alert">{error}</p> : null}
    {notice ? <p className="banner" role="status">{notice}</p> : null}
    {state.synthetic ? <p className="banner" role="status">Testprofil: Die Stellen und Texte stammen aus einem lokalen Testmodell mit Beispielfirmen.</p> : null}
    {!ready ? <p className="banner" role="status">Für Stellensuche und Generator braucht LifePilot den freigegebenen privaten Chat (Einstellungen).</p> : null}
    {running && state.task.kind ? <p className="banner jobs-running" role="status"><span className="spinner" aria-hidden="true" /> {taskLabel[state.task.kind]} Das kann bis zu drei Minuten dauern.</p> : null}

    <div className="jobs-entries">
      <article className="card jobs-entry">
        <h3>Passende Stellen anzeigen</h3>
        <p className="muted">Nutzt deinen gespeicherten Lebenslauf, dein Profil-Hintergrundwissen und die Suchkriterien. Beim Klick liest ein Modell mit Websuche passende Stellen.</p>
        <button className="primary" type="button" disabled={busy || running || !ready || !hasProfile}
          title={hasProfile ? undefined : 'Speichere zuerst dein Such- und Bewerbungsprofil.'}
          onClick={() => act(async () => { setState(await post('/jobs/search')) })}>Passende Stellen anzeigen</button>
        {!hasProfile ? <p className="muted">Speichere zuerst dein Such- &amp; Bewerbungsprofil.</p> : null}
      </article>
      <article className="card jobs-entry">
        <h3>Stellen-Link oder Ausschreibung einfügen</h3>
        <label>Link oder Text<textarea value={input} maxLength={12000} rows={4} placeholder="https://… oder Ausschreibungstext einfügen" onChange={event => setInput(event.target.value)} /></label>
        <button className="primary" type="button" disabled={busy || running || !ready || input.trim().length < 8}
          onClick={() => act(async () => { setState(await post('/jobs/analyse', { input })); setInput('') })}>Stelle analysieren</button>
        <p className="muted">Bei einem Link liest das Modell die Seite per Websuche, erst nach deinem Klick.</p>
      </article>
    </div>

    {state.listings.length ? <div className="jobs-list" aria-label="Stellen">
      <h3>Stellen</h3>
      {state.listings.map(item => <ListingCard key={item.id} item={item} active={item.id === selected} draft={state.drafts.find(entry => entry.listingId === item.id)}
        onPrepare={() => setSelected(item.id)} busy={busy || running}
        onRemove={() => act(async () => { if (selected === item.id) setSelected(undefined); setState(await post('/jobs/listing/remove', { id: item.id })) })} />)}
    </div> : !running ? <p className="muted jobs-empty">Noch keine Stellen. Zeige passende Stellen an oder analysiere eine Ausschreibung.</p> : null}

    {listing ? <Prepare key={listing.id} listing={listing} state={state} api={api} busy={busy || running} ready={ready} act={act} post={post} setState={setState}
      setNotice={setNotice} onClose={() => setSelected(undefined)} onOpenTracker={onOpenTracker} /> : null}
    {profileOpen ? <ProfileDialog state={state} api={api} onClose={() => setProfileOpen(false)} onChange={setState} setNotice={setNotice} /> : null}
  </section>
}

function ListingCard({ item, active, draft, onPrepare, onRemove, busy }: { item: JobListing, active: boolean, draft?: JobDraft, onPrepare: () => void, onRemove: () => void, busy: boolean }) {
  return <article className={'card jobs-card' + (active ? ' active' : '')}>
    <div className="jobs-card-top">
      <div><h4>{item.title}</h4><p>{item.company}{item.location ? ' · ' + item.location : ''}{item.distanceKm != null ? ` · ca. ${item.distanceKm} km` : ''}</p></div>
      {item.score != null ? <span className="jobs-score" title="Einschätzung des Modells">{item.score} %</span> : null}
    </div>
    <p className="jobs-tags">{[item.contract, item.model, item.source === 'link' ? 'aus Link/Text' : 'Vorschlag'].filter(Boolean).map(tag => <span key={tag}>{tag}</span>)}
      {draft ? <span className={draft.status === 'applied' ? 'done' : ''}>{draft.status === 'applied' ? 'Beworben' : 'Entwurf'}</span> : null}</p>
    {item.reason ? <p>{item.reason}</p> : item.summary ? <p>{item.summary}</p> : null}
    <div className="actions">
      <button className="primary" type="button" disabled={busy} onClick={onPrepare}>Bewerbung vorbereiten</button>
      {item.url ? <a className="button-link" href={item.url} target="_blank" rel="noopener noreferrer">Zur Stelle</a> : null}
      <button className="quiet" type="button" disabled={busy} onClick={onRemove}>Entfernen</button>
    </div>
  </article>
}

type PrepareProps = {
  listing: JobListing, state: JobState, api: Api, busy: boolean, ready: boolean, act: (action: () => Promise<void>) => Promise<void>,
  post: (path: string, value?: object) => Promise<JobState>, setState: (state: JobState) => void, setNotice: (text: string) => void,
  onClose: () => void, onOpenTracker: (id: string) => void,
}

function Prepare({ listing, state, busy, ready, act, post, setState, setNotice, onClose, onOpenTracker, api }: PrepareProps) {
  const draft = state.drafts.find(item => item.listingId === listing.id)
  const [notes, setNotes] = useState(draft?.notes ?? '')
  const [mode, setMode] = useState<'letter' | 'letter_cv'>(draft?.mode ?? 'letter')
  const [letter, setLetter] = useState(draft?.coverLetter ?? '')
  const [cv, setCv] = useState(draft?.cvAdjusted ?? '')
  const [confirmApplied, setConfirmApplied] = useState(false)
  const [asked, setAsked] = useState(false)
  const stations = cvSectionKeys.flatMap(key => state.profile.cvSections[key].split('\n').map(line => line.trim()).filter(line => line.length > 3 && line.length < 140 && key !== 'sprachen').slice(0, 4).map(line => ({ key, line })))
  const dirty = Boolean(draft) && (letter !== draft!.coverLetter || cv !== draft!.cvAdjusted || notes !== draft!.notes)

  useEffect(() => { if (draft) { setLetter(draft.coverLetter); setCv(draft.cvAdjusted); setNotes(draft.notes); setMode(draft.mode) } }, [draft?.id, draft?.revision, draft?.updated])

  const addStation = (line: string) => setNotes(current => (current ? current.replace(/\s+$/u, '') + '\n' : '') + `Berührungspunkt: ${line} – `)
  const saveDraft = () => act(async () => {
    if (!draft) return
    const result = await api<JobDraft>('/jobs/draft', { id: draft.id, revision: draft.revision, coverLetter: letter, cvAdjusted: cv, notes, confirm: true }, 20000)
    setState({ ...state, drafts: state.drafts.map(item => item.id === result.id ? result : item) }); setNotice('Entwurf gespeichert.')
  })
  const copy = async (text: string, label: string) => { await navigator.clipboard.writeText(text); setNotice(label + ' kopiert.') }
  const exportPart = (part: 'letter' | 'cv', format: 'txt' | 'docx' | 'pdf') => act(async () => {
    if (!draft) return
    if (dirty) await saveDraft()
    const file = await api<{ name: string, mime: string, base64: string }>('/jobs/export', { id: draft.id, part, format }, 30000)
    download(file.name, file.mime, file.base64)
  })
  const setApplied = (applied: boolean) => act(async () => {
    if (!draft) return
    const result = await api<{ draft: JobDraft, created: boolean, trackerId: string | null }>('/jobs/draft/applied', { id: draft.id, applied, confirm: true }, 20000)
    setState({ ...state, drafts: state.drafts.map(item => item.id === result.draft.id ? result.draft : item) })
    setConfirmApplied(false)
    setNotice(applied ? (result.created ? 'Automatisch im Bewerbungstracker eingetragen.' : 'Mit vorhandenem Tracker-Eintrag verknüpft, kein Duplikat angelegt.') : 'Der Haken wurde entfernt. Der Tracker-Eintrag bleibt bestehen.')
  })

  return <section className="card jobs-prepare" aria-label="Bewerbung vorbereiten">
    <div className="editor-title"><h3>Bewerbung vorbereiten · {listing.title}, {listing.company}</h3><button className="quiet" type="button" onClick={onClose}>Schließen</button></div>
    <div className="jobs-casting">
      <div>
        <h4>Hauptanforderungen</h4>
        {listing.requirements.length ? <ul>{listing.requirements.map(item => <li key={item}>{item}</li>)}</ul> : <p className="muted">Keine Anforderungen erkannt.</p>}
        {listing.tasks.length ? <><h4>Aufgaben</h4><ul>{listing.tasks.map(item => <li key={item}>{item}</li>)}</ul></> : null}
      </div>
      <div>
        <label>Eigene Berührungspunkte &amp; Zusatzinfos ergänzen (optional)
          <textarea value={notes} maxLength={2000} rows={6} placeholder="z. B. Zu „Excel-Kenntnisse“: Ich habe im Praktikum Auswertungen erstellt." onChange={event => setNotes(event.target.value)} /></label>
        {stations.length ? <div className="jobs-stations" aria-label="Stationen aus dem Lebenslauf"><span className="muted">Aus dem Lebenslauf anklicken:</span>
          {stations.map(item => <button type="button" key={item.key + item.line} className="profile-chip" onClick={() => addStation(item.line)}>{item.line}</button>)}</div> : null}
        <p className="muted">Es werden nur belegte Angaben aus Lebenslauf, Profil und deinen Zusatzinfos verwendet. Nichts wird dazuerfunden.</p>
      </div>
    </div>
    <div className="jobs-modes" role="group" aria-label="Was erstellen?">
      {(Object.keys(draftModes) as (keyof typeof draftModes)[]).map(key => <button key={key} type="button" className={mode === key ? 'primary' : ''} aria-pressed={mode === key} disabled={busy || !ready}
        onClick={() => { setMode(key); act(async () => { setState(await post('/jobs/generate', { listing: listing.id, notes, mode: key })) }) }}>{draftModes[key]}</button>)}
    </div>

    {draft ? <div className="jobs-result">
      <label>Anschreiben<textarea className="jobs-letter" rows={14} value={letter} onChange={event => setLetter(event.target.value)} /></label>
      <div className="actions"><button type="button" disabled={busy || !letter.trim()} onClick={() => copy(letter, 'Anschreiben')}>Kopieren</button>
        {(['txt', 'docx', 'pdf'] as const).map(format => <button type="button" key={format} disabled={busy || !letter.trim()} onClick={() => exportPart('letter', format)}>{format === 'txt' ? 'Text' : format.toUpperCase()}</button>)}</div>
      {draft.mode === 'letter_cv' || cv.trim() ? <>
        <label>Angepasster Lebenslauf<textarea className="jobs-letter" rows={14} value={cv} onChange={event => setCv(event.target.value)} /></label>
        <div className="actions"><button type="button" disabled={busy || !cv.trim()} onClick={() => copy(cv, 'Lebenslauf')}>Kopieren</button>
          {(['txt', 'docx', 'pdf'] as const).map(format => <button type="button" key={format} disabled={busy || !cv.trim()} onClick={() => exportPart('cv', format)}>{format === 'txt' ? 'Text' : format.toUpperCase()}</button>)}</div></> : null}
      {draft.facts.length ? <details><summary>Belege ({draft.facts.length})</summary><ul className="jobs-facts">{draft.facts.map((fact, index) => <li key={index}><strong>{fact.claim}</strong> · {fact.source === 'lebenslauf' ? 'Lebenslauf' : fact.source === 'profil' ? 'Profil' : 'Deine Zusatzinfo'}: „{fact.quote}“</li>)}</ul></details> : null}
      <div className="actions"><button className="primary" type="button" disabled={busy || !dirty} onClick={saveDraft}>Änderungen speichern</button>
        <button className="quiet" type="button" disabled={busy} onClick={() => act(async () => { setState(await post('/jobs/draft/remove', { id: draft.id })); setLetter(''); setCv('') })}>Entwurf löschen</button></div>

      <div className="jobs-applied">
        <label className="jobs-check"><input type="checkbox" checked={draft.status === 'applied'} disabled={busy}
          onChange={event => { if (event.target.checked) { setConfirmApplied(true); setAsked(true) } else void setApplied(false) }} /> Ich habe mich auf diese Stelle beworben</label>
        {confirmApplied ? <div className="jobs-confirm" role="alertdialog" aria-label="Im Bewerbungstracker eintragen">
          <p>Soll {listing.company} · {listing.title} mit Datum von heute und Status „Beworben“ im Bewerbungstracker eingetragen werden?</p>
          <div className="actions"><button className="primary" type="button" disabled={busy} onClick={() => setApplied(true)}>Ja, eintragen</button>
            <button type="button" disabled={busy} onClick={() => setConfirmApplied(false)}>Abbrechen</button></div></div> : null}
        {draft.status === 'applied' && draft.trackerId ? <p className="jobs-tracked" role="status">Automatisch im Bewerbungstracker eingetragen{draft.appliedAt ? ` (${dateLabel(draft.appliedAt)})` : ''}.{' '}
          <button className="quiet" type="button" onClick={() => onOpenTracker(draft.trackerId!)}>Im Bewerbungstracker öffnen</button></p> : null}
        {!draft.trackerId && !asked ? <p className="muted">Setzt du den Haken später, wird die Bewerbung ohne doppelte Einträge im Tracker angelegt.</p> : null}
      </div>
    </div> : <p className="muted">Wähle oben, was LifePilot erstellen soll. Das Ergebnis kannst du danach bearbeiten.</p>}
  </section>
}

function ProfileDialog({ state, api, onClose, onChange, setNotice }: { state: JobState, api: Api, onClose: () => void, onChange: (state: JobState) => void, setNotice: (text: string) => void }) {
  const [criteria, setCriteria] = useState<JobCriteria>(state.profile.criteria)
  const [sections, setSections] = useState<CvSections>(state.profile.cvSections)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [consent, setConsent] = useState(false)
  const profile = state.profile
  const set = <K extends keyof JobCriteria>(key: K, value: JobCriteria[K]) => setCriteria(current => ({ ...current, [key]: value }))

  useEffect(() => {
    if (!profile.criteria.place && !criteria.place) void api<{ fields?: { location?: string } }>('/profile').then(value => {
      const city = value.fields?.location
      if (city) setCriteria(current => current.place ? current : { ...current, place: city })
    }, () => {})
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true); setError('')
    try { await action() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Die Aktion ist fehlgeschlagen.') } finally { setBusy(false) }
  }
  const save = () => run(async () => {
    const next = await api<JobState['profile']>('/jobs/profile', { criteria, sections, revision: profile.revision, confirm: true }, 20000)
    onChange({ ...state, profile: next }); setNotice('Such- und Bewerbungsprofil gespeichert.'); onClose()
  })
  const upload = (file: File) => run(async () => {
    if (file.size > 8 * 1024 * 1024) throw Error('Wähle eine Datei bis 8 MB.')
    const response = await fetch('/api/jobs/cv?name=' + encodeURIComponent(file.name), {
      method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-LifePilot-Confirm': 'cv' }, body: file, signal: AbortSignal.timeout(60000),
    })
    const result = await response.json()
    if (!response.ok) throw Error(result.error)
    const next = await api<JobState>('/jobs'); onChange(next); setSections(next.profile.cvSections)
    setNotice('Lebenslauf eingelesen. Prüfe die Bausteine und speichere das Profil.')
  })
  const removeCv = () => run(async () => {
    const next = await api<JobState>('/jobs/cv/remove', { confirm: true }, 20000)
    onChange(next); setSections(next.profile.cvSections); setConfirmRemove(false)
  })

  return <div className="jobs-drawer-backdrop" role="presentation">
    <aside className="jobs-drawer" role="dialog" aria-modal="true" aria-label="Such- und Bewerbungsprofil">
      <div className="editor-title"><h3>Such- &amp; Bewerbungsprofil</h3><button className="quiet" type="button" onClick={onClose}>Schließen</button></div>
      {error ? <p className="banner" role="alert">{error}</p> : null}
      <section>
        <h4>Lebenslauf</h4>
        {profile.cvName ? <p>Gespeichert: <strong>{profile.cvName}</strong> ({profile.cvType.toUpperCase()}) · aktualisiert am {dateLabel(profile.cvUpdated)}</p> : <p className="muted">Noch kein Lebenslauf gespeichert.</p>}
        <label className="jobs-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> Der Lebenslauf wird lokal gelesen und gespeichert. Bei Stellensuche und Generator geht der Text (mit Profil-Hintergrund) an das freigegebene Modell.</label>
        <label className="application-upload">PDF, DOCX oder Text hochladen
          <input type="file" accept=".pdf,.docx,.txt,application/pdf,text/plain" disabled={busy || !consent} onChange={event => {
            const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) void upload(file)
          }} /></label>
        {profile.cvName ? confirmRemove ? <div className="actions"><button className="primary" type="button" disabled={busy} onClick={removeCv}>Lebenslauf endgültig entfernen</button><button type="button" onClick={() => setConfirmRemove(false)}>Abbrechen</button></div>
          : <button className="quiet" type="button" onClick={() => setConfirmRemove(true)}>Lebenslauf entfernen</button> : null}
        <div className="jobs-sections">{cvSectionKeys.map(key => <label key={key}>{cvSectionTitles[key]}
          <textarea rows={4} maxLength={6000} value={sections[key]} onChange={event => setSections(current => ({ ...current, [key]: event.target.value }))} /></label>)}</div>
      </section>
      <section>
        <h4>Suchkriterien</h4>
        <div className="jobs-field"><span>Vertragsart</span><Chips options={[...contractTypes]} value={join(criteria.contracts)} onChange={value => set('contracts', split(value))} /></div>
        <div className="jobs-field"><span>Arbeitsmodell</span><Chips options={[...workModels]} value={join(criteria.models)} onChange={value => set('models', split(value))} /></div>
        <div className="jobs-field"><span>Fachfokus / Rollen</span><Chips options={[...focusSuggestions]} value={join(criteria.focus)} custom known={[...focusSuggestions]} placeholder="Eigenen Fokus ergänzen" onChange={value => set('focus', split(value))} /></div>
        <div className="application-fields">
          <label>Gewünschter Start<input value={criteria.start} maxLength={60} placeholder="z. B. ab Februar 2027" onChange={event => set('start', event.target.value)} /></label>
          <label>Wochenstunden<input value={criteria.hours} maxLength={40} placeholder="z. B. 15–20" onChange={event => set('hours', event.target.value)} /></label>
        </div>
      </section>
      <section>
        <h4>Standort &amp; Umkreis</h4>
        <div className="jobs-modes" role="group" aria-label="Suchbereich">
          <button type="button" className={criteria.mode === 'radius' ? 'primary' : ''} aria-pressed={criteria.mode === 'radius'} onClick={() => set('mode', 'radius')}>Umkreis</button>
          <button type="button" className={criteria.mode === 'country' ? 'primary' : ''} aria-pressed={criteria.mode === 'country'} onClick={() => set('mode', 'country')}>Landesweit</button>
        </div>
        {criteria.mode === 'radius' ? <div className="application-fields">
          <label>Ort<input value={criteria.place} maxLength={80} placeholder="Stadt oder Adresse" onChange={event => set('place', event.target.value)} /></label>
          <label>Radius<select value={criteria.radius} onChange={event => set('radius', Number(event.target.value))}>{radiusOptions.map(km => <option key={km} value={km}>{km} km</option>)}</select></label>
        </div> : <div className="application-fields"><label>Land<select value={criteria.country} onChange={event => set('country', event.target.value)}>
          {countries.map(name => <option key={name} value={name}>{name}</option>)}</select></label></div>}
      </section>
      <div className="actions jobs-save"><button type="button" onClick={onClose}>Abbrechen</button><button className="primary" type="button" disabled={busy} onClick={save}>Speichern</button></div>
    </aside>
  </div>
}
