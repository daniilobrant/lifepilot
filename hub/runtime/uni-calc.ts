// Unirechner: reine, lokale Rechenlogik. Das Modell liest höchstens die Regeln aus einem Dokument aus, gerechnet wird hier.
export const gradeSteps = [1.0, 1.3, 1.7, 2.0, 2.3, 2.7, 3.0, 3.3, 3.7, 4.0] as const
/** Notenskala: de = 1,0 bis 4,0 in Drittelschritten, at = 1 bis 4 in ganzen Noten (Österreich). */
export type Scale = 'de' | 'at'
export const stepsFor = (scale: Scale): readonly number[] => scale === 'at' ? [1, 2, 3, 4] : gradeSteps
export type Rounding = 'truncate' | 'round' | 'exact'
export const roundingNames: Record<Rounding, string> = { truncate: 'Nach erster Stelle abschneiden', round: 'Auf eine Stelle runden', exact: 'Ohne Rundung' }
export type Degree = '' | 'bachelor' | 'master'
export const degreeNames: Record<Exclude<Degree, ''>, string> = { bachelor: 'Bachelor', master: 'Master' }
export type UniGroup = { id: string, name: string, factor: number }
export type UniModule = { id: string, name: string, ects: number, group: string, semester: number, grade: number | null, graded: boolean, elective: boolean, planned: number | null, replaced: boolean, average: boolean, passed: boolean }
export type UniCalc = {
  university: string, program: string, degree: Degree, regulation: string, major: string, startTerm: string, notes: string[], goal: number | null, targetEcts: number, rounding: Rounding, scale: Scale,
  groups: UniGroup[], modules: UniModule[], semesterNames: Record<string, string>, scenario: Record<string, number | null>,
}
export const emptyUniCalc = (): UniCalc => ({ university: '', program: '', degree: '', regulation: '', major: '', startTerm: '', notes: [], goal: null, targetEcts: 180, rounding: 'truncate', scale: 'de',
  groups: [{ id: 'g1', name: 'Alle Module', factor: 1 }], modules: [], semesterNames: {}, scenario: {} })

const text = (value: unknown, max: number) => typeof value === 'string' ? value.replace(/\p{Cc}/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, max) : ''
const idOf = (value: unknown, fallback: string) => { const v = text(value, 40).replace(/[^\w-]/gu, ''); return v || fallback }
const num = (value: unknown, min: number, max: number, fallback: number) => {
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}
const grade = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'))
  return Number.isFinite(n) && n >= 1 && n <= 5 ? Math.round(n * 10000) / 10000 : null
}

