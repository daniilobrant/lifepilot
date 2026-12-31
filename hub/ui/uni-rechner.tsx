import {reach} from './reach.ts'
import {ask,FilePick,removal} from './dialog.tsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { gradeTrend, parseGrade, emptyUniCalc, formatGrade, goalStatus, neededAverage, neededGrade, range, readUniCalc, replaceSemester, restoreSemester, roundingNames, semesters, stepsFor, summarize, termLabel,
  type Rounding, type Scale, type UniCalc, type UniModule } from '../runtime/uni-calc.ts'

type UniState = { data: UniCalc, revision: number, updated: string | null, model: boolean, study: string }

async function call<T>(path: string, payload?: object, timeout = 15000): Promise<T> {
  const response = await reach('/api/uni' + path, { method: payload ? 'POST' : 'GET', headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined, signal: AbortSignal.timeout(timeout) })
  const value = await response.json()
  if (!response.ok) throw Error(value.error)
  return value
}
const goalsFor = (scale: Scale) => scale === 'at' ? [1.0, 1.5, 2.0, 2.5, 3.0] : [1.0, 1.3, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.3, 2.5, 3.0]
const grades = (rounding: Rounding) => (value: number | null) => formatGrade(value, rounding === 'exact' ? 2 : 1)
const isFree = (module: UniModule) => module.elective && /^freimodul/iu.test(module.name)

// Erfundenes Beispiel (kein echter Studiengang).
const demo = (): UniCalc => {
  const m = (id: string, name: string, ects: number, group: string, semester: number, grade: number | null, extra: Partial<UniModule> = {}) =>
    ({ id, name, ects, group, semester, grade, graded: true, elective: false, planned: null, replaced: false, average: false, passed: false, ...extra })
  return readUniCalc({
    university: 'Musterhochschule', program: 'Betriebswirtschaft (Beispiel)', degree: 'bachelor', regulation: '', major: 'Handel', startTerm: 'WiSe 2024/25',
    notes: ['Beispiel: Grundlagen zählen mit halbem Gewicht, Vertiefung und Abschlussarbeit voll, das Praxissemester zählt nicht.'], goal: 1.7, targetEcts: 210, rounding: 'truncate', scale: 'de',
    groups: [{ id: 'g', name: 'Grundlagenstudium', factor: 0.5 }, { id: 'v', name: 'Vertiefungsstudium', factor: 1 }, { id: 'p', name: 'Praxissemester', factor: 0 }, { id: 'b', name: 'Abschlussarbeit', factor: 1 }],
    semesterNames: {}, scenario: {},
    modules: [
      m('a1', 'Einführung BWL', 6, 'g', 1, 1.7), m('a2', 'Rechnungswesen', 6, 'g', 1, 2.3), m('a3', 'Mathematik', 6, 'g', 1, 2.0), m('a4', 'Volkswirtschaft', 6, 'g', 1, 1.3), m('a5', 'Recht', 6, 'g', 1, 2.7),
      m('b1', 'Marketing', 6, 'g', 2, 1.7), m('b2', 'Statistik', 6, 'g', 2, null), m('b3', 'Kostenrechnung', 6, 'g', 2, null), m('b4', 'Wirtschaftsinformatik', 6, 'g', 2, null), m('b5', 'Methoden', 6, 'g', 2, null),
      m('c1', 'Finanzierung', 6, 'g', 3, null), m('c2', 'Personal', 6, 'g', 3, null), m('c3', 'Logistik', 6, 'g', 3, null), m('c4', 'Steuern', 6, 'g', 3, null), m('c5', 'Strategie', 6, 'g', 3, null),
      m('d1', 'Controlling', 6, 'g', 4, null), m('d2', 'Projektarbeit', 6, 'g', 4, null), m('d3', 'Wirtschaftsrecht', 6, 'g', 4, null), m('d4', 'Organisation', 6, 'g', 4, null), m('d5', 'Empirische Forschung', 6, 'g', 4, null),
      m('p1', 'Praxissemester', 30, 'p', 5, null, { graded: false, passed: false }),
      m('e1', 'Freimodul', 6, 'v', 6, null, { elective: true }), m('e2', 'Freimodul', 6, 'v', 6, null, { elective: true }), m('e3', 'Freimodul', 6, 'v', 6, null, { elective: true }),
      m('e4', 'Wissenschaftliches Arbeiten', 6, 'v', 6, null), m('e5', 'Freimodul', 6, 'v', 6, null, { elective: true }),
      m('f1', 'Freimodul', 6, 'v', 7, null, { elective: true }), m('f2', 'Freimodul', 6, 'v', 7, null, { elective: true }), m('f3', 'Freimodul', 6, 'v', 7, null, { elective: true }),
      m('ba', 'Bachelorarbeit', 12, 'b', 7, null),
    ],
  })
}

