import { TimeInput } from './presentation.tsx'
import { useEffect, useState, type FormEvent } from 'react'
import { blockCategories, blockCategoryNames, estimateTravel, placeNames, travelModes, type BlockCategory, type BlockSuggestion, type Destination,
  type PlaceHit, type PlanningSettings, type PlanningValues, type Spot, type Stop, type TravelMode, type WeekBlock } from '../runtime/planning-types.ts'

type Api = <T>(path: string, value?: object, timeout?: number) => Promise<T>
type Suggestions = { suggestions: BlockSuggestion[], google: boolean, incomplete: boolean }

const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const draftBlock = (): WeekBlock => ({ title: '', days: [], start: '', end: '', category: 'university', travel: true })
const values = ({ revision: _, ...rest }: PlanningSettings): PlanningValues => rest
const dayList = (days: number[]) => days.map(day => weekdays[day - 1]).join(', ')
const sorted = (blocks: WeekBlock[]) => [...blocks].sort((a, b) => a.days[0] - b.days[0] || a.start.localeCompare(b.start))
const message = (reason: unknown, fallback: string) => reason instanceof Error ? reason.message : fallback

function PlacePicker({ api, name, spot, onPick }: { api: Api, name: string, spot: Spot, onPick: (spot: Spot) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<PlaceHit[]>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function search() {
    if (busy || query.trim().length < 3) return
    setBusy(true); setError(''); setHits(undefined)
    try { setHits((await api<{ hits: PlaceHit[] }>('/planning-settings/places', { query: query.trim(), confirm: true }, 25_000)).hits) }
    catch (reason) { setError(message(reason, 'Die Suche ist fehlgeschlagen.')) }
    finally { setBusy(false) }
  }
  function pick(next: Spot) { onPick(next); setOpen(false); setQuery(''); setHits(undefined); setError('') }
  return <div className="planning-picker">
    <div className="planning-spot">
      <div><strong>{name}</strong><small>{spot.label || 'Noch kein Ort'}</small></div>
      <button type="button" className="quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Schließen' : spot.label ? 'Ändern' : 'Ort wählen'}</button>
    </div>
    {open ? <div className="planning-search">
      <div className="planning-query">
        <input value={query} maxLength={800} autoComplete="off" aria-label={'Ort suchen: ' + name} placeholder="Adresse, Name oder Google-Maps-Link"
          onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void search() } }} />
        <button type="button" onClick={() => void search()} disabled={busy || query.trim().length < 3}>{busy ? 'Sucht …' : 'Suchen'}</button>
      </div>
      {error ? <p role="alert">{error}</p> : null}
      {hits ? hits.length ? <ul className="planning-hits">{hits.map((hit, index) => <li key={index}>
        <button type="button" onClick={() => pick({ label: hit.label, lat: hit.lat, lon: hit.lon })}><strong>{hit.label}</strong><small>{hit.detail}</small></button>
      </li>)}</ul> : <p className="empty">Kein Treffer. Versuch es genauer oder mit einem Google-Maps-Link.</p> : null}
      {spot.label ? <button type="button" className="quiet planning-clear" onClick={() => pick({ label: '', lat: null, lon: null })}>Ort entfernen</button> : null}
    </div> : null}
  </div>
}

type StopHit = { label: string, detail: string, id: string, lat: number, lon: number }
/** Feste Einstiegshaltestelle: Verbindungen starten immer dort. */
function StopPicker({ api, home, stop, onPick }: { api: Api, home: Spot, stop?: Stop, onPick: (stop?: Stop) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<StopHit[]>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function search() {
    if (busy || query.trim().length < 3) return
    setBusy(true); setError(''); setHits(undefined)
    try { setHits((await api<{ hits: StopHit[] }>('/planning-settings/stops', { query: query.trim(), confirm: true }, 15_000)).hits) }
    catch (reason) { setError(message(reason, 'Die Suche ist fehlgeschlagen.')) }
    finally { setBusy(false) }
  }
  function pick(hit: StopHit) {
    const walk = Math.min(60, estimateTravel(home, hit, 'foot')?.minutes ?? 10)
    onPick({ label: hit.label, id: hit.id, lat: hit.lat, lon: hit.lon, walk }); setOpen(false); setQuery(''); setHits(undefined)
  }
  return <div className="planning-picker planning-stop">
    <div className="planning-spot">
      <div><strong>Einstieg</strong><small>{stop ? stop.label : 'Beliebige Haltestelle in der Nähe'}</small></div>
      <button type="button" className="quiet" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Schließen' : stop ? 'Ändern' : 'Haltestelle festlegen'}</button>
    </div>
    {stop ? <label>Minuten zu Fuß bis {stop.label}<input type="number" min={0} max={60} value={stop.walk}
      onChange={event => onPick({ ...stop, walk: Math.min(60, Math.max(0, Math.round(Number(event.target.value) || 0))) })} /></label> : null}
    {open ? <div className="planning-search">
      <div className="planning-query">
        <input value={query} maxLength={80} autoComplete="off" aria-label="Haltestelle suchen" placeholder="Zum Beispiel Hauptbahnhof"
          onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void search() } }} />
        <button type="button" onClick={() => void search()} disabled={busy || query.trim().length < 3}>{busy ? 'Sucht …' : 'Suchen'}</button>
      </div>
      {error ? <p role="alert">{error}</p> : null}
      {hits ? hits.length ? <ul className="planning-hits">{hits.map(hit => <li key={hit.id}>
        <button type="button" onClick={() => pick(hit)}><strong>{hit.label}</strong><small>{hit.detail}</small></button>
      </li>)}</ul> : <p className="empty">Keine Haltestelle gefunden.</p> : null}
      {stop ? <button type="button" className="quiet planning-clear" onClick={() => { onPick(undefined); setOpen(false) }}>Keine feste Haltestelle</button> : null}
      <small>Bei der Suche geht nur der Suchtext an Transitous. Danach fragt LifePilot Verbindungen ab dieser Haltestelle ab, nicht ab deinem Zuhause.</small>
    </div> : null}
  </div>
}