/** Prüft und bereinigt Eingaben (Server und Import). */
export function readUniCalc(raw: unknown): UniCalc {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const rounding: Rounding = input.rounding === 'round' || input.rounding === 'exact' ? input.rounding : 'truncate'
  const groups: UniGroup[] = []
  for (const item of Array.isArray(input.groups) ? input.groups.slice(0, 12) : []) {
    const g = (item ?? {}) as Record<string, unknown>
    const id = idOf(g.id, 'g' + (groups.length + 1))
    if (groups.some(x => x.id === id)) continue
    groups.push({ id, name: text(g.name, 60) || 'Gruppe', factor: Math.round(num(g.factor, 0, 10, 1) * 1000) / 1000 })
  }
  if (!groups.length) groups.push(...emptyUniCalc().groups)
  const modules: UniModule[] = []
  for (const item of Array.isArray(input.modules) ? input.modules.slice(0, 100) : []) {
    const m = (item ?? {}) as Record<string, unknown>
    const id = idOf(m.id, 'm' + (modules.length + 1))
    if (modules.some(x => x.id === id)) continue
    const group = groups.some(g => g.id === m.group) ? String(m.group) : groups[0].id
    const graded = m.graded !== false
    modules.push({ id, name: text(m.name, 80) || 'Modul', ects: Math.round(num(m.ects, 0, 60, 6) * 2) / 2, group,
      semester: Math.round(num(m.semester, 1, 14, 1)), grade: graded ? grade(m.grade) : null, graded, elective: m.elective === true,
      planned: m.planned === null || m.planned === undefined ? null : Math.round(num(m.planned, 1, 14, 1)), replaced: m.replaced === true, average: m.average === true, passed: m.passed !== false })
  }
  const scenario: Record<string, number | null> = {}
  const rawScenario = (input.scenario && typeof input.scenario === 'object' ? input.scenario : {}) as Record<string, unknown>
  for (const mod of modules) if (Object.prototype.hasOwnProperty.call(rawScenario, mod.id) && mod.graded) scenario[mod.id] = grade(rawScenario[mod.id])
  const semesterNames: Record<string, string> = {}
  const rawNames = (input.semesterNames && typeof input.semesterNames === 'object' ? input.semesterNames : {}) as Record<string, unknown>
  for (const [key, value] of Object.entries(rawNames).slice(0, 14)) if (/^\d{1,2}$/u.test(key) && text(value, 40)) semesterNames[key] = text(value, 40)
  return { university: text(input.university, 120), program: text(input.program, 120),
    degree: input.degree === 'bachelor' || input.degree === 'master' ? input.degree : '', regulation: text(input.regulation, 80), major: text(input.major, 80), startTerm: text(input.startTerm, 40),
    notes: (Array.isArray(input.notes) ? input.notes : []).map(n => text(n, 420)).filter(Boolean).slice(0, 8), goal: input.goal === null || input.goal === undefined ? null : Math.round(num(input.goal, 1, 4, 1.7) * 10) / 10,
    targetEcts: Math.round(num(input.targetEcts, 0, 400, 180)),
    rounding, scale: input.scale === 'at' ? 'at' : 'de', groups, modules, semesterNames, scenario }
}

export type Mode = 'actual' | 'scenario'
const effective = (state: UniCalc, mod: UniModule, mode: Mode): number | null =>
  mode === 'scenario' && Object.prototype.hasOwnProperty.call(state.scenario, mod.id) ? state.scenario[mod.id] : mod.grade
/** Kurse, die zählen (ersetzte Kurse, z. B. durch ein Auslandssemester, zählen nicht). */
export const counted = (state: UniCalc) => state.modules.filter(m => !m.replaced)
const factorOf = (state: UniCalc, mod: UniModule) => state.groups.find(g => g.id === mod.group)?.factor ?? 1

export function official(exact: number | null, rounding: Rounding): number | null {
  if (exact === null) return null
  if (rounding === 'truncate') return Math.floor(exact * 10 + 1e-9) / 10
  if (rounding === 'round') return Math.round(exact * 10 + 1e-9) / 10
  return Math.round(exact * 100 + 1e-9) / 100
}
/** Obergrenze des exakten Schnitts für eine offizielle Zielnote. */
export function limitFor(target: number, rounding: Rounding): number {
  return rounding === 'truncate' ? target + 0.1 - 1e-9 : rounding === 'round' ? target + 0.05 - 1e-9 : target + 0.005 - 1e-9
}

export type Summary = { exact: number | null, official: number | null, ectsEarned: number, ectsOpen: number, gradedEcts: number, weight: number }
export function summarize(state: UniCalc, mode: Mode = 'actual', override?: Record<string, number | null>): Summary {
  let sum = 0, weight = 0, earned = 0, open = 0, gradedEcts = 0
  for (const mod of counted(state)) {
    const g = override && Object.prototype.hasOwnProperty.call(override, mod.id) ? override[mod.id] : effective(state, mod, mode)
    if (!mod.graded) { if (mod.passed) earned += mod.ects; else open += mod.ects; continue }
    if (g === null) { open += mod.ects; continue }
    earned += mod.ects; gradedEcts += mod.ects
    const w = mod.ects * factorOf(state, mod)
    sum += g * w; weight += w
  }
  const exact = weight > 0 ? sum / weight : null
  return { exact, official: official(exact, state.rounding), ectsEarned: earned, ectsOpen: open, gradedEcts, weight }
}

/** Beste und schlechteste (noch bestandene) Endnote, wenn alle offenen Module 1,0 bzw. 4,0 erhalten. */
export function range(state: UniCalc, mode: Mode = 'scenario') {
  const best: Record<string, number | null> = {}, worst: Record<string, number | null> = {}
  for (const mod of counted(state)) if (mod.graded && effective(state, mod, mode) === null) { best[mod.id] = 1; worst[mod.id] = 4 }
  return { best: summarize(state, mode, best), worst: summarize(state, mode, worst) }
}

