import { useEffect, useMemo, useRef, useState } from 'react'
import { emptyUniCalc, formatGrade, goalStatus, gradeSteps, neededGrade, range, readUniCalc, roundingNames, semesters, summarize,
  type Rounding, type UniCalc, type UniModule } from '../runtime/uni-calc.ts'

type UniState = { data: UniCalc, revision: number, updated: string | null, model: boolean, study: string }
type Edit = (next: UniCalc) => void

async function call<T>(path: string, payload?: object, timeout = 15000): Promise<T> {
  const response = await fetch('/api/uni' + path, { method: payload ? 'POST' : 'GET', headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined, signal: AbortSignal.timeout(timeout) })
  const value = await response.json()
  if (!response.ok) throw Error(value.error)
  return value
}
const newId = () => 'm' + Math.random().toString(36).slice(2, 9)
const gradeOptions = gradeSteps.map(value => ({ value, label: formatGrade(value) }))
const goals = [1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.3]
const goalText = { reached: 'Erreicht', possible: 'Möglich', impossible: 'Nicht möglich' } as const

const demo = (): UniCalc => readUniCalc({
  university: 'Musterhochschule', program: 'Betriebswirtschaft (Beispiel)', degree: 'bachelor', regulation: '', major: '', startTerm: '', notes: [], targetEcts: 210, rounding: 'truncate',
  groups: [{ id: 'g', name: 'Grundlagenstudium', factor: 0.5 }, { id: 'v', name: 'Vertiefungsstudium', factor: 1 }, { id: 'p', name: 'Praxissemester', factor: 0 }, { id: 'b', name: 'Bachelorarbeit', factor: 1 }],
  semesterNames: { '3': 'Auslandssemester', '5': 'Praxissemester' },
  modules: [
    { id: 'a1', name: 'Grundlagen 1. Semester', ects: 30, group: 'g', semester: 1, grade: 1.7 }, { id: 'a2', name: 'Grundlagen 2. Semester', ects: 30, group: 'g', semester: 2, grade: 2.3 },
    { id: 'a3', name: 'Auslandssemester', ects: 30, group: 'g', semester: 3, grade: 1.9 }, { id: 'a4', name: 'Grundlagen 4. Semester', ects: 30, group: 'g', semester: 4, grade: 2.7 },
    { id: 'p1', name: 'Praxissemester', ects: 30, group: 'p', semester: 5, grade: null, graded: false },
    { id: 'v1', name: 'Projektmanagement', ects: 6, group: 'v', semester: 6, grade: 1.0 }, { id: 'v2', name: 'Wissenschaftliches Arbeiten', ects: 6, group: 'v', semester: 6, grade: 1.7 },
    { id: 'v3', name: 'Beschaffung', ects: 6, group: 'v', semester: 6, grade: 1.7 }, { id: 'v4', name: 'Logistik', ects: 6, group: 'v', semester: 6, grade: 2.3 },
    { id: 'v5', name: 'Handel & Vertrieb', ects: 6, group: 'v', semester: 6, grade: 1.3 }, { id: 'v6', name: 'Supply Chain Management', ects: 6, group: 'v', semester: 6, grade: null },
    { id: 'v7', name: 'Vertiefungsmodul 7', ects: 6, group: 'v', semester: 7, grade: null }, { id: 'v8', name: 'Vertiefungsmodul 8', ects: 6, group: 'v', semester: 7, grade: null },
    { id: 'ba', name: 'Bachelorarbeit', ects: 12, group: 'b', semester: 7, grade: null },
  ],
})

