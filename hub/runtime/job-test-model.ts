import { cvForModel, parseCvText, readListing, safeUrl } from './jobs.ts'
import { hasCvData } from './job-cv.ts'
import type { JobModel } from './jobs.ts'
import { cvSectionKeys, type JobFact, type JobListing } from './job-types.ts'

/*
 * Lokales Testmodell für Testprofile und Demo: erfindet Stellen mit Beispielfirmen und baut Anschreiben ausschließlich aus Zeilen des
 * gespeicherten Lebenslaufs. Es verlässt nie den Rechner und dient den Abläufen, Tests und Screenshots mit erfundenen Daten.
 */
const firstLine = (value: string) => value.split('\n').map(line => line.trim()).find(Boolean) ?? ''
const companies = ['Beispieltechnik GmbH', 'Muster Consulting AG', 'Demo Retail SE', 'Probewerk Digital GmbH']

export const testJobs: JobModel = {
  async search(profile) {
    const { criteria } = profile
    const place = criteria.mode === 'radius' ? criteria.place : criteria.country
    const focus = criteria.focus[0] ?? 'Data Analytics'
    const contracts = criteria.contracts.length ? criteria.contracts : ['Werkstudent']
    return [0, 1, 2].flatMap(index => {
      const listing = readListing({
        title: `${contracts[index % contracts.length]} ${focus}`, company: companies[index], location: place, distanceKm: criteria.mode === 'radius' ? [4, 18, 37][index] : null,
        contract: contracts[index % contracts.length], model: criteria.models[index % Math.max(1, criteria.models.length)] ?? 'Hybrid',
        url: `https://example.com/jobs/${index + 1}`, summary: `Unterstützung im Bereich ${focus} (Beispielstelle des Testmodells).`,
        tasks: ['Auswertungen erstellen', 'Berichte vorbereiten'], requirements: [`Interesse an ${focus}`, 'Sorgfältige Arbeitsweise', 'Gute Deutschkenntnisse'],
        score: [86, 78, 71][index], reason: firstLine(profile.cvSections.studium) ? `Passt zu deinem Studium: ${firstLine(profile.cvSections.studium)}` : 'Passt zu deinen Suchkriterien.',
      }, 'search')
      return listing ? [listing] : []
    })
  },
  async analyse(input) {
    const link = safeUrl(input.trim())
    const pick = (...labels: string[]) => {
      for (const line of input.split('\n')) {
        const index = line.indexOf(':')
        if (index > 0 && labels.includes(line.slice(0, index).trim().toLowerCase())) return line.slice(index + 1).trim()
      }
      return ''
    }
    const host = link ? new URL(link).hostname.replace(/^www\./u, '') : ''
    const listing = readListing({
      title: pick('stelle', 'position', 'titel') || (link ? 'Werkstudent Data Analytics' : firstLine(input).slice(0, 120)),
      company: pick('firma', 'unternehmen') || (host ? host.split('.')[0].replace(/^./u, letter => letter.toUpperCase()) + ' GmbH' : 'Beispieltechnik GmbH'),
      location: pick('ort') || 'Musterstadt', contract: /werkstudent/iu.test(input) || link ? 'Werkstudent' : '', model: /remote/iu.test(input) ? 'Remote' : 'Hybrid', url: link,
      summary: 'Aus der Ausschreibung gelesen (Testmodell).', tasks: input.split('\n').filter(line => /^[-•*]\s/u.test(line)).map(line => line.replace(/^[-•*]\s*/u, '')).slice(0, 6),
      requirements: ['Studium mit passendem Schwerpunkt', 'Analytisches Denken', 'Gute Excel-Kenntnisse'], score: null, reason: '',
    }, 'link')
    if (!listing) throw new Error('Die Stelle konnte nicht gelesen werden. Füge den Ausschreibungstext direkt ein.')
    return listing
  },
  async structure(cvText) {
    const data = parseCvText(cvText)
    if (!hasCvData(data)) throw new Error('Im Lebenslauf wurden keine Stationen erkannt.')
    return data
  },
  async linkedin() {
    return { studium: [{ kind: 'Bachelor', degree: 'B.Sc. Wirtschaftsinformatik', school: 'Musteruniversität', period: '10/2024 - heute', note: 'Schwerpunkt Data Analytics' }],
      erfahrung: [{ kind: 'Werkstudent', title: 'Werkstudent Reporting', company: 'Beispiel GmbH', period: '2025', note: 'Wöchentliche Berichte und Dashboards' }],
      projekte: [{ title: 'Dashboard für Verkaufszahlen', note: 'SQL und Excel' }], skills: ['Excel', 'SQL', 'Power BI'], sprachen: [{ name: 'Deutsch', level: 'Muttersprache' }, { name: 'Englisch', level: 'C1' }] }
  },
  async generate(listing: JobListing, profile, facts, notes, mode) {
    const pieces: JobFact[] = []
    const take = (key: typeof cvSectionKeys[number], claim: string) => { const line = firstLine(profile.cvSections[key]); if (line) pieces.push({ claim, source: 'lebenslauf', quote: line }) }
    take('studium', 'Studium'); take('erfahrung', 'Praxiserfahrung'); take('projekte', 'Projekt'); take('skills', 'Kenntnisse')
    if (!pieces.length) { const line = firstLine(profile.cvText); if (line) pieces.push({ claim: 'Lebenslauf', source: 'lebenslauf', quote: line }) }
    const note = firstLine(notes)
    if (note) pieces.push({ claim: 'Eigene Zusatzinfo', source: 'zusatzinfo', quote: note })
    const letter = [`Sehr geehrte Damen und Herren,`, ``,
      `mit großem Interesse bewerbe ich mich als ${listing.title} bei ${listing.company}. Die Aufgaben der Stelle sprechen mich besonders an${listing.tasks[0] ? ` (${listing.tasks[0]})` : ''}.`, ``,
      ...pieces.map(piece => piece.source === 'zusatzinfo' ? `Zusätzlich möchte ich hervorheben: ${piece.quote}` : `${piece.claim}: ${piece.quote}`), ``,
      `Über ein persönliches Gespräch freue ich mich sehr.`, ``, `Mit freundlichen Grüßen`].join('\n')
    const order = ['erfahrung', 'projekte', 'skills', 'studium', 'sprachen'] as const
    const cv = mode === 'letter_cv' ? order.filter(key => profile.cvSections[key].trim()).map(key => ({ erfahrung: 'Praxiserfahrung', projekte: 'Projekte', skills: 'Skills', studium: 'Studium & Ausbildung', sprachen: 'Sprachen' })[key] + '\n' + profile.cvSections[key]).join('\n\n') || cvForModel(profile) : ''
    void facts
    return { coverLetter: letter, cv, facts: pieces }
  },
}
