import { test } from 'node:test'
import assert from 'node:assert/strict'
import { replaceSemester, restoreSemester, stepsFor, readUniCalc, summarize, range, goalStatus, neededGrade, neededAverage, termLabel, semesters, official, importModules, formatGrade } from '../../../hub/runtime/uni-calc.ts'
import { minimalOverview, readExtraction, reportedTotal } from '../../../hub/runtime/uni.ts'
import { scrubSecrets } from '../../../hub/runtime/model-redact.ts'

// Fiktives Beispiel (Max Mustermann), Gewichtung wie im Verlauf: Grundlagen 0,5 je Credit, Vertiefung und Abschlussarbeit 1,0, Praxis 0.
const fixture = () => readUniCalc({
  university: 'Musterhochschule', program: 'BWL B.Sc.', targetEcts: 210, rounding: 'truncate',
  groups: [{ id: 'g', name: 'Grundlagenstudium', factor: 0.5 }, { id: 'v', name: 'Vertiefungsstudium', factor: 1 }, { id: 'p', name: 'Praxissemester', factor: 0 }, { id: 'b', name: 'Bachelorarbeit', factor: 1 }],
  modules: [
    { id: 'a1', name: 'Semester 1', ects: 30, group: 'g', semester: 1, grade: 1.66 }, { id: 'a2', name: 'Semester 2', ects: 30, group: 'g', semester: 2, grade: 2.3567 },
    { id: 'a3', name: 'Semester 3', ects: 30, group: 'g', semester: 3, grade: 1.9 }, { id: 'a4', name: 'Semester 4', ects: 30, group: 'g', semester: 4, grade: 2.5933 },
    { id: 'm2', name: 'Praxissemester', ects: 30, group: 'p', semester: 5, grade: null, graded: false },
    { id: 'v1', name: 'V1', ects: 6, group: 'v', semester: 6, grade: 1.0 }, { id: 'v2', name: 'V2', ects: 6, group: 'v', semester: 6, grade: 1.7 },
    { id: 'v3', name: 'V3', ects: 6, group: 'v', semester: 6, grade: 1.7 }, { id: 'v4', name: 'V4', ects: 6, group: 'v', semester: 6, grade: 2.3 },
    { id: 'v5', name: 'V5', ects: 6, group: 'v', semester: 6, grade: 1.3 },
    { id: 'v6', name: 'V6 offen', ects: 6, group: 'v', semester: 7, grade: null },
    { id: 'ba', name: 'Bachelorarbeit', ects: 12, group: 'b', semester: 7, grade: null },
  ],
})

test('gewichteter Schnitt und Abschneiderregel entsprechen dem Beispiel', () => {
  const now = summarize(fixture())
  assert.ok(Math.abs(now.exact! - 1.951667) < 1e-5)
  assert.equal(now.official, 1.9)
  assert.equal(now.ectsEarned, 180)
  assert.equal(now.ectsOpen, 18)
})
test('Szenario mit einer weiteren 1,0 ergibt 1,8922 und offiziell 1,8', () => {
  const state = fixture(); state.scenario = { v6: 1.0 }
  const result = summarize(state, 'scenario')
  assert.ok(Math.abs(result.exact! - (127.65 + 48 + 6) / 96) < 1e-9)
  assert.equal(result.official, 1.8)
})
test('bestmöglicher Abschluss, Ziele und benötigte Note', () => {
  const state = fixture()
  const best = range(state, 'actual').best
  assert.equal(best.official, 1.7)
  assert.equal(goalStatus(state, 1.6, 'actual'), 'impossible')
  assert.equal(goalStatus(state, 1.7, 'actual'), 'possible')
  assert.equal(goalStatus(state, 1.9, 'actual'), 'reached')
  const need = neededGrade(state, 1.8, 'ba', 1.3, 'actual')
  assert.equal(need.possible, true)
  assert.ok(need.grade !== null && need.grade >= 1.0)
})
test('Semesterschnitte, Rundungsregeln und Eingabeprüfung', () => {
  const rows = semesters(fixture(), 'actual')
  assert.equal(rows.find(row => row.semester === 6)?.average?.toFixed(2), '1.60')
  assert.equal(official(1.99, 'truncate'), 1.9); assert.equal(official(1.95, 'round'), 2.0); assert.equal(official(1.9567, 'exact'), 1.96)
  const dirty = readUniCalc({ modules: [{ name: 'x'.repeat(500), ects: 999, grade: 9, group: 'unbekannt', semester: 99 }] })
  assert.equal(dirty.modules[0].ects, 60); assert.equal(dirty.modules[0].grade, null); assert.equal(dirty.modules[0].semester, 14)
  assert.equal(formatGrade(1.7), '1,7')
})
test('Import aus eingefügter Tabelle', () => {
  const rows = importModules('Statistik;6;1,7;2\nPraktikum;30;bestanden;5\nMarketing;6;offen;3', fixture())
  assert.equal(rows.length, 3); assert.equal(rows[0].grade, 1.7); assert.equal(rows[1].graded, false); assert.equal(rows[2].grade, null)
})
test('Datenminimierung: nur Modulzeilen, keine Kennungen, Name oder Adresse', () => {
  const overview = ['Leistungsübersicht Musterhochschule', 'Max Mustermann, Musterstraße 12, 70173 Stuttgart', 'Matrikelnummer: 1234567', 'Geburtsdatum: 03.04.2001',
    '1. Semester Statistik 6 ECTS Note 1,7 Prüfungsnr. 98765432', 'Praxissemester 30 ECTS bestanden', 'max.mustermann@example.com'].join('\n')
  const lines = minimalOverview(overview)
  assert.match(lines, /Statistik 6 ECTS Note 1,7/); assert.match(lines, /Praxissemester/)
  assert.doesNotMatch(lines, /Mustermann|Musterstraße|1234567|98765432|03\.04\.2001|example\.com/)
  assert.doesNotMatch(scrubSecrets(overview), /1234567|03\.04\.2001/)
})
test('Modulnamen bleiben, Nummern, Arbeitgeber und Verträge nicht', () => {
  const raw = ['Name', 'Max Mustermann', 'Studiengang', 'Betriebswirtschaft', 'Prüfungsordnungsversion', 'spob_xy_2020 (4.x)', 'Grundlagenstudium', 'M101-010-000', 'Statistik', 'Statistics',
    'Praktisches Studiensemester', 'Vertrag', 'Musterfirma GmbH & Co. KG, Stadt | 15.09.2025 - 14.03.2026 |', 'SoSe24 BE 5 1,3', 'SoSe26 BE 30 BE'].join('\n')
  const lines = minimalOverview(raw)
  assert.match(lines, /Modul: Statistik/); assert.match(lines, /Studiengang: Betriebswirtschaft/); assert.match(lines, /SoSe24 BE 5 1,3/)
  assert.doesNotMatch(lines, /Mustermann|M101|Musterfirma|2025|Statistics/)
})
test('Auslese des Modells wird geprüft und begrenzt', () => {
  const next = readExtraction({ rounding: 'truncate', groups: [{ name: 'Grundlagenstudium', factor: null }, { name: 'Vertiefung', factor: 1 }],
    modules: [{ name: 'Statistik', ects: 6, grade: 1.7, graded: true, semester: 1, group: 'Grundlagenstudium' }, { name: 'Unbekannt', ects: 6, grade: 9, graded: true, semester: null, group: 'Gibtsnicht' }] }, fixture())
  assert.equal(next.modules.length, 2); assert.equal(next.modules[1].grade, null); assert.equal(next.groups[0].factor, 1); assert.equal(next.modules[1].group, next.groups[0].id)
})

