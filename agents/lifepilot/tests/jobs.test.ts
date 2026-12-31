import { test } from 'node:test'
import { emptyCvData } from '../../../hub/runtime/job-types.ts'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { applicationOverview, saveApplication } from '../../../hub/runtime/applications.ts'
import {
  getDraft, listDrafts, listListings, loadJobProfile, profileFacts, readCriteria, readGenerated, readListing, removeCv, removeListing, safeUrl, saveCv, saveGenerated,
  saveJobProfile, saveListing, setDraftApplied, splitCv, unknownYears, unverifiedFacts, editDraft,
} from '../../../hub/runtime/jobs.ts'
import { testJobs } from '../../../hub/runtime/job-test-model.ts'
import { cvDocx, cvPdf, letterDocx, letterPdf, parseCv } from '../../../hub/runtime/job-layout.ts'
import { inflateRawSync } from 'node:zlib'

const cv = `Max Mustermann\nStudium\nB.Sc. Wirtschaftsinformatik, Musteruniversität, seit 2024\nPraxiserfahrung\nWerkstudent Reporting, Beispiel GmbH, 2025\nSkills\nExcel, SQL\nSprachen\nDeutsch, Englisch`
const profileInput = { criteria: { contracts: ['Werkstudent'], models: ['Hybrid'], focus: ['Data Analytics'], mode: 'radius', place: 'Musterstadt', radius: 25 }, sections: splitCv(cv) }

function prepared() {
  const store = new Store(':memory:')
  saveCv(store, { name: 'cv.txt', type: 'txt', text: cv })
  saveJobProfile(store, profileInput, loadJobProfile(store).revision)
  return store
}

test('Migration legt Tabellen an, ein leeres Profil ist lesbar', () => {
  const store = new Store(':memory:')
  const profile = loadJobProfile(store)
  assert.equal(profile.cvName, '')
  assert.deepEqual(profile.criteria.contracts, [])
  assert.deepEqual(listListings(store), [])
  assert.deepEqual(listDrafts(store), [])
})

test('Kriterien werden bereinigt und eingeschränkt', () => {
  const criteria = readCriteria({ contracts: ['Werkstudent', 'Hacker', 'Werkstudent'], models: ['Remote', 'x'], radius: 7, mode: 'bogus', country: 'Atlantis', focus: ['A', 'A', ''] })
  assert.deepEqual(criteria.contracts, ['Werkstudent'])
  assert.deepEqual(criteria.models, ['Remote'])
  assert.ok([10, 25, 50, 100].includes(criteria.radius))
  assert.equal(criteria.mode, 'radius')
  assert.deepEqual(criteria.focus, ['A'])
})

test('Umkreis ohne Ort wird abgelehnt, Landesweit nicht', () => {
  const store = new Store(':memory:')
  assert.throws(() => saveJobProfile(store, { criteria: { mode: 'radius', place: '' }, sections: {} }, 0))
  assert.ok(saveJobProfile(store, { criteria: { mode: 'country', country: 'Deutschland' }, sections: {} }, 0).revision > 0)
})

test('Lebenslauf wird in Bausteine zerlegt, gespeichert und wieder entfernt', () => {
  const sections = splitCv(cv)
  assert.match(sections.studium, /Wirtschaftsinformatik/u)
  assert.match(sections.erfahrung, /Reporting/u)
  assert.match(sections.skills, /SQL/u)
  assert.match(sections.sprachen, /Englisch/u)
  const store = prepared()
  assert.equal(loadJobProfile(store).cvName, 'cv.txt')
  removeCv(store)
  assert.equal(loadJobProfile(store).cvText, '')
})

test('Stellen: nur http(s)-Links, Felder gekürzt, unbrauchbare Einträge verworfen', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '')
  assert.equal(safeUrl('https://example.com/job'), 'https://example.com/job')
  assert.equal(readListing({ title: '', company: '' }, 'link'), null)
  const item = readListing({ title: 'A'.repeat(500), company: 'Firma', url: 'ftp://x', requirements: ['a', 'b'] }, 'search')
  assert.ok(item && item.title.length <= 200 && item.url === '')
})

