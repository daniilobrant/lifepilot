import { useEffect, useRef, useState } from 'react'
import { Chips } from './personal-profile.tsx'
import { SettingsDrawer } from './settings-button.tsx'
import {
  contractTypes, countries, degreeKinds, draftModes, focusSuggestions, languageLevels, languageNames, radiusOptions, skillSuggestions, workKinds, workModels,
  cvSectionKeys, type CvData, type JobCriteria, type JobDraft, type JobListing, type JobState,
} from '../runtime/job-types.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
const split = (text: string) => text.split(',').map(item => item.trim()).filter(Boolean)
const join = (items: string[]) => items.join(', ')
const taskLabel = { search: 'Passende Stellen werden gesucht …', analyse: 'Die Stelle wird gelesen …', generate: 'Die Unterlagen werden erstellt …', structure: 'Der Lebenslauf wird ausgelesen …', linkedin: 'Das LinkedIn-Profil wird gelesen …' } as const
const dateLabel = (value: string | null) => value ? new Date(value).toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' }) : ''

function download(name: string, mime: string, base64: string) {
  const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([bytes], { type: mime }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 4000)
}

export function Jobs({ api, onOpenTracker, settingsOpen, onSettingsClose }: { api: Api, onOpenTracker: (id: string) => void, settingsOpen: boolean, onSettingsClose: () => void }) {
  const [state, setState] = useState<JobState>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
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

  if (!state) return <section className="jobs-space">{error ? <p className="banner" role="alert">{error}</p> : <p role="status">Stellensuche wird geladen …</p>}</section>
  const ready = state.model
  const hasProfile = state.profile.revision > 0

  return <section className="jobs-space" aria-label="Stellensuche">
    <header className="jobs-head">
      <div><p className="muted">Finde passende Stellen oder füge eine Ausschreibung ein und bereite Anschreiben und Lebenslauf aus deinen belegten Angaben vor.</p></div>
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
        <div className="actions">
          <button className="primary" type="button" disabled={busy || running || !ready || !hasProfile}
            title={hasProfile ? undefined : 'Speichere zuerst deine Einstellungen.'}
            onClick={() => act(async () => { setState(await post('/jobs/search')) })}>Passende Stellen anzeigen</button>
          {state.listings.some(item => item.source === 'search') ? <button type="button" disabled={busy || running || !ready || !hasProfile}
            title="Sucht neuere Anzeigen und ersetzt die alten Vorschläge ohne Entwurf."
            onClick={() => act(async () => { setState(await post('/jobs/search', { refresh: true })) })}>Stellen aktualisieren</button> : null}
        </div>
        {!hasProfile ? <p className="muted">Speichere zuerst deine Einstellungen (Werdegang, Suchkriterien, Ort).</p> : null}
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

    {listing ? <SettingsDrawer wide title={`Bewerbung vorbereiten · ${listing.title}, ${listing.company}`} onClose={() => setSelected(undefined)}>
      <Prepare key={listing.id} listing={listing} state={state} api={api} busy={busy || running} ready={ready} act={act} post={post} setState={setState}
        setNotice={setNotice} onClose={() => setSelected(undefined)} onOpenTracker={onOpenTracker} /></SettingsDrawer> : null}
    {settingsOpen ? <ProfileDialog state={state} api={api} onClose={onSettingsClose} onChange={setState} setNotice={setNotice} /> : null}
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
  const [lang, setLang] = useState<'de' | 'en'>(draft?.lang ?? 'de')
  const [format, setFormat] = useState<'txt' | 'docx' | 'pdf'>('txt')
  const [letter, setLetter] = useState(draft?.coverLetter ?? '')
  const [cv, setCv] = useState(draft?.cvAdjusted ?? '')
  const [confirmApplied, setConfirmApplied] = useState(false)
  const [asked, setAsked] = useState(false)
  const dirty = Boolean(draft) && (letter !== draft!.coverLetter || cv !== draft!.cvAdjusted || notes !== draft!.notes)

  useEffect(() => { if (draft) { setLetter(draft.coverLetter); setCv(draft.cvAdjusted); setNotes(draft.notes); setMode(draft.mode); setLang(draft.lang) } }, [draft?.id, draft?.revision, draft?.updated])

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

  return <div className="jobs-prepare" aria-label="Bewerbung vorbereiten">
    <details className="jobs-requirements" open={!draft}>
      <summary>Was die Stelle verlangt</summary>
      {listing.requirements.length ? <ul>{listing.requirements.map(item => <li key={item}>{item}</li>)}</ul> : <p className="muted">Keine Anforderungen erkannt.</p>}
      {listing.tasks.length ? <><h4>Aufgaben</h4><ul>{listing.tasks.map(item => <li key={item}>{item}</li>)}</ul></> : null}
    </details>
    <label>Hinweise für die Bewerbung (optional)
      <textarea value={notes} maxLength={2000} rows={4} placeholder="Zum Beispiel: Betone meine SAP-Erfahrung, erwähne den Auslandsaufenthalt, nenne Mai als frühesten Start." onChange={event => setNotes(event.target.value)} /></label>
    <p className="muted">LifePilot nimmt Stationen, Aufgaben und Kenntnisse selbst aus deinem Lebenslauf und wählt aus, was zur Stelle passt. Nichts wird dazuerfunden.</p>
    {draft?.questions.length ? <div className="jobs-questions" role="note" aria-label="Fehlende Angaben"><strong>Diese Angaben würden helfen</strong>
      <ul>{draft.questions.map(item => <li key={item}>{item}</li>)}</ul>
      <span className="muted">Beantworte sie oben in den Hinweisen und erstelle neu.</span></div> : null}
    <div className="jobs-options">
      <div className="jobs-field"><span>Sprache</span><div className="jobs-modes" role="group" aria-label="Sprache der Unterlagen">
        {([['de', 'Deutsch'], ['en', 'English']] as const).map(([key, label]) => <button type="button" key={key} className="profile-chip" aria-pressed={lang === key} disabled={busy} onClick={() => setLang(key)}>{label}</button>)}</div></div>
      <div className="jobs-field"><span>Ausgabe</span><div className="jobs-modes" role="group" aria-label="Ausgabeformat">
        {([['txt', 'Text'], ['docx', 'Word'], ['pdf', 'PDF']] as const).map(([key, label]) => <button type="button" key={key} className="profile-chip" aria-pressed={format === key} disabled={busy} onClick={() => setFormat(key)}>{label}</button>)}</div>
        <span className="muted">Dateien entstehen erst, wenn du unten auf Herunterladen klickst. Bei „Text“ wird nichts erzeugt.</span></div>
    </div>
    <div className="jobs-modes" role="group" aria-label="Was erstellen?">
      {(Object.keys(draftModes) as (keyof typeof draftModes)[]).map(key => <button key={key} type="button" className={key === 'letter_cv' ? 'primary' : ''} disabled={busy || !ready}
        onClick={() => { setMode(key); act(async () => { setState(await post('/jobs/generate', { listing: listing.id, notes, mode: key, lang })) }) }}>{draftModes[key]}</button>)}
    </div>
    {busy && !draft ? <div className="loading" role="status"><span>Pilot erstellt die Unterlagen. Das dauert etwa eine Minute.</span><progress aria-label="Wird erstellt" /></div> : null}

    {draft ? <div className="jobs-result">
      <label>Anschreiben{draft.lang === 'en' ? ' (English)' : ''}<textarea className="jobs-letter" rows={14} value={letter} onChange={event => setLetter(event.target.value)} /></label>
      <div className="actions"><button type="button" disabled={busy || !letter.trim()} onClick={() => copy(letter, 'Anschreiben')}>Kopieren</button>
        {format !== 'txt' ? <button type="button" disabled={busy || !letter.trim()} onClick={() => exportPart('letter', format)}>{format === 'docx' ? 'Als Word herunterladen' : 'Als PDF herunterladen'}</button> : null}</div>
      {draft.mode === 'letter_cv' || cv.trim() ? <>
        <label>Angepasster Lebenslauf{draft.lang === 'en' ? ' (English)' : ''}<textarea className="jobs-letter" rows={14} value={cv} onChange={event => setCv(event.target.value)} /></label>
        <div className="actions"><button type="button" disabled={busy || !cv.trim()} onClick={() => copy(cv, 'Lebenslauf')}>Kopieren</button>
          {format !== 'txt' ? <button type="button" disabled={busy || !cv.trim()} onClick={() => exportPart('cv', format)}>{format === 'docx' ? 'Als Word herunterladen' : 'Als PDF herunterladen'}</button> : null}</div></> : null}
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
  </div>
}

type Kind = 'upload' | 'linkedin' | 'manual'
function ProfileDialog({ state, api, onClose, onChange, setNotice }: { state: JobState, api: Api, onClose: () => void, onChange: (state: JobState) => void, setNotice: (text: string) => void }) {
  const profile = state.profile
  const [criteria, setCriteria] = useState<JobCriteria>(profile.criteria)
  const [data, setData] = useState<CvData>(profile.cvData)
  const [contact, setContact] = useState(profile.contact)
  const [source, setSource] = useState<Kind>(profile.cvType === 'linkedin' ? 'linkedin' : profile.cvName || cvSectionKeys.some(key => profile.cvData[key].length) ? 'upload' : 'upload')
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const set = <K extends keyof JobCriteria>(key: K, value: JobCriteria[K]) => setCriteria(current => ({ ...current, [key]: value }))
  const running = state.task.running
  const importing = running && (state.task.kind === 'structure' || state.task.kind === 'linkedin')

  // Ein Import (Datei, LinkedIn, Auto-Ausfüllen) ersetzt die Stationen im Formular.
  useEffect(() => { setData(profile.cvData) }, [profile.revision])
  useEffect(() => {
    if (!profile.criteria.place && !criteria.place) void api<{ fields?: { location?: string } }>('/profile').then(value => {
      const city = value.fields?.location
      if (city) setCriteria(current => current.place ? current : { ...current, place: city })
    }, () => {})
    if (!profile.contact.name) void api<{ fields?: { name?: string } }>('/profile').then(value => { const name = value.fields?.name; if (name) setContact(current => current.name ? current : { ...current, name }) }, () => {})
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true); setError('')
    try { await action() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Die Aktion ist fehlgeschlagen.') } finally { setBusy(false) }
  }
  const save = () => run(async () => {
    const next = await api<JobState['profile']>('/jobs/profile', { criteria, contact, data, revision: profile.revision, confirm: true }, 20000)
    onChange({ ...state, profile: next }); setNotice('Einstellungen gespeichert.'); onClose()
  })
  const upload = (file: File) => run(async () => {
    if (file.size > 5 * 1024 * 1024) throw Error('Wähle eine Datei bis 5 MB.')
    const response = await fetch('/api/jobs/cv?name=' + encodeURIComponent(file.name), {
      method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-LifePilot-Confirm': 'cv' }, body: file, signal: AbortSignal.timeout(60000),
    })
    const result = await response.json()
    if (!response.ok) throw Error(result.error)
    let next = await api<JobState>('/jobs')
    if (next.model) next = await api<JobState>('/jobs/structure', { confirm: true }, 20000)
    onChange(next)
    setNotice(next.model ? 'Lebenslauf gespeichert. Die Stationen werden automatisch ausgelesen.' : 'Lebenslauf gespeichert. Prüfe die erkannten Stationen.')
  })
  const readLinkedin = () => run(async () => { onChange(await api<JobState>('/jobs/linkedin', { url: link, confirm: true }, 20000)) })
  const removeCv = () => run(async () => { onChange(await api<JobState>('/jobs/cv/remove', { confirm: true }, 20000)); setConfirmRemove(false) })

  function patch<K extends 'studium' | 'erfahrung' | 'projekte' | 'sprachen'>(key: K, index: number, change: Partial<CvData[K][number]>) {
    setData(current => ({ ...current, [key]: current[key].map((item, position) => position === index ? { ...item, ...change } : item) }))
  }
  const drop = (key: 'studium' | 'erfahrung' | 'projekte' | 'sprachen', index: number) => setData(current => ({ ...current, [key]: current[key].filter((_, position) => position !== index) }))
  const hasData = cvSectionKeys.some(key => data[key].length)
  const sourceName = profile.cvName ? `${profile.cvName} · aktualisiert am ${dateLabel(profile.cvUpdated)}` : ''

  return <SettingsDrawer title="Einstellungen · Stellensuche" onClose={onClose}>
      {error ? <p className="banner" role="alert">{error}</p> : null}
      {!importing && state.task.error && (state.task.kind === 'structure' || state.task.kind === 'linkedin') ? <p className="banner" role="alert">{state.task.error}</p> : null}
      {importing && state.task.kind ? <p className="banner jobs-running" role="status"><span className="spinner" aria-hidden="true" /> {taskLabel[state.task.kind]}</p> : null}

      <section className="jobs-block">
        <h4>Werdegang</h4>
        <p className="muted">Lade deinen Lebenslauf hoch, füge dein LinkedIn-Profil als Link ein oder trage alles selbst ein. Danach kannst du jede Station anpassen.</p>
        <div className="jobs-sources" role="tablist" aria-label="Quelle des Werdegangs">
          {([['upload', 'Lebenslauf hochladen'], ['linkedin', 'LinkedIn-Link'], ['manual', 'Selbst eintragen']] as [Kind, string][]).map(([key, label]) =>
            <button key={key} type="button" role="tab" aria-selected={source === key} className={source === key ? 'active' : ''} onClick={() => setSource(key)}>{label}</button>)}
        </div>
        {source === 'upload' ? <div className="jobs-source-panel">
          <label className={'jobs-file' + (busy || importing ? ' disabled' : '')}><span className="button-like primary">PDF, DOCX oder Text auswählen</span>
            <input type="file" accept=".pdf,.docx,.txt,application/pdf,text/plain" disabled={busy || importing} onChange={event => {
              const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) void upload(file)
            }} /></label>
          <p className="muted">Die Datei wird lokal gelesen und gespeichert. Zum automatischen Ausfüllen geht der Text einmalig an das freigegebene Modell{state.model ? '' : ' (hier nicht verfügbar, die Stationen werden dann nur einfach erkannt)'}.</p>
        </div> : null}
        {source === 'linkedin' ? <div className="jobs-source-panel">
          <label>Link zu deinem LinkedIn-Profil<input type="url" value={link} placeholder="https://www.linkedin.com/in/dein-name" onChange={event => setLink(event.target.value)} /></label>
          <button className="primary" type="button" disabled={busy || importing || !state.model || link.trim().length < 20} onClick={readLinkedin}>Profil auslesen</button>
          <p className="muted">LifePilot liest die öffentliche Profilseite per Websuche. Zeigt LinkedIn sie nur nach Anmeldung, gehe auf dein Profil, wähle „Mehr → Als PDF speichern“ und lade die Datei hoch. Das klappt immer.</p>
          {!state.model ? <p className="muted">Dafür braucht LifePilot den freigegebenen privaten Chat.</p> : null}
        </div> : null}
        {source === 'manual' ? <p className="muted jobs-source-panel">Füge unten Stationen hinzu. Du kannst später jederzeit eine Datei oder einen Link ergänzen.</p> : null}
        {sourceName ? <p className="jobs-current">Gespeicherte Quelle: <strong>{sourceName}</strong>{' '}
          {confirmRemove ? <><button className="quiet" type="button" disabled={busy} onClick={removeCv}>Wirklich entfernen</button><button className="quiet" type="button" onClick={() => setConfirmRemove(false)}>Abbrechen</button></>
            : <button className="quiet" type="button" onClick={() => setConfirmRemove(true)}>Entfernen</button>}</p> : null}
      </section>

      <Group title="Studium & Ausbildung" count={data.studium.length} onAdd={() => setData(current => ({ ...current, studium: [...current.studium, { kind: '', degree: '', school: '', period: '', note: '' }] }))} addLabel="Station hinzufügen">
        {data.studium.map((item, index) => <div className="jobs-station" key={index}>
          <label>Art<select value={item.kind} onChange={event => patch('studium', index, { kind: event.target.value })}><option value="">Bitte wählen</option>{degreeKinds.map(kind => <option key={kind}>{kind}</option>)}</select></label>
          <label>Abschluss und Fach<input value={item.degree} maxLength={160} placeholder="z. B. B.Sc. Wirtschaftsinformatik" onChange={event => patch('studium', index, { degree: event.target.value })} /></label>
          <label>Hochschule oder Schule<input value={item.school} maxLength={160} onChange={event => patch('studium', index, { school: event.target.value })} /></label>
          <label>Zeitraum<input value={item.period} maxLength={60} placeholder="z. B. 10/2024 – heute" onChange={event => patch('studium', index, { period: event.target.value })} /></label>
          <label className="wide">Schwerpunkte oder Note (optional)<input value={item.note} maxLength={600} onChange={event => patch('studium', index, { note: event.target.value })} /></label>
          <button className="quiet" type="button" onClick={() => drop('studium', index)}>Station entfernen</button>
        </div>)}
      </Group>
      <Group title="Praxiserfahrung" count={data.erfahrung.length} onAdd={() => setData(current => ({ ...current, erfahrung: [...current.erfahrung, { kind: '', title: '', company: '', period: '', note: '' }] }))} addLabel="Station hinzufügen">
        {data.erfahrung.map((item, index) => <div className="jobs-station" key={index}>
          <label>Art<select value={item.kind} onChange={event => patch('erfahrung', index, { kind: event.target.value })}><option value="">Bitte wählen</option>{workKinds.map(kind => <option key={kind}>{kind}</option>)}</select></label>
          <label>Stelle<input value={item.title} maxLength={160} placeholder="z. B. Werkstudent Reporting" onChange={event => patch('erfahrung', index, { title: event.target.value })} /></label>
          <label>Arbeitgeber<input value={item.company} maxLength={160} onChange={event => patch('erfahrung', index, { company: event.target.value })} /></label>
          <label>Zeitraum<input value={item.period} maxLength={60} placeholder="z. B. 03/2025 – 09/2025" onChange={event => patch('erfahrung', index, { period: event.target.value })} /></label>
          <label className="wide">Aufgaben (optional)<textarea rows={2} value={item.note} maxLength={900} onChange={event => patch('erfahrung', index, { note: event.target.value })} /></label>
          <button className="quiet" type="button" onClick={() => drop('erfahrung', index)}>Station entfernen</button>
        </div>)}
      </Group>
      <Group title="Projekte" count={data.projekte.length} onAdd={() => setData(current => ({ ...current, projekte: [...current.projekte, { title: '', note: '' }] }))} addLabel="Projekt hinzufügen">
        {data.projekte.map((item, index) => <div className="jobs-station" key={index}>
          <label className="wide">Projekt<input value={item.title} maxLength={160} onChange={event => patch('projekte', index, { title: event.target.value })} /></label>
          <label className="wide">Beschreibung (optional)<textarea rows={2} value={item.note} maxLength={900} onChange={event => patch('projekte', index, { note: event.target.value })} /></label>
          <button className="quiet" type="button" onClick={() => drop('projekte', index)}>Projekt entfernen</button>
        </div>)}
      </Group>
      <section className="jobs-block"><h4>Skills</h4>
        <Chips options={[...skillSuggestions]} value={join(data.skills)} custom known={[...skillSuggestions]} placeholder="Eigenen Skill ergänzen" onChange={value => setData(current => ({ ...current, skills: split(value) }))} /></section>
      <Group title="Sprachen" count={data.sprachen.length} onAdd={() => setData(current => ({ ...current, sprachen: [...current.sprachen, { name: '', level: '' }] }))} addLabel="Sprache hinzufügen">
        <datalist id="jobs-languages">{languageNames.map(name => <option key={name} value={name} />)}</datalist>
        {data.sprachen.map((item, index) => <div className="jobs-station compact" key={index}>
          <label>Sprache<input list="jobs-languages" value={item.name} maxLength={40} onChange={event => patch('sprachen', index, { name: event.target.value })} /></label>
          <label>Niveau<select value={item.level} onChange={event => patch('sprachen', index, { level: event.target.value })}><option value="">Bitte wählen</option>{languageLevels.map(level => <option key={level}>{level}</option>)}</select></label>
          <button className="quiet" type="button" onClick={() => drop('sprachen', index)}>Entfernen</button>
        </div>)}
      </Group>
      {!hasData ? <p className="muted">Noch keine Angaben. Lade einen Lebenslauf hoch oder füge Stationen hinzu.</p> : null}

      <section className="jobs-block">
        <h4>Kontaktdaten für Lebenslauf und Anschreiben</h4>
        <p className="muted">Diese Angaben stehen im Kopf der Unterlagen. Sie bleiben lokal und gehen nie an ein Modell.</p>
        <div className="application-fields">
          {([['name', 'Name', 'Vor- und Nachname'], ['address', 'Anschrift', 'Straße 1, 12345 Ort'], ['phone', 'Telefon', '+49 …'], ['email', 'E-Mail', 'name@example.com'], ['linkedin', 'LinkedIn (optional)', 'linkedin.com/in/…']] as const).map(([key, label, hint]) =>
            <label key={key}>{label}<input value={contact[key]} maxLength={key === 'address' || key === 'linkedin' ? 160 : 90} placeholder={hint} onChange={event => setContact(current => ({ ...current, [key]: event.target.value }))} /></label>)}
        </div>
      </section>

      <section className="jobs-block">
        <h4>Suchkriterien</h4>
        <div className="jobs-field"><span>Vertragsart</span><Chips options={[...contractTypes]} value={join(criteria.contracts)} onChange={value => set('contracts', split(value))} /></div>
        <div className="jobs-field"><span>Arbeitsmodell</span><Chips options={[...workModels]} value={join(criteria.models)} onChange={value => set('models', split(value))} /></div>
        <div className="jobs-field"><span>Fachfokus / Rollen</span><Chips options={[...focusSuggestions]} value={join(criteria.focus)} custom known={[...focusSuggestions]} placeholder="Eigenen Fokus ergänzen" onChange={value => set('focus', split(value))} /></div>
        <div className="application-fields">
          <label>Gewünschter Start<input value={criteria.start} maxLength={60} placeholder="z. B. ab Februar 2027" onChange={event => set('start', event.target.value)} /></label>
          <label>Wochenstunden<input value={criteria.hours} maxLength={40} placeholder="z. B. 15–20" onChange={event => set('hours', event.target.value)} /></label>
        </div>
      </section>
      <section className="jobs-block">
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
      <div className="actions jobs-save"><button type="button" onClick={onClose}>Abbrechen</button><button className="primary" type="button" disabled={busy || importing} onClick={save}>Speichern</button></div>
  </SettingsDrawer>
}

function Group({ title, count, onAdd, addLabel, children }: { title: string, count: number, onAdd: () => void, addLabel: string, children: React.ReactNode }) {
  return <section className="jobs-block">
    <div className="jobs-group-head"><h4>{title}{count ? <span className="jobs-count">{count}</span> : null}</h4><button type="button" onClick={onAdd}>+ {addLabel}</button></div>
    {children}
  </section>
}
