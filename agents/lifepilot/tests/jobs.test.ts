import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { applicationOverview, saveApplication } from '../../../hub/runtime/applications.ts'
import {
  getDraft, listDrafts, listListings, loadJobProfile, profileFacts, readCriteria, readGenerated, readListing, removeCv, removeListing, safeUrl, saveCv, saveGenerated,
  saveJobProfile, saveListing, setDraftApplied, splitCv, unknownYears, unverifiedFacts, editDraft,
} from '../../../hub/runtime/jobs.ts'
import { testJobs } from '../../../hub/runtime/job-test-model.ts'
import { pdfDocument } from '../../../hub/runtime/job-export.ts'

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
  assert.throws(() => readGenerated({ coverLetter: letter, cv: '', facts: [{ claim: 'x', source: 'lebenslauf', quote: 'Erfunden bei Firma XY' }] }, sources, 'letter'))
  assert.throws(() => readGenerated({ coverLetter: letter + ' Seit 2019 dabei.', cv: '', facts: [{ claim: 'SQL', source: 'lebenslauf', quote: 'Excel, SQL' }] }, sources, 'letter', '2026-11-29'))
  assert.ok(readGenerated({ coverLetter: letter, cv: '', facts: [{ claim: 'SQL', source: 'lebenslauf', quote: 'Excel, SQL' }] }, sources, 'letter').coverLetter)
})

test('Ende zu Ende mit dem Testmodell: Suche, Casting, Generator, „beworben“ ohne Duplikate', async () => {
  const store = prepared()
  const profile = loadJobProfile(store), facts = profileFacts(store)
  const found = await testJobs.search(profile, facts, new AbortController().signal)
  assert.equal(found.length, 3)
  for (const item of found) saveListing(store, item)
  assert.equal(listListings(store).length, 3)
  const listings = listListings(store), listing = listings[0]
  const notes = 'Ich habe bei der Tafel Berichte geschrieben.'
  const result = await testJobs.generate(listing, profile, facts, notes, 'letter_cv', new AbortController().signal)
  const sources = { lebenslauf: profile.cvText + '\n' + Object.values(profile.cvSections).join('\n'), profil: Object.values(facts).join('\n'), zusatzinfo: notes }
  const checked = readGenerated(result, sources, 'letter_cv')
  assert.match(checked.coverLetter, /Wirtschaftsinformatik/u)
  assert.ok(checked.cv.length > 80)
  const draft = saveGenerated(store, listing.id, 'letter_cv', notes, checked)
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
  const draft = saveGenerated(store, listing.id, 'letter', '', { coverLetter: 'Text '.repeat(30), cv: '', facts: [{ claim: 'SQL', source: 'lebenslauf', quote: 'Excel, SQL' }] })
  const result = setDraftApplied(store, draft.id, true, '2026-11-29')
  assert.equal(result.created, false)
  const items = applicationOverview(store).items
  assert.equal(items.length, 1)
  assert.equal(items[0].applied_on, '2026-11-29')
})

test('PDF-Export erzeugt ein gültiges Dokument', () => {
  const pdf = pdfDocument('Sehr geehrte Damen und Herren,\n\nÄÖÜ ß – Test', 'Werkstudent')
  assert.equal(pdf.subarray(0, 5).toString('latin1'), '%PDF-')
  assert.match(pdf.toString('latin1'), /%%EOF\s*$/u)
})