test('Wahrheitsprüfung: Belege müssen wörtlich in den Quellen stehen, fremde Jahreszahlen fallen auf', () => {
  const sources = { lebenslauf: cv, profil: '', zusatzinfo: 'Ich habe bei der Tafel geholfen.' }
  assert.equal(unverifiedFacts([{ claim: 'SQL', source: 'lebenslauf', quote: 'Excel, SQL' }], sources).length, 0)
  assert.equal(unverifiedFacts([{ claim: 'Python', source: 'lebenslauf', quote: 'Python-Entwickler bei Google' }], sources).length, 1)
  assert.equal(unverifiedFacts([{ claim: 'Tafel', source: 'profil', quote: 'Ich habe bei der Tafel geholfen.' }], sources).length, 1)
  assert.deepEqual(unknownYears('Seit 2019 bei Google, 2025 bei Beispiel.', cv, '2026-11-29'), ['2019'])
  const letter = 'Sehr geehrte Damen und Herren, ' + 'ich bewerbe mich mit großem Interesse. '.repeat(4)
  assert.throws(() => readGenerated({ coverLetter: letter, pick: noPick, questions: [], facts: [{ claim: 'x', source: 'lebenslauf', quote: 'Erfunden bei Firma XY' }] }, sources, 'letter', emptyCvData()))
  assert.throws(() => readGenerated({ coverLetter: letter + ' Seit 2019 dabei.', pick: noPick, questions: [], facts: [{ claim: 'SQL', source: 'lebenslauf', quote: 'Excel, SQL' }] }, sources, 'letter', emptyCvData(), '2026-11-29'))
  assert.ok(readGenerated({ coverLetter: letter, pick: noPick, questions: ['Welche Aufgaben hattest du?'], facts: [{ claim: 'SQL', source: 'lebenslauf', quote: 'Excel, SQL' }] }, sources, 'letter', emptyCvData()).questions.length === 1)
})

const noPick = { stations: [], skills: [] }
test('Ende zu Ende mit dem Testmodell: Suche, Casting, Generator, „beworben“ ohne Duplikate', async () => {
  const store = prepared()
  const profile = loadJobProfile(store), facts = profileFacts(store)
  const found = await testJobs.search(profile, facts, new AbortController().signal)
  assert.equal(found.length, 3)
  for (const item of found) saveListing(store, item)
  assert.equal(listListings(store).length, 3)
  const listings = listListings(store), listing = listings[0]
  const notes = 'Ich habe bei der Tafel Berichte geschrieben.'
  const result = await testJobs.generate(listing, profile, facts, notes, 'letter_cv', 'de', new AbortController().signal)
  const sources = { lebenslauf: profile.cvText + '\n' + Object.values(profile.cvSections).join('\n'), profil: Object.values(facts).join('\n'), zusatzinfo: notes }
  const checked = result
  void sources
  assert.match(checked.coverLetter, /Wirtschaftsinformatik/u)
  assert.ok(checked.cv.length > 80)
  const draft = saveGenerated(store, listing.id, 'letter_cv', 'de', notes, checked)
  assert.equal(draft.status, 'draft')
  assert.equal(applicationOverview(store).items.length, 0)

  const first = setDraftApplied(store, draft.id, true, '2026-11-29')
  assert.equal(first.created, true)
  const items = applicationOverview(store).items
  assert.equal(items.length, 1)
  assert.equal(items[0].company, listing.company)
  assert.equal(items[0].status, 'applied')
  assert.equal(items[0].applied_on, '2026-11-29')
  assert.equal(getDraft(store, draft.id).trackerId, items[0].id)

  const again = setDraftApplied(store, draft.id, true, '2026-11-30')
  assert.equal(again.created, false)
  assert.equal(applicationOverview(store).items.length, 1)
  setDraftApplied(store, draft.id, false)
  assert.equal(getDraft(store, draft.id).status, 'draft')
  assert.equal(applicationOverview(store).items.length, 1, 'Entfernen des Hakens löscht den Tracker-Eintrag nicht')
  setDraftApplied(store, draft.id, true, '2026-12-01')
  assert.equal(applicationOverview(store).items.length, 1)

  const edited = editDraft(store, { id: draft.id, revision: getDraft(store, draft.id).revision, coverLetter: 'Neuer Text '.repeat(10), cvAdjusted: '', notes })
  assert.match(edited.coverLetter, /Neuer Text/u)
  assert.throws(() => removeListing(store, listing.id), /bleibt erhalten/u)
  removeListing(store, listings[1].id)
  assert.equal(listListings(store).length, 2)
})