export type GoalStatus = 'reached' | 'possible' | 'impossible'
export function goalStatus(state: UniCalc, target: number, mode: Mode = 'scenario'): GoalStatus {
  const now = summarize(state, mode), { best } = range(state, mode)
  if (now.exact !== null && now.exact <= limitFor(target, state.rounding)) return 'reached'
  return best.exact !== null && best.exact <= limitFor(target, state.rounding) ? 'possible' : 'impossible'
}

/** Ersetzt die Kurse eines Semesters durch eine Leistung mit einem Schnitt (z. B. Auslandssemester); rückgängig mit restoreSemester. */
export function replaceSemester(state: UniCalc, semester: number, name: string): UniCalc {
  const mods = state.modules.filter(m => m.semester === semester && !m.replaced && m.graded && !m.average)
  if (!mods.length) return state
  const ects = mods.reduce((sum, m) => sum + m.ects, 0)
  const groupCount = new Map<string, number>()
  for (const m of mods) groupCount.set(m.group, (groupCount.get(m.group) ?? 0) + m.ects)
  const group = [...groupCount.entries()].sort((a, b) => b[1] - a[1])[0][0]
  const id = 'x' + semester + Math.random().toString(36).slice(2, 6)
  return { ...state, modules: [...state.modules.map(m => mods.includes(m) ? { ...m, replaced: true } : m),
    { id, name, ects, group, semester, grade: null, graded: true, elective: false, planned: null, replaced: false, average: true, passed: false }] }
}
export function restoreSemester(state: UniCalc, semester: number): UniCalc {
  return { ...state, modules: state.modules.filter(m => !(m.semester === semester && m.average && !m.replaced))
    .map(m => m.semester === semester && m.replaced ? { ...m, replaced: false } : m) }
}

/** Schlechtester gleicher Schnitt in allen offenen Modulen, mit dem das Ziel noch erreichbar ist (null: nichts offen oder unmöglich). */
export function neededAverage(state: UniCalc, target: number, mode: Mode = 'scenario'): number | null {
  const now = summarize(state, mode)
  let openWeight = 0
  for (const mod of counted(state)) if (mod.graded && effective(state, mod, mode) === null) openWeight += mod.ects * factorOf(state, mod)
  if (openWeight <= 0) return null
  const value = (limitFor(target, state.rounding) * (now.weight + openWeight) - (now.exact ?? 0) * now.weight) / openWeight
  return value >= 1 ? Math.min(4, Math.floor(value * 100 + 1e-9) / 100) : null
}

/** Semesterbezeichnung aus dem Studienbeginn, z. B. „WiSe 2023/24“ + 2 → „SoSe 24“. */
export function termLabel(start: string, semester: number): string {
  const match = /(wi|ws|winter|so|ss|sommer)\D*(\d{2,4})/iu.exec(start)
  if (!match) return ''
  let winter = /^(wi|ws|winter)/iu.test(match[1]), year = Number(match[2].length === 2 ? '20' + match[2] : match[2])
  for (let i = 1; i < semester; i++) { if (winter) { year += 1; winter = false } else winter = true }
  return winter ? 'WiSe ' + String(year).slice(2) + '/' + String(year + 1).slice(2) : 'SoSe ' + String(year).slice(2)
}

/** Schlechteste Note im offenen Modul, mit der das Ziel noch erreichbar ist. Übrige offene Module zählen mit `assume`. */
export function neededGrade(state: UniCalc, target: number, moduleId: string, assume: number, mode: Mode = 'scenario'): { grade: number | null, possible: boolean } {
  const mod = state.modules.find(m => m.id === moduleId)
  if (!mod || !mod.graded) return { grade: null, possible: false }
  const override: Record<string, number | null> = {}
  for (const other of counted(state)) if (other.graded && other.id !== moduleId && effective(state, other, mode) === null) override[other.id] = assume
  override[moduleId] = null
  const base = summarize(state, mode, override)
  const w = mod.ects * factorOf(state, mod)
  if (w <= 0) return { grade: null, possible: false }
  const sumBase = (base.exact ?? 0) * base.weight
  const limit = limitFor(target, state.rounding)
  const maxGrade = (limit * (base.weight + w) - sumBase) / w
  const allowed = [...stepsFor(state.scale)].filter(g => g <= maxGrade + 1e-9).pop()
  return allowed === undefined ? { grade: null, possible: false } : { grade: allowed, possible: true }
}