function Route({ api, category, home, place, onChange }: { api: Api, category: BlockCategory, home: Spot, place: Destination, onChange: (place: Destination) => void }) {
  const estimate = estimateTravel(home, place, place.mode)
  const withEstimate = (next: Destination) => onChange({ ...next, travel: estimateTravel(home, next, next.mode)?.minutes ?? (next.label ? next.travel : 0) })
  const maps = estimate ? 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', origin: home.lat + ',' + home.lon, destination: place.lat + ',' + place.lon,
    travelmode: { car: 'driving', transit: 'transit', bike: 'bicycling', foot: 'walking' }[place.mode] }) : ''
  return <li className="planning-route">
    <PlacePicker api={api} name={placeNames[category]} spot={place} onPick={spot => withEstimate({ ...place, ...spot })} />
    {place.label ? <><div className="planning-travel">
      <label>Unterwegs mit<select value={place.mode} onChange={event => withEstimate({ ...place, mode: event.target.value as TravelMode })}>
        {Object.entries(travelModes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Minuten je Weg<input type="number" min={0} max={180} step={5} value={place.travel}
        onChange={event => onChange({ ...place, travel: Math.min(180, Math.max(0, Math.round(Number(event.target.value) || 0))) })} /></label>
    </div>
    <small>{estimate ? <>{estimate.minutes === place.travel ? 'Geschätzt' : 'Von dir angepasst'} · rund {String(estimate.km).replace('.', ',')} km. <a href={maps} target="_blank" rel="noreferrer noopener">In Google Maps prüfen</a></>
      : 'Wähle auch dein Zuhause, dann schätzt LifePilot die Fahrzeit.'}</small>
    {place.mode === 'transit' ? <StopPicker api={api} home={home} stop={place.stop} onPick={stop => { const { stop: _, ...rest } = place; onChange(stop ? { ...rest, stop } : rest) }} /> : null}</> : null}
  </li>
}

export function PlanningPanel({ api }: { api: Api }) {
  const [saved, setSaved] = useState<PlanningSettings>()
  const [form, setForm] = useState<PlanningValues>()
  const [draft, setDraft] = useState(draftBlock)
  const [editing, setEditing] = useState<number>()
  const [adding, setAdding] = useState(false)
  const [found, setFound] = useState<Suggestions>()
  const [looking, setLooking] = useState(false)
  const [lookError, setLookError] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    void api<PlanningSettings>('/planning-settings').then(value => { if (active) { setSaved(value); setForm(values(value)); void suggest(value.blocks) } },
      reason => { if (active) setError(reason.message) })
    return () => { active = false }
  }, [api, reload])

  async function suggest(blocks: WeekBlock[]) {
    setLooking(true); setLookError('')
    try { setFound(await api<Suggestions>('/planning-settings/suggestions', { blocks, confirm: true }, 60_000)) }
    catch (reason) { setLookError(message(reason, 'Dein Kalender konnte nicht ausgewertet werden.')) }
    finally { setLooking(false) }
  }

  const change = (patch: Partial<PlanningValues>) => { setForm(current => current && { ...current, ...patch }); setDone(false) }
  const draftReady = Boolean(draft.title.trim() && draft.days.length && draft.start && draft.end && draft.start < draft.end)
  const dirty = Boolean(saved && form && JSON.stringify(values(saved)) !== JSON.stringify(form))
  const open = found?.suggestions.filter(item => !form?.blocks.some(block => block.title === item.title && block.start === item.start && block.days.some(day => item.days.includes(day)))) ?? []

  function closeDraft() { setDraft(draftBlock()); setEditing(undefined); setAdding(false) }
  function keepDraft() {
    if (!form || !draftReady || editing === undefined && form.blocks.length >= 40) return
    const next = { ...draft, title: draft.title.trim(), days: [...draft.days].sort() }
    change({ blocks: sorted(editing === undefined ? [...form.blocks, next] : form.blocks.map((block, index) => index === editing ? next : block)) })
    closeDraft()
  }
  function accept(items: BlockSuggestion[]) {
    if (!form) return
    change({ blocks: sorted([...form.blocks, ...items.map(({ reason: _, ...block }) => block)].slice(0, 40)) })
  }
  async function save(event: FormEvent) {
    event.preventDefault()
    if (!saved || !form || busy) return
    setBusy(true); setError(''); setDone(false)
    try {
      const updated = await api<PlanningSettings>('/planning-settings', { settings: form, revision: saved.revision, confirm: true })
      setSaved(updated); setForm(values(updated)); setDone(true)
    } catch (reason) { setError(message(reason, 'Die Planung konnte nicht gespeichert werden.')) }
    finally { setBusy(false) }
  }

  return <section className="card settings profile-panel planning-panel" aria-labelledby="planning-title">
    <h2 id="planning-title">Planung</h2>
    <p className="planning-hint">Freie Zeit schlägt LifePilot nur außerhalb deiner festen Zeiten vor.</p>
    {error ? <p role="alert">{error} <button type="button" className="quiet" onClick={() => { setError(''); setReload(value => value + 1) }}>Neu laden</button></p> : null}
    {!form && !error ? <p role="status">Planung wird geladen …</p> : null}
    {form ? <form onSubmit={save} className="profile-form"><fieldset disabled={busy}>
      <details className="profile-group profile-fold" open>
        <summary>Wochenrhythmus{form.blocks.length ? <span className="jobs-count">{form.blocks.length}</span> : null}</summary>
        {form.blocks.length ? <ul className="planning-blocks">{form.blocks.map((block, index) => <li key={index} data-category={block.category}>
          <div><strong>{block.title}</strong><small>{dayList(block.days)} · {block.start}–{block.end} · {blockCategoryNames[block.category]}{block.travel && form.places[block.category].travel ? ' · mit Fahrzeit' : ''}</small></div>
          <span className="planning-actions">
            <button type="button" className="quiet" aria-label={block.title + ' bearbeiten'} onClick={() => { setDraft(block); setEditing(index); setAdding(true) }}>Ändern</button>
            <button type="button" className="quiet" aria-label={block.title + ' entfernen'} onClick={() => { change({ blocks: form.blocks.filter((_, other) => other !== index) }); closeDraft() }}>Entfernen</button>
          </span>
        </li>)}</ul> : <p className="empty">Noch keine festen Zeiten.</p>}

        {adding ? <div className="planning-draft" onKeyDown={event => { if (event.key === 'Enter' && (event.target as HTMLElement).tagName === 'INPUT') { event.preventDefault(); keepDraft() } }}>
          <div className="profile-chips" role="group" aria-label="Art">{blockCategories.map(category => <button type="button" key={category} className="profile-chip"
            aria-pressed={draft.category === category} onClick={() => setDraft({ ...draft, category })}>{blockCategoryNames[category]}</button>)}</div>
          <label>Name<input value={draft.title} maxLength={60} placeholder="Zum Beispiel Training" onChange={event => setDraft({ ...draft, title: event.target.value })} /></label>
          <div className="profile-chips" role="group" aria-label="Wochentage">{weekdays.map((name, index) => <button type="button" key={name} className="profile-chip"
            aria-pressed={draft.days.includes(index + 1)} onClick={() => setDraft({ ...draft, days: draft.days.includes(index + 1) ? draft.days.filter(day => day !== index + 1) : [...draft.days, index + 1] })}>{name}</button>)}</div>
          <div className="planning-times">
            <label>Von<TimeInput value={draft.start} onChange={event => setDraft({ ...draft, start: event.target.value })} /></label>
            <label>Bis<TimeInput value={draft.end} onChange={event => setDraft({ ...draft, end: event.target.value })} /></label>
          </div>
          <label className="planning-check"><input type="checkbox" checked={draft.travel} onChange={event => setDraft({ ...draft, travel: event.target.checked })} />Hin- und Rückweg freihalten</label>
          <div className="planning-actions">
            <button type="button" onClick={keepDraft} disabled={!draftReady}>{editing === undefined ? 'Hinzufügen' : 'Übernehmen'}</button>
            <button type="button" className="quiet" onClick={closeDraft}>Abbrechen</button>
          </div>
        </div> : <button type="button" className="quiet planning-new" onClick={() => setAdding(true)}>＋ Feste Zeit hinzufügen</button>}

        <details className="planning-suggest" open={!form.blocks.length}>
          <summary>Vorschläge aus deinem Kalender{open.length ? <span className="jobs-count">{open.length}</span> : null}</summary>
          <div className="planning-suggest-body">
          {looking ? <p role="status">Dein Kalender wird ausgewertet …</p> : null}
          {lookError ? <p role="alert">{lookError} <button type="button" className="quiet" onClick={() => void suggest(form.blocks)}>Erneut versuchen</button></p> : null}
          {found && !looking ? <>
            {open.length ? <ul className="planning-blocks">{open.map(item => <li key={item.title + item.start + item.days.join('')} data-category={item.category}>
              <div><strong>{item.title}</strong><small>{dayList(item.days)} · {item.start}–{item.end} · {blockCategoryNames[item.category]}</small><small>{item.reason}</small></div>
              <button type="button" aria-label={item.title + ' ' + dayList(item.days) + ' übernehmen'} onClick={() => accept([item])}>Übernehmen</button>
            </li>)}</ul> : <p className="empty">Keine weiteren regelmäßigen Termine gefunden.</p>}
            {open.length > 1 ? <button type="button" className="quiet planning-new" onClick={() => accept(open)}>Alle übernehmen</button> : null}
            <small>Regelmäßig heißt: gleicher Titel am gleichen Wochentag in mindestens drei Wochen.{found.google ? '' : ' Google Kalender ist nicht verbunden.'}{found.incomplete ? ' Ein Teil des Kalenders fehlt in der Auswertung.' : ''}</small>
          </> : null}
          </div>
        </details>
      </details>
      <details className="profile-group profile-fold">
        <summary>Orte und Fahrzeiten</summary>
        <PlacePicker api={api} name="Zuhause" spot={form.home} onPick={home => change({ home, places: Object.fromEntries(blockCategories.map(category => {
          const place = form.places[category]
          return [category, { ...place, travel: estimateTravel(home, place, place.mode)?.minutes ?? place.travel }]
        })) as PlanningValues['places'] })} />
        <ul className="planning-routes">{blockCategories.map(category => <Route key={category} api={api} category={category} home={form.home} place={form.places[category]}
          onChange={place => change({ places: { ...form.places, [category]: place } })} />)}</ul>
        <small>Bei der Suche geht nur dein Suchtext an den Kartendienst Photon, bei einem Maps-Kurzlink nur der Link an Google. Die Fahrzeit schätzt LifePilot selbst. Bei „Bus und Bahn“ fragt LifePilot die Verbindung bei Transitous ab; dafür gehen nur auf rund 200 m gerundete Koordinaten von Zuhause und Ziel und die Ankunftszeit hinaus.</small>
      </details>
      <details className="profile-group profile-fold">
        <summary>Morgen und Briefing</summary>
        <p className="planning-hint">Aus Terminen, Orten und Fahrzeiten berechnet LifePilot, wann du los musst und wann du aufstehen solltest.</p>
        <label>Vom Aufstehen bis zum Losgehen (Minuten)<input type="number" min={0} max={240} step={5} value={form.routine.ready}
          onChange={event => change({ routine: { ...form.routine, ready: Math.min(240, Math.max(0, Math.round(Number(event.target.value) || 0))) } })} /></label>
        <div className="planning-times">
          <label>Morgenbriefing<TimeInput value={form.routine.morning} onChange={event => change({ routine: { ...form.routine, morning: event.target.value } })} /></label>
          <label>Vorabend<TimeInput value={form.routine.evening} onChange={event => change({ routine: { ...form.routine, evening: event.target.value } })} /></label>
        </div>
        <label className="planning-check"><input type="checkbox" checked={form.routine.notify} onChange={event => change({ routine: { ...form.routine, notify: event.target.checked } })} />Als Mitteilung auf dem Mac</label>
        <small>Morgens: Termine, Fristen, Wetter und wann du los musst. Am Vorabend: Aufstehzeit und erster Weg, sonntags mit Wochenausblick. Für das Wetter geht nur dein Wohnort an Open-Meteo. Leeres Uhrzeitfeld schaltet das Briefing aus.</small>
      </details>
      <div className="planning-footer">
        <button className="primary" type="submit" disabled={!dirty}>{busy ? 'Wird gespeichert …' : 'Planung speichern'}</button>
        <small role="status">{done ? 'Gespeichert.' : dirty ? 'Noch nicht gespeichert.' : ''}</small>
      </div>
    </fieldset></form> : null}
    <small>Gespeichert wird nur auf deinem Mac. An Codex oder Claude geht davon nichts.</small>
  </section>
}