test('Vorhandener Tracker-Eintrag derselben Stelle wird verknüpft statt dupliziert', () => {
  const store = prepared()
  const listing = readListing({ title: 'Werkstudent Data Analytics', company: 'Beispieltechnik GmbH', url: 'https://example.com/jobs/1', requirements: ['SQL'] }, 'link')!
  saveListing(store, listing)
  saveApplication(store, { company: 'Beispieltechnik GmbH', role: 'Werkstudent Data Analytics', location: '', salary: '', link: '', applied_on: null, follow_up: null, status: 'applied', description: '', notes: '' })
  const draft = saveGenerated(store, listing.id, 'letter', 'de', '', { coverLetter: 'Text '.repeat(30), cv: '', facts: [{ claim: 'SQL', source: 'lebenslauf', quote: 'Excel, SQL' }], questions: [] })
  const result = setDraftApplied(store, draft.id, true, '2026-11-29')
  assert.equal(result.created, false)
  const items = applicationOverview(store).items
  assert.equal(items.length, 1)
  assert.equal(items[0].applied_on, '2026-11-29')
})

const contact = { name: 'Max Mustermann', address: 'Musterstraße 1, 12345 Musterstadt', phone: '+49 170 0000000', email: 'max@example.com', linkedin: 'linkedin.com/in/max-mustermann' }
const sampleCv = 'A U S B I L D U N G\nOkt 2024 - vsl. Sep 2027  B.Sc. Wirtschaftsinformatik\nMusterhochschule - Musterstadt\n\nB E R U F S E R F A H R U N G\nMai 2025 - heute  Werkstudent Reporting\nBeispiel GmbH - Stuttgart\n• Dashboards mit Power BI.\n• Berichte mit SQL.\n\nK E N N T N I S S E\nSAP, Power BI, Excel\n\nS P R A C H E N\nDeutsch – Muttersprache · Englisch – C1'
const docxText = (file: Buffer) => { // liest word/document.xml aus dem ZIP
  const name = Buffer.from('word/document.xml'), at = file.indexOf(name), size = file.readUInt32LE(at - 12), data = file.subarray(at + name.length, at + name.length + size)
  return inflateRawSync(data).toString('utf8')
}
test('Lebenslauf-Text wird in Abschnitte, Zeitraum, Titel und Stichpunkte gelesen', () => {
  const sections = parseCv(sampleCv, 'de')
  assert.deepEqual(sections.map(item => item.key), ['edu', 'exp', 'skills', 'lang'])
  assert.equal(sections[1].items[0].period, 'Mai 2025 - heute')
  assert.equal(sections[1].items[0].head, 'Werkstudent Reporting')
  assert.equal(sections[1].items[0].sub, 'Beispiel GmbH - Stuttgart')
  assert.deepEqual(sections[1].items[0].bullets, ['Dashboards mit Power BI.', 'Berichte mit SQL.'])
})
test('PDF-Export für Lebenslauf und Anschreiben erzeugt gültige Dokumente', () => {
  const cv = cvPdf(sampleCv, contact, 'de', 'Werkstudent')
  const letter = letterPdf({ text: 'Sehr geehrte Damen und Herren,\n\nÄÖÜ ß – Test\n\nMit freundlichen Grüßen', title: 'Werkstudent', company: 'Beispiel AG', location: 'Stuttgart', contact, lang: 'de', today: '2026-11-29' })
  for (const pdf of [cv, letter]) {
    assert.equal(pdf.subarray(0, 5).toString('latin1'), '%PDF-')
    assert.match(pdf.toString('latin1'), /%%EOF\s*$/u)
    assert.match(pdf.toString('latin1'), /\/Count 1 /u)
  }
  assert.match(letter.toString('latin1'), /29\. November 2026/u)
})
test('DOCX-Export enthält Kopf, Abschnitte und den Briefkopf in der gewählten Sprache', () => {
  const cv = docxText(cvDocx(sampleCv.replace('A U S B I L D U N G', 'E D U C A T I O N'), contact, 'en'))
  assert.match(cv, /Max Mustermann/u); assert.match(cv, /EDUCATION/u); assert.match(cv, /Mai 2025 - heute/u)
  const letter = docxText(letterDocx({ text: 'Dear Sir or Madam,\n\nHello.', title: 'Intern', company: 'Example Ltd', location: 'Leeds', contact, lang: 'en', today: '2026-11-29' }))
  assert.match(letter, /Application for Intern/u); assert.match(letter, /November 29, 2026/u); assert.match(letter, /CONTACT/u)
})