test('Semesterbezeichnung, Ziel-Schnitt und Verschieben', () => {
  assert.equal(termLabel('WiSe 2023/24', 1), 'WiSe 23/24'); assert.equal(termLabel('WiSe 2023/24', 2), 'SoSe 24'); assert.equal(termLabel('SoSe 2024', 2), 'WiSe 24/25'); assert.equal(termLabel('', 2), '')
  const state = fixture()
  const avg = neededAverage(state, 1.8, 'actual')
  assert.ok(avg !== null && avg >= 1 && avg <= 4)
  const moved = readUniCalc({ ...state, modules: state.modules.map(m => m.id === 'v6' ? { ...m, semester: 8, planned: 7, elective: true } : m) })
  const v6 = moved.modules.find(m => m.id === 'v6')!
  assert.equal(v6.semester, 8); assert.equal(v6.planned, 7); assert.equal(v6.elective, true)
  assert.ok(semesters(moved, 'actual').some(row => row.semester === 8))
  assert.equal(readUniCalc({ ...state, goal: 1.7 }).goal, 1.7); assert.equal(readUniCalc({ ...state, goal: 9 }).goal, 4)
})

test('Gesamtnote der Übersicht wird zum Abgleich erkannt', () => {
  assert.deepEqual(reportedTotal('Bachelorvorprüfung 2,1 (120.00 CP)\nVorläufiges Gesamtergebnis der\nBachelorprüfung\nProvisional total result\n1,9 (180.00 CP)'), { grade: 1.9, ects: 180 })
  assert.equal(reportedTotal('Statistik 6 ECTS 1,7'), null)
})

test('Semester durch Auslandssemester ersetzen und zurück', () => {
  const state = fixture()
  const before = summarize(state, 'actual')
  const abroad = replaceSemester(state, 6, 'Auslandssemester')
  const sub = abroad.modules.find(m => m.average)!
  assert.equal(sub.ects, 30); assert.equal(sub.semester, 6)
  assert.ok(abroad.modules.filter(m => m.semester === 6 && m.replaced).length === 5)
  const graded = readUniCalc({ ...abroad, modules: abroad.modules.map(m => m.id === sub.id ? { ...m, grade: 1.85 } : m) })
  assert.equal(summarize(graded, 'actual').exact !== before.exact, true)
  const back = restoreSemester(graded, 6)
  assert.equal(back.modules.some(m => m.average), false); assert.equal(back.modules.some(m => m.replaced), false)
  assert.equal(summarize(back, 'actual').exact, before.exact)
  assert.deepEqual(stepsFor('at'), [1, 2, 3, 4]); assert.equal(readUniCalc({ scale: 'at' }).scale, 'at'); assert.equal(readUniCalc({ scale: 'x' }).scale, 'de')
})

test('Noteneingabe: eine Nachkommastelle, Komma oder Punkt', async () => {
  const { parseGrade } = await import('../../../hub/runtime/uni-calc.ts')
  assert.equal(parseGrade('1', 'de', false), 1); assert.equal(parseGrade('1,7', 'de', false), 1.7); assert.equal(parseGrade('1.9', 'de', true), 1.9)
  assert.equal(parseGrade('', 'de', false), null)
  for (const bad of ['1,85', '17%', 'abc', '0,7', '4,5', '6', '1,', ',7', '1 7']) assert.equal(parseGrade(bad, 'de', false), undefined, bad)
  assert.equal(parseGrade('5', 'de', false), 5); assert.equal(parseGrade('2', 'at', false), 2); assert.equal(parseGrade('2,5', 'at', false), undefined); assert.equal(parseGrade('2,5', 'at', true), 2.5)
})