function GradeInput({ value, onChange, label, scale, average }: { value: number | null, onChange: (value: number | null) => void, label: string, scale: Scale, average: boolean }) {
  const shown = value === null ? '' : formatGrade(value, scale === 'at' && !average && Number.isInteger(value) ? 0 : 1)
  const [text, setText] = useState(shown)
  const [wrong, setWrong] = useState(false)
  useEffect(() => { setText(shown); setWrong(false) }, [shown])
  const commit = () => {
    const parsed = parseGrade(text, scale, average)
    if (parsed === undefined) { setWrong(true); return }
    setWrong(false)
    if (parsed !== value) onChange(parsed)
    setText(parsed === null ? '' : formatGrade(parsed, scale === 'at' && !average ? 0 : 1))
  }
  return <span className="uni-grade-wrap">
    <input className={'uni-grade' + (text ? '' : ' empty') + (wrong ? ' wrong' : '')} aria-label={label} aria-invalid={wrong} inputMode="decimal" maxLength={4}
      placeholder={average ? 'Schnitt' : 'Note'} value={text} onChange={event => { setText(event.target.value); if (wrong) setWrong(parseGrade(event.target.value, scale, average) === undefined) }}
      onBlur={commit} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape') { setText(shown); setWrong(false) } }} />
    {wrong ? <small role="alert">{scale === 'at' && !average ? 'Note von 1 bis 5' : 'z. B. 1,7 (1 bis 5, eine Stelle)'}</small> : null}
  </span>
}

/** Hinweis mit Quellen: nur https-Links im Format [Text](https://…) werden verlinkt. */
function NoteText({ text }: { text: string }) {
  const parts: (string | { label: string, href: string })[] = []
  let rest = text
  for (let match = /\[([^\]]{1,60})\]\((https:\/\/[^\s)]{1,300})\)/u.exec(rest); match; match = /\[([^\]]{1,60})\]\((https:\/\/[^\s)]{1,300})\)/u.exec(rest)) {
    parts.push(rest.slice(0, match.index), { label: match[1], href: match[2] }); rest = rest.slice(match.index + match[0].length)
  }
  parts.push(rest)
  return <>{parts.map((part, index) => typeof part === 'string' ? part : <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">{part.label}</a>)}</>
}

function ModuleMenu({ module, last, move, rename, remove }: { module: UniModule, last: number, move: (semester: number) => void, rename: (name: string) => void, remove: () => void }) {
  const [name, setName] = useState(isFree(module) ? '' : module.name)
  const ref = useRef<HTMLDetailsElement>(null)
  const close = () => { if (ref.current) ref.current.open = false }
  return <details className="uni-more" ref={ref}>
    <summary aria-label={'Aktionen für ' + module.name}>···</summary>
    <div className="uni-menu" role="group" aria-label={'Aktionen für ' + module.name}>
      <label>In Semester verschieben
        <select value={module.semester} onChange={event => { move(Number(event.target.value)); close() }}>
          {Array.from({ length: Math.min(14, last + 1) }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}. Semester</option>)}
        </select></label>
      {module.elective || module.average ? <form onSubmit={event => { event.preventDefault(); if (name.trim()) { rename(name.trim()); close() } }}>
        <label>{module.average ? 'Bezeichnung' : 'Gewählter Kurs'}<input value={name} maxLength={80} placeholder="Name des Kurses" onChange={event => setName(event.target.value)} /></label>
        <button type="submit" disabled={!name.trim()}>Übernehmen</button>
      </form> : null}
      <button type="button" className="quiet danger" onClick={() => { void ask(removal(module.name)).then(yes => { if (yes) remove() }) }}>Kurs entfernen</button>
    </div>
  </details>
}