/* ---------------------------------------------------------------- Strukturierter Werdegang (1.5.1) */
import { onlyFromSource, parseCvText, readCvData, renderTailoredCv, sectionsFromData } from '../../../hub/runtime/job-cv.ts'
import { applyCvData, linkedinUrl, saveLinkedin } from '../../../hub/runtime/jobs.ts'

const richCv = `Max Mustermann
Musterstraße 1, 12345 Musterstadt

Berufserfahrung
03/2025 – 09/2025 Werkstudent Reporting, Beispiel GmbH
• Wöchentliche Berichte für die Vertriebsleitung
• Dashboards in Power BI
08/2023 – 10/2023 Praktikum Marketing | Muster Media AG

Ausbildung
10/2024 – heute B.Sc. Wirtschaftsinformatik, Musteruniversität
Schwerpunkt Data Analytics, Abitur 2024 am Beispiel-Gymnasium

Projekte
Dashboard für Verkaufszahlen
• SQL und Excel

Kenntnisse
Excel, SQL; Power BI

Sprachen
Deutsch (Muttersprache)
Englisch – fließend (C1)`

test('Lebenslauf wird lokal in Stationen mit Art, Zeitraum und Aufgaben zerlegt', () => {
  const data = parseCvText(richCv)
  assert.equal(data.erfahrung.length, 2)
  assert.equal(data.erfahrung[0].kind, 'Werkstudent')
  assert.equal(data.erfahrung[0].title, 'Werkstudent Reporting')
  assert.equal(data.erfahrung[0].company, 'Beispiel GmbH')
  assert.match(data.erfahrung[0].period, /03\/2025/u)
  assert.match(data.erfahrung[0].note, /Power BI/u)
  assert.equal(data.erfahrung[1].kind, 'Praktikum')
  assert.equal(data.erfahrung[1].company, 'Muster Media AG')
  assert.equal(data.studium[0].kind, 'Bachelor')
  assert.equal(data.studium[0].school, 'Musteruniversität')
  assert.deepEqual(data.skills, ['Excel', 'SQL', 'Power BI'])
  assert.deepEqual(data.sprachen, [{ name: 'Deutsch', level: 'Muttersprache' }, { name: 'Englisch', level: 'C1' }])
  assert.equal(data.projekte[0].title, 'Dashboard für Verkaufszahlen')
  assert.match(data.projekte[0].note, /SQL/u)
})

test('Ausgelesene Stationen müssen im Quelltext stehen, Erfundenes fällt weg', () => {
  const claimed = readCvData({
    studium: [{ degree: 'B.Sc. Wirtschaftsinformatik', school: 'Musteruniversität' }, { degree: 'MBA', school: 'Harvard' }],
    erfahrung: [{ title: 'Werkstudent Reporting', company: 'Beispiel GmbH' }, { title: 'CEO', company: 'Google' }],
    skills: ['SQL', 'Kubernetes'], sprachen: [{ name: 'Englisch', level: 'C1' }, { name: 'Klingonisch', level: 'C2' }],
  })
  const checked = onlyFromSource(claimed, richCv)
  assert.equal(checked.studium.length, 1)
  assert.equal(checked.erfahrung.length, 1)
  assert.deepEqual(checked.skills, ['SQL'])
  assert.deepEqual(checked.sprachen.map(item => item.name), ['Englisch'])
})

test('Stationen werden bereinigt und als Text für das Modell umgewandelt', () => {
  const data = readCvData({ erfahrung: [{ kind: 'Unbekannt', title: ' Werkstudent ', company: 'X GmbH', period: '2025', note: 'Berichte' }, { title: '', company: '' }], skills: ['SQL', 'sql', ''] })
  assert.equal(data.erfahrung.length, 1)
  assert.equal(data.erfahrung[0].kind, '')
  assert.deepEqual(data.skills, ['SQL'])
  assert.equal(sectionsFromData(data).erfahrung, 'Werkstudent, X GmbH, 2025\nBerichte')
})

