import { transcribeDictation,maxDictationBytes } from '../connectors/local-dictation.ts'
import { personalProfile } from './personal-profile.ts'
import { planningSettings } from './planning-settings.ts'
import { uploadOutfitPhoto } from '../connectors/outfit-import.ts'
import { acceptance,chatMode,cloudModel,nightbot,Problem } from './settings.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { dateInBerlin,shiftDay } from './values.ts'
import {
applyCvData,editDraft,getDraft,linkedinUrl,saveLinkedin,getListing,jobState,loadJobProfile,modelJobs,profileFacts,removeCv,removeDraft,removeListing,saveCv,saveGenerated,saveJobProfile,
saveListing,setDraftApplied,startJobTask,listListings,refreshListings
} from './jobs.ts'
import { testJobs } from './job-test-model.ts'
import { exportName } from './job-export.ts'
import { cvDocx,cvPdf,letterDocx,letterPdf } from './job-layout.ts'
import { readCvFile,uploadCv } from '../connectors/cv-file.ts'
import { readDocument } from '../connectors/application-ocr.ts'
import { loadUni,saveUni,minimalOverview,reportedTotal,uniContract,uniPrompt,readExtraction } from './uni.ts'
import { runStructuredCodex } from '../adapters/codex.ts'
import { applicationHistory,deleteApplication,applicationOverview,denyApplicationSource,saveApplication,scanApplicationMails } from './applications.ts'
import { uploadApplicationImage,uploadChatDocument } from '../connectors/application-ocr.ts'
import { googleLifePilotCalendar } from './google-appointment.ts'
import { availability,validateFreeQuery } from './availability.ts'
import { body,confirmLocalChange,field,id,next,reply,type Call } from './http-input.ts'
import { google,readingChatDocument,setReadingChatDocument,store } from './live.ts'
import { analysingUni,setAnalysingUni } from './service-mail.ts'