export type SemesterRow = { semester: number, name: string, ects: number, average: number | null, open: number, modules: number }
export function semesters(state: UniCalc, mode: Mode = 'scenario'): SemesterRow[] {
  const numbers = [...new Set(state.modules.map(m => m.semester))].sort((a, b) => a - b)
  return numbers.map(semester => {
    const mods = counted(state).filter(m => m.semester === semester)
    let sum = 0, ects = 0, earned = 0, open = 0
    for (const m of mods) {
      const g = effective(state, m, mode)
      if (!m.graded) { if (m.passed) earned += m.ects; else open += m.ects; continue }
      if (g === null) { open += m.ects; continue }
      earned += m.ects; sum += g * m.ects; ects += m.ects
    }
    return { semester, name: state.semesterNames[String(semester)] ?? '', ects: earned, average: ects ? sum / ects : null, open, modules: mods.length }
  })
}

export type TrendPoint = { semester: number, name: string, average: number, total: number }
/** Notenverlauf: Schnitt je Semester und Gesamtschnitt bis dahin; Semester ohne Note fehlen. */
export function gradeTrend(state: UniCalc, mode: Mode = 'actual'): TrendPoint[] {
  return semesters(state, mode).flatMap(row => {
    if (row.average === null) return []
    const until = summarize({ ...state, modules: state.modules.filter(m => m.semester <= row.semester) }, mode).exact
    return [{ semester: row.semester, name: row.name, average: row.average, total: until ?? row.average }]
  })
}

/** Import aus eingefügtem Text: Name;ECTS;Note;Semester;Gruppe je Zeile (Tabulator oder Semikolon). */
export function importModules(textInput: string, state: UniCalc): UniModule[] {
  const rows: UniModule[] = []
  for (const line of textInput.split(/\r?\n/u).slice(0, 120)) {
    const cells = line.split(/\t|;/u).map(c => c.trim())
    if (cells.length < 3 || !cells[0] || /^(modul|name|fach)$/iu.test(cells[0])) continue
    const ects = Number(cells[1].replace(',', '.'))
    if (!Number.isFinite(ects)) continue
    const raw = cells[2].toLowerCase()
    const graded = !/^(bestanden|be|unbenotet|ohne note)$/iu.test(raw)
    const g = graded ? grade(cells[2]) : null
    const group = state.groups.find(x => x.name.toLowerCase() === (cells[4] ?? '').toLowerCase())?.id ?? state.groups[0].id
    rows.push({ id: 'm' + Math.random().toString(36).slice(2, 9), name: text(cells[0], 80) || 'Modul', ects: Math.round(Math.min(60, Math.max(0, ects)) * 2) / 2,
      group, semester: Math.round(num(cells[3], 1, 14, 1)), grade: g, graded, elective: false, planned: null, replaced: false, average: false, passed: !graded })
  }
  return rows
}

export const formatGrade = (value: number | null, digits = 1) => value === null ? '–' : value.toFixed(digits).replace('.', ',')

/** Liest eine Note: „1“, „1,7“ oder „1.7“, höchstens eine Nachkommastelle, 1 bis 5 (Österreich: ganze Noten, Schnitte mit einer Stelle). */
export function parseGrade(text: string, scale: Scale, average: boolean): number | null | undefined {
  const clean = text.trim()
  if (!clean) return null
  const match = /^([1-5])(?:[.,](\d))?$/u.exec(clean)
  if (!match) return undefined
  const value = Number(match[1] + '.' + (match[2] ?? '0'))
  if (value > 5 || (value > 4 && value < 5)) return undefined
  if (scale === 'at' && !average && match[2] && match[2] !== '0') return undefined
  return value
}