test('Profil speichert strukturierte Stationen und liest altes Textformat weiter', () => {
  const store = new Store(':memory:')
  const data = parseCvText(richCv)
  saveJobProfile(store, { criteria: { mode: 'country' }, data }, 0)
  const loaded = loadJobProfile(store)
  assert.equal(loaded.cvData.erfahrung.length, 2)
  assert.match(loaded.cvSections.erfahrung, /Beispiel GmbH/u)
  store.db.prepare('UPDATE job_profile SET cv_sections=? WHERE id=1').run(JSON.stringify({ studium: 'B.Sc. Informatik, Uni Test, 2020', skills: 'SQL, Excel' }))
  assert.equal(loadJobProfile(store).cvData.skills.length, 2)
  assert.ok(loadJobProfile(store).cvData.studium.length >= 1)
  applyCvData(store, data)
  assert.equal(loadJobProfile(store).cvData.projekte.length, 1)
  assert.throws(() => applyCvData(store, readCvData({})))
})

test('LinkedIn: nur Profil-Links auf linkedin.com, Ergebnis wird als Quelle gespeichert', () => {
  assert.equal(linkedinUrl('https://www.linkedin.com/in/max-mustermann-123/?trk=abc'), 'https://www.linkedin.com/in/max-mustermann-123/')
  assert.equal(linkedinUrl('https://de.linkedin.com/in/max'), 'https://de.linkedin.com/in/max')
  for (const bad of ['http://www.linkedin.com/in/max', 'https://evil.com/in/max', 'https://linkedin.com.evil.com/in/max', 'https://www.linkedin.com/company/x', 'javascript:alert(1)', ''])
    assert.equal(linkedinUrl(bad), '', bad)
  const store = new Store(':memory:')
  const profile = saveLinkedin(store, 'https://www.linkedin.com/in/max/', parseCvText(richCv))
  assert.equal(profile.cvType, 'linkedin')
  assert.match(profile.cvName, /LinkedIn-Profil max/u)
  assert.match(profile.cvText, /Beispiel GmbH/u)
})

test('Testmodell liest Lebenslauf und LinkedIn aus', async () => {
  const { testJobs } = await import('../../../hub/runtime/job-test-model.ts')
  const signal = new AbortController().signal
  assert.equal((await testJobs.structure(richCv, signal)).erfahrung.length, 2)
  assert.ok((await testJobs.linkedin('https://www.linkedin.com/in/max/', signal)).studium.length > 0)
  await assert.rejects(testJobs.structure('Keine Überschriften hier', signal))
})

test('Layouts mit Datum in eigener Zeile, englische Überschriften und Monatsnamen werden erkannt', () => {
  const tabular = parseCvText('Berufserfahrung\n09/2025 – heute\nWerkstudentin Controlling, Nordwerk Logistik GmbH, Hamburg\n• Monatsabschlüsse\n07/2024 – 09/2024\nPraktikantin Marketing, Hafenkind Media GmbH')
  assert.equal(tabular.erfahrung.length, 2)
  assert.equal(tabular.erfahrung[0].period, '09/2025 – heute')
  assert.equal(tabular.erfahrung[1].company, 'Hafenkind Media GmbH')
  const english = parseCvText('PROFESSIONAL EXPERIENCE\nWorking Student Controlling – Nordwerk GmbH    Sep 2025 – present\n- Closing support\n\nLANGUAGES\nGerman (native), English (C1)')
  assert.equal(english.erfahrung[0].kind, 'Werkstudent')
  assert.equal(english.erfahrung[0].period, 'Sep 2025 – present')
  assert.deepEqual(english.sprachen, [{ name: 'German', level: 'Muttersprache' }, { name: 'English', level: 'C1' }])
})

test('Sprachen mit englischem Namen im Quelltext bleiben erhalten, Erfundenes nicht', () => {
  const data = readCvData({ sprachen: [{ name: 'Deutsch', level: 'Muttersprache' }, { name: 'Englisch', level: 'C1' }, { name: 'Französisch', level: 'B1' }] })
  assert.deepEqual(onlyFromSource(data, 'LANGUAGES\nGerman (native), English (C1)').sprachen.map(item => item.name), ['Deutsch', 'Englisch'])
})