/** Anhänge, Unirechner, Stellen und Bewerbungen. Gibt `next` zurück, wenn der Pfad nicht hierher gehört. */
export async function careerRoutes({ path, method, url, req, res }: Call) {
  if (path==='/api/chat/dictation' && method==='POST') {
    confirmLocalChange(req.headers['x-lifepilot-confirm']==='dictation')
    if (req.headers['content-type']!=='audio/mp4') throw new Problem(415,'Ungültiges Diktatformat.')
    return reply(res,200,await transcribeDictation(await uploadOutfitPhoto(req,maxDictationBytes)))
  }
  if (path === '/api/chat/attachment' && method === 'POST') {
    if (chatMode === 'disabled') throw new Problem(423, 'Der persönliche KI-Chat wartet auf seine Freigabe.')
    if (req.headers['content-type'] !== 'application/octet-stream') throw new Problem(415, 'Wähle eine PDF- oder Bilddatei.')
    confirmLocalChange(req.headers['x-lifepilot-confirm'] === 'attachment')
    if (readingChatDocument) throw new Problem(409, 'Ein Anhang wird bereits gelesen.')
    setReadingChatDocument(true)
    try { return reply(res, 200, await uploadChatDocument(req)) }
    finally { setReadingChatDocument(false) }
  }
  if (path === '/api/uni' && method === 'GET') {
    return reply(res, 200, { ...loadUni(store), model: Boolean(cloudModel) && !acceptance, study: personalProfile(store).fields.study })
  }
  if (path === '/api/uni' && method === 'POST') {
    const input = await body(req, ['data', 'revision', 'confirm'], 120_000)
    confirmLocalChange(input.confirm)
    return reply(res, 200, { ...saveUni(store, input.data, input.revision), model: Boolean(cloudModel) && !acceptance, study: personalProfile(store).fields.study })
  }
  if (path === '/api/uni/analyze' && method === 'POST') {
    if (req.headers['x-lifepilot-confirm'] !== 'uni-model') throw new Problem(403, 'Bestätige das Auslesen der Leistungsübersicht.')
    if (!cloudModel || acceptance) throw new Problem(423, 'Dafür braucht LifePilot den freigegebenen privaten Chat.')
    if (analysingUni) throw new Problem(409, 'Eine Leistungsübersicht wird bereits ausgelesen.')
    setAnalysingUni(true)
    try {
      const planOnly = url.searchParams.get('plan') === '1'   // Studienplan ohne Leistungsübersicht (Studienbeginn)
      const name = decodeURIComponent(String(url.searchParams.get('name') ?? 'Leistungsübersicht')).slice(0, 120)
      const file = planOnly ? { text: '' } : await readCvFile(await readDocument(req).catch(error => { throw error instanceof Problem && error.status === 413 ? new Problem(413, 'Die Datei darf höchstens 5 MB groß sein.') : error }), name, 20_000)
      const lines = planOnly ? '' : minimalOverview(file.text)
      if (!planOnly && !lines) throw new Problem(422, 'In der Datei sind keine Module mit Noten oder Credits erkennbar. Verwende ein Text-PDF oder ein Foto der Übersicht.')
      const current = loadUni(store).data
      const field = (key: string, fallback: string, max: number) => String(url.searchParams.get(key) ?? fallback).replace(/\p{Cc}/gu, ' ').trim().slice(0, max)
      const hints = { university: field('university', current.university, 120), program: field('program', current.program, 120), degree: field('degree', current.degree, 10),
        regulation: field('regulation', current.regulation, 80), major: field('major', current.major, 80), start: field('start', current.startTerm, 40) }
      if (planOnly && (!hints.university || !hints.program)) throw new Problem(400, 'Trag zuerst Hochschule und Studiengang ein.')
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 240_000)
      try {
        const outcome = await runStructuredCodex(uniPrompt(lines, hints), uniContract, controller.signal, raw => raw, undefined, { web: true })
        if (!outcome.result) throw new Problem(502, outcome.error ?? 'Das Modell hat nicht geantwortet.')
        return reply(res, 200, { proposed: readExtraction(outcome.result, current), lines: lines ? lines.split('\n').length : 0, reported: planOnly ? null : reportedTotal(file.text) })
      } finally { clearTimeout(timer) }
    } finally { setAnalysingUni(false) }
  }
  if (path.startsWith('/api/jobs')) {
    const offlineJobs = acceptance || nightbot
    const jobModel = offlineJobs ? testJobs : cloudModel ? modelJobs : null
    const needModel = () => { if (!jobModel) throw new Problem(423, 'Dafür braucht LifePilot den freigegebenen privaten Chat.'); return jobModel }
    if (path === '/api/jobs' && method === 'GET') return reply(res, 200, jobState(store, Boolean(jobModel), offlineJobs))
    if (path === '/api/jobs/profile' && method === 'POST') {
      const input = await body(req, ['criteria', 'contact', 'data', 'sections', 'revision', 'confirm'], 120_000)
      confirmLocalChange(input.confirm)
      return reply(res, 200, saveJobProfile(store, { criteria: input.criteria, contact: input.contact, data: input.data, sections: input.sections }, input.revision))
    }
    if (path === '/api/jobs/cv' && method === 'POST') {
      if (req.headers['x-lifepilot-confirm'] !== 'cv') throw new Problem(403, 'Bestätige die lokale Verarbeitung des Lebenslaufs.')
      const name = decodeURIComponent(String(url.searchParams.get('name') ?? 'Lebenslauf')).slice(0, 120)
      const file = await uploadCv(req, name)
      return reply(res, 200, saveCv(store, { name, type: file.type, text: file.text }))
    }
    if (path === '/api/jobs/cv/remove' && method === 'POST') {
      const input = await body(req, ['confirm'])
      confirmLocalChange(input.confirm)
      removeCv(store)
      return reply(res, 200, jobState(store, Boolean(jobModel), offlineJobs))
    }
    if (path === '/api/jobs/structure' && method === 'POST') {
      const input = await body(req, ['confirm'])
      confirmLocalChange(input.confirm)
      const model = needModel(), profile = loadJobProfile(store)
      if (!profile.cvText.trim()) throw new Problem(409, 'Lade zuerst einen Lebenslauf hoch.')
      startJobTask('structure', async signal => { applyCvData(store, await model.structure(profile.cvText, signal)) })
      return reply(res, 202, jobState(store, true, offlineJobs))
    }
    if (path === '/api/jobs/linkedin' && method === 'POST') {
      const input = await body(req, ['url', 'confirm'])
      confirmLocalChange(input.confirm)
      const model = needModel(), link = linkedinUrl(input.url)
      if (!link) throw new Problem(400, 'Gib den Link zu deinem LinkedIn-Profil an, zum Beispiel https://www.linkedin.com/in/dein-name.')
      startJobTask('linkedin', async signal => { saveLinkedin(store, link, await model.linkedin(link, signal)) })
      return reply(res, 202, jobState(store, true, offlineJobs))
    }
    if (path === '/api/jobs/search' && method === 'POST') {
      const input = await body(req, ['refresh', 'confirm'])
      confirmLocalChange(input.confirm)
      const model = needModel(), profile = loadJobProfile(store)
      if (!profile.revision) throw new Problem(409, 'Speichere zuerst deine Einstellungen.')
      if (profile.criteria.mode === 'radius' && !profile.criteria.place) throw new Problem(409, 'Gib im Profil einen Ort an oder wähle „Landesweit“.')
      const facts = profileFacts(store)
      const refresh = input.refresh === true, known = listListings(store).map(item => `${item.title} bei ${item.company}`)
      startJobTask('search', async signal => { const found = await model.search(profile, facts, signal, refresh ? known : []); store.transaction(() => refreshListings(store, found, refresh)) })
      return reply(res, 202, jobState(store, true, offlineJobs))
    }
    if (path === '/api/jobs/analyse' && method === 'POST') {
      const input = await body(req, ['input', 'confirm'], 20_000)
      confirmLocalChange(input.confirm)
      const model = needModel()
      const content = typeof input.input === 'string' ? input.input.trim() : ''
      if (content.length < 8 || content.length > 12_000) throw new Problem(400, 'Füge einen Link oder den Ausschreibungstext ein (bis 12.000 Zeichen).')
      startJobTask('analyse', async signal => { saveListing(store, await model.analyse(content, signal)) })
      return reply(res, 202, jobState(store, true, offlineJobs))
    }
    if (path === '/api/jobs/listing/remove' && method === 'POST') {
      const input = await body(req, ['id', 'confirm'])
      confirmLocalChange(input.confirm)
      removeListing(store, id(input.id))
      return reply(res, 200, jobState(store, Boolean(jobModel), offlineJobs))
    }
    if (path === '/api/jobs/generate' && method === 'POST') {
      const input = await body(req, ['listing', 'notes', 'mode', 'lang', 'confirm'], 12_000)
      confirmLocalChange(input.confirm)
      const model = needModel(), listing = getListing(store, id(input.listing)), profile = loadJobProfile(store)
      const mode = input.mode === 'letter_cv' ? 'letter_cv' as const : input.mode === 'letter' ? 'letter' as const : null
      if (!mode) throw new Problem(400, 'Wähle, was erstellt werden soll.')
      if (!profile.cvText.trim() && !Object.values(profile.cvSections).some(value => value.trim())) throw new Problem(409, 'Lade zuerst deinen Lebenslauf in den Einstellungen hoch.')
      const notes = typeof input.notes === 'string' ? input.notes.slice(0, 2000).trim() : '', lang = input.lang === 'en' ? 'en' as const : 'de' as const
      const facts = profileFacts(store)
      startJobTask('generate', async signal => {
        const result = await model.generate(listing, profile, facts, notes, mode, lang, signal)
        saveGenerated(store, listing.id, mode, lang, notes, result)
      })
      return reply(res, 202, jobState(store, true, offlineJobs))
    }
    if (path === '/api/jobs/draft' && method === 'POST') {
      const input = await body(req, ['id', 'revision', 'coverLetter', 'cvAdjusted', 'notes', 'confirm'], 60_000)
      confirmLocalChange(input.confirm)
      return reply(res, 200, editDraft(store, input))
    }
    if (path === '/api/jobs/draft/applied' && method === 'POST') {
      const input = await body(req, ['id', 'applied', 'confirm'])
      confirmLocalChange(input.confirm)
      if (typeof input.applied !== 'boolean') throw new Problem(400, 'Ungültige Angabe.')
      return reply(res, 200, setDraftApplied(store, id(input.id), input.applied))
    }
    if (path === '/api/jobs/draft/remove' && method === 'POST') {
      const input = await body(req, ['id', 'confirm'])
      confirmLocalChange(input.confirm)
      removeDraft(store, id(input.id))
      return reply(res, 200, jobState(store, Boolean(jobModel), offlineJobs))
    }
    if (path === '/api/jobs/export' && method === 'POST') {
      const input = await body(req, ['id', 'part', 'format'])
      const draft = getDraft(store, id(input.id)), listing = getListing(store, draft.listingId)
      const part = input.part === 'cv' ? 'cv' as const : 'letter' as const
      const content = part === 'cv' ? draft.cvAdjusted : draft.coverLetter
      if (!content.trim()) throw new Problem(409, 'Dafür gibt es noch keinen Text.')
      const name = exportName(listing.company, listing.title, part === 'cv' ? 'lebenslauf' : 'anschreiben')
      const format = input.format === 'pdf' ? 'pdf' : input.format === 'docx' ? 'docx' : 'txt'
      const contact = loadJobProfile(store).contact, lang = draft.lang
      const letter = { text: content, title: listing.title, company: listing.company, location: listing.location, contact, lang, today: dateInBerlin() }
      const bytes = format === 'txt' ? Buffer.from(content, 'utf8')
        : part === 'cv' ? (format === 'pdf' ? cvPdf(content, contact, lang, listing.title) : cvDocx(content, contact, lang))
        : (format === 'pdf' ? letterPdf(letter) : letterDocx(letter))
      const mime = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', txt: 'text/plain;charset=utf-8' }[format]
      return reply(res, 200, { name: name + '.' + format, mime, base64: bytes.toString('base64') })
    }
    throw new Problem(404, 'Aktion nicht gefunden.')
  }
  if (path === '/api/applications' && method === 'GET') return reply(res, 200, applicationOverview(store))
  const applicationDetail = /^\/api\/applications\/([\w-]+)\/history$/.exec(path)
  if (applicationDetail && method === 'GET') return reply(res, 200, applicationHistory(store, id(applicationDetail[1])))
  if (path === '/api/applications/save' && method === 'POST') {
    const { draft, existing, revision, source, confirm } = await body(req, ['draft', 'existing', 'revision', 'source', 'confirm'], 18000)
    confirmLocalChange(confirm)
    if (existing !== undefined && (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1)) {
      throw new Problem(400, 'Ungültiger Bewerbungsstand.')
    }
    return reply(res, 200, saveApplication(store, draft,
      existing === undefined ? undefined : { id: id(existing), revision: revision as number },
      source === undefined ? undefined : id(source)))
  }
  if (path === '/api/applications/delete' && method === 'POST') {
    const { existing, revision, confirm } = await body(req, ['existing', 'revision', 'confirm'])
    confirmLocalChange(confirm)
    if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) throw new Problem(400, 'Ungültiger Bewerbungsstand.')
    return reply(res, 200, deleteApplication(store, id(existing), revision))
  }
  if (path === '/api/applications/deny' && method === 'POST') {
    const { source, confirm } = await body(req, ['source', 'confirm'])
    confirmLocalChange(confirm)
    return reply(res, 200, denyApplicationSource(store, id(source)))
  }
  if (path === '/api/applications/scan' && method === 'POST') {
    const { confirm } = await body(req, ['confirm'])
    confirmLocalChange(confirm)
    const report = acceptance ? {
      account: 'fixture', limited: false, mails: [{
        id: 'bewerbung', from: 'Fiktives Konto', subject: 'Vielen Dank für deine Bewerbung',
        text: 'Firma: Beispieltechnik GmbH\nStelle: Werkstudent Datenanalyse\nOrt: Stuttgart\nVielen Dank für deine Bewerbung.',
        dates: [], at: null, truncated: false,
      }],
    } : await google.applicationMails()
    return reply(res, 200, { checked: report.mails.length, added: scanApplicationMails(store, report.mails, report.account, true), limited: report.limited })
  }
  if (path === '/api/applications/image' && method === 'POST') {
    if (req.headers['x-lifepilot-confirm'] !== 'image') throw new Problem(403, 'Bestätige die lokale Bilderkennung.')
    return reply(res, 200, await uploadApplicationImage(req))
  }
  if (path === '/api/skills/deadlines' && method === 'GET') {
    const through = shiftDay(dateInBerlin(), 14)
    return reply(res, 200, store.workspace.list().filter(task => task.status === 'open' && task.kind === 'task' && task.due_date && task.due_date <= through).slice(0,20))
  }
  if (path === '/api/skills/planning' && method === 'POST') {
    const values = await body(req, ['date', 'days', 'start', 'end', 'minutes', 'confirm'])
    confirmLocalChange(values.confirm)
    const query = validateFreeQuery({ date: field(values.date,10), start: field(values.start,5), end: field(values.end,5),
      days: Number(values.days), minutes: Number(values.minutes) })
    const calendar = !acceptance && google.status().some(item => item.service === 'calendar' && item.connected)
    const from = berlinInstant(query.date + 'T00:00')
    const to = berlinInstant(shiftDay(query.date,query.days) + 'T00:00')
    const targets = calendar ? [undefined, googleLifePilotCalendar(store)].filter((value,index) => index === 0 || value && value !== 'pending') : []
    const external = await Promise.all(targets.map(target => google.calendarRange(from,to,target)))
    if (external.some(result => result.limited)) throw new Problem(409,'Der Google-Zeitraum enthält zu viele Termine. Verkürze die Suche.')
    const busy = external.flatMap(result => result.events.map(item => ({
      at: item.allDay ? berlinInstant(item.start + 'T00:00') : new Date(item.start).toISOString(),
      endsAt: item.allDay ? berlinInstant(item.end + 'T00:00') : new Date(item.end).toISOString(),
    })))
    return reply(res, 200, { ...availability(store.workspace,query,Date.now(),busy,planningSettings(store)), calendar })
  }
  return next
}