/** Ein Satz zum Verlauf des Gesamtschnitts. */
function trendText(trend: { total: number, semester: number }[]) {
  const first = trend[0], last = trend[trend.length - 1], change = Math.round((first.total - last.total) * 100) / 100
  return Math.abs(change) < 0.05 ? 'Dein Gesamtschnitt ist seit dem ' + first.semester + '. Semester stabil.'
    : 'Gesamtschnitt seit dem ' + first.semester + '. Semester um ' + formatGrade(Math.abs(change), 2) + (change > 0 ? ' besser.' : ' schlechter.')
}

export function UniCalculator({ onLoaded }: { onLoaded?: (study: string) => void }) {
  const [state, setState] = useState<UniState>()
  const [draft, setDraft] = useState<UniCalc>(emptyUniCalc())
  const [setup, setSetup] = useState(false)
  const [planning, setPlanning] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(true)
  const [proposal, setProposal] = useState<{ data: UniCalc, lines: number, reported: { grade: number, ects: number | null } | null }>()
  const [target, setTarget] = useState('')
  const revision = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    let active = true
    call<UniState>('').then(value => {
      if (!active) return
      setState(value); setDraft(value.data); revision.current = value.revision; setSetup(!(value.data.university && value.data.program))
      setPlanning(Object.keys(value.data.scenario).length > 0); onLoaded?.(value.study)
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
    }, 600)
  }
  const edit = (next: UniCalc) => { const clean = readUniCalc(next); setDraft(clean); persist(clean) }
  const show = grades(draft.rounding)

  const mode = planning ? 'scenario' as const : 'actual' as const
  const now = useMemo(() => summarize(draft, 'actual'), [draft])
  const current = useMemo(() => summarize(draft, mode), [draft, mode])
  const span = useMemo(() => range(draft, mode), [draft, mode])
  const rows = useMemo(() => semesters(draft, mode), [draft, mode])
  const trend = useMemo(() => gradeTrend(draft, mode), [draft, mode])
  const valueOf = (module: UniModule) => planning && Object.prototype.hasOwnProperty.call(draft.scenario, module.id) ? draft.scenario[module.id] : module.grade
  const openModules = draft.modules.filter(module => module.graded && valueOf(module) === null)
  const lastSemester = Math.max(1, ...draft.modules.map(module => module.semester))
  const configured = Boolean(draft.university && draft.program)
  const profileStudy = state?.study?.trim()

  function setModule(id: string, patch: Partial<UniModule>) { edit({ ...draft, modules: draft.modules.map(module => module.id === id ? { ...module, ...patch } : module) }) }
  function setGrade(module: UniModule, value: number | null) {
    if (!planning) { setModule(module.id, { grade: value }); return }
    const scenario = { ...draft.scenario }
    if (value === module.grade) delete scenario[module.id]; else scenario[module.id] = value
    edit({ ...draft, scenario })
  }
  function move(module: UniModule, semester: number) {
    if (semester === module.semester) return
    const planned = module.planned ?? module.semester
    setModule(module.id, { semester, planned: planned === semester ? null : planned })
    setNotice('„' + module.name + '“ zählt jetzt im ' + semester + '. Semester.')
  }
  function togglePlanning() {
    if (planning) { edit({ ...draft, scenario: {} }); setPlanning(false) } else setPlanning(true)
  }
  async function analyse(file: File | null) {
    setBusy(true); setError(''); setNotice(''); setProposal(undefined)
    try {
      if (file && file.size > 5 * 1024 * 1024) throw Error('Wähle eine Datei bis 5 MB.')
      const query = new URLSearchParams({ name: file?.name ?? '', plan: file ? '0' : '1', program: draft.program, university: draft.university, degree: draft.degree, regulation: draft.regulation, major: draft.major, start: draft.startTerm })
      const response = await reach('/api/uni/analyze?' + query.toString(), {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-LifePilot-Confirm': 'uni-model' }, body: file ?? undefined, signal: AbortSignal.timeout(260000) })
      const value = await response.json()
      if (!response.ok) throw Error(value.error)
      setProposal({ data: readUniCalc(value.proposed), lines: value.lines, reported: value.reported ?? null })
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Die Übersicht konnte nicht ausgelesen werden.') }
    finally { setBusy(false) }
  }
  function adopt(fresh = false) {
    if (!proposal) return
    const data = fresh ? { ...proposal.data, modules: proposal.data.modules.map(module => ({ ...module, grade: null })) } : proposal.data
    edit({ ...data, university: data.university || draft.university, program: data.program || draft.program, degree: data.degree || draft.degree,
      regulation: data.regulation || draft.regulation, major: data.major || draft.major, startTerm: draft.startTerm, goal: draft.goal, targetEcts: draft.targetEcts || data.targetEcts })
    setProposal(undefined); setSetup(false); setPlanning(false)
    setNotice(fresh ? 'Alle Noten sind leer. Trag sie ein, sobald du einen Kurs geschrieben hast.' : 'Übernommen. Prüf unter „Details und Regeln“, ob die Gewichtung stimmt.')
  }

  const upload = <FilePick label={busy ? 'Wird ausgelesen …' : 'Leistungsübersicht hochladen'} accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,application/pdf" disabled={!state?.model || busy} onPick={files => void analyse(files[0])}/>
  const planButton = <button type="button" disabled={!state?.model || busy || !draft.university || !draft.program} title="Baut den Studienplan aus der öffentlichen Prüfungsordnung, ohne Noten" onClick={() => void analyse(null)}>{busy ? 'Wird geladen …' : 'Studienplan laden'}</button>

  if (!state && !error) return <section className="card uni-calc" aria-busy="true"><p>Unirechner wird geladen …</p></section>
  const goal = draft.goal
  const goalState = goal === null ? null : goalStatus(draft, goal, mode)
  const need = goal === null ? null : neededAverage(draft, goal, mode)
  const neededModule = target && openModules.some(module => module.id === target) ? target : openModules[0]?.id ?? ''
  const factorTotal = draft.modules.reduce((sum, module) => sum + module.ects * (draft.groups.find(group => group.id === module.group)?.factor ?? 1), 0)

  return <section className="uni-calc" aria-label="Unirechner">
    {setup ? <div className="card uni-setup">
      <div className="uni-title"><h2>Dein Studium</h2>{configured ? <button type="button" className="primary" onClick={() => setSetup(false)}>Fertig</button> : null}</div>
      <p className="muted">Damit findet LifePilot deine Prüfungsordnung.</p>
      <div className="uni-fields">
        <label>Hochschule<input type="search" value={draft.university} maxLength={120} placeholder="Name oder Ort" onChange={event => edit({ ...draft, university: event.target.value })} /></label>
        <label>Studiengang<input type="search" value={draft.program} maxLength={120} placeholder={profileStudy || 'z. B. Betriebswirtschaft'} onChange={event => edit({ ...draft, program: event.target.value })} /></label>
        <label>Abschluss<select value={draft.degree} onChange={event => edit({ ...draft, degree: event.target.value as UniCalc['degree'] })}><option value="">Bitte wählen</option><option value="bachelor">Bachelor</option><option value="master">Master</option></select></label>
        <label>Schwerpunkt<input value={draft.major} maxLength={80} placeholder="optional" onChange={event => edit({ ...draft, major: event.target.value })} /></label>
        <label>Prüfungsordnung<input value={draft.regulation} maxLength={80} placeholder="Version, optional" onChange={event => edit({ ...draft, regulation: event.target.value })} /></label>
        <label>Studienbeginn<input value={draft.startTerm} maxLength={40} placeholder="z. B. WiSe 2023/24" onChange={event => edit({ ...draft, startTerm: event.target.value })} /></label>
      </div>
      {profileStudy && !draft.program ? <p className="uni-hint">Aus deinem Profil: „{profileStudy}“ <button type="button" className="quiet" onClick={() => edit({ ...draft, program: profileStudy })}>Übernehmen</button></p> : null}
      <div className="uni-actions">{upload}{planButton}{!draft.modules.length ? <button type="button" className="quiet" onClick={() => { edit(demo()); setSetup(false) }}>Beispiel ansehen</button> : null}</div>
      <p className="uni-privacy">An das Modell gehen nur Kursnamen, Credits, Noten und Studiengang. Name, Matrikelnummer und Arbeitgeber bleiben auf deinem Mac. Gerechnet wird lokal.</p>
    </div> : <div className="card uni-head">
      <div className="uni-head-text"><h2>{draft.program || 'Dein Studium'}</h2>
        <p>{[draft.university, draft.degree === 'master' ? 'Master' : draft.degree === 'bachelor' ? 'Bachelor' : '', draft.major].filter(Boolean).join(' · ')}</p></div>
      <div className="uni-head-actions">{upload}<button type="button" onClick={() => setSetup(true)}>Ändern</button></div>
    </div>}
    {error ? <p role="alert" className="error uni-message">{error}</p> : null}
    {notice ? <p role="status" className="uni-message">{notice} <button type="button" className="quiet" aria-label="Hinweis schließen" onClick={() => setNotice('')}>×</button></p> : null}

    {proposal ? <div className="card uni-proposal" role="region" aria-label="Erkannte Kurse übernehmen">
      <h3>{proposal.data.modules.filter(module => !module.replaced).length} Kurse erkannt</h3>
      <p>{new Set(proposal.data.modules.map(module => module.semester)).size} Semester · {proposal.data.targetEcts} ECTS · {proposal.data.modules.filter(module => module.grade !== null).length} mit Note · {proposal.data.modules.filter(isFree).length} Freimodule{proposal.data.modules.some(module => module.replaced) ? ' · ' + new Set(proposal.data.modules.filter(module => module.replaced).map(module => module.semester)).size + ' Semester ersetzt' : ''}
        {proposal.data.notes.length ? ' · ' + proposal.data.notes.length + ' Regeln aus der Prüfungsordnung' : ''}</p>
      {proposal.reported ? (() => { const mine = summarize(proposal.data, 'actual').official, same = mine !== null && Math.abs(mine - proposal.reported.grade) < 0.05
        return <p className={'uni-check ' + (same ? 'ok' : 'warn')}>{same ? '✓ Passt: Deine Übersicht nennt ' + formatGrade(proposal.reported.grade) + ', LifePilot rechnet ' + formatGrade(mine) + '.'
          : 'Achtung: Deine Übersicht nennt ' + formatGrade(proposal.reported.grade) + ', LifePilot rechnet ' + formatGrade(mine) + '. Prüf nach dem Übernehmen die Gewichtung unter „Details und Regeln“.'}</p> })() : null}
      <div className="uni-actions"><button type="button" className="primary" onClick={() => adopt()}>Übernehmen</button>
        {proposal.data.modules.some(module => module.grade !== null) ? <button type="button" onClick={() => adopt(true)}>Ohne Noten übernehmen</button> : null}
        <button type="button" className="quiet" onClick={() => setProposal(undefined)}>Verwerfen</button></div>
    </div> : null}

    {draft.modules.length ? <>
      <div className={'card uni-summary' + (planning ? ' planning' : '')} aria-live="polite">
        <div className="uni-now"><span>{planning ? 'Geplanter Schnitt' : 'Aktueller Schnitt'}</span>
          <strong>{show(current.official)}</strong>
          <small>{planning ? 'tatsächlich ' + show(now.official) : current.exact === null ? 'noch keine Note' : 'genau ' + formatGrade(current.exact, 2)}</small></div>
        <div className="uni-progress"><span>{current.ectsEarned} von {draft.targetEcts} ECTS</span>
          <progress max={Math.max(1, draft.targetEcts)} value={Math.min(current.ectsEarned, draft.targetEcts)} aria-label="Erreichte ECTS" />
          <small>Bestmöglich {show(span.best.official)}</small>
          <button type="button" className={'uni-plan' + (planning ? ' primary' : '')} aria-pressed={planning} onClick={togglePlanning}>{planning ? 'Planung beenden' : 'Noten durchspielen'}</button>
        </div>
        <div className="uni-target">
          <label>Ziel<select value={goal === null ? '' : String(goal)} onChange={event => edit({ ...draft, goal: event.target.value === '' ? null : Number(event.target.value) })}>
            <option value="">Kein Ziel</option>{goalsFor(draft.scale).map(value => <option key={value} value={value}>{formatGrade(value)} oder besser</option>)}</select></label>
          {goalState ? <p className={'uni-goal-line ' + goalState}>{goalState === 'reached' ? 'Erreicht.' : goalState === 'impossible' ? 'Nicht mehr erreichbar.'
            : need === null ? 'Erreichbar.' : 'Erreichbar mit Ø ' + formatGrade(need, 1) + ' in den offenen Kursen.'}</p> : null}
        </div>
      </div>
      {planning ? <p className="uni-plan-hint">Planung: Noten, die du jetzt wählst, sind nur gedacht und ändern deine echten Noten nicht.</p> : null}

      {trend.length > 1 ? <section className="card uni-trend" aria-label="Notenverlauf">
        <div className="editor-title"><h2>Notenverlauf</h2><small>{trendText(trend)}</small></div>
        <ol>{trend.map(point => <li key={point.semester}><strong>{formatGrade(point.average, 2)}</strong>
          <span className="uni-trend-bar" aria-hidden><i style={{ height: Math.max(6, (4.2 - point.average) / 3.2 * 100) + '%' }} /></span>
          <span>{point.semester}. Semester</span><small>gesamt {formatGrade(point.total, 2)}</small></li>)}</ol>
      </section> : null}

      <div className="uni-semesters">
        {rows.map(row => {
          const all = draft.modules.filter(module => module.semester === row.semester)
          const mods = all.filter(module => !module.replaced), replaced = all.filter(module => module.replaced)
          const substitute = mods.find(module => module.average)
          const term = draft.semesterNames[String(row.semester)] || termLabel(draft.startTerm, row.semester)
          const openCount = mods.filter(module => module.graded ? valueOf(module) === null : !module.passed).length
          return <details className="card uni-sem" key={row.semester}>
            <summary>
              <span className="uni-sem-title">{row.semester}. Semester{term ? <small>{term}</small> : null}</span>
              <span className="uni-sem-meta">{mods.reduce((sum, module) => sum + module.ects, 0)} ECTS{openCount ? ' · ' + openCount + ' offen' : ''}</span>
              <strong className="uni-sem-grade">{row.average === null ? (openCount ? '–' : 'bestanden') : 'Ø ' + formatGrade(row.average, 2)}</strong>
            </summary>
            <ul className="uni-modules">{mods.map(module => <li key={module.id} className={valueOf(module) === null && module.graded ? 'open' : ''}>
              <div className="uni-mod-name"><span>{isFree(module) ? 'Freimodul' : module.name}</span>
                {isFree(module) ? <em className="uni-tag">Wahl offen</em> : module.elective ? <em className="uni-tag">Wahlmodul</em> : null}
                {module.planned ? <small>verschoben aus dem {module.planned}. Semester</small> : null}</div>
              <span className="uni-ects">{module.ects} ECTS</span>
              {module.graded ? <GradeInput value={valueOf(module)} label={module.name + ' Note'} scale={draft.scale} average={module.average} onChange={value => setGrade(module, value)} />
                : <label className="uni-pass"><input type="checkbox" checked={module.passed} onChange={event => setModule(module.id, { passed: event.target.checked })} />bestanden</label>}
              <ModuleMenu module={module} last={lastSemester} move={semester => move(module, semester)} rename={name => setModule(module.id, { name })}
                remove={() => edit({ ...draft, modules: draft.modules.filter(item => item.id !== module.id) })} />
            </li>)}</ul>
            <div className="uni-sem-foot">
              {replaced.length ? <><p>Ersetzt{substitute ? ' durch „' + substitute.name + '“' : ''}: {replaced.map(module => module.name).join(', ')}</p>
                <button type="button" className="quiet" onClick={() => { edit(restoreSemester(draft, row.semester)); setNotice('Die regulären Kurse des ' + row.semester + '. Semesters zählen wieder.') }}>Ersetzung aufheben</button></>
                : <button type="button" className="quiet" onClick={() => { edit(replaceSemester(draft, row.semester, 'Auslandssemester')); setNotice('Trag den Schnitt deines Auslandssemesters ein. Umbenennen kannst du es über ···.') }}>Durch Auslandssemester ersetzen</button>}
            </div>
          </details>
        })}
      </div>

      <details className="card uni-details">
        <summary>Details und Regeln</summary>
        {draft.notes.length ? <div className="uni-notes"><strong>Aus der Prüfungsordnung</strong><ul>{draft.notes.map((note, index) => <li key={index}><NoteText text={note} /></li>)}</ul></div> : null}
        <div className="uni-groups-head"><h4>Gewichtung</h4><span>Faktor je Credit</span></div>
        <ul className="uni-groups">{draft.groups.map(group => {
          const share = factorTotal > 0 ? draft.modules.filter(module => module.group === group.id).reduce((sum, module) => sum + module.ects * group.factor, 0) / factorTotal * 100 : 0
          return <li key={group.id}><span>{group.name}</span><small>{group.factor === 0 ? 'zählt nicht' : formatGrade(share, 0) + ' % der Note'}</small>
            <input type="number" aria-label={'Faktor je Credit für ' + group.name} min={0} max={10} step={0.1} value={group.factor} onChange={event => edit({ ...draft, groups: draft.groups.map(item => item.id === group.id ? { ...item, factor: Number(event.target.value) } : item) })} /></li>
        })}</ul>
        <div className="uni-fields">
          <label>Rundung<select value={draft.rounding} onChange={event => edit({ ...draft, rounding: event.target.value as Rounding })}>{(Object.keys(roundingNames) as Rounding[]).map(key => <option key={key} value={key}>{roundingNames[key]}</option>)}</select></label>
          <label>Credits für den Abschluss<input type="number" min={0} max={400} value={draft.targetEcts} onChange={event => edit({ ...draft, targetEcts: Number(event.target.value) })} /></label>
        </div>
        {openModules.length && goal !== null ? <>
          <h4>Note für einen bestimmten Kurs</h4>
          <label className="uni-inline">Kurs<select value={neededModule} onChange={event => setTarget(event.target.value)}>{openModules.map(module => <option key={module.id} value={module.id}>{isFree(module) ? 'Freimodul' : module.name} · {module.ects} ECTS</option>)}</select></label>
          <table className="uni-needed"><thead><tr><th>Übrige offene Kurse</th><th>Für {formatGrade(goal)} brauchst du hier</th></tr></thead>
            <tbody>{[1.0, 1.3, 1.7, 2.0, 2.3].map(assume => { const result = neededGrade(draft, goal, neededModule, assume, mode)
              return <tr key={assume}><td>alle {formatGrade(assume)}</td><td>{result.possible ? 'höchstens ' + formatGrade(result.grade) : 'nicht möglich'}</td></tr> })}</tbody></table>
        </> : null}
        <div className="uni-actions">
          <button type="button" className="quiet" onClick={() => { void ask({title:'Alle Kurse und Noten löschen?',text:'Das lässt sich nicht rückgängig machen.',action:'Löschen',danger:true}).then(yes => { if (yes) { edit({ ...emptyUniCalc(), university: draft.university, program: draft.program, degree: draft.degree, major: draft.major, regulation: draft.regulation, startTerm: draft.startTerm }); setPlanning(false) } }) }}>Alles zurücksetzen</button>
        </div>
      </details>
      <span className="uni-saved" role="status">{saved ? 'Gespeichert' : 'Speichert …'}</span>
    </> : configured && !proposal && !setup ? <div className="card uni-empty"><p>Lade deine Leistungsübersicht hoch, dann stehen Kurse und Noten gleich drin. Am Studienanfang reicht „Studienplan laden“: LifePilot holt die Kurse aus der Prüfungsordnung deiner Hochschule.</p>
      <div className="uni-actions">{upload}{planButton}<button type="button" className="quiet" onClick={() => edit(demo())}>Beispiel ansehen</button></div></div> : null}
  </section>
}