function GradeSelect({ value, onChange, label, original }: { value: number | null, onChange: (value: number | null) => void, label: string, original?: number | null }) {
  return <label className="uni-grade"><span className="visually-hidden">{label}</span>
    <select aria-label={label} value={value === null ? '' : String(value)} onChange={event => onChange(event.target.value === '' ? null : Number(event.target.value))}>
      <option value="">Offen</option>
      {value !== null && !gradeSteps.some(step => Math.abs(step - value) < 1e-9) ? <option value={String(value)}>{formatGrade(value, 2)}</option> : null}
      {gradeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    {original !== undefined && original !== value ? <small>Original {formatGrade(original)}</small> : null}
  </label>
}

export function UniCalculator({ onLoaded }: { onLoaded?: (study: string) => void }) {
  const [state, setState] = useState<UniState>()
  const [draft, setDraft] = useState<UniCalc>(emptyUniCalc())
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(true)
  const [proposal, setProposal] = useState<{ data: UniCalc, lines: number }>()
  const [goal, setGoal] = useState(1.7)
  const [target, setTarget] = useState('')
  const revision = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    let active = true
    call<UniState>('').then(value => {
      if (!active) return
      setState(value); setDraft(value.data); revision.current = value.revision; setEditing(value.data.modules.length === 0); onLoaded?.(value.study)
    }, cause => active && setError(cause instanceof Error ? cause.message : 'Der Unirechner konnte nicht geladen werden.'))
    return () => { active = false; clearTimeout(timer.current) }
  }, [])

  function persist(next: UniCalc) {
    setSaved(false); clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try {
        const value = await call<UniState>('', { data: next, revision: revision.current, confirm: true })
        revision.current = value.revision; setState(value); setSaved(true); setError('')
      } catch (cause) { setError(cause instanceof Error ? cause.message : 'Speichern fehlgeschlagen.') }
    }, 700)
  }
  const edit: Edit = next => { const clean = readUniCalc(next); setDraft(clean); persist(clean) }

  const mode = 'scenario' as const
  const now = useMemo(() => summarize(draft, 'actual'), [draft])
  const scenario = useMemo(() => summarize(draft, mode), [draft])
  const span = useMemo(() => range(draft, mode), [draft])
  const rows = useMemo(() => semesters(draft, mode), [draft])
  const actualRows = useMemo(() => semesters(draft, 'actual'), [draft])
  const openModules = draft.modules.filter(module => module.graded && (Object.prototype.hasOwnProperty.call(draft.scenario, module.id) ? draft.scenario[module.id] === null : module.grade === null))
  const changed = Object.keys(draft.scenario).length > 0
  const neededModule = target && openModules.some(module => module.id === target) ? target : openModules[0]?.id ?? ''

  function setModule(id: string, patch: Partial<UniModule>) { edit({ ...draft, modules: draft.modules.map(module => module.id === id ? { ...module, ...patch } : module) }) }
  function setGrade(module: UniModule, value: number | null) {
    if (editing) { const scenarioNext = { ...draft.scenario }; delete scenarioNext[module.id]; edit({ ...draft, scenario: scenarioNext, modules: draft.modules.map(item => item.id === module.id ? { ...item, grade: value } : item) }); return }
    const scenarioNext = { ...draft.scenario }
    if (value === module.grade) delete scenarioNext[module.id]; else scenarioNext[module.id] = value
    edit({ ...draft, scenario: scenarioNext })
  }
  const setAll = (value: number | null, onlyOpen: boolean) => {
    const scenarioNext: Record<string, number | null> = {}
    for (const module of draft.modules) if (module.graded && (!onlyOpen || module.grade === null)) if (value !== module.grade) scenarioNext[module.id] = value
    edit({ ...draft, scenario: scenarioNext })
  }
  async function analyse(file: File) {
    setBusy(true); setError(''); setNotice(''); setProposal(undefined)
    try {
      if (file.size > 5 * 1024 * 1024) throw Error('Wähle eine Datei bis 5 MB.')
      const response = await fetch('/api/uni/analyze?name=' + encodeURIComponent(file.name) + '&program=' + encodeURIComponent(draft.program) + '&university=' + encodeURIComponent(draft.university) + '&degree=' + draft.degree + '&regulation=' + encodeURIComponent(draft.regulation) + '&major=' + encodeURIComponent(draft.major) + '&start=' + encodeURIComponent(draft.startTerm), {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-LifePilot-Confirm': 'uni-model' }, body: file, signal: AbortSignal.timeout(260000) })
      const value = await response.json()
      if (!response.ok) throw Error(value.error)
      setProposal({ data: value.proposed, lines: value.lines })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Die Übersicht konnte nicht ausgelesen werden.') }
    finally { setBusy(false) }
  }
  function adopt(fresh = false) {
    if (!proposal) return
    const data = fresh ? { ...proposal.data, modules: proposal.data.modules.map(module => ({ ...module, grade: null })) } : proposal.data
    edit({ ...data, university: data.university || draft.university, program: data.program || draft.program, degree: data.degree || draft.degree, regulation: data.regulation || draft.regulation, major: data.major || draft.major, startTerm: draft.startTerm, targetEcts: draft.targetEcts || data.targetEcts })
    setProposal(undefined); setEditing(true); setNotice(fresh ? 'Studienbeginn: Alle Noten sind offen. Trage sie unter „Module bearbeiten“ ein, sobald du sie hast.' : 'Prüfe Gewichtung und Semester der erkannten Module, bevor du rechnest.')
  }
  const profileStudy = state?.study?.trim()

  if (!state && !error) return <section className="card uni-calc" aria-busy="true"><p>Unirechner wird geladen …</p></section>
  return <section className="uni-calc" aria-label="Unirechner">
    <div className="card uni-head">
      <div className="uni-title"><h2>Unirechner</h2>
        <span className="uni-saved" role="status">{saved ? 'Gespeichert' : 'Speichert …'}</span></div>
      <div className="uni-fields">
        <label>Hochschule<input type="search" value={draft.university} maxLength={120} placeholder="Name oder Ort, z. B. Hochschule Nürtingen-Geislingen" onChange={event => edit({ ...draft, university: event.target.value })} /></label>
        <label>Studiengang<input type="search" value={draft.program} maxLength={120} placeholder={profileStudy || 'z. B. Betriebswirtschaft'} onChange={event => edit({ ...draft, program: event.target.value })} /></label>
        <label>Abschluss<select value={draft.degree} onChange={event => edit({ ...draft, degree: event.target.value as UniCalc['degree'] })}><option value="">Bitte wählen</option><option value="bachelor">Bachelor</option><option value="master">Master</option></select></label>
        <label>Schwerpunkt / Vertiefung<input value={draft.major} maxLength={80} placeholder="optional" onChange={event => edit({ ...draft, major: event.target.value })} /></label>
        <label>Prüfungsordnung (Version)<input value={draft.regulation} maxLength={80} placeholder="optional, steht oft auf der Leistungsübersicht" onChange={event => edit({ ...draft, regulation: event.target.value })} /></label>
        <label>Studienbeginn<input value={draft.startTerm} maxLength={40} placeholder="z. B. WiSe 2023/24" onChange={event => edit({ ...draft, startTerm: event.target.value })} /></label>
      </div>
      {profileStudy && !draft.program ? <p className="uni-hint">Aus deinem Profil: „{profileStudy}“ <button type="button" className="quiet" onClick={() => edit({ ...draft, program: profileStudy })}>Übernehmen</button></p> : null}
      <div className="uni-actions">
        <label className={'file-button' + (state?.model && !busy ? '' : ' disabled')} title={state?.model ? 'Liest Module, Credits und Noten aus deiner Leistungsübersicht' : 'Dafür braucht LifePilot den freigegebenen privaten Chat'}>
          {busy ? 'Wird ausgelesen …' : 'Leistungsübersicht hochladen'}
          <input type="file" accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,application/pdf" disabled={!state?.model || busy} onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) void analyse(file) }} />
        </label>
        <button type="button" onClick={() => { edit(demo()); setEditing(false) }}>Beispiel laden</button>
        <button type="button" className={editing ? 'primary' : ''} aria-pressed={editing} onClick={() => setEditing(!editing)}>{editing ? 'Bearbeiten beenden' : 'Module bearbeiten'}</button>
      </div>
      <p className="uni-privacy">Beim Auslesen gehen nur Modulnamen, Credits, Noten, Semester und Studiengang an das Modell. Name, Matrikelnummer, Geburtsdatum, Arbeitgeber und Adresse bleiben auf deinem Mac. Zum Nachschlagen der öffentlichen Prüfungsordnung sucht das Modell nur mit diesen Angaben (Hochschule, Studiengang, Abschluss, Schwerpunkt, Ordnungsversion). Gerechnet wird lokal.</p>
      {error ? <p role="alert" className="error">{error}</p> : null}
      {notice ? <p role="status">{notice}</p> : null}
    </div>

    {proposal ? <div className="card uni-proposal" role="region" aria-label="Erkannte Module bestätigen">
      <h3>Erkannte Module bestätigen</h3>
      <p>{proposal.data.modules.length} Module aus {proposal.lines} Zeilen erkannt, {proposal.data.groups.length} Studienbereiche. Gewichtung und Rundung stammen aus der öffentlichen Prüfungsordnung, falls LifePilot sie gefunden hat. Prüfe sie danach unter „Regeln“.</p>
      <ul>{proposal.data.modules.slice(0, 8).map(module => <li key={module.id}>{module.name} · {module.ects} ECTS · {module.graded ? formatGrade(module.grade) : 'bestanden'}</li>)}{proposal.data.modules.length > 8 ? <li>… und {proposal.data.modules.length - 8} weitere</li> : null}</ul>
      <div className="uni-actions"><button type="button" className="primary" onClick={() => adopt()}>Übernehmen und prüfen</button><button type="button" onClick={() => adopt(true)}>Als Studienbeginn übernehmen (Noten leeren)</button><button type="button" className="quiet" onClick={() => setProposal(undefined)}>Verwerfen</button></div>
    </div> : null}

    {draft.modules.length ? <>
      <div className="card uni-result" aria-live="polite">
        <div className="uni-big"><span>{changed ? 'Abschlussnote im Szenario' : 'Aktuelle Abschlussnote'}</span><strong>{formatGrade(scenario.official, draft.rounding === 'exact' ? 2 : 1)}</strong>
          <small>Exakt {formatGrade(scenario.exact, 4)}{changed ? ' · tatsächlich ' + formatGrade(now.exact, 4) : ''}</small></div>
        <div className="uni-progress"><div><span>Fortschritt</span><strong>{scenario.ectsEarned} / {draft.targetEcts} ECTS</strong></div>
          <progress max={Math.max(1, draft.targetEcts)} value={Math.min(scenario.ectsEarned, draft.targetEcts)} aria-label="Erreichte ECTS" /></div>
        <div className="uni-best"><span>Bestmöglich bei 1,0 in allen offenen Modulen</span><strong>{formatGrade(span.best.official, draft.rounding === 'exact' ? 2 : 1)}</strong><small>Exakt {formatGrade(span.best.exact, 4)}</small></div>
        <div className="uni-goals" role="list" aria-label="Notenziele">
          {goals.map(value => { const status = goalStatus(draft, value, mode)
            return <span key={value} role="listitem" className={'uni-goal ' + status}>{formatGrade(value)} oder besser · {goalText[status]}</span> })}
        </div>
        <div className="uni-actions">
          <button type="button" onClick={() => edit({ ...draft, scenario: {} })} disabled={!changed}>Echte Noten laden</button>
          <button type="button" onClick={() => setAll(1.0, false)}>Überall 1,0</button>
          <button type="button" onClick={() => setAll(1.3, false)}>Überall 1,3</button>
          <button type="button" onClick={() => setAll(1.0, true)}>Offene auf 1,0</button>
          <button type="button" onClick={() => setAll(null, false)}>Alle offen</button>
        </div>
      </div>

      {draft.groups.map(group => {
        const modules = draft.modules.filter(module => module.group === group.id)
        if (!modules.length && !editing) return null
        const share = summarize({ ...draft, modules: draft.modules.filter(module => module.group === group.id) }, mode)
        const totalWeight = draft.modules.reduce((sum, module) => sum + module.ects * (draft.groups.find(item => item.id === module.group)?.factor ?? 1), 0)
        const weight = totalWeight > 0 ? modules.reduce((sum, module) => sum + module.ects * group.factor, 0) / totalWeight * 100 : 0
        const hasOpen = modules.some(module => module.graded && module.grade === null)
        return <details className="card uni-group" key={group.id + (hasOpen || editing ? 'o' : 'c')} open={hasOpen || editing || modules.length === 0}>
          <summary className="uni-group-head"><h3>{group.name}</h3>
            <span>{modules.reduce((sum, module) => sum + module.ects, 0)} ECTS · {group.factor === 0 ? 'ohne Gewichtung' : weight.toFixed(1).replace('.', ',') + ' % der Abschlussnote'}{share.exact !== null ? ' · Schnitt ' + formatGrade(share.exact, 2) : ''}{hasOpen ? ' · offen' : ''}</span></summary>
          <ul className={editing ? 'uni-modules editing' : 'uni-modules'}>
            {modules.map(module => { const value = Object.prototype.hasOwnProperty.call(draft.scenario, module.id) ? draft.scenario[module.id] : module.grade
              return <li key={module.id} className={module.grade === null && module.graded ? 'open' : ''}>
                {editing ? <input className="uni-name" aria-label="Modulname" value={module.name} maxLength={80} onChange={event => setModule(module.id, { name: event.target.value })} />
                  : <span className="uni-name">{module.name}</span>}
                {editing ? <input className="uni-num" aria-label={module.name + ' ECTS'} type="number" min={0} max={60} step={0.5} value={module.ects} onChange={event => setModule(module.id, { ects: Number(event.target.value) })} />
                  : <span className="uni-ects">{module.ects} ECTS</span>}
                {editing ? <select aria-label={module.name + ' Semester'} value={module.semester} onChange={event => setModule(module.id, { semester: Number(event.target.value) })}>{Array.from({ length: 14 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}. Sem.</option>)}</select> : <span className="uni-sem">{module.semester}. Sem.</span>}
                {editing ? <select aria-label={module.name + ' Studienbereich'} value={module.group} onChange={event => setModule(module.id, { group: event.target.value })}>{draft.groups.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select> : null}
                {module.graded ? <GradeSelect value={editing ? module.grade : value} label={module.name + ' Note'} original={editing ? undefined : module.grade} onChange={next => setGrade(module, next)} />
                  : <span className="uni-pass">bestanden</span>}
                {editing ? <label className="uni-check"><input type="checkbox" checked={!module.graded} onChange={event => setModule(module.id, { graded: !event.target.checked, grade: null })} />unbenotet</label> : null}
                {editing ? <button type="button" className="quiet" aria-label={module.name + ' entfernen'} onClick={() => edit({ ...draft, modules: draft.modules.filter(item => item.id !== module.id) })}>Entfernen</button> : null}
              </li> })}
          </ul>
          {editing ? <button type="button" onClick={() => edit({ ...draft, modules: [...draft.modules, { id: newId(), name: 'Neues Modul', ects: 6, group: group.id, semester: 1, grade: null, graded: true }] })}>+ Modul</button> : null}
        </details>
      })}

      <section className="card uni-semesters" aria-label="Semesterschnitte">
        <h3>Semester für Semester</h3>
        <ul>{rows.map(row => { const before = actualRows.find(item => item.semester === row.semester)
          return <li key={row.semester}>
            <span>{row.semester}. Semester{row.name ? ' · ' + row.name : ''}</span><span>{row.ects} ECTS{row.open ? ' · ' + row.open + ' offen' : ''}</span>
            <span className="uni-bar" aria-hidden="true"><i style={{ width: row.average === null ? 0 : Math.max(4, (5 - row.average) / 4 * 100) + '%' }} /></span>
            <strong>{row.average === null ? (row.open === 0 && row.ects > 0 ? 'unbenotet' : 'offen') : formatGrade(row.average, 2)}{before && row.average !== null && before.average !== null && Math.abs(before.average - row.average) > 1e-9 ? <small> (vorher {formatGrade(before.average, 2)})</small> : null}</strong>
          </li> })}</ul>
        {editing ? <div className="uni-sem-names">{rows.map(row => <label key={row.semester}>{row.semester}. Semester<input value={draft.semesterNames[String(row.semester)] ?? ''} maxLength={40} placeholder="Name, z. B. Ausland"
          onChange={event => edit({ ...draft, semesterNames: { ...draft.semesterNames, [String(row.semester)]: event.target.value } })} /></label>)}</div> : null}
      </section>

      {openModules.length ? <section className="card uni-needed" aria-label="Benötigte Note">
        <h3>Welche Note brauche ich?</h3>
        <div className="uni-fields">
          <label>Ziel (Abschlussnote)<select value={goal} onChange={event => setGoal(Number(event.target.value))}>{[1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.3, 2.5, 3.0].map(value => <option key={value} value={value}>{formatGrade(value)} oder besser</option>)}</select></label>
          <label>Für Modul<select value={neededModule} onChange={event => setTarget(event.target.value)}>{openModules.map(module => <option key={module.id} value={module.id}>{module.name} · {module.ects} ECTS</option>)}</select></label>
        </div>
        <table><thead><tr><th>Übrige offene Module</th><th>Benötigt im gewählten Modul</th></tr></thead>
          <tbody>{[1.0, 1.3, 1.7, 2.0, 2.3, 2.7].map(assume => { const need = neededGrade(draft, goal, neededModule, assume, mode)
            return <tr key={assume}><td>Alle mit {formatGrade(assume)}</td><td>{need.possible ? 'höchstens ' + formatGrade(need.grade) : 'nicht möglich'}</td></tr> })}</tbody></table>
      </section> : null}

      <details className="card uni-rules" open={editing}>
        <summary>Regeln und Gewichtung</summary>
        {draft.notes.length ? <div className="uni-notes"><strong>Aus der Prüfungsordnung gefunden</strong><ul>{draft.notes.map((note, index) => <li key={index}>{note}</li>)}</ul><p className="uni-hint">Vom Modell aus öffentlichen Seiten gelesen. Prüfe sie vor wichtigen Entscheidungen in der Ordnung deiner Hochschule.</p></div> : null}
        <p>Jede Note zählt mit Credits mal Faktor. Faktor 0 nimmt einen Bereich aus der Abschlussnote heraus (zum Beispiel ein unbenotetes Praxissemester).</p>
        <ul className="uni-groups">{draft.groups.map(group => <li key={group.id}>
          <input aria-label="Bereich" value={group.name} maxLength={60} onChange={event => edit({ ...draft, groups: draft.groups.map(item => item.id === group.id ? { ...item, name: event.target.value } : item) })} />
          <label>Faktor<input type="number" min={0} max={10} step={0.1} value={group.factor} onChange={event => edit({ ...draft, groups: draft.groups.map(item => item.id === group.id ? { ...item, factor: Number(event.target.value) } : item) })} /></label>
          {draft.groups.length > 1 ? <button type="button" className="quiet" onClick={() => edit({ ...draft, groups: draft.groups.filter(item => item.id !== group.id) })}>Entfernen</button> : null}
        </li>)}</ul>
        <div className="uni-actions"><button type="button" onClick={() => edit({ ...draft, groups: [...draft.groups, { id: 'g' + Math.random().toString(36).slice(2, 6), name: 'Neuer Bereich', factor: 1 }] })}>+ Bereich</button></div>
        <div className="uni-fields">
          <label>Rundungsregel<select value={draft.rounding} onChange={event => edit({ ...draft, rounding: event.target.value as Rounding })}>{(Object.keys(roundingNames) as Rounding[]).map(key => <option key={key} value={key}>{roundingNames[key]}</option>)}</select></label>
          <label>ECTS für den Abschluss<input type="number" min={0} max={400} value={draft.targetEcts} onChange={event => edit({ ...draft, targetEcts: Number(event.target.value) })} /></label>
        </div>
      </details>
    </> : null}

  </section>
}