test('Zugeschnittener Lebenslauf: nur wörtliche Zeilen, einheitlicher Aufbau', () => {
  const data = readCvData({ studium: [{ kind: 'Bachelor', degree: 'B.Sc. BWL', school: 'Musterhochschule', period: 'Okt 2022 - Sep 2026', note: '' }],
    erfahrung: [{ kind: 'Werkstudent', title: 'Werkstudent IT', company: 'Beispiel GmbH', period: 'Mai 2025 - heute', note: 'Prozessoptimierung mit Berichten.\nPflege der Lagerliste.\nVerbesserung mit KI.' },
      { kind: 'Ehrenamt', title: 'Nachhilfe', company: 'Musterverein', period: 'Jan 2025 - heute', note: 'Unterricht in Mathematik.' }],
    projekte: [], skills: ['SAP', 'Power BI', 'Canva'], sprachen: [{ name: 'Deutsch', level: 'Muttersprache' }] })
  const cv = renderTailoredCv(data, { stations: [{ section: 'erfahrung', index: 0, lines: ['Pflege der Lagerliste.', 'Erfundene Zeile über Python'] }, { section: 'erfahrung', index: 1, lines: [] }], skills: ['SAP', 'Excel'] })
  assert.match(cv, /A U S B I L D U N G/u)
  assert.match(cv, /Mai 2025 - heute {2}Werkstudent IT/u)
  assert.match(cv, /• Pflege der Lagerliste\./u)
  assert.doesNotMatch(cv, /Python|Prozessoptimierung/u)
  assert.match(cv, /E H R E N A M T/u)
  assert.match(cv, /SAP/u); assert.doesNotMatch(cv, /Canva|Excel/u)
  assert.match(cv, /Deutsch – Muttersprache/u)
})

/* ---------------------------------------------------------------- Vorlage, Sprache, Aktualisieren (1.5.4) */
import { refreshListings, readContact } from '../../../hub/runtime/jobs.ts'
test('Englischer Lebenslauf übersetzt Überschriften, Zeiträume und Sprachen, nutzt nur gewählte Zeilen', () => {
  const data = parseCvText('Berufserfahrung\nWerkstudent Reporting, Beispiel GmbH (Mai 2025 - heute)\n- Dashboards mit Power BI.\n\nSprachen\nDeutsch Muttersprache, Englisch C1')
  const pick = { stations: [{ section: 'erfahrung' as const, index: 0, lines: ['Dashboards mit Power BI.'], titleEn: 'Working Student Reporting', subEn: '', linesEn: ['Dashboards with Power BI.'] }], skills: [] }
  const text = renderTailoredCv(data, pick, 'en')
  assert.match(text, /P R O F E S S I O N A L/u)
  assert.match(text, /May 2025 - present/u)
  assert.match(text, /Dashboards with Power BI\./u)
  assert.doesNotMatch(text, /Dashboards mit/u)
  assert.match(renderTailoredCv(data, pick, 'de'), /B E R U F S E R F A H R U N G/u)
})
test('Stellen aktualisieren ersetzt alte Vorschläge ohne Entwurf und legt keine Dubletten an', () => {
  const store = prepared()
  const make = (n: number) => readListing({ title: 'Werkstudent ' + n, company: 'Firma ' + n, url: 'https://example.com/jobs/' + n }, 'search')!
  refreshListings(store, [make(1), make(2)], false)
  const draftFor = listListings(store).find(item => item.company === 'Firma 1')!
  saveGenerated(store, draftFor.id, 'letter', 'de', '', { coverLetter: 'Text '.repeat(30), cv: '', facts: [], questions: [] })
  refreshListings(store, [make(2), make(3)], true)
  assert.deepEqual(listListings(store).map(item => item.company).sort(), ['Firma 1', 'Firma 3'])
})
test('Kontaktdaten werden bereinigt und gespeichert', () => {
  assert.deepEqual(readContact({ name: ' Max ', linkedin: 'https://www.linkedin.com/in/max', phone: 5 }), { name: 'Max', address: '', phone: '', email: '', linkedin: 'linkedin.com/in/max' })
})

test('Server: Stellensuche nimmt „refresh“ an, die Strukturierung nicht', async () => {
  const { readFile } = await import('node:fs/promises')
  const source = await readFile(new URL('../../../hub/runtime/routes-career.ts', import.meta.url), 'utf8')
  const block = (path: string) => source.slice(source.indexOf(`'${path}'`), source.indexOf(`'${path}'`) + 260)
  assert.match(block('/api/jobs/search'), /\['refresh', 'confirm'\]/u)
  assert.doesNotMatch(block('/api/jobs/structure'), /refresh/u)
})
