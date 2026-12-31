import type {Result} from '../../agents/lifepilot/tools/validate.ts'
import {researchPantryRecipes} from '../connectors/recipe-web.ts'
import {localRecipePreference,recipeRequest} from './recipe-preferences.ts'
import {taskBoardFromChat} from './tasks-board-chat.ts'
import {changeBoardSource,taskBoard} from './tasks-board.ts'
import { addReminder, completeReminder, dueReminderPushes, editReminder, listReminders, markReminderPushed, reminder, reminderAlerts, reminderDialog, type ReminderDraft, reminderKinds, reminderRepeats, remindersBetween, remindersOn, removeReminder, syncLinkedReminders, syncMacReminders } from './reminders.ts'
import type {CalendarWindow,ExternalConflicts} from './calendar-conflicts.ts'
import {projectFromChat} from './project-chat.ts'
import {applyProjectChange,manualProjectPlan,prepareProjectChange,prepareProjectEditor,projectOverview} from './projects.ts'
import {decideProjectMail} from './project-mail.ts'
import {extendReminders,holidayRegion} from './calendar-series.ts'
import {honorSeriesPeriod,seriesFromChat} from './calendar-series-chat.ts'
import {publicHoliday,travelDays} from './trip-windows.ts'
import {approveLectureCancellation,inboxWithLectureTargets,removeReplacedLecture,replacementTarget} from './university-calendar.ts'
import {MAX_CHAT_BODY_BYTES,MAX_CHAT_INPUT} from './model-payload.ts'
import { addTravelWardrobeItem, changeResale, fragranceList, fragrancePhoto, updateFragrance, fillFragrance, fragrancesToResearch, resaleList, saveFragrance, saveTravelWardrobe, travelWardrobe } from './wardrobe-extras.ts'
import { exchangeRate } from './currency.ts'
import { researchFragrance, normalizedFragranceQuery } from './fragrance-research.ts'
import { lookUpScent } from './fragrance-facts.ts'
import type { FragranceDraft } from './wardrobe-extras-types.ts'
import { emptyWardrobe, type OutfitChoice, type WardrobeDraft } from './outfit-types.ts'
import { garmentTitle } from './garment-title.ts'
import { bookOrderFinance,clothingOrders, changeClothingOrder, clothingPhotoTargets,orderPicture,orderItemPhoto,ordersNeedingPolicy,scanClothingOrders, updateClothingTask, updateReturnDeadline } from './clothing-orders.ts'
import { policyChecked, savePolicy } from './return-policies.ts'
import { transcribeDictation, maxDictationBytes } from '../connectors/local-dictation.ts'
import { validRecipeServings } from './recipe-portions.ts'
import { acceptGroceryRows, adoptGrocery, checkout, checkGrocery, groceryAnswer, groceryIdeas, groceryOverview, normalizeGrocery, putGrocery, removeGrocery, listRecipes, saveRecipe, checkRecipe, removeRecipe, updateRecipePortions } from './grocery.ts'
import { scanGroceries } from './grocery-scan.ts'
import { loadMapState, saveMapState } from './trip-maps-store.ts'
import { decideMailFinance, decidePayPal, paypalOverview, pendingMailFinances } from './mail-finance.ts'
import { confirmedMailAccount, enableMailCategorization, mailAccountKey, syncCategorizedMail } from './mail-sync.ts'
import { financeInsights } from './finance-insights.ts'
import { deleteFinance, financeMonth, financeOverview, saveFinance, saveFinanceSettings } from './finance.ts'
import { personalProfile, savePersonalProfile } from './personal-profile.ts'
import { planningSettings, savePlanningSettings, knownBlocks } from './planning-settings.ts'
import { suggestBlocks, type CalendarSample } from './planning-suggestions.ts'
import type { WeekBlock } from './planning-types.ts'
import { searchPlanningPlaces } from '../connectors/place-search.ts'
import { eventPlace, eventPlaces, knownPlaces, saveEventPlace, transitPoints } from './event-places.ts'
import { answerWay, planWays, type WayState, type WayTools } from './chat-ways.ts'
import { appointmentRepeats, createAppointment, dueEventAlerts, markEventAlert } from './appointments.ts'
import { grocerySettings, saveGrocerySettings, groceryDiets, groceryAllergies, groceryDislikes } from './grocery-settings.ts'
import { createTripGuide, GUIDE_MS } from './trip-guide.ts'
import { fallbackTitles, refreshDays, rewriteActivities } from './trip-titles.ts'
import { reviewSubscriptions } from './subscription-review.ts'
import { startDepotNews } from './depot-news.ts'
import { depotState, imageFormat, importHoldings, recognizeDepot, removeHolding, removeSnapshot, saveHolding, searchInstruments, searchQuery, startRefresh } from './depot.ts'
import { newsState, refreshNews, savePreferences, startNews } from './news.ts'
import { newsCard, newsStale, newsWish, waitingForNews } from './chat-news.ts'
import { previewTripChange, decideTripChange, tripOfferRun } from './trip-chat-change.ts'
import { trips, trip, previewTrip, chatTripPreview, generateTripPreview, saveTrip, changeTrip, tripDateChange, readTripPreview, removeSavedTrip } from './trips.ts'
import { travelWindows } from './trip-windows.ts'
import { completeTripMedia, destinationPicture, loadTripMedia, mediaRunning, missingPictures, travelPicture, tripMedia } from './trip-media.ts'
import { askPhrases, chatPhrases, phraseTrip, removePhrase, savePhrases, tripPhrases } from './trip-phrases.ts'
import { addTripDocument, documentLimit, removeTripDocument, tripDocument, tripDocuments } from './trip-documents.ts'
import { attachMailBookings, decideMailBooking, markSearched, openMailBookings, scanBookingMails, searchedRecently } from './trip-mail.ts'
import { translatedCategory, type TripExtras } from './trip-extra-types.ts'
import { imageType } from '../connectors/travel-pictures.ts'
import { tripCalendarTitle } from './trip-types.ts'
import {searchTripAddresses,searchTripPlaces} from '../connectors/trip-places.ts'
import { chatWhen } from './chat-when.ts'
import { forModel, lookup, type LookupTools } from './chat-lookup.ts'
import { presetOf } from './chat-presets.ts'
import type { LocalReply } from './chat-local.ts'
import { cityOf, weatherFromChat } from './weather-chat.ts'
import { backupState, dailyBackup } from './backups.ts'
import { fetchOutfitWeather, outfitLocation, weekForecast } from '../connectors/outfit-weather.ts'
import { outfitGarment, productWardrobeFields, textProductColor } from './outfit-fields.ts'
import { matchProductPhoto } from './outfit-catalog.ts'
import { analyzeOutfitPhoto, cropPhoto, prepareFullOutfitPhoto, wornKind } from '../connectors/outfit-vision.ts'
import { styleLooks } from './outfit-stylist.ts'
import { findPackshots, largerImage, type GarmentQuery } from '../connectors/garment-finder.ts'
import { OutfitStudio, outfitOverview, saveWardrobe, saveStyle, attachOutfitPhoto, detachOutfitPhoto, originalPhoto, outfitPhoto, restoreOutfitPhoto, voteLook, removeOutfitData, lookPhoto, saveLookPhoto, removeLookPhoto, assignLookPieces } from './outfits.ts'
import { inspectProduct, importProductPhoto, keepSearches, searchProductImages, searchProductPages, photoMime, uploadOutfitPhoto, outfitUploadLimit } from '../connectors/outfit-import.ts'
import { createServer as createSocketServer } from 'node:net'
import { adapterToken, prepareAdapterSocket } from './local-adapter.ts'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { createHash, randomBytes, timingSafeEqual, randomUUID } from 'node:crypto'
import { chmodSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { notifyMac } from '../connectors/mac-notify.ts'
import { briefingMessage, clockOf, dayPlan, localAppointments, weekReview, withTransit, type PlanEntry } from './day-plan.ts'
import { upcoming } from './day-plan-shared.ts'
import { phoneRun } from './phone-chat.ts'
import { fetchTransit, searchStops } from '../connectors/transit.ts'
import { join } from 'node:path'
import { acceptance, audit, chatMode, cloudModel, data, fixtures, host, MAX_INPUT, MODEL_MS, nightbot, origin, port, Problem, root, secretPath, probeSecretPath, version } from './settings.ts'
import { partCommand, Store, type Channel } from './store.ts'
import { connectors } from '../connectors/catalog.ts'
import { GoogleConnector, googleService, type GoogleEvent } from '../connectors/google.ts'
import { MacCalendar, holidayCalendar, macCalendarBridge } from '../connectors/mac-calendar.ts'
import { analyzeCodexImage, analyzeCodexPieces } from '../adapters/codex-image.ts'
import { codexInstalled, runCodex } from '../adapters/codex.ts'
import { claudeAvailable } from '../adapters/claude.ts'
import { modelChoice, modelFor, modelProvider, setAreaModel, setModelProvider } from '../adapters/model-choice.ts'
import { providerNames } from './model-areas.ts'
import { agentDirectory, type DirectoryEvent, type GoogleStatus } from './agent-directory.ts'
import { analyseMessage, severalRequests } from './message-analysis.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import type { TaskPatch, Step } from './workspace.ts'
import { bounded, dateInBerlin, isDate, mondayOf, shiftDay } from './values.ts'
import {
  applyCvData, editDraft, getDraft, linkedinUrl, saveLinkedin, getListing, jobState, loadJobProfile, modelJobs, profileFacts, readGenerated, removeCv, removeDraft, removeListing, saveCv, saveGenerated, saveJobProfile,
  saveListing, setDraftApplied, startJobTask, readCriteria, listListings, refreshListings,
} from './jobs.ts'
import { testJobs } from './job-test-model.ts'
import { exportName } from './job-export.ts'
import { cvDocx, cvPdf, letterDocx, letterPdf } from './job-layout.ts'
import { readCvFile, uploadCv } from '../connectors/cv-file.ts'
import { readDocument } from '../connectors/application-ocr.ts'
import { listReplies, replyById, decideReply, saveSuggestions, replyContract, replyPrompt } from './reply-mail.ts'
import { loadUni, saveUni, minimalOverview, reportedTotal, uniContract, uniPrompt, readExtraction } from './uni.ts'
import { runStructuredCodex } from '../adapters/codex.ts'
import { applicationHistory, deleteApplication, applicationOverview, denyApplicationSource, saveApplication, scanApplicationMails } from './applications.ts'
import { importCalendar, importedKeys, type ExternalItem } from './calendar-import.ts'
import { recognizeDocument, uploadApplicationImage, uploadChatDocument } from '../connectors/application-ocr.ts'
import { finishAppointmentChange, googleLifePilotCalendar, pendingTripBlocks, queueAppointmentChange, syncApprovedAppointment, syncTripBlock } from './google-appointment.ts'
import { refreshInbox, planRefreshedInbox, readInboxFeed } from './refresh-inbox.ts'
import { displayColor } from './garment-color.ts'
import { outfitCalendarContext } from './outfit-calendar.ts'
import type { Outfit } from './outfit-types.ts'
import { phoneAppointments, phoneLook, readyOccasions, type ReadyLook } from './mobile-snapshot.ts'
import { canPaint, paintGarment } from '../adapters/codex-paint.ts'
import { garmentBrand } from './garment-brand.ts'
import { quickProducts } from '../connectors/product-search.ts'
import { Mobile } from './mobile.ts'
import type { Area, Extras } from './mobile-snapshot.ts'
import { scanInbox, decideInbox, inboxProposal, inboxWindows, clothingDemoMail,mailDemoFixtures, readGmailPage } from './inbox.ts'
import { classifyMail, inboxLabelNames, mailCategoryNames, type MailClassificationCategory } from '../../agents/lifepilot/tools/classify-mail.ts'
import { explicitCategory, isCategory, suggestCategory } from './categories.ts'
import { availability, validateFreeQuery } from './availability.ts'

process.umask(0o077)
const assets = new Map([
  ['/', { file: 'hub/ui/index.html', type: 'text/html; charset=utf-8' }],
  ['/app.css', { file: 'hub/ui/app.css', type: 'text/css; charset=utf-8' }],
  ['/app.js', { file: 'dist/app.js', type: 'text/javascript; charset=utf-8' }],
])
const manifest = JSON.parse(readFileSync(join(root, 'agents/lifepilot/manifest.json'), 'utf8'))
const google = new GoogleConnector(data, origin)
// Eigener Port je Profil; im persönlichen Profil 45188. Startet nur, wenn der iPhone-Zugriff eingerichtet ist.
const mobile = new Mobile(data, root, port + 51, () => store)
// Aufträge vom iPhone werden zu normalen Chat-Anfragen; Änderungen daraus bestätigst du wie gewohnt am Mac.
mobile.connect({
  ask: text => store.create(text.slice(0, 600), 'lifepilot', randomUUID(), 'ui').id,
  answers: asks => asks.flatMap(entry => {
    try {
      const view = store.present(store.run(entry.run)), result = view.followups.at(-1)?.previousResult ?? view.result
      const answer = [result?.summary ?? '', ...(result?.questions ?? [])].filter(Boolean).join(' ')
      const state = view.state === 'review' ? 'Wartet auf dein OK am Mac' : view.state === 'accepted' ? 'Erledigt' : view.state === 'failed' ? 'Fehlgeschlagen' : view.state === 'cancelled' ? 'Abgebrochen' : 'In Arbeit'
      return [{ text: entry.text, at: entry.at, state, answer }]
    } catch { return [] }
  }),
  // Pilot-Chat vom iPhone: dieselben Wege wie der Chat am Mac. Sichtbar sind nur Aufträge, die das iPhone selbst begonnen hat.
  chat: async (request, own, shared) => {
    if (chatMode === 'disabled') throw new Problem(423, 'Der Pilot-Chat ist am Mac noch nicht freigegeben.')
    const model = cloudModel ? providerNames[modelFor('chat').provider] : 'LifePilot (lokal)'
    const show = (key: string) => phoneRun(store.present(store.run(key)) as never, model, googleWritable(), store.parts(key) as never, shared)
    const mine = (key: string) => { if (!own.includes(key) && !own.includes(store.parentOf(key) ?? '')) throw new Problem(404, 'Dieser Auftrag ist am iPhone nicht verfügbar.'); return key }
    if (request.op === 'send') {
      if (request.run) { store.followup(mine(request.run), request.text, randomUUID(), request.turn!, 'ui', false); const parent = store.parentOf(request.run); return parent ? { run: show(parent), started: parent } : { run: show(request.run), started: request.run } }
      const made = store.create(request.text, 'lifepilot', randomUUID(), 'ui', false, request.note, false, request.previous ? mine(request.previous) : null)
      return { run: show(made.id), started: made.id }
    }
    if (request.op === 'view') return { runs: request.runs.filter(key => own.includes(key)).flatMap(key => { try { return [show(key)] } catch { return [] } }) }
    if (request.op === 'list') return { runs: own.slice(-15).reverse().flatMap(key => { try { return [show(key)] } catch { return [] } }) }
    if (request.op === 'cancel') { store.cancel(mine(request.run), 'ui'); syncWorker(); return { run: show(request.run) } }
    // Reiseänderung wie am Mac: Vorschlag holen (Ja/Nein oder Reise wählen) und entscheiden; nur für eigene Aufträge.
    if (request.op === 'trip') {
      const view = store.present(store.run(mine(request.run)))
      return { run: show(request.run), trip: await previewTripChange(store, request.run, view.turn, request.trip, cloudModel ? rewriteActivities : undefined) }
    }
    if (request.op === 'tripDecide') {
      if (tripOfferRun(request.offer) !== mine(request.run)) throw new Problem(410, 'Die Bestätigung ist abgelaufen. Lass die Änderung neu vorschlagen.')
      return { run: show(request.run), trip: await decideTripFromChat(request.offer, request.approved) }
    }
    // Vorgeschlagener E-Mail-Durchlauf: derselbe Abruf wie der Knopf am Mac, nur für einen eigenen Auftrag, der ihn vorschlägt.
    if (request.op === 'inbox') {
      const view = store.present(store.run(mine(request.run)))
      if (view.state !== 'review' || view.result?.skill !== 'inbox_refresh') throw new Problem(409, 'Dieser Auftrag schlägt keinen E-Mail-Durchlauf vor.')
      if (scanningInbox) throw new Problem(409, 'Ein Mail-Durchlauf läuft bereits.')
      scanningInbox = true
      try {
        const done = await refreshInbox(store, google, acceptance, false, false)
        await planRefreshedInbox(store, google, acceptance).catch(() => undefined)
        return { run: show(request.run), note: `${done.checked} Mails geprüft, ${done.added} neu im Posteingang.` + (done.limited ? ' Der Abruf hat sein Limit erreicht.' : '') }
      } finally { scanningInbox = false }
    }
    // Bei einem Teilauftrag zeigt das iPhone weiter die ganze Nachricht.
    const shown = store.parentOf(mine(request.run)) ?? request.run
    const result = await decideRun(mine(request.run), request.approval, request.decision, request.google === true, request.overlapToken, 'ui') as { calendarConfirmation?: { token: string, conflicts: { title: string, at: string }[], incomplete: boolean } }
    if (result.calendarConfirmation) return { run: show(shown), overlap: { token: result.calendarConfirmation.token, incomplete: result.calendarConfirmation.incomplete,
      conflicts: result.calendarConfirmation.conflicts.slice(0, 5).map(item => ({ title: String(item.title).slice(0, 120), at: String(item.at).slice(0, 16) })) } }
    return { run: show(shown) }
  },
  places: query => acceptance ? Promise.resolve([]) : searchPlanningPlaces(query),
  // Kassenbon vom iPhone: nur lokale Texterkennung auf dem Mac, kein Bild an ein Modell.
  receipt: async photo => {
    const scan = await scanGroceries(photo, true, false, false)
    return { cents: scan.totalCents ?? null, date: scan.date ?? null, rows: scan.rows.map(row => row.name).slice(0, 30) }
  },
  // Sprachnachricht vom iPhone: dieselbe lokale Apple-Spracherkennung wie am Mac, die Aufnahme wird danach gelöscht.
  dictate: audio => transcribeDictation(audio),
  // Anhang vom iPhone: wie am Mac nur lokal gelesen (Text aus PDF oder Bild bzw. Artikel aus einem Vorratsfoto); die Datei wird nicht gespeichert.
  attach: async (file, kind) => {
    if (kind === 'photo') {
      const scan = await scanGroceries(file, false, false, false)
      const text = scan.text || scan.rows.map(item => [item.name, item.quantity, item.status === 'low' ? 'wird knapp' : ''].filter(Boolean).join(' · ')).join('\n')
      if (!text.trim()) throw new Problem(422, 'Auf dem Foto waren keine Artikel klar erkennbar.')
      return { text: text.slice(0, 3500) }
    }
    const text = await recognizeDocument(file, true)
    if (!text.trim()) throw new Problem(422, 'Die Datei enthält keinen lesbaren Text.')
    return { text }
  },
  // Kleidungsstück vom iPhone: nur lokal freistellen und erkennen, kein Modell. Mit Person im Bild wird nichts angeboten und nichts behalten.
  garment: async file => {
    const { draft, photo, personFree } = await analyzeOutfitPhoto(file)
    const fields = { ...draft, ...outfitGarment(draft.name ?? '') }
    const seen = { name: fields.name ?? '', category: fields.category ?? '', garmentType: fields.garmentType ?? '', color: displayColor(fields.color ?? '').label, brand: fields.brand ?? '', size: fields.size ?? '' }
    return personFree ? { draft: seen, person: false, photo, token: stageOutfitPhoto(photo) } : { draft: seen, person: true }
  },
  garmentPhoto: token => { try { const photo = preparedPhoto(id(token)), entry = preparedPhotos.get(token); preparedPhotos.delete(token); return { photo, origin: entry?.origin ?? 'own', ...(entry?.original && { original: entry.original }) } } catch { return undefined } },
  pieces: async photo => (await photoPieces(photo)).map(({ draft, photoToken, clean }) => ({ token: photoToken, photo: preparedPhoto(photoToken), clean,
    draft: { name: draft.name ?? '', category: draft.category ?? '', garmentType: draft.garmentType ?? '', color: displayColor(draft.color ?? '').label, brand: draft.brand ?? '' } })),
  dayLook: async () => { const day = await dayLook(); return day && { proposal: day.proposal, look: phoneLook(day.look) } },
  readyLooks: async () => readyLooks(),
  voted: () => { today = undefined; ready = undefined }, paint: canPaint,
  // Outfit-Bereich am iPhone: dieselben Wege wie am Mac, mit denselben Grenzen (Modell bekommt nur Angaben zu Teilen, die Suche nur den Suchtext).
  outfit: async request => {
    if (request.op === 'looks') {
      const context = request.event ? outfitCalendarContext(request.event.title, request.event.start ? berlinInstant(request.date + 'T' + request.event.start) : undefined, request.event.category) : undefined
      const occasion = request.occasion || context?.occasion || '', home = weatherPlace()
      const place = request.weather && !request.trip && request.date <= shiftDay(dateInBerlin(), 15) && outfitLocation(home) ? home : undefined
      const style = request.style ?? context?.style, daypart = request.daypart ?? context?.daypart
      const result = await composeOutfit({ mode: request.required.length ? 'anchor' : occasion ? 'occasion' : 'inspiration', occasion, required: request.required, date: request.date, variant: 0,
        ...(style && { style }), ...(daypart && { daypart }), ...(context?.time && { time: context.time }), ...(place && { place }), ...(request.trip && { tripId: request.trip }) }, false, true)
      return { looks: [result, ...(result.more ?? [])].map(({ look, proposal }) => ({ proposal, look: phoneLook(look) })) }
    }
    if (request.op === 'swap') { const made = outfits.swap(store, request.proposal, request.item); return { looks: [{ proposal: made.proposal, look: phoneLook(made.look) }] } }
    if (request.op === 'paint') {
      const token = await paintProduct(request.token || undefined, request.item || undefined, request.part)
      return { found: [{ token, photo: preparedPhoto(token), name: '', brand: '', detail: '', draft: {} }] }
    }
    if (findingPhotos >= 2) throw new Problem(429, 'Es läuft schon eine Suche. Versuche es gleich erneut.')
    findingPhotos++
    try {
      if (request.op === 'scents') {
        phoneScents.clear()
        return { found: (await searchFragrances(request.query)).map(({ draft, photoToken }) => { phoneScents.set(photoToken, draft)
          return { token: photoToken, photo: preparedPhoto(photoToken), name: draft.name, brand: draft.brand, detail: [draft.containerMl && draft.containerMl + ' ml', draft.profile, draft.occasions.join(', ')].filter(Boolean).join(' · '), draft: {} } }) }
      }
      const seen = (draft: Partial<WardrobeDraft>) => ({ name: draft.name ? garmentTitle({ ...emptyWardrobe, ...draft }) : '', category: draft.category ?? '', garmentType: draft.garmentType ?? '', color: displayColor(draft.color ?? '').label, brand: draft.brand ?? '' })
      if (request.op === 'link') {
        const page = await readProduct(request.address, undefined, true), token = 'photoToken' in page ? page.photoToken : ''
        if (!page.name) throw new Problem(422, 'Die Seite liefert keine Produktangaben. Such nach dem Namen oder leg das Teil ohne Bild ab.')
        const draft = seen({ ...page.draft, name: page.name })
        return { found: [{ token, ...(token && { photo: preparedPhoto(token) }), name: draft.name, brand: draft.brand || garmentBrand({ name: page.name, source: request.address }), detail: '', draft }] }
      }
      return { found: (await searchProducts(request.name, request.brand)).map(hit => ({ token: hit.photoToken, photo: preparedPhoto(hit.photoToken), name: hit.name, brand: hit.draft.brand ?? '', detail: hit.branded ? '' : new URL(hit.source).hostname.replace(/^www\d?\./u, ''), draft: seen({ ...hit.draft, name: hit.name }) })) }
    } finally { findingPhotos-- }
  },
  saveLook: (proposal, own) => {
    if (own && !outfits.has(proposal)) outfits.own(store, proposal, own.pieces, own.occasion, own.style)
    outfits.save(store, proposal)
  },
  saveScent: token => { const draft = phoneScents.get(token); if (!draft) throw new Problem(409, 'Der Dufttreffer ist abgelaufen. Such den Duft bitte noch einmal.'); keepFragrance(token, draft); phoneScents.delete(token) },
  // Widget am Home-Bildschirm: das Wichtigste von heute, ohne Orte, Adressen oder Notizen.
  widget: () => widgetData(),
  // Siri: „Wann muss ich los?“ als ein kurzer Satz, ohne Orte oder Adressen.
  speak: async () => {
    const overview = await dayOverview(), now = new Date(), next = upcoming(overview.today, now)[0]
    if (next) return `Los um ${clockOf(next.leave)} ${next.to}, für ${next.title} um ${clockOf(next.start)}.`
    const first = overview.tomorrow.departures.find(entry => !entry.later)
    if (overview.tomorrow.wake && first) return `Heute musst du nirgends mehr los. Morgen aufstehen um ${clockOf(overview.tomorrow.wake)}, los um ${clockOf(first.leave)} ${first.to}.`
    return 'Heute und morgen steht kein Weg an.'
  },
})
keepSearches(join(data,'bildersuche.json'))
const outfits = new OutfitStudio()
const tripCalendarJobs = new Set<string>()
let subscriptionReviewRunning = false
const preparedPhotos = new Map<string,{ photo:Buffer, expires:number, origin:'own'|'web', fragranceSource?:string,
  /** Bei gezeichneten Produktbildern: das echte Foto. Bei Ausschnitten: das Rohbild als bessere Vorlage. */ original?:Buffer, raw?:Buffer }>()
function preparedPhoto(key: string) {
  const match = preparedPhotos.get(key)
  if (match && match.expires > Date.now()) return match.photo
  preparedPhotos.delete(key)
  throw new Problem(410,'Die Bildvorschau ist abgelaufen. Wähle die Quelle erneut.')
}
function stageOutfitPhoto(photo: Buffer, origin:'own'|'web'='own',fragranceSource?:string,more:{original?:Buffer,raw?:Buffer}={}) {
  for (const [key,entry] of preparedPhotos) if (entry.expires <= Date.now()) preparedPhotos.delete(key)
  const oldest = preparedPhotos.keys().next()
  if (preparedPhotos.size >= 60 && !oldest.done) preparedPhotos.delete(oldest.value)
  const key = randomUUID()
  preparedPhotos.set(key,{photo,origin,fragranceSource,...more,expires:Date.now()+30*60_000})
  return key
}
/** Alle Teile auf einem Foto: das Modell nennt sie samt Lage, ausgeschnitten wird je Teil auf dem Mac. Fotos mit Personen gehen nicht hinaus. */
async function photoPieces(upload:Buffer) {
  confirmCodexImage(true)
  const whole=await prepareFullOutfitPhoto(upload)
  if (!(await analyzeOutfitPhoto(whole)).personFree) throw new Problem(422,'Auf dem Foto ist eine Person. Fotografiere nur die Kleidung.')
  const seen=await analyzeCodexPieces(whole)
  if (!seen.length) throw new Problem(422,'Auf dem Foto war kein Kleidungsstück klar erkennbar.')
  const crops=await cropPhoto(whole,seen.map(piece=>piece.box))
  return Promise.all(seen.map(async ({draft},index)=>{
    const cut=await analyzeOutfitPhoto(crops[index]).catch(()=>undefined), raw=crops[index]
    return {draft:{...draft,...outfitGarment(draft.name ?? '')},clean:Boolean(cut?.clean),photoToken:stageOutfitPhoto(cut?.photo ?? raw,'own',undefined,{raw})}
  }))
}
/** Produktbild zeichnen lassen. Vorlage ist immer das echte Foto; das Ergebnis liegt bereit, bis es bestätigt wird. */
async function paintProduct(token:string|undefined,item:string|undefined,part:string) {
  const entry=token ? (preparedPhoto(id(token)),preparedPhotos.get(token)) : undefined
  const saved=item ? outfitOverview(store).wardrobe.find(piece=>piece.id===item) : undefined
  const stored=item ? originalPhoto(store,id(item)) ?? outfitPhoto(store,id(item)) : undefined
  const original=entry ? entry.original ?? entry.photo : stored && Buffer.from(stored.photo)
  if (!original) throw new Problem(404,'Zu diesem Teil gibt es noch kein Foto.')
  const source=entry?.raw ?? original
  // Ohne Farbnamen: der Ton kommt aus dem Foto, ein ungenauer Name würde ihn verfälschen.
  const text=field(saved ? garmentTitle(saved) : part,160)
  const origin=entry ? entry.origin : saved?.photoOrigin==='web' ? 'web' : 'own'
  if (origin==='own' && !(await analyzeOutfitPhoto(source)).personFree) throw new Problem(422,'Auf dem Foto ist eine Person. Fotografiere nur die Kleidung.')
  const drawn=await paintGarment(source,photoMime(source)==='image/png' ? 'png' : 'jpeg',text || 'Kleidungsstück')
  const {photo,personFree}=await analyzeOutfitPhoto(drawn)
  if (!personFree) throw new Problem(502,'Das gezeichnete Bild war nicht brauchbar. Versuche es noch einmal.')
  return stageOutfitPhoto(photo,origin,undefined,{original,...(entry?.raw && {raw:entry.raw})})
}
let today: { key:string, look:Outfit, proposal:string, at:number } | undefined
/** Outfit des Tages: einmal am Tag lokal gewählt, passend zum ersten Termin mit Anlass und zum Wetter am Wohnort. Ohne Modell. */
async function dayLook() {
  const date=dateInBerlin(), wardrobe=outfitOverview(store,acceptance).wardrobe.filter(item=>!item.orderState&&!item.saleState), key=date+'|'+wardrobe.map(item=>item.id).join()
  if (!wardrobe.some(item=>item.category==='top') || !wardrobe.some(item=>item.category==='bottom')) return undefined
  if (today?.key===key && Date.now()-today.at<12*3600_000) { today.proposal=outfits.keep(today.proposal,today.look); return today }
  const google_=acceptance ? [] : await google.calendarRange(berlinInstant(date+'T00:00'),berlinInstant(shiftDay(date,1)+'T00:00')).then(result=>result.events.filter(event=>!event.allDay).map(event=>({title:event.title,at:event.start,category:undefined as string|undefined})),()=>[])
  const events=[...phoneAppointments(store).filter(event=>event.day===date&&event.start).map(event=>({title:event.title,at:berlinInstant(date+'T'+event.start),category:event.category as string|undefined})),...google_].sort((left,right)=>Date.parse(left.at)-Date.parse(right.at))
  // Fürs Training zählt die Sportkleidung, nicht das Outfit des Tages.
  const contexts=events.map(event=>outfitCalendarContext(event.title,event.at,event.category)).filter(entry=>!entry.occasion.startsWith('Sport')), found=contexts.find(entry=>!entry.occasion.startsWith('Alltag')) ?? contexts[0]
  // Nur die Art des Anlasses, nie der Termintitel: das Outfit steht auch am iPhone, wenn der Kalender dort nicht freigegeben ist.
  const context=found && {...found,occasion:found.occasion.split(' · ')[0]}
  const home=weatherPlace(), weather=!acceptance && outfitLocation(home) ? await fetchOutfitWeather(home,date).catch(()=>undefined) : undefined
  const set=outfits.compose(store,{mode:context?.occasion ? 'occasion' : 'inspiration',occasion:context?.occasion ?? '',required:[],date,variant:0,...(context?.style && {style:context.style}),...(context?.daypart && {daypart:context.daypart}),...(context?.time && {time:context.time})},'',weather)
  if (!set.looks.length) return undefined
  const look={...set.looks[0],title:'Outfit des Tages'}
  today={key,look,proposal:outfits.keep(randomUUID(),look),at:Date.now()}
  return today
}
let ready: { key:string, list:ReadyLook[] } | undefined
/** Vorbereitete Looks fürs iPhone ohne Verbindung: je Anlass drei, dazu je kommender Reise aus dem Koffer. Rein lokal, ohne Modell. */
async function readyLooks():Promise<ReadyLook[]> {
  const date=dateInBerlin(), wardrobe=outfitOverview(store,acceptance).wardrobe.filter(item=>!item.orderState&&!item.saleState)
  if (!wardrobe.some(item=>item.category==='top') || !wardrobe.some(item=>item.category==='bottom')) return []
  const trips=store.db.prepare("SELECT id FROM trips WHERE json_extract(plan,'$.draft.end')>=? ORDER BY json_extract(plan,'$.draft.start') LIMIT 2").all(date).map(row=>String(row.id)).filter(trip=>travelWardrobe(store,trip).length>1)
  const key=[date,wardrobe.map(item=>item.id).join(),...trips.map(trip=>trip+':'+travelWardrobe(store,trip).join())].join('|')
  if (ready?.key===key) return ready.list
  const home=weatherPlace(), weather=!acceptance && outfitLocation(home) ? await fetchOutfitWeather(home,date).catch(()=>undefined) : undefined
  const list=[...readyOccasions.map(kind=>({kind,trip:''})),...trips.map(trip=>({kind:'',trip}))].flatMap(({kind,trip})=>{
    try {
      const set=outfits.compose(store,{mode:kind ? 'occasion' : 'inspiration',occasion:kind,required:[],date,variant:0,...(trip && {tripId:trip})},'',trip ? undefined : weather)
      return set.looks.slice(0,3).map((look,index)=>({proposal:randomUUID(),kind,...(trip && {trip}),look:{...phoneLook(set.scents.length ? {...look,fragrance:set.scents[index%set.scents.length]} : look),day:'',weather:''}}))
    } catch (error) { if (error instanceof Problem) return []; throw error }
  })
  ready={key,list}
  return list
}
/** Looks zusammenstellen, für den Mac und das iPhone auf demselben Weg. */
async function composeOutfit(query:unknown,useCalendar:boolean,stylist:boolean):Promise<OutfitChoice> {
  if (!query || typeof query!=='object' || Array.isArray(query)) throw new Problem(400,'Ungültige Outfit-Eingabe.')
  const values = query as Record<string,unknown>
  if (values.date !== undefined && !isDate(values.date)) throw new Problem(400,'Wähle ein gültiges Datum.')
  if (values.place !== undefined && !outfitLocation(values.place)) throw new Problem(400,'Gib eine Stadt oder Postleitzahl ein.')
  const date=values.date as string | undefined ?? dateInBerlin()
  const place=values.place as string | undefined
  outfitOverview(store, acceptance)
  let calendarOccasion = ''
  if (useCalendar) {
    if (acceptance) throw new Problem(409,'In diesem Testprofil sind keine Kalender verbunden.')
    const { events } = await google.calendarRange(berlinInstant(date+'T00:00'),berlinInstant(shiftDay(date,1)+'T00:00'))
    calendarOccasion = events[0]?.title.replace(/[\x00-\x1f\x7f]/gu,' ').trim().slice(0,110) ?? ''
  }
  const weather = place ? await fetchOutfitWeather(place,date).catch(reason=>{
    if (!(reason instanceof Problem) || reason.status<429) throw reason
    return undefined
  }) : undefined
  const cached=values.tripId===undefined ? undefined : trip(store,id(values.tripId)).packingTemperature
  const temperature=values.temperature ?? (cached!==undefined && cached>=-40 && cached<=50 ? cached : undefined)
  if (!stylist) return outfits.generate(store,{...values,date,temperature},calendarOccasion,weather)
  const set=outfits.compose(store,{...values,date,temperature},calendarOccasion,weather)
  // Nur die Art des Anlasses geht an das Modell, nie der Wortlaut oder ein Kalendertitel.
  const picked=cloudModel ? await styleLooks(set.looks,outfitOverview(store).wardrobe,{occasion:set.occasionKind,temperature:set.temperature,wet:set.wet,
    daypart:typeof values.daypart==='string' ? values.daypart : undefined},runStructuredCodex).catch(()=>undefined) : undefined
  const [first,...more]=(picked ?? set.looks.slice(0,4)).map((look,index)=>outfits.propose(set.scents.length ? {...look,fragrance:set.scents[index%set.scents.length]} : look))
  return {...first,more,styled:Boolean(picked)}
}
/** Einfache Suche nach Name und Marke. */
async function searchProducts(text:string,wantedBrand:string) {
  // Wer Herrenteile im Schrank hat, bekommt keine Damenmode vorgeschlagen und umgekehrt. Die Einordnung bleibt auf dem Mac.
  const owned=outfitOverview(store).wardrobe.map(entry=>entry.name).join(' '), women=/\b(?:damen\w*|women'?s?|ladies|frauen)\b/iu, men=/\b(?:herren\w*|men'?s?|männer)\b/iu
  const other=women.test(text)||men.test(text) ? undefined : men.test(owned)&&!women.test(owned) ? women : women.test(owned)&&!men.test(owned) ? men : undefined
  return (await quickProducts(text,other,wantedBrand)).map(({name,source,photo,color,product,branded}) => {
    const page=product?.name && outfitGarment(product.name)?.category===outfitGarment(name)?.category ? product : undefined, found=page?.name || name
    // „T-Shirt von shop.de“ oder ein Artikeltitel sind keine Namen: dann gilt der eigene Suchtext.
    const title=/\w\.(?:com|de|net|eu|at|ch|co|uk|fr|it|nl|shop|store)\b|[?!]/iu.test(found) ? text : found
    const metadata:Partial<WardrobeDraft>={...page?.draft}
    if (page && !textProductColor(page.name) && !metadata.color) metadata.color=textProductColor(name)
    const draft=productWardrobeFields(title,page?.description,text,metadata,color)
    return { name:title, source, branded, colors:page?.colors, sizes:page?.sizes, draft:{...draft,brand:branded ? wantedBrand : garmentBrand({name:title,brand:draft.brand,source})}, photoToken:stageOutfitPhoto(photo,'web') }
  })
}
async function searchFragrances(query:string) {
  const profiles=await researchFragrance(query), deadline=Date.now()+12_000
  return (await Promise.all(profiles.slice(0,6).map(async ({draft,images}) => {
    const image=await prepareProductImage(images,deadline,true).catch(()=>undefined)
    return image ? [{draft,photoToken:stageOutfitPhoto(image.photo,'web',draft.source)}] : []
  }))).flat().slice(0,6)
}
function keepFragrance(key:string,draft:unknown) {
  const image=preparedPhoto(key), source=preparedPhotos.get(key)?.fragranceSource
  if (!source || !draft || typeof draft!=='object' || Array.isArray(draft)) throw new Problem(400,'Wähle ein Duft-Produktfoto.')
  const result=store.transaction(()=>saveFragrance(store,{...draft,source},image,'image/png'))
  preparedPhotos.delete(key)
  researchScents([result.id])
  return shownScents().find(item=>item.id===result.id)!
}
const scentQueue = new Set<string>(), scentTried = new Set<string>()
let researchingScents = false
/** Angaben zu neuen Düften und zu solchen ohne Duftnoten: Die KI sucht sie nacheinander im Hintergrund. Hinaus gehen nur Marke und Name. */
function researchScents(ids:string[]) {
  if (!cloudModel || acceptance || stopping) return
  for (const key of ids) if (!scentTried.has(key)) scentQueue.add(key)
  if (researchingScents || !scentQueue.size) return
  researchingScents=true
  void (async()=>{
    for (const key of scentQueue) {
      scentTried.add(key)
      const scent=fragranceList(store).find(item=>item.id===key)
      if (scent && !scent.facts && !stopping) await lookUpScent(scent,runStructuredCodex).then(found=>fillFragrance(store,key,found)).catch(()=>console.warn('Duftangaben konnten nicht nachgeschlagen werden.'))
      scentQueue.delete(key)
    }
  })().finally(()=>{researchingScents=false})
}
const shownScents = () => fragranceList(store).map(item=>scentQueue.has(item.id) ? {...item,searching:true} : item)
/** Produktseite lesen und auf Wunsch gleich ein freigestelltes Bild vorbereiten. */
async function readProduct(address:unknown,color:string|undefined,prepareImage:boolean) {
  const product = await inspectProduct(address,color)
  let note = product.name ? '' : 'Die Produktseite liefert keine Angaben. Ergänze den Namen im Formular.'
  const waitingForColor = product.colors.length>1 && !('color' in product.draft && product.draft.color)
  if (prepareImage && !waitingForColor && product.name) {
    const image = await prepareProductImage([...('gallery' in product?product.gallery:[]),...product.images],Date.now()+17_000,true,{name:product.name})
    if (image) return {...product,draft:productWardrobeFields(product.name,product.description,'',product.draft,image.draft.color),
      photoToken:stageOutfitPhoto(image.photo,'web'),note}
    note = 'Für diese Auswahl ließ sich kein Produktbild laden.'
  }
  return {...product,note}
}
/** Vom iPhone gefundene Düfte: Die geprüften Angaben bleiben hier, das iPhone nennt nur den Treffer. */
const phoneScents = new Map<string,FragranceDraft>()
/** Bestes Bild aus einer Liste: immer freigestellt und ohne Person. Notfalls wird das Teil lokal vom Modelfoto gelöst (garment). */
async function prepareProductImage(images:string[], deadline:number, useCurl=false, garment?:{category?:string,name:string}) {
  const imageRank=(url:string)=> /packshot|flatlay|freisteller|still[-_]?life|goods_\d+_sub/iu.test(url)?0:
    /on[-_]?model|lifestyle|detail|close[-_]?up/iu.test(url)?2:1
  const queue=[...new Set(images)].map(largerImage).sort((a,b)=>imageRank(a)-imageRank(b)).slice(0,10)
  let best:Awaited<ReturnType<typeof analyzeOutfitPhoto>>|undefined, worn:Buffer|undefined, busy:Problem|undefined
  await Promise.all(Array.from({length:3},async()=>{
    for (let address=queue.shift(); address && !best?.clean && Date.now()<deadline; address=queue.shift()) {
      try {
        const bytes=await importProductPhoto(address,useCurl), result=await analyzeOutfitPhoto(bytes)
        if (result.clean || result.personFree && result.cutout && !best) best=result
        else if (!result.personFree) worn ??= bytes
      } catch (error) {
        if (error instanceof Problem && error.status===429) busy=error
      }
    }
  }))
  if (best) return best
  const kind=garment && wornKind(garment.category ?? outfitGarment(garment.name)?.category,garment.name)
  if (worn && kind) {
    const cut=await analyzeOutfitPhoto(worn,kind).catch(()=>undefined)
    if (cut?.wornClean) return cut
  }
  if (busy) throw busy
  return undefined
}
let findingPhotos = 0
/**
 * Sucht Produktfotos ohne Person zu einem gespeicherten Teil (item) oder einem Entwurf. An das Modell gehen nur öffentliche
 * Shopbilder, Name, Marke und Farbe. Ein eigenes Foto dient ausschließlich lokal zum Vergleichen und verlässt den Mac hier nie.
 */
async function findGarmentPhotos(input: Record<string,unknown>) {
  const stored = input.item === undefined ? undefined : outfitOverview(store).wardrobe.find(entry => entry.id === id(input.item))
  if (input.item !== undefined && !stored) throw new Problem(404,'Kleidungsstück nicht gefunden.')
  const draft = (input.draft ?? stored) as Partial<WardrobeDraft> | undefined
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) throw new Problem(400,'Gib zuerst einen Namen ein.')
  // Aus der Bestellung bekannt: das genaue Produktbild des Shops samt Artikelnummer. Es dient als Vorlage und steht selbst zur Wahl.
  const bought = stored ? orderPicture(store,stored.id) : undefined
  const query: GarmentQuery = { name:field(draft.name,120), brand:draft.brand ? field(draft.brand,70) : garmentBrand(draft,bought?.merchant), color:draft.color ? field(draft.color,100) : '',
    category:draft.category ? field(draft.category,20) : undefined, source:draft.source ? field(draft.source,500) : undefined }
  if (query.name.trim().length < 3) throw new Problem(400,'Gib zuerst einen Namen ein.')
  const file = stored ? outfitPhoto(store,stored.id) : undefined
  // Eigene Fotos gehen nur zum Abgleich an das Modell, wenn der Nutzer genau dieses Foto dafür freigegeben hat.
  const own = stored ? stored.photoOrigin !== 'web' : !confirmCodexImage(input.compare === true)
  const original = bought?.image ? await importProductPhoto(largerImage(bought.image)).catch(() => undefined) : undefined
  const bytes = file ? Buffer.from(file.photo) : input.photoToken === undefined ? undefined : preparedPhoto(id(input.photoToken))
  const seen = bytes ? await analyzeOutfitPhoto(bytes).catch(() => undefined) : undefined
  const found = await findPackshots(query,{
    ...(seen?.print && { referencePrint:seen.print }), ...(original ? { reference:original } : bytes && !own && { reference:seen?.cutout ? seen.photo : bytes }),
    ...(cloudModel && { ask:runStructuredCodex }), deadline:Date.now()+12_000,
  })
  const list = [...found.same.map(shot => ({shot,exact:true})),...found.similar.map(shot => ({shot,exact:false}))].slice(0,6)
  // Zeigt der Shop das Teil nur am Model, bleibt sein Originalbild unverändert, statt es auszuschneiden.
  const shop = original && await analyzeOutfitPhoto(original).catch(() => undefined)
  const first = original && shop ? [{ name:'Original von '+bought!.merchant, source:'', exact:shop.clean, photoToken:stageOutfitPhoto(shop.clean ? shop.photo : await prepareFullOutfitPhoto(original),'web'), draft:{} }] : []
  return { checked:found.checked, candidates:[...first,...list.map(({shot,exact}) => ({ name:shot.name, source:shot.source, exact:exact && found.judged && Boolean(original || bytes && !own),
    photoToken:stageOutfitPhoto(shot.photo,'web'), draft:productWardrobeFields(shot.name,'',query.name,{},shot.color) }))].sort((a,b) => Number(b.exact)-Number(a.exact)) }
}
const clothingPhotoJobs=new Map<string,Promise<{loaded:number}>>()
async function loadClothingPhotos(order:string) {
  const running=clothingPhotoJobs.get(order)
  if (running) return running
  if (clothingPhotoJobs.size>=2) throw new Problem(429,'Artikelbilder werden gerade vorbereitet.')
  const targets=clothingPhotoTargets(store,order).filter(target=>target.wardrobe ? !outfitPhoto(store,target.wardrobe) : !orderItemPhoto(store,target.id)).slice(0,8)
  const job=(async()=>{
    let loaded=0
    const deadline=Date.now()+45_000
    for (const target of targets) {
      if (Date.now()>=deadline) break
      let image=target.image ? await prepareProductImage([target.image],deadline,false,target.draft) : undefined
      let product:Awaited<ReturnType<typeof inspectProduct>>|undefined
      if(!image && target.source && Date.now()<deadline) {
        product=await inspectProduct(target.source,target.draft.color||undefined).catch(()=>undefined)
        if(product?.name && (!target.draft.color || (product.draft as Partial<WardrobeDraft>).color?.toLowerCase()===target.draft.color.toLowerCase())) {
          image=await prepareProductImage([...('gallery' in product?product.gallery:[]),...product.images],deadline,false,target.draft)
        }
      }
      if(!image && !target.image && !target.source && target.draft.color && target.merchant==='Weekday' && Date.now()<deadline){
        const links=await searchProductPages('site:weekday.com '+target.draft.name.slice(0,120),true).catch(()=>[])
        for(const link of links.filter(value=>/(?:^|\.)weekday\.com$/iu.test(new URL(value).hostname)).slice(0,3)){
          if(Date.now()>=deadline) break
          const candidate=await inspectProduct(link,target.draft.color||undefined,true,false).catch(()=>undefined)
          if(candidate?.name.toLowerCase()!==target.draft.name.toLowerCase() ||
             !target.draft.color || (candidate.draft as Partial<WardrobeDraft>).color?.toLowerCase()!==target.draft.color.toLowerCase()) continue
          image=await prepareProductImage(candidate.images,deadline,true,target.draft)
          if(image){product=candidate;break}
        }
      }
      // Kein Bild in der Mail und keine Produktseite: Bildersuche über Produktname bzw. -nummer.
      // Kleidung nur mit bekannter Farbe und Treffer vom Shop, dessen Titel die Farbe nennt (richtiger Colorway).
      // Andere Artikel (etwa Technik) dürfen über Name bzw. Produktnummer gesucht werden.
      const clothing=target.draft.isClothing!==false
      if(!image && Date.now()<deadline && (!clothing || target.draft.color)) {
        const query=[target.draft.brand,target.draft.name.slice(0,110),target.draft.color,target.sku&&/\d{5,}/u.test(target.sku)?target.sku:'',target.merchant].filter(Boolean).join(' ')
        const color=target.draft.color.toLocaleLowerCase('de-DE')
        const hits=(await searchProductImages(query).catch(()=>[])).filter(hit=>!clothing ||
          new URL(hit.source).hostname.endsWith(target.shop) && hit.name.toLocaleLowerCase('de-DE').includes(color))
        if(hits.length) image=await prepareProductImage(hits.slice(0,8).map(hit=>hit.image),deadline,true,target.draft)
      }
      const saved=store.transaction(()=>{
        const item=store.db.prepare('SELECT wardrobe_id,decision,details FROM clothing_order_items WHERE id=?').get(target.id)
        if (!item) return false
        if (!target.wardrobe) {
          if (image) store.db.prepare('UPDATE clothing_order_items SET product_photo=coalesce(product_photo,?),image_checked=1 WHERE id=?').run(image.photo,target.id)
          else store.db.prepare('UPDATE clothing_order_items SET image_checked=1 WHERE id=?').run(target.id)
          return Boolean(image)
        }
        if (item.wardrobe_id!==target.wardrobe || item.decision==='returned') return false
        if (image && !outfitPhoto(store,target.wardrobe)) attachOutfitPhoto(store,target.wardrobe,image.photo,'image/png','web')
        if (product?.structured) {
          const details=JSON.parse(String(item.details)) as WardrobeDraft
          const fields:Partial<WardrobeDraft>=product.draft
          if (details.category===fields.category) {
            for (const key of ['brand','material','fit','garmentType'] as const) {
              const value=fields[key]
              if (value && !details[key]) details[key]=value
            }
            store.db.prepare(`UPDATE wardrobe_items SET brand=coalesce(nullif(brand,''),?),
              material=coalesce(nullif(material,''),?),fit=coalesce(nullif(fit,''),?),
              garment_type=coalesce(nullif(garment_type,''),?) WHERE id=?`)
              .run(details.brand??'',details.material??'',details.fit??'',details.garmentType??'',target.wardrobe)
            store.db.prepare('UPDATE clothing_order_items SET details=? WHERE id=?').run(JSON.stringify(details),target.id)
          }
        }
        store.db.prepare('UPDATE clothing_order_items SET image_checked=1 WHERE id=?').run(target.id)
        return Boolean(image)
      })
      if (saved) loaded++
    }
    return {loaded}
  })().finally(()=>clothingPhotoJobs.delete(order))
  clothingPhotoJobs.set(order,job)
  return job
}
/** Rückgabefristen aller offenen Bestellungen nachziehen; unbekannte Shops einmal per Websuche nachschlagen (nur Shopname und Domain). */
let researchingPolicies=false
const returnPolicyContract={type:'object',additionalProperties:false,required:['days','basis','source'],properties:{
  days:{type:['integer','null']},basis:{type:['string','null'],enum:['delivery','order',null]},source:{type:['string','null']}}}
function refreshReturnDeadlines(){
  for(const row of store.db.prepare("SELECT id FROM clothing_orders WHERE cancelled_on IS NULL AND ordered_on>=?").all(shiftDay(dateInBerlin(),-120)) as {id:string}[])
    try{updateReturnDeadline(store,row.id)}catch{/* einzelne Bestellung überspringen */}
  void researchReturnPolicies()
}
async function researchReturnPolicies(){
  if(acceptance||!cloudModel||researchingPolicies||stopping) return
  researchingPolicies=true
  try{
    for(const shop of ordersNeedingPolicy(store).slice(0,3)){
      if(policyChecked(store,shop.domain)) continue
      const prompt=`Wie lange beträgt beim Onlineshop „${shop.merchant.slice(0,60)}“ (${shop.domain}) in Deutschland die reguläre Frist für Rückgabe bzw. Rücksendung von Bestellungen? `+
        'Suche in den offiziellen Rückgabe- oder Widerrufsbedingungen dieses Shops. Antworte mit days (Anzahl Tage), basis ("delivery", wenn die Frist ab Lieferung oder Erhalt läuft, "order", wenn ab Bestellung) '+
        'und source (kurz, z. B. „Rückgabebedingungen auf '+shop.domain+'“). Gesetzliches Widerrufsrecht (14 Tage) nur, wenn der Shop nichts Längeres anbietet. Ist nichts eindeutig zu finden, setze days auf null.'
      const outcome=await runStructuredCodex(prompt,returnPolicyContract,AbortSignal.timeout(120_000),raw=>raw as {days:number|null,basis:string|null,source:string|null},undefined,{web:true})
      if(!outcome.result) continue
      const value=outcome.result
      const policy=Number.isInteger(value.days)&&value.days!>=7&&value.days!<=365 ?
        {days:value.days!,basis:value.basis==='order'?'order' as const:'delivery' as const,source:String(value.source||'Rückgabebedingungen des Shops').replace(/[<>\u0000-\u001f]/gu,' ').slice(0,100)} : null
      savePolicy(store,shop.domain,policy)
      for(const order of shop.orders) try{updateReturnDeadline(store,order,policy)}catch{/* weiter */}
    }
  }catch{console.warn('Die Rückgaberegeln konnten nicht nachgeschlagen werden.')}
  finally{researchingPolicies=false}
}
function queueOrderPhotos(order?:string){
  if(acceptance || stopping || clothingPhotoJobs.size>=2) return
  const target=order ?? clothingOrders(store).find(row=>!clothingPhotoJobs.has(row.id) && row.items.some(item=>item.canLoadPhoto&&!item.hasPhoto))?.id
  if(target) void loadClothingPhotos(target).catch(()=>{})
}
let attentionFeed:ReturnType<typeof readInboxFeed>|undefined
async function runAutomaticMailSync() {
  if(acceptance || scanningInbox || attentionFeed || stopping) return
  scanningInbox=true
  try {
    const synced = await syncCategorizedMail(store,google)
    if (synced) { refreshReturnDeadlines(); queueOrderPhotos() }
  }
  catch (error) {
    if (!(error instanceof Problem && error.status===503)) console.warn('LifePilot-Mailabgleich pausiert.',error instanceof Problem ? error.status : '')
  } finally { scanningInbox=false }
}
let analysingUni = false
/** Bilder und Sehenswürdigkeiten im Hintergrund holen; ein Fehlschlag wird beim nächsten Öffnen erneut versucht. */
function prepareTrip(tripId:string,refresh=false) {
  if (acceptance) return
  void loadTripMedia(store,tripId,cloudModel ? runStructuredCodex : undefined,{refresh}).catch(()=>console.warn('Reisebilder konnten nicht vollständig geladen werden.'))
}
const readsMail=()=>google.status().some(entry=>entry.service==='gmail-content' && entry.connected)
function tripExtras(tripId:string):TripExtras {
  const current=trip(store,tripId), media=tripMedia(store,current)
  return {...media,state:mediaRunning(tripId) ? 'loading' : !acceptance && current.draft.end>=dateInBerlin() && (!media.complete && Boolean(cloudModel) || missingPictures(store,current).length) ? 'missing' : 'ready',
    phrases:tripPhrases(store,tripId),documents:tripDocuments(store,tripId),open:openMailBookings(store),mail:readsMail(),model:Boolean(cloudModel) && !acceptance}
}
let translating=0
async function translatePhrases(tripId:string,input:{category?:unknown,text?:unknown}) {
  if (!cloudModel || acceptance) throw new Problem(423,'Zum Übersetzen braucht LifePilot den freigegebenen privaten Chat.')
  if (translating>=2) throw new Problem(429,'Es laufen schon zwei Übersetzungen. Warte einen Moment.')
  translating++
  try { return await askPhrases(store,tripId,input,runStructuredCodex) } finally {translating--}
}
let suggestingReply = false
const mailSyncTimer=setInterval(()=>void runAutomaticMailSync(),120_000)
mailSyncTimer.unref()
function refreshAttentionFeed() {
  if (!attentionFeed) attentionFeed=readInboxFeed(google,acceptance,store).then(feed=>{
    queueOrderPhotos()
    return feed
  }).finally(()=>{attentionFeed=undefined})
  return attentionFeed
}

const macCalendar = new MacCalendar(macCalendarBridge(join(root, 'dist/LifePilotCalendar.app')))
/** Termine aus der Kalender-App des Macs (nur lesend, nur Titel und Zeit), in Abschnitten bis acht Tage und fünf Minuten zwischengespeichert.
 * Ohne Freigabe oder ohne Kalenderhilfe bleibt die Liste leer. */
const macEventCache = new Map<string, { at: number, events: Awaited<ReturnType<MacCalendar['events']>> }>()
let macCalendarDenied = 0, macEventsComplete = true
async function macEvents(from: string, through: string) {
  macEventsComplete = false
  // Nur das Hauptprofil liest den Mac-Kalender: Demo-, Test- und Prüfprofile sehen nie echte Termine.
  if (acceptance || nightbot || audit || Date.now() - macCalendarDenied < 2 * 60_000) return []
  const key = from + '|' + through, hit = macEventCache.get(key)
  if (hit && Date.now() - hit.at < 5 * 60_000) { macEventsComplete = true; return hit.events }
  let failed = false
  const found: Awaited<ReturnType<MacCalendar['events']>> = []
  for (let start = Date.parse(from); start < Date.parse(through); start += 7 * 86_400_000) {
    const end = Math.min(Date.parse(through), start + 7 * 86_400_000)
    try { found.push(...(await macCalendar.events(new Date(start).toISOString(), new Date(end).toISOString())).filter(event => !event.holiday)) }
    catch (error) { failed = true; if (error instanceof Problem && (error.status === 403 || error.status === 503)) { macCalendarDenied = Date.now(); return [] } }
  }
  macEventsComplete = !failed
  if (failed) return found
  if (macEventCache.size > 20) macEventCache.clear()
  macEventCache.set(key, { at: Date.now(), events: found })
  return found
}
/** Gleicher Termin aus Google und Mac-Kalender (etwa ein in macOS eingebundenes Google-Konto) zählt nur einmal. */
const sameEvent = (title: string, start: string) => title.trim().toLocaleLowerCase('de-DE') + '|' + new Date(start).toISOString().slice(0, 16)
/** Google- und Mac-Termine als eigene, bearbeitbare LifePilot-Termine übernehmen (letzte und nächste 60 Tage), höchstens alle 5 Minuten.
 * Änderungen in LifePilot gehen nie zurück an Google oder den Mac. */
let calendarImportAt = 0, calendarImporting: Promise<void> | undefined
/** Erinnerungen aus der App „Erinnerungen“ am Mac (nur Hauptprofil, nur lesend). */
async function importMacReminders() {
  if (acceptance || nightbot || audit || Date.now() - macCalendarDenied < 2 * 60_000) return
  try { syncMacReminders(store, await macCalendar.reminders()) }
  catch (error) { if (error instanceof Problem && (error.status === 403 || error.status === 503)) macCalendarDenied = Date.now() }
}
async function runCalendarImport(force = false) {
  if (acceptance || nightbot || audit || stopping) return
  if (calendarImporting) return calendarImporting
  if (!force && Date.now() - calendarImportAt < 5 * 60_000) return
  calendarImportAt = Date.now()
  calendarImporting = (async () => {
    // Letzte und nächste 60 Tage: auch vergangene Termine sind so in LifePilot anklickbar und bearbeitbar.
    const first = shiftDay(dateInBerlin(), -60), from = berlinInstant(first + 'T00:00'), through = berlinInstant(shiftDay(first, 121) + 'T00:00')
    const sent = new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL
      UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row => String(row.event_id)))
    const items: ExternalItem[] = []
    let complete = true
    for (let offset = 0; offset < 121; offset += 7) {
      const start = berlinInstant(shiftDay(first, offset) + 'T00:00'), end = berlinInstant(shiftDay(first, Math.min(121, offset + 7)) + 'T00:00')
      for (const item of await Promise.allSettled(calendarSources().map(calendar => google.calendarRange(start, end, calendar)))) {
        if (item.status === 'rejected' || item.value.limited) { complete = false; if (item.status === 'rejected') continue }
        for (const event of item.value.events) if (!sent.has(event.id)) items.push({ source: 'google', id: event.id, title: event.title, start: event.start, end: event.end, allDay: event.allDay, ...(event.location && { location: event.location }) })
      }
    }
    for (const event of await macEvents(from, through)) items.push({ source: 'mac', id: event.id, title: event.title, allDay: event.allDay,
      start: event.allDay ? dateInBerlin(new Date(event.start)) : event.start, end: event.allDay ? shiftDay(dateInBerlin(new Date(event.end)), 1) : event.end, ...(event.location && { location: event.location }) })
    // Nur wenn Google vollständig gelesen wurde, dürfen verschwundene Termine entfernt werden; sonst bleibt alles stehen.
    await importMacReminders()
    importCalendar(store, items, from, through, new Date(), complete && macEventsComplete)
  })().catch(() => console.warn('Der Kalenderabgleich ist fehlgeschlagen.')).finally(() => { calendarImporting = undefined })
  return calendarImporting
}
/** Fremder Termin schon in LifePilot vertreten (übernommen, entfernt oder als eigener Termin vorhanden)? */
function alreadyImported(keys: Set<string>, source: 'g' | 'm', id: string, allDay: boolean, start: string) {
  return allDay ? keys.has(source + ':' + id + '#' + (start.length === 10 ? start : dateInBerlin(new Date(start)))) : keys.has(source + ':' + id)
}

/** Ergänzt Google-Termine um Termine aus dem Mac-Kalender, ohne Doppelte (gleicher Titel und Beginn wie ein Google- oder LifePilot-Termin). */
async function addMacEvents<T extends { title: string, start: string, allDay?: boolean }>(found: Map<string, T>, from: string, through: string) {
  // Doppelte aus mehreren Google-Kalendern zuerst entfernen.
  const seen = new Set<string>()
  for (const [id, event] of found) { const key = event.allDay ? event.title.trim().toLocaleLowerCase('de-DE') + '|' + event.start.slice(0, 10) : sameEvent(event.title, event.start); if (seen.has(key)) found.delete(id); else seen.add(key) }
  for (const row of store.db.prepare(`SELECT t.title, s.at FROM schedule s JOIN tasks t ON t.id=s.task_id WHERE s.kind='slot' AND s.state<>'dismissed' AND s.at>=? AND s.at<?`).all(from, through) as { title: string, at: string }[])
    seen.add(sameEvent(row.title, row.at))
  const keys = importedKeys(store)
  for (const [id, event] of found) if (alreadyImported(keys, 'g', id, Boolean(event.allDay), event.start)) found.delete(id)
  for (const event of await macEvents(from, through)) {
    if (alreadyImported(keys, 'm', event.id, event.allDay, event.start)) continue
    const allDay = event.allDay, start = allDay ? dateInBerlin(new Date(event.start)) : event.start
    const end = allDay ? shiftDay(dateInBerlin(new Date(event.end)), 1) : event.end
    const key = allDay ? event.title.trim().toLocaleLowerCase('de-DE') + '|' + start.slice(0, 10) : sameEvent(event.title, event.start)
    if (seen.has(key)) continue
    seen.add(key); found.set(event.id, { id: event.id, title: event.title, start, end, allDay } as unknown as T)
  }
  return found
}
const sessionCookie = audit ? 'lifepilot_audit_session' : acceptance ? 'lifepilot_test_session' : nightbot ? 'lifepilot_nightbot_session' : 'lifepilot_session'
type Session = { expires: number, principal: 'owner' | 'trinity-probe' }
const tickets = new Map<string, Session>()
const sessions = new Map<string, Session>()
const token = () => randomBytes(32).toString('base64url')
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
let store: Store
let secret: Buffer
let probeSecret: Buffer | undefined
let active: { id: string, controller: AbortController } | undefined
/** Fortschritt laufender Reiseguides (nur Zähler, keine Inhalte). */
const guideProgress=new Map<string,{done:number,total:number,started:number}>()
let stopping = false
let readingChatDocument = false
let scanningInbox = false
const offlineMetrics = { wallMs: 0, model: null, usage: null, cost: null }

function reply(res: ServerResponse, status: number, payload: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}
function prune(entries: Map<string, Session>) {
  for (const [key, entry] of entries) if (entry.expires <= Date.now()) entries.delete(key)
}
function identity(req: IncomingMessage): { channel: Channel, principal: Session['principal'] } {
  const auth = req.headers.authorization
  if (auth?.startsWith('Bearer ')) {
    const provided = Buffer.from(auth.slice(7))
    if (!req.headers.origin) {
      if (provided.length === secret.length && timingSafeEqual(provided, secret)) return { channel: 'cli', principal: 'owner' }
      if (probeSecret && provided.length === probeSecret.length && timingSafeEqual(provided, probeSecret)) return { channel: 'cli', principal: 'trinity-probe' }
    }
    throw new Problem(401, 'CLI-Zugriff verweigert.')
  }
  const cookie = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(`${sessionCookie}=`))
  const id = cookie?.slice(sessionCookie.length + 1)
  const session = id ? sessions.get(id) : undefined
  if (session && session.expires > Date.now()) return { channel: 'ui', principal: session.principal }
  throw new Problem(401, 'Öffne LifePilot mit dem lokalen Adapter, um dich anzumelden.')
}

/** Verbundene Google-Kalender: der Hauptkalender und, falls eingerichtet, der eigene LifePilot-Kalender. */
// Weitere sichtbare Google-Kalender (abonniert, Familie, Feiertage …), höchstens alle 30 Minuten neu abgefragt.
let otherCalendars: { at: number, ids: string[] } = { at: 0, ids: [] }
function refreshOtherCalendars() {
  if (acceptance || Date.now() - otherCalendars.at < 30 * 60_000 || !google.status().some(item => item.service === 'calendar' && item.connected)) return
  otherCalendars = { ...otherCalendars, at: Date.now() }
  // Feiertagskalender bleiben draußen: Feiertage markiert LifePilot selbst (Bundesland aus dem Profil).
  void google.calendarList().then(list => { otherCalendars = { at: Date.now(), ids: list.filter(item => !holidayCalendar.test(item.name) && !/#holiday@group/u.test(item.id)).slice(0, 12).map(item => 'read:' + item.id) } }, () => undefined)
}
function calendarSources() {
  if (acceptance) return []
  refreshOtherCalendars()
  const statuses = google.status(), target = googleLifePilotCalendar(store)
  const connected = statuses.some(item => item.service === 'calendar' && item.connected)
  return [
    ...(connected ? [undefined, ...otherCalendars.ids] : []),
    ...(target && target !== 'pending' && statuses.some(item => item.service === 'calendar-test' && item.connected) ? [target] : []),
  ]
}

/** Google-Termine der nächsten acht Wochen fürs Chat-Verzeichnis: nur Titel und Zeit, ohne Ort. Von LifePilot selbst
 * eingetragene Termine fehlen, weil sie schon als eigene Termine im Verzeichnis stehen. Höchstens sechs Sekunden Wartezeit. */
async function chatGoogleEvents(): Promise<{ events: DirectoryEvent[], status: GoogleStatus }> {
  const sources = calendarSources()
  if (!sources.length) return { events: [], status: 'nicht verbunden' }
  const sent = new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL
    UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row => String(row.event_id)))
  const first = dateInBerlin()
  const calls = Array.from({ length: 8 }, (_, week) => sources.map(calendar => google.calendarRange(berlinInstant(shiftDay(first, week * 7) + 'T00:00'),
    berlinInstant(shiftDay(first, week * 7 + 7) + 'T00:00'), calendar))).flat()
  const settled = await Promise.race([Promise.allSettled(calls), new Promise<null>(done => setTimeout(() => done(null), 6000).unref())])
  if (!settled) return { events: [], status: 'unvollständig' }
  const found = new Map<string, DirectoryEvent>(), keys = importedKeys(store)
  let partial = false
  for (const item of settled) {
    if (item.status !== 'fulfilled') { partial = true; continue }
    if (item.value.limited) partial = true
    for (const event of item.value.events) if (!sent.has(event.id) && !alreadyImported(keys, 'g', event.id, event.allDay, event.start)) found.set(event.id, { title: event.title, start: event.start, end: event.end, allDay: event.allDay })
  }
  const seen = new Set([...found.values()].map(event => sameEvent(event.title, event.start)))
  for (const event of await macEvents(berlinInstant(first + 'T00:00'), berlinInstant(shiftDay(first, 56) + 'T00:00')))
    if (!alreadyImported(keys, 'm', event.id, event.allDay, event.start) && !seen.has(sameEvent(event.title, event.start))) { seen.add(sameEvent(event.title, event.start)); found.set(event.id, { title: event.title, start: event.allDay ? dateInBerlin(new Date(event.start)) : event.start, end: event.allDay ? dateInBerlin(new Date(event.end)) : event.end, allDay: event.allDay }) }
  return { events: [...found.values()], status: partial ? 'unvollständig' : 'vollständig' }
}

/** Termine mit Uhrzeit für den Tagesplan: eigene Termine und Google-Termine samt Ort (bleibt auf dem Mac). */
async function planEntries(first: string, days: number): Promise<{ entries: PlanEntry[], incomplete: boolean }> {
  await runCalendarImport()
  const keys = importedKeys(store)
  const from = berlinInstant(first + 'T00:00'), through = berlinInstant(shiftDay(first, days) + 'T00:00')
  const found = new Map<string, PlanEntry>()
  let incomplete = false
  // Wochenweise, weil Google je Abruf höchstens 50 Termine liefert.
  const ranges = Array.from({ length: Math.ceil(days / 7) }, (_, n) => [berlinInstant(shiftDay(first, n * 7) + 'T00:00'), berlinInstant(shiftDay(first, Math.min(days, n * 7 + 7)) + 'T00:00')])
  const calls = ranges.flatMap(([start, end]) => calendarSources().map(calendar => google.calendarRange(start, end, calendar)))
  for (const item of await Promise.allSettled(calls)) {
    if (item.status === 'rejected') { incomplete = true; continue }
    if (item.value.limited) incomplete = true
    for (const event of item.value.events) if (!event.allDay && !alreadyImported(keys, 'g', event.id, false, event.start)) found.set(event.id, { title: event.title, start: event.start, end: event.end, location: event.location })
  }
  // Selbst gewählte Orte mit Wegzeit gehen in den Tagesplan ein.
  const places = eventPlaces(store, planningSettings(store))
  const local = localAppointments(store, from, through).map(entry => { const place = entry.taskId ? places.get(entry.taskId) : undefined
    return place?.minutes ? { ...entry, place: { label: place.label, minutes: place.minutes, transit: transitPoints(planningSettings(store), place) } } : entry })
  const seen = new Set([...local, ...found.values()].map(entry => sameEvent(entry.title, entry.start)))
  for (const event of await macEvents(from, through)) if (!event.allDay && !alreadyImported(keys, 'm', event.id, false, event.start) && !seen.has(sameEvent(event.title, event.start))) { seen.add(sameEvent(event.title, event.start)); found.set(event.id, { title: event.title, start: event.start, end: event.end, location: event.location }) }
  return { entries: [...local, ...found.values()], incomplete }
}

/** Heute, morgen und am Sonntag die Woche: dieselbe Rechnung für Mac, Mitteilung und iPhone. */
async function dayOverview(now = new Date()) {
  const today = dateInBerlin(now), settings = planningSettings(store), monday = mondayOf(today)
  const { entries, incomplete } = await planEntries(monday, 14)
  const ahead = await planEntries(shiftDay(monday, 14), 1).catch(() => ({ entries: [], incomplete: true }))
  const all = [...entries, ...ahead.entries]
  const tomorrow = shiftDay(today, 1)
  // Bus und Bahn: echte Verbindung von Transitous (gerundete Koordinaten), nicht im Testprofil.
  const plan = (day: string) => { const base = dayPlan(settings, settings.routine, all, day); return acceptance ? base : withTransit(base, settings, settings.routine, fetchTransit, now, all) }
  return {
    today: await plan(today), tomorrow: await plan(tomorrow),
    week: weekReview(store, settings, settings.routine, all, today, now), sunday: new Date(today + 'T12:00:00Z').getUTCDay() === 0,
    places: Object.values(settings.places).some(place => place.label && place.travel > 0) || all.some(entry => entry.place), routine: settings.routine,
    incomplete: incomplete || ahead.incomplete, entries: all,
  }
}

/** Morgen- und Abendbriefing als Mac-Mitteilung, einmal am Tag zur eingestellten Zeit (bis drei Stunden später nachgeholt). */
const briefingState = () => join(data, 'briefing.json')
let briefingBusy = false
async function sendBriefings(now = new Date()) {
  if (acceptance || nightbot || audit || stopping || briefingBusy) return
  const settings = planningSettings(store), routine = settings.routine
  // Mac-Mitteilung nach der Einstellung „Briefing“, iPhone-Mitteilung, sobald sie eingeschaltet und gekoppelt ist.
  if (!routine.notify && !mobile.pushReady()) return
  const today = dateInBerlin(now), clock = clockOf(now.toISOString())
  let sent: Record<string, string> = {}
  try { sent = JSON.parse(readFileSync(briefingState(), 'utf8')) } catch { /* noch nie gesendet */ }
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
  const due = (['morning', 'evening'] as const).find(kind => routine[kind] && sent[kind] !== today && clock >= routine[kind] && minutes(clock) - minutes(routine[kind]) <= 180)
  if (!due) return
  briefingBusy = true
  try {
    writeFileSync(briefingState(), JSON.stringify({ ...sent, [due]: today }), { mode: 0o600 })
    const overview = await dayOverview(now), day = due === 'morning' ? today : shiftDay(today, 1)
    const plan = due === 'morning' ? overview.today : overview.tomorrow
    const events = overview.entries.filter(entry => dateInBerlin(new Date(entry.start)) === day).length
    const deadlines = taskBoard(store, today).filter(item => !item.completed && item.due_date === day).map(item => item.title)
    syncLinkedReminders(store, today)
    const reminders = remindersOn(store, day, today).map(item => item.title + (item.time ? ' (' + item.time + ')' : ''))
    const place = weatherPlace()
    const weather = due === 'morning' && outfitLocation(place) ? await fetchOutfitWeather(place, today).catch(() => null) : null
    const text = briefingMessage(due, { plan, events, deadlines, reminders, weather, week: due === 'evening' && overview.sunday ? overview.week : null }, now)
    if (routine.notify) await notifyMac(text.title, text.subtitle, text.message)
    await mobile.push({ title: text.title, body: [text.subtitle, text.message].filter(Boolean).join(' · ') }, fetch, due === 'morning' ? 'briefing_morning' : 'briefing_evening').catch(() => console.warn('Die iPhone-Mitteilung konnte nicht gesendet werden.'))
  } catch { console.warn('Das Briefing konnte nicht erstellt werden.') }
  finally { briefingBusy = false }
}

/** Holt freigegebene Reiseblöcke nach, die Google beim ersten Mal nicht bestätigt hat. */
async function retryTripBlocks() {
  if (!googleWritable()) return
  for (const { id: key } of pendingTripBlocks(store)) {
    if (tripCalendarJobs.has(key)) continue
    tripCalendarJobs.add(key)
    try { await syncTripBlock(store, google, key) } catch { return }
    finally { tripCalendarJobs.delete(key) }
  }
}
const googleWritable = () => !acceptance && google.status().some(item => item.service === 'calendar-test' && item.connected)
/** Freigabe eines Chat-Auftrags; gleicher Weg für Mac und iPhone, samt Überschneidungsprüfung und Google-Kalender. */
async function decideRun(key: string, approvalId: string, decision: 'approve' | 'deny', googleSync: boolean, overlapToken: unknown, client: Channel) {
  const external=decision==='approve'?await googleConflicts(store.calendarWindows(key,approvalId)):undefined
  if (googleSync) {
    if (!googleWritable()) throw new Problem(409, 'Verbinde zuerst den Google-Schreibzugriff für den LifePilot-Kalender.')
    const result=store.decide(key,approvalId,decision,client,true,overlapToken,external)
    if('calendarConfirmation' in result)return result
    try { await syncApprovedAppointment(store, google, key) } catch { /* Local approval remains recorded and can be retried. */ }
    return store.present(store.run(key))
  }
  return store.decide(key,approvalId,decision,client,false,overlapToken,external)
}

/** Was nicht in der Datenbank liegt: Google-Termine und wichtige Mails. Fehlt etwas, wird es benannt statt verschwiegen. */
async function phoneExtras(areas: Area[]): Promise<Extras> {
  const extras: Extras = { incomplete: [] }
  if (areas.includes('calendar')) {
    try {
      const overview = await dayOverview()
      extras.plans = { today: overview.today, tomorrow: overview.tomorrow, week: overview.week }
    } catch (error) { if (!(error instanceof Problem)) throw error }
  }
  if (!acceptance) extras.weather = await homeForecast()
  if (areas.includes('calendar') && !acceptance) {
    await runCalendarImport()
    const sources = calendarSources()
    const sent = new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL
      UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row => String(row.event_id)))
    const found = new Map<string, NonNullable<Extras['events']>[number]>()
    let partial = false
    const first = shiftDay(dateInBerlin(), -14)
    for (let offset = 0; offset < 104; offset += 14) {
      const from = berlinInstant(shiftDay(first, offset) + 'T00:00'), through = berlinInstant(shiftDay(first, offset + 14) + 'T00:00')
      for (const item of await Promise.allSettled(sources.map(calendar => google.calendarRange(from, through, calendar)))) {
        if (item.status === 'rejected') { partial = true; continue }
        if (item.value.limited) partial = true
        for (const event of item.value.events) if (!sent.has(event.id)) found.set(event.id, event)
      }
    }
    // Feiertage im Bundesland aus dem Profil (nur Markierung).
    const region = holidayRegion(personalProfile(store).fields.location)
    if (region) extras.holidays = travelDays(first, shiftDay(first, 104)).flatMap(date => { const name = publicHoliday(date, region); return name ? [{ date, name }] : [] })
    // Mac-Kalender für die nächsten sechs Wochen (und die letzten Tage), ohne Doppelte.
    await addMacEvents(found, berlinInstant(shiftDay(dateInBerlin(), -2) + 'T00:00'), berlinInstant(shiftDay(dateInBerlin(), 42) + 'T00:00'))
    extras.events = [...found.values()]
    if (partial) extras.incomplete!.push('Google-Kalender')
  }
  if (areas.includes('inbox')) {
    try {
      const feed = await readInboxFeed(google, acceptance, store, false)
      extras.mails = feed.messages.filter(mail => mail.important || mail.person)
      if (feed.incomplete) extras.incomplete!.push('Posteingang')
    } catch (error) {
      if (!(error instanceof Problem)) throw error
      extras.incomplete!.push('Posteingang (Gmail nicht erreichbar)')
    }
  }
  return extras
}

async function body(req: IncomingMessage, expected: string[], maxBytes = 32_768): Promise<Record<string, unknown>> {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new Problem(415, 'JSON erforderlich.')
  const chunks: Buffer[] = []
  let received = 0
  if (Number(req.headers['content-length'] ?? 0) > maxBytes) throw new Problem(413, 'Eingabe zu groß.')
  for await (const chunk of req) {
    received += chunk.length
    if (received > maxBytes) throw new Problem(413, 'Eingabe zu groß.')
    chunks.push(chunk)
  }
  let value: unknown
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new Problem(400, 'Ungültiges JSON.') }
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !expected.includes(key))) {
    throw new Problem(400, 'Ungültige Felder für diese Aktion.')
  }
  return value as Record<string, unknown>
}

function field(value: unknown, limit: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || /[\u0000\u007f]/u.test(value)) {
    throw new Problem(400, `Text erforderlich, maximal ${limit} Zeichen.`)
  }
  return value.trim()
}
function id(value: unknown) {
  if (typeof value !== 'string' || !uuidPattern.test(value)) throw new Problem(400, 'Ungültige ID.')
  return value
}
function scope(value: unknown) {
  if (value === 'lifepilot' || value === 'owner' || (audit && value === 'trinity-probe')) return value
  throw new Problem(403, 'Dieser Memory-Bereich ist nicht freigegeben.')
}
function expiration(value: unknown) {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) ||
    !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value || Date.parse(value) <= Date.now()) {
    throw new Problem(400, 'Ungültiges Ablaufdatum.')
  }
  return value
}
function taskPatch(value: unknown): TaskPatch {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Problem(400, 'Ungültige Änderungen.')
  const allowed = ['title', 'detail', 'due_date', 'priority', 'status', 'related_id', 'steps', 'category', 'project_id']
  const fields = value as Record<string, unknown>
  if (Object.keys(fields).some(key => !allowed.includes(key))) throw new Problem(400, 'Unbekannte Änderung.')
  if ('title' in fields && !bounded(fields.title, 120)) throw new Problem(400, 'Gültiger Titel erforderlich.')
  if ('detail' in fields) fields.detail = taskDetail(fields.detail)
  if ('due_date' in fields && fields.due_date !== null && !isDate(fields.due_date)) throw new Problem(400, 'Ungültiges Datum.')
  if ('priority' in fields && (typeof fields.priority !== 'string' || !['low', 'normal', 'high'].includes(fields.priority))) throw new Problem(400, 'Ungültige Priorität.')
  if ('status' in fields && (typeof fields.status !== 'string' || !['open', 'done', 'archived'].includes(fields.status))) throw new Problem(400, 'Ungültiger Status.')
  if ('category' in fields && fields.category !== null && !isCategory(fields.category)) throw new Problem(400, 'Ungültige Kategorie.')
  if ('project_id' in fields && fields.project_id !== null) id(fields.project_id)
  if ('related_id' in fields && fields.related_id !== null) id(fields.related_id)
  if ('steps' in fields && (!Array.isArray(fields.steps) || fields.steps.length > 12 ||
    fields.steps.some((step: Step) => !step || Object.keys(step).length !== 2 || !bounded(step.title, 120) || typeof step.done !== 'boolean'))) {
    throw new Problem(400, 'Ungültige Teilaufgaben.')
  }
  return fields as TaskPatch
}

function taskDetail(value: unknown) {
  return value === '' || value === undefined ? '' : field(value, 360)
}
function confirmCodexImage(requested: boolean) {
  if (requested && !cloudModel) throw new Problem(423, 'Die Bildanalyse über Codex ist in diesem Profil gesperrt.')
  return requested
}

function imageApproval(req: IncomingMessage) {
  const confirm = req.headers['x-lifepilot-confirm']
  confirmLocalChange(confirm === 'image' || confirm === 'codex-image')
  return confirmCodexImage(confirm === 'codex-image')
}

function confirmLocalChange(confirm: unknown) {
  if (confirm !== true) throw new Problem(403, 'Bestätige genau diese lokale Änderung.')
}
function localInstant(value: unknown) {
  try { return berlinInstant(field(value, 16)) }
  catch { throw new Problem(400, 'Ungültige oder mehrdeutige Ortszeit in Europe/Berlin.') }
}

function googleCalendarSources() {
  const target=googleLifePilotCalendar(store)
  const statuses=acceptance?[]:google.status()
  const sources:(string|undefined)[]=[]
  if(statuses.some(item=>item.service==='calendar'&&item.connected))sources.push(undefined)
  if(target&&target!=='pending'&&statuses.some(item=>item.service==='calendar-test'&&item.connected))sources.push(target)
  return sources
}

async function googleConflicts(windows:CalendarWindow[]):Promise<ExternalConflicts|undefined> {
  if(!windows.length)return
  const sources=googleCalendarSources()
  if(!sources.length)return
  const weeks=[...new Set(windows.map(window=>mondayOf(dateInBerlin(new Date(window.at)))))]
  const lookups=weeks.flatMap(week=>sources.map(source=>({week,source})))
  const synced=new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL AND removed=0
    UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row=>row.event_id))
  const events=new Map<string,ExternalConflicts['windows'][number]>()
  let incomplete=false
  for(let offset=0;offset<lookups.length;offset+=6){
    const checked=await Promise.allSettled(lookups.slice(offset,offset+6).map(({week,source})=>
      google.calendarRange(berlinInstant(week+'T00:00'),berlinInstant(shiftDay(week,8)+'T00:00'),source)))
    for(const result of checked){
      if(result.status==='rejected'){incomplete=true;continue}
      if(result.value.limited)incomplete=true
      for(const event of result.value.events){
        if(synced.has(event.id)||event.allDay)continue
        const at=new Date(event.start).toISOString(),endsAt=new Date(event.end).toISOString()
        events.set(event.id,{id:event.id,title:event.title,at,endsAt})
      }
    }
  }
  return {windows:[...events.values()],incomplete}
}

/** Vorschläge für den Wochenrhythmus aus acht Wochen vor und nach heute: lokaler Kalender und verbundene Google-Kalender. */
async function planningSuggestions(existing: WeekBlock[]) {
  const today = dateInBerlin(), first = shiftDay(today, -56)
  const from = berlinInstant(first + 'T00:00'), to = berlinInstant(shiftDay(today, 56) + 'T00:00')
  const samples: CalendarSample[] = store.db.prepare(`SELECT t.title, t.category, s.at AS start, s.ends_at AS end FROM schedule AS s JOIN tasks AS t ON t.id=s.task_id
    WHERE s.kind='slot' AND s.state!='dismissed' AND s.ends_at IS NOT NULL AND s.at>=? AND s.at<? ORDER BY s.at LIMIT 2000`).all(from, to) as CalendarSample[]
  const synced = new Set(store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL AND removed=0
    UNION SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL`).all().map(row => row.event_id))
  const sources = googleCalendarSources()
  let incomplete = false
  for (let offset = 0; offset < 112; offset += 14) {
    const part = await Promise.allSettled(sources.map(source => google.calendarRange(berlinInstant(shiftDay(first, offset) + 'T00:00'),
      berlinInstant(shiftDay(first, offset + 14) + 'T00:00'), source)))
    for (const result of part) {
      if (result.status === 'rejected') { incomplete = true; continue }
      if (result.value.limited) incomplete = true
      for (const event of result.value.events) {
        if (!event.allDay && !synced.has(event.id)) samples.push({ title: event.title, category: null, start: event.start, end: event.end })
      }
    }
  }
  return { suggestions: suggestBlocks(samples, existing, today), google: sources.length > 0, incomplete }
}

function syncWorker() {
  if (active && store.run(active.id).state === 'cancelled') active.controller.abort()
}

function advisedPriority(input:string){
  const level=/\b(?:mit\s+)?(hoh(?:er|e)|mittler(?:er|e)|niedrig(?:er|e))\s+priorität\b|\bpriorität\s*[:=]?\s*(hoch|mittel|niedrig)\b/iu.exec(input)
  const value=(level?.[1]??level?.[2])?.toLowerCase()
  return value?.startsWith('ho')?'high' as const:value?.startsWith('niedrig')?'low' as const:value?'normal' as const:undefined
}

/** Reiseziel, solange eine Reise läuft; bei mehreren zählt die zuletzt begonnene. */
const tripPlace = () => { const now = trips(store).filter(trip => trip.status === 'ongoing').at(-1)?.destination.split(',')[0]!.trim(); return outfitLocation(now) ? now : '' }
/** Ort für jedes Wetter in LifePilot: Wohnort, unterwegs das Reiseziel. */
const weatherPlace = () => tripPlace() || newsPlace()
/** Vorhersage für die Startseite. Findet der Wetterdienst das Reiseziel nicht, gilt der Wohnort. */
async function homeForecast() {
  const trip = tripPlace(), away = trip ? await weekForecast(trip) : null
  return away ? { ...away, away: true } : weekForecast(newsPlace())
}
const newsPlace = () => { const place = personalProfile(store).fields.location; return outfitLocation(place) ? String(place).trim() : '' }
const newsTried = new Map<string, { text: string, error: string }>()
/** News-Fragen: Bei altem Stand erst neue Meldungen holen und den Auftrag danach fortsetzen; andere Nachrichten laufen solange weiter. Je Nachricht höchstens ein Abruf. */
function newsHandled(id: string, latest: string): boolean {
  const key = id + ':' + store.spoken(id).length, tried = newsTried.get(key), text = tried?.text ?? latest, wish = newsWish(text)
  if (!wish) return false
  if (!tried && cloudModel && !acceptance && (wish === 'refresh' || newsStale(store))) {
    if (newsTried.size > 200) newsTried.clear()
    waitingForNews.add(id)
    void refreshNews(store, newsPlace()).catch(cause => cause instanceof Error ? cause.message : 'Bitte versuche es später noch einmal.').then(error => {
      newsTried.set(key, { text, error }); waitingForNews.delete(id)
      if (!stopping) store.requeue(id)
    })
    return true
  }
  if (wish === 'ask') return false
  store.finishLookup(id, newsCard(store, text, tried?.error))
  return true
}

async function work() {
  if (chatMode === 'disabled' || stopping || active) return
  const next = store.next()
  if (!next) return
  if (next.agent !== manifest.id || next.version !== manifest.version || next.synthetic !== Number(chatMode === 'synthetic') || !isDate(next.reference_day) ||
    next.memory.some(entry => entry.synthetic !== 1 || !uuidPattern.test(entry.id) ||
      !['Bestätigt über Oberfläche', 'Bestätigt über CLI'].includes(entry.source))) {
    store.finish(next.id, null, 'Der Vorgang passt nicht zum freigegebenen Chatprofil.',
      { wallMs: 0, model: null, usage: null, cost: null })
    return
  }
  const controller = new AbortController()
  active = { id: next.id, controller }
  try {
    const latest=store.spoken(next.id).at(-1)??''
    // Erinnerungen im Chat: „Erinner mich morgen um 9 an …“ lokal anlegen, ohne Modell. Fehlt etwas, fragt Pilot gezielt mit Antwort-Knöpfen nach.
    const dialog = reminderDialog(store.spoken(next.id), next.payload.messages.at(-1)?.referenceDay ?? dateInBerlin())
    const source = dialog ? 'chat:' + next.id + ':' + dialog.start : ''
    if (dialog && !store.db.prepare('SELECT 1 FROM reminders WHERE source=?').get(source)) {
      if ('ask' in dialog) {
        if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, { result: { tasks: [], questions: [dialog.ask], ...(dialog.choices.length && { choices: dialog.choices }) }, local: { private: true } })
        return
      }
      if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, reminderMade(dialog.draft, source))
      return
    }
    if (!stopping && !controller.signal.aborted && newsHandled(next.id, latest)) return
    if (!acceptance && !severalRequests(latest)) {
      const weather = await weatherFromChat(latest, weatherPlace(),
        next.payload.messages.at(-1)?.referenceDay ?? dateInBerlin(), undefined, cityOf(planningSettings(store).home.label))
      if (weather) {
        if (!stopping && !controller.signal.aborted) store.finish(next.id, weather, null, offlineMetrics)
        return
      }
    }
    const answers: LookupTools = { store, now: new Date(), ways: { planning: planningSettings(store), context: [], known: knownPlaces(store), search: acceptance ? null : searchPlanningPlaces, transit: acceptance ? null : fetchTransit },
      entries: planEntries, plan: (entries, day) => { const settings = planningSettings(store), base = dayPlan(settings, settings.routine, entries, day); return acceptance ? Promise.resolve(base) : withTransit(base, settings, settings.routine, fetchTransit, new Date(), entries) },
      mails: async () => (await readInboxFeed(google, acceptance, store, false)).messages.map(mail => ({ from: mail.from, subject: mail.subject, at: mail.at })) }
    const filled = presetOf(latest) ? null : store.composed(next.id), later = filled ? reminderDialog([filled]) : null
    if (later && 'draft' in later) {
      if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, reminderMade(later.draft, 'chat:' + next.id + ':antwort'))
      return
    }
    const looked = filled ? await lookup(filled, answers) ?? await lookup(latest, answers) : forModel(latest) ? null : await lookup(latest, answers)
    if (looked) {
      if (!stopping && !controller.signal.aborted) store.finishLookup(next.id, looked)
      return
    }
    // Ort und Weg: Antworten auf „Welchen Ort?“ und „Wie kommst du hin?“ brauchen kein Modell.
    const wayTools: WayTools = { planning: planningSettings(store), context: next.payload.context, known: knownPlaces(store),
      search: acceptance ? null : searchPlanningPlaces, transit: acceptance ? null : fetchTransit }
    const answered = await answerWay(store.openWay(next.id), latest, wayTools)
    if (answered) {
      if (!stopping && !controller.signal.aborted) store.finish(next.id, answered.result, null, offlineMetrics, [], new Map([[answered.result, answered.state]]))
      return
    }
    const previous=store.previousRecipePlan(next.id)
    const stated=localRecipePreference(latest)
    const refinement=previous&&Boolean(stated.include?.length||stated.side||stated.mode||stated.excluded.length)&&
      !/\b(?:plane|termin|kalender|kauf|bestell)\b/iu.test(latest)
    const wantsIdeas=recipeRequest(latest)||refinement
    const portions=Number(/\b(\d{1,2})\s+portion(?:en)?\b/iu.exec(latest)?.[1])
    const fallback:Result|null=wantsIdeas?{
      skill:'grocery' as const,tasks:[],questions:[],
      skillData:{groceryIntent:'ideas' as const,title:null,items:[],steps:[],totalCents:null,
        servings:validRecipeServings(portions)?portions:previous?.servings??1},
    }:null
    const recurring=projectFromChat(store,next.payload)??seriesFromChat(next.payload)??taskBoardFromChat(next.payload)
    const calendarInfo=!recurring&&cloudModel ? await chatGoogleEvents().catch(():{events:DirectoryEvent[],status:GoogleStatus}=>({events:[],status:'unvollständig'})) : {events:[],status:'nicht verbunden' as GoogleStatus}
    const model=recurring ? {result:recurring,error:null,metrics:offlineMetrics} : cloudModel && !(presetOf(latest)==='recipes'&&fallback) ?
      await runCodex({...next.payload,directory:agentDirectory(store,latest,dateInBerlin(),next.payload.messages.map(message=>message.input),calendarInfo.events,calendarInfo.status),analyse:analyseMessage(latest,next.payload.messages.at(-1)?.referenceDay??dateInBerlin())},controller.signal) : {result:fallback,error:null,metrics:offlineMetrics}
    const command=!recurring&&model.result&&!model.result.tasks.length&&!model.result.actions?.length&&!model.result.skillData&&!model.result.parts?.length?model.result.correctedInput?.trim():undefined
    if(command&&command.length<=200&&!stopping&&!controller.signal.aborted){
      const known=store.translated(next.id,command)??await lookup(command,answers)
      if(known){store.finishLookup(next.id,known);return}
      if(newsHandled(next.id,command))return
    }
    // Nie eine leere Antwort zeigen.
    if(model.result&&!stopping&&!recurring){const r=model.result;if(!r.tasks.length&&!r.actions?.length&&!r.skill&&!r.skillData&&!r.parts?.length&&!r.questions.length&&!r.summary&&!r.advice?.length)r.summary='Das habe ich nicht sicher verstanden. Sag es bitte noch einmal mit dem Namen des Eintrags, zum Beispiel „Verschieb den Zahnarzt auf Freitag“.'}
    const result=model.result??fallback
    const {error,metrics}=model
    if (!stopping) {
      const explicit=explicitCategory(latest)
      function categorize(proposal:NonNullable<typeof result>, part=false):NonNullable<typeof result> {
        if (proposal.parts?.length) return {...proposal,parts:proposal.parts.map(child=>categorize(child,true))}
        const tasks=proposal.tasks.map(task=>({...task,
          priority:task.priority??(proposal.tasks.length===1?advisedPriority(latest):undefined),
          category:explicitCategory(task.evidence) ?? (!part&&proposal.tasks.length===1?explicit:null) ?? suggestCategory(task.title,task.evidence) ??
            (/\bb2b\b/iu.test(task.title+' '+task.evidence) ? null : task.category ?? null)}))
        const unknown=tasks.find(task=>!task.category)
        return unknown ? {...proposal,tasks:[],actions:[],advice:[],summary:null,choices:['Arbeit','Uni','Freizeit'],
          questions:[`Gehört „${unknown.title}“ zu Arbeit, Uni oder Freizeit?`,...proposal.questions].slice(0,8)}:
          {...proposal,tasks}
      }
      let categorized=result?categorize(recurring?result:honorSeriesPeriod(result,next.payload)):null
      const plan=categorized?.skillData
      let webRecipes:Awaited<ReturnType<typeof researchPantryRecipes>>=[]
      if(categorized?.skill==='grocery'&&plan&&'groceryIntent' in plan&&!categorized.questions.length&&
        (plan.groceryIntent==='ideas'||wantsIdeas&&plan.groceryIntent==='recipe')){
        const modelPreferences=plan.preferences
        const inherited=refinement?previous?.preferences:undefined
        const preference={
          ...inherited,...modelPreferences,
          excluded:[...new Set([...(inherited?.excluded??[]),...(modelPreferences?.excluded??[]),...stated.excluded])].slice(0,12),
          include:[...new Set([
            ...(/\b(?:statt|ersetz\w*)\b/iu.test(latest)?[]:inherited?.include??[]),
            ...(stated.include??modelPreferences?.include??[]),
          ])].slice(0,6),
          side:stated.side??modelPreferences?.side??inherited?.side,
          mode:stated.mode??modelPreferences?.mode??inherited?.mode,
          allergy:stated.allergy||modelPreferences?.allergy||inherited?.allergy||false,
        }
        if(preference.allergy&&!preference.excluded.length)
          categorized={...categorized,skillData:null,questions:['Welche Zutaten soll ich wegen der Allergie ausschließen?']}
        else{
          const sharePlan={...plan,groceryIntent:'ideas' as const,preferences:preference,
            servings:validRecipeServings(portions)?portions:plan.servings??1}
          categorized={...categorized,skillData:sharePlan}
          if(cloudModel)webRecipes=await researchPantryRecipes(groceryOverview(store).stock,preference,controller.signal)
        }
      }
      const ways=new Map<Result,WayState>(),ready=new Map<Result,LocalReply>()
      const withWays=async(entry:Result)=>{const planned=await planWays(entry,wayTools);if(planned.state)ways.set(planned.result,planned.state);return planned.result}
      if(categorized?.parts?.length){const parts:Result[]=[];for(const [n,part] of categorized.parts.entries()){
        const command=partCommand(part)
        const own=command&&!controller.signal.aborted?await partReply(next.id,n,command,answers):null
        const entry=own?part:await withWays(part)
        if(own)ready.set(entry,own)
        parts.push(entry)
      }categorized={...categorized,parts}}
      else if(categorized)categorized=await withWays(categorized)
      if(!controller.signal.aborted)store.finish(next.id,categorized,categorized?null:error??(cloudModel?'Für diesen Auftrag ist kein Entwurf verfügbar.':'Im Testprofil sind externe Modelle gesperrt. Für diesen Auftrag ist kein lokaler Entwurf verfügbar.'),metrics,webRecipes,ways,ready)
    }
  } catch {
    if (!stopping) store.finish(next.id, null, 'Der Modelladapter konnte nicht gestartet werden.', { wallMs: 0, model: null, usage: null, cost: null })
  } finally {
    active = undefined
    if (!stopping) void notifyPhoneChat(next.id)
  }
}

/** Reiseänderung aus dem Chat übernehmen oder ablehnen (Mac und iPhone). Betroffene Tage bekommen passende Titel;
 * schlägt das fehl, bleibt die Änderung trotzdem bestehen. */
/** Erinnerung lokal anlegen und als Karte zeigen; `source` verhindert, dass dieselbe Nachricht sie zweimal anlegt. */
function reminderMade(draft: ReminderDraft, source: string): LocalReply {
  const made = addReminder(store, { ...draft, source })
  const when = chatWhen(made.due_date + (made.time ? 'T' + made.time : '')) + (made.time ? '' : ' (Mitteilung um 9 Uhr)')
  const extra = [made.repeat !== 'none' ? reminderRepeats[made.repeat] : '', made.alert1 ? 'Hinweis ' + reminderAlerts.find(([m]) => m === made.alert1)?.[1] : ''].filter(Boolean).join(', ')
  return { result: { tasks: [], questions: [] }, local: { private: true, title: 'Erinnerung angelegt',
    lines: [`${reminderKinds[made.kind][1]} ${made.title}`, `${made.repeat === 'none' ? '' : 'ab '}${when}${extra ? ' · ' + extra : ''}`], open: { page: 'Kalender', tab: 'Erinnerungen', label: 'Erinnerung bearbeiten' } } }
}
/** Ein vom Modell abgetrennter Teilauftrag in klaren Worten: dieselben schnellen Wege wie bei einer einzelnen Nachricht. */
async function partReply(id: string, n: number, command: string, answers: LookupTools): Promise<LocalReply | null> {
  const known = store.translated(id, command)
  if (known) return known
  const dialog = reminderDialog([command]), source = `chat:${id}:teil${n}`
  if (dialog && 'ask' in dialog) return { result: { tasks: [], questions: [dialog.ask], ...(dialog.choices.length && { choices: dialog.choices }) }, local: { private: true, compose: command.replace(/[.!?\s]+$/u, '') + ' {}' } }
  if (dialog) return store.db.prepare('SELECT 1 FROM reminders WHERE source=?').get(source) ? null : reminderMade(dialog.draft, source)
  const weather = acceptance ? null : await weatherFromChat(command, weatherPlace(), dateInBerlin(), undefined, cityOf(planningSettings(store).home.label))
  return weather ? { result: weather, local: {} } : lookup(command, answers)
}

async function decideTripFromChat(offer: string, approved: boolean): Promise<{ message: string, tripId?: string }> {
  const decided = decideTripChange(store, offer, approved)
  if (!('retitle' in decided) || !decided.retitle || !decided.tripId) return decided
  const { retitle, ...answer } = decided
  try {
    const saved = trip(store, decided.tripId)
    const days = saved.days.filter(day => retitle.dates.includes(day.date))
    const { titles, texts } = cloudModel ? await refreshDays(saved.draft.destination, saved.draft.stay, days, retitle.target, retitle.keyword, retitle.moved) :
      { titles: fallbackTitles(days, retitle.target, retitle.keyword), texts: [] }
    const fresh = trip(store, decided.tripId)
    const renamed = titles.filter(entry => days.find(day => day.date === entry.date)?.title !== entry.title)
    if (fresh.revision === saved.revision && (renamed.length || texts.length)) {
      changeTrip(store, saved.id, saved.revision, { kind: 'texts', titles: renamed, items: texts })
      return { ...answer, message: answer.message.replace(/\.$/u, '') + (texts.length ? ', Texte und Tagestitel aktualisiert.' : ', Tagestitel aktualisiert.') }
    }
  } catch { /* Titel bleiben unverändert */ }
  return answer
}

/** Daten fürs Widget (Scriptable): Termine von heute (eigene und Google, auch ganztägige), nächster Weg, Fristen bis morgen,
 * Wetter und Ausblick auf morgen. Nur Titel und Zeiten; Orte bleiben auf dem Mac. Wetter höchstens einmal pro Stunde abgefragt. */
let widgetWeather: { key: string, value: { min: number, max: number, rain: number | null, now: number | null, snow: boolean } | null } | undefined
async function widgetData(now = new Date()) {
  const today = dateInBerlin(now), tomorrow = shiftDay(today, 1)
  const clock = (iso: string) => clockOf(new Date(iso).toISOString())
  const cut = (text: string, limit = 60) => String(text ?? '').replace(/[\u0000-\u001f\u007f]/gu, ' ').trim().slice(0, limit)
  const overview = await dayOverview(now)
  const on = (day: string) => overview.entries.filter(entry => dateInBerlin(new Date(entry.start)) === day).sort((a, b) => a.start.localeCompare(b.start))
  const seen = new Set<string>()
  const events = on(today).filter(entry => { const key = entry.start + '|' + entry.title.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return true }).filter(entry => Date.parse(entry.end ?? entry.start) > now.valueOf() - 5 * 60_000).slice(0, 8).map(entry => ({
    start: clock(entry.start), end: entry.end ? clock(entry.end) : '', title: cut(entry.title), now: Date.parse(entry.start) <= now.valueOf(), category: entry.category ?? null }))
  const allDay: string[] = []
  if (!acceptance) {
    const range = await Promise.allSettled(calendarSources().map(calendar => google.calendarRange(berlinInstant(today + 'T00:00'), berlinInstant(tomorrow + 'T00:00'), calendar)))
    for (const item of range) if (item.status === 'fulfilled') for (const event of item.value.events) if (event.allDay && !allDay.includes(cut(event.title))) allDay.push(cut(event.title))
    for (const event of await macEvents(berlinInstant(today + 'T00:00'), berlinInstant(tomorrow + 'T00:00'))) if (event.allDay && !allDay.includes(cut(event.title))) allDay.push(cut(event.title))
  }
  const open = taskBoard(store, today).filter(item => !item.completed && item.due_date && item.due_date <= tomorrow)
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
  const deadlines = open.slice(0, 6).map(item => ({ title: cut(item.title), day: item.due_date!, overdue: item.due_date! < today, today: item.due_date === today }))
  // „Nicht vergessen“: heutige (und überfällige) Erinnerungen, nur Symbol, Titel und Uhrzeit.
  syncLinkedReminders(store, today)
  const remind = remindersOn(store, today, today)
  const reminders = remind.slice(0, 5).map(item => ({ icon: reminderKinds[item.kind][1], title: cut(item.title), time: item.time ?? '', overdue: item.due_date < today }))
  const next = upcoming(overview.today, now)[0]
  const place = weatherPlace(), key = today + ':' + now.getUTCHours() + ':' + place
  if (!acceptance && outfitLocation(place) && widgetWeather?.key !== key) {
    const found = await fetchOutfitWeather(place, today).catch(() => null)
    widgetWeather = { key, value: found ? { min: Math.round(found.min), max: Math.round(found.max), rain: found.rain ?? null, now: found.current !== undefined ? Math.round(found.current) : null, snow: Boolean(found.snow && found.snow > 0) } : null }
  }
  const later = on(tomorrow)
  return {
    v: 1, day: today, updated: clockOf(now.toISOString()), incomplete: overview.incomplete,
    weather: widgetWeather?.key === key ? widgetWeather.value : null,
    holiday: (() => { const region = holidayRegion(personalProfile(store).fields.location); return region ? publicHoliday(today, region) ?? null : null })(),
    leave: next ? { at: clockOf(next.leave), to: cut(next.to, 30), title: cut(next.title), start: clockOf(next.start) } : null,
    events, allDay: allDay.slice(0, 3), deadlines, reminders, more: { deadlines: Math.max(0, open.length - deadlines.length), reminders: Math.max(0, remind.length - reminders.length) },
    tomorrow: { count: later.length, first: later[0] ? { start: clock(later[0].start), title: cut(later[0].title) } : null, wake: overview.tomorrow.wake ? clockOf(overview.tomorrow.wake) : '',
      events: later.slice(0, 4).map(entry => ({ start: clock(entry.start), end: entry.end ? clock(entry.end) : '', title: cut(entry.title), category: entry.category ?? null })) },
    // Nur der Vorname für die Begrüßung.
    name: cut(personalProfile(store).fields.name.split(/\s+/u)[0] ?? '', 30), hour: Number(clockOf(now.toISOString()).slice(0, 2)),
  }
}

/*
 * Mitteilungen außer Briefing und Pilot: Erinnerungen (Zeitpunkt, Hinweis 1/2, Nachfassen), fällige Aufgaben um 9 Uhr, Zeit zum Losgehen,
 * Termine 15 Minuten vorher, Bestellungen (Versand, Zustellung) und neue Mails mit Handlungsbedarf. Jede Art ist am iPhone abschaltbar.
 * Gesendet wird nur ein kurzer Text (Titel, Uhrzeit). Bereits Gesendetes merkt sich `notify-state.json` (0600) bzw. die Erinnerung selbst.
 */
type NotifyState = { tasks?: string, orders?: Record<string, string>, inbox?: string[], leave?: string[], events?: string[], ready?: boolean }
const notifyStateFile = () => join(data, 'notify-state.json')
const readNotifyState = (): NotifyState => { try { return JSON.parse(readFileSync(notifyStateFile(), 'utf8')) as NotifyState } catch { return {} } }
const writeNotifyState = (state: NotifyState) => writeFileSync(notifyStateFile(), JSON.stringify(state), { mode: 0o600 })
let notifying = false, lastPlanCheck = 0
async function sendNotifications(now = new Date()) {
  if (acceptance || nightbot || audit || stopping || notifying) return
  notifying = true
  try {
    const today = dateInBerlin(now), clock = clockOf(now.toISOString()), mac = planningSettings(store).routine.notify
    // Erinnerungen
    syncLinkedReminders(store, today)
    for (const due of dueReminderPushes(store, now)) {
      const item = reminder(store, due.id), kind = due.key.startsWith('nag:') ? 'rem_nag' : (`rem_${item.kind}` as const)
      const allowed = mobile.allows(kind, now)
      if (allowed === 'wait') continue
      markReminderPushed(store, due.id, due.key)
      if (allowed === 'yes') await mobile.push({ title: due.title, body: due.body, open: 'reminders' }, fetch, kind).catch(() => console.warn('Die Erinnerung konnte nicht gesendet werden.'))
      if (mac && !due.key.startsWith('nag:')) await notifyMac(due.title, '', due.body).catch(() => undefined)
    }
    // Hinweis 1 und 2 zu Terminen.
    for (const alert of dueEventAlerts(store, now)) {
      markEventAlert(store, alert.task_id, alert.at)
      const when = alert.start ? clockOf(alert.start) : ''
      if (mobile.allows('event_alerts', now) === 'yes') await mobile.push({ title: ('📅 ' + alert.title).slice(0, 80), body: alert.minutes === 0 ? 'Jetzt' + (when ? ' · ' + when : '') : 'In ' + (alert.minutes >= 1440 ? Math.round(alert.minutes / 1440) + (alert.minutes >= 2880 ? ' Tagen' : ' Tag') : alert.minutes >= 60 ? alert.minutes / 60 + ' Std.' : alert.minutes + ' Min.') + (when ? ' · ' + when + ' Uhr' : ''), open: 'calendar' }, fetch, 'event_alerts').catch(() => undefined)
      if (mac) await notifyMac('📅 ' + alert.title, '', when ? 'um ' + when + ' Uhr' : 'heute').catch(() => undefined)
    }
    const state = readNotifyState()
    // Aufgaben, die heute fällig sind: einmal ab 9 Uhr.
    if (clock >= '09:00' && state.tasks !== today && mobile.allows('tasks', now) !== 'wait') {
      state.tasks = today
      const open = taskBoard(store, today).filter(item => !item.completed && item.due_date && item.due_date <= today)
      if (open.length && mobile.allows('tasks', now) === 'yes') {
        const late = open.filter(item => item.due_date! < today).length
        await mobile.push({ title: open.length === 1 ? 'Heute fällig' : `${open.length} Aufgaben fällig`, body: open.slice(0, 3).map(item => item.title).join(', ') + (open.length > 3 ? ' …' : '') + (late ? ` (${late} überfällig)` : ''), open: 'tasks' }, fetch, 'tasks').catch(() => undefined)
      }
    }
    // Bestellungen: Versand und Zustellung. Beim ersten Lauf nur merken, nichts nachträglich melden.
    const orders = state.orders ?? {}
    for (const order of clothingOrders(store)) {
      const stage = order.cancelledOn ? 'cancelled' : order.deliveredOn ? 'delivered' : order.shippedOn ? 'shipped' : 'ordered'
      if (orders[order.id] === stage) continue
      const allowed = state.ready ? mobile.allows('orders', now) : 'no'
      if (allowed === 'wait') continue
      const before = orders[order.id]; orders[order.id] = stage
      if (allowed === 'yes' && before && (stage === 'shipped' || stage === 'delivered'))
        await mobile.push({ title: stage === 'shipped' ? '📦 Unterwegs' : '📦 Zugestellt', body: order.merchant + (stage === 'shipped' ? ' hat deine Bestellung verschickt.' : ': Bestellung ist angekommen.'), open: 'orders' }, fetch, 'orders').catch(() => undefined)
    }
    state.orders = Object.fromEntries(Object.entries(orders).slice(-300))
    // Posteingang: neue Vorschläge mit Handlungsbedarf (nur Betreff).
    const pending = store.db.prepare("SELECT id,subject FROM inbox_proposals WHERE state='pending' ORDER BY created_at DESC LIMIT 50").all() as { id: string, subject: string }[]
    const known = new Set(state.inbox ?? []), fresh = pending.filter(row => !known.has(String(row.id)))
    const inboxAllowed = state.ready ? mobile.allows('inbox', now) : 'no'
    if (inboxAllowed !== 'wait') {
      if (inboxAllowed === 'yes' && fresh.length) await mobile.push({ title: fresh.length === 1 ? '✉️ Neue Mail' : `✉️ ${fresh.length} neue Mails`, body: fresh.slice(0, 2).map(row => String(row.subject).slice(0, 80)).join(' · '), open: 'inbox' }, fetch, 'inbox').catch(() => undefined)
      state.inbox = [...new Set([...pending.map(row => String(row.id)), ...(state.inbox ?? [])])].slice(0, 200)
    }
    // Losgehen und Termine: höchstens alle 5 Minuten neu rechnen, nur wenn eingeschaltet.
    const wantLeave = mobile.allows('leave', now) === 'yes', wantEvents = mobile.allows('events', now) === 'yes'
    if ((wantLeave || wantEvents) && now.valueOf() - lastPlanCheck > 5 * 60_000) {
      lastPlanCheck = now.valueOf()
      const overview = await dayOverview(now), at = now.valueOf()
      const leaveSent = new Set(state.leave ?? []), eventSent = new Set(state.events ?? [])
      if (wantLeave) for (const item of overview.today.departures) {
        const key = today + '|' + item.leave + '|' + item.title, leave = Date.parse(item.leave)
        if (leaveSent.has(key) || at < leave - 12 * 60_000 || at > leave) continue
        leaveSent.add(key)
        await mobile.push({ title: `🚶 Los um ${clockOf(item.leave)}`, body: `${item.title} um ${clockOf(item.start)}${item.to ? ' · ' + item.to : ''}`, open: 'calendar' }, fetch, 'leave').catch(() => undefined)
      }
      if (wantEvents) for (const entry of overview.entries) {
        const start = Date.parse(entry.start), key = entry.start + '|' + entry.title
        if (eventSent.has(key) || at < start - 17 * 60_000 || at > start) continue
        eventSent.add(key)
        await mobile.push({ title: `📅 ${clockOf(entry.start)} ${entry.title}`.slice(0, 80), body: 'Beginnt in 15 Minuten.', open: 'calendar' }, fetch, 'events').catch(() => undefined)
      }
      state.leave = [...leaveSent].slice(-50); state.events = [...eventSent].slice(-100)
    }
    state.ready = true
    writeNotifyState(state)
  } catch { console.warn('Die Mitteilungen konnten nicht geprüft werden.') }
  finally { notifying = false }
}

/** Am iPhone begonnener Auftrag ist fertig: kurze Mitteilung ohne Inhalt, falls Mitteilungen gekoppelt sind. */
async function notifyPhoneChat(id: string) {
  try {
    if (!mobile.pushReady()) return
    const view = store.present(store.run(id))
    if (view.state === 'queued' || view.state === 'running' || view.state === 'cancelled') return
    const state = view.state === 'failed' ? 'failed' : view.result?.questions.length ? 'question' : view.approvals.some(item => item.state === 'pending') ? 'approval' : 'answer'
    await mobile.notifyChat(id, state)
  } catch { console.warn('Die iPhone-Mitteilung zum Pilot-Auftrag konnte nicht gesendet werden.') }
}

async function route(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  if (req.headers.host !== host) throw new Problem(403, 'Host nicht erlaubt.')
  if (req.headers.origin && req.headers.origin !== origin) throw new Problem(403, 'Herkunft nicht erlaubt.')
  if (!req.url?.startsWith('/') || req.url.startsWith('//')) throw new Problem(400, 'Ungültiger Pfad.')
  const url = new URL(req.url, origin)
  const path = url.pathname
  const method = req.method
  if (method === 'GET' && path === '/oauth/google/callback') {
    if (acceptance) throw new Problem(403, 'Google ist nur im Hauptprofil verfügbar.')
    const linked = await google.complete(url.searchParams)
    res.writeHead(303, { Location: linked ? '/?view=google&google=linked' : '/?view=google&google=cancelled' })
    return res.end()
  }
  const asset = method === 'GET' ? assets.get(path) : undefined
  if (asset) {
    res.writeHead(200, { 'Content-Type': asset.type })
    res.end(readFileSync(join(root, asset.file)))
    return
  }
  if (method === 'POST' && path === '/api/session') {
    if (req.headers.origin !== origin) throw new Problem(403, 'Herkunft erforderlich.')
    const { ticket } = await body(req, ['ticket'])
    prune(tickets)
    prune(sessions)
    const claim = typeof ticket === 'string' ? tickets.get(ticket) : undefined
    if (!claim || typeof ticket !== 'string') throw new Problem(401, 'Anmeldelink abgelaufen.')
    tickets.delete(ticket)
    const session = token()
    sessions.set(session, { expires: Date.now() + 12 * 3600_000, principal: claim.principal })
    res.setHeader('Set-Cookie', `${sessionCookie}=${session}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=43200`)
    return reply(res, 200, { ok: true })
  }
  if (method === 'GET' && path === '/favicon.ico') { res.writeHead(204); res.end(); return }
  if (!path.startsWith('/api/')) throw new Problem(404, 'Seite nicht gefunden.')
  const { channel: client, principal } = identity(req)
  if (principal === 'trinity-probe' && !(method === 'GET' && path === '/api/memory') &&
      !(method === 'POST' && path === '/api/ticket' && client === 'cli')) {
    throw new Problem(403, 'Der Prüfhelfer hat nur Lesezugriff auf seinen Memory-Bereich.')
  }
  if (method !== 'GET' && (method !== 'POST' || (client === 'ui' && req.headers.origin !== origin))) {
    throw new Problem(403, 'Aktion nicht erlaubt.')
  }
  if (path === '/api/grocery' && method === 'GET') return reply(res,200,groceryOverview(store))
  if (path === '/api/grocery/recipe' && method === 'GET') return reply(res,200,groceryAnswer(store,{
    groceryIntent:'ideas',title:null,items:[],steps:[],totalCents:null,
  }))
  if (path === '/api/grocery/scan' && method === 'POST') {
    const allowCodex=imageApproval(req)
    const photo=await uploadOutfitPhoto(req,outfitUploadLimit)
    const receipt=url.searchParams.get('kind')==='receipt'
    const result=await scanGroceries(photo,receipt,url.searchParams.get('kind')==='item',allowCodex)
    if (!receipt) return reply(res,200,result)
    const fingerprint=createHash('sha256').update(photo).digest('hex').slice(0,32)
    const operation=[fingerprint.slice(0,8),fingerprint.slice(8,12),fingerprint.slice(12,16),fingerprint.slice(16,20),fingerprint.slice(20)].join('-')
    return reply(res,200,{...result,operation})
  }
  if (path === '/api/grocery/recipes/ideas' && method === 'GET') {
    const servings=Number(url.searchParams.get('servings')??(grocerySettings(store).household||1))
    if(!validRecipeServings(servings))throw new Problem(400,'Wähle zwischen 1 und 24 Portionen.')
    return reply(res,200,groceryIdeas(store,undefined,undefined,servings))
  }
  if (path === '/api/grocery/settings' && method === 'GET') return reply(res,200,{...grocerySettings(store),diets:groceryDiets,allergyOptions:groceryAllergies,dislikeOptions:groceryDislikes})
  if (path === '/api/grocery/settings' && method === 'POST') {
    const input=await body(req,['settings','revision','confirm'])
    confirmLocalChange(input.confirm)
    return reply(res,200,saveGrocerySettings(store,input.settings,input.revision))
  }
  if (path === '/api/grocery/recipes' && method === 'GET') return reply(res,200,listRecipes(store))
  if (path === '/api/grocery/recipes/decision' && method === 'POST') {
    const {run,turn,save,shop,cancelled,servings,option,confirm}=await body(req,['run','turn','save','shop','cancelled','servings','option','confirm'])
    confirmLocalChange(confirm)
    if(typeof turn!=='number'||!Number.isSafeInteger(turn)||turn<0||typeof save!=='boolean'||typeof shop!=='boolean'||
      typeof cancelled!=='boolean'||cancelled&&(save||shop)||!validRecipeServings(servings)||
      option!==undefined&&(typeof option!=='number'||!Number.isSafeInteger(option)||option<0||option>3))throw new Problem(400,'Ungültige Rezeptentscheidung.')
    return reply(res,200,store.decideRecipe(id(run),turn,{save,shop,cancelled,servings},client,option as number|undefined))
  }
  if (path === '/api/grocery/recipes' && method === 'POST') {
    const input=await body(req,['action','recipe','run','recipeId','part','index','checked','servings','quantities','confirm'])
    confirmLocalChange(input.confirm)
    return reply(res,200,store.transaction(()=>{
      if(input.action==='save') return saveRecipe(store,input.run===undefined?input.recipe:store.recipeFromRun(id(input.run)))
      if(input.action==='portions' && validRecipeServings(input.servings))
        return updateRecipePortions(store,id(input.recipeId),input.servings,input.quantities)
      if(input.action==='remove')return removeRecipe(store,id(input.recipeId))
      if(input.action==='check' && (input.part==='ingredients'||input.part==='steps') && typeof input.index==='number' && typeof input.checked==='boolean') {
        return checkRecipe(store,id(input.recipeId),input.part,input.index,input.checked)
      }
      throw new Problem(400,'Ungültige Rezeptaktion.')
    }))
  }
  if (path === '/api/grocery/change' && method === 'POST') {
    const input=await body(req,['action','place','item','draft','checked','items','receipt','operation','confirm'])
    confirmLocalChange(input.confirm)
    const result=store.transaction(()=>{
      if(input.action==='check' && typeof input.checked==='boolean') return checkGrocery(store,id(input.item),input.checked)
      if(input.action==='checkout' && Array.isArray(input.items) && input.items.length<=500) return checkout(store,input.items.map(id))
      if(input.action==='ingredients' && Array.isArray(input.items) && input.items.length>0 && input.items.length<=30 && typeof input.draft==='string' && bounded(input.draft,120)) {
        return adoptGrocery(store,{title:input.draft,available:[],missing:[],steps:['Rezept'],write:'shop',rows:input.items.map(normalizeGrocery)})
      }
      if(input.action==='scan' && Array.isArray(input.items) && (input.items.length>0||input.receipt!==undefined) && input.items.length<=30 &&
          (input.place==='stock'||input.place==='receipt')) {
        const rows=input.items.map(normalizeGrocery)
        let receipt: {title:string,cents:number,date?:string}|undefined
        if(input.receipt!==undefined) {
          if(input.place!=='receipt'||!input.receipt||typeof input.receipt!=='object'||Array.isArray(input.receipt)) throw new Problem(400,'Ungültiger Kassenbon.')
          const {title,cents,date}=input.receipt as Record<string,unknown>
          if(!bounded(title,120)||typeof title!=='string'||typeof cents!=='number'||!Number.isSafeInteger(cents)||cents<1||cents>1_000_000) throw new Problem(400,'Ungültiger Bonbetrag.')
          const operation=id(input.operation)
          if (date!==undefined && !isDate(date)) throw new Problem(400,'Prüfe das Datum des Kassenbons.')
          receipt={title,cents,...(typeof date==='string'?{date}:{})}
          const digest=createHash('sha256').update(JSON.stringify([rows,receipt])).digest('hex')
          const prior=store.db.prepare('SELECT digest FROM grocery_receipts WHERE operation=?').get(operation)
          if(prior) {
            if(prior.digest!==digest) throw new Problem(409,'Diese Bonbuchung wurde bereits mit anderen Angaben gespeichert.')
            return {ok:true}
          }
          store.db.prepare('INSERT INTO grocery_receipts VALUES (?,?)').run(operation,digest)
        }
        return acceptGroceryRows(store,input.place,rows,receipt)
      }
      if(input.place==='stock'||input.place==='shopping') {
        if(input.action==='put') return putGrocery(store,input.place,input.draft,input.item===undefined?undefined:id(input.item))
        if(input.action==='remove') return removeGrocery(store,input.place,id(input.item))
      }
      throw new Problem(400,'Ungültige Aktion im Vorrat.')
    })
    return reply(res,200,result??{ok:true})
  }
  if (path === '/api/finance' && method === 'GET') return reply(res,200,{...financeOverview(store,financeMonth(url.searchParams.get('month'))),insights:financeInsights(store)})
  if (path === '/api/finance/entry' && method === 'POST') {
    const input=await body(req,['draft','month','id','revision','remove','confirm'])
    confirmLocalChange(input.confirm)
    const month=financeMonth(input.month)
    const existing=input.id===undefined?undefined:{id:id(input.id),revision:Number(input.revision)}
    if(existing && (typeof input.revision!=='number'||!Number.isSafeInteger(input.revision)||input.revision<1)) throw new Problem(400,'Ungültiger Stand des Finanzeintrags.')
    if(input.remove!==undefined && (input.remove!==true || !existing)) throw new Problem(400,'Wähle einen Eintrag zum Entfernen.')
    return reply(res,200,store.transaction(()=>input.remove && existing
      ? deleteFinance(store,existing.id,existing.revision,month):saveFinance(store,input.draft,month,existing)))
  }
  if (path === '/api/finance/subscription-review' && method === 'POST') {
    const input=await body(req,['month','confirm'])
    confirmLocalChange(input.confirm)
    if (!cloudModel) throw new Problem(423,'Die Abo-Prüfung mit Websuche ist in diesem Profil gesperrt.')
    if (subscriptionReviewRunning) throw new Problem(409,'Die Abo-Prüfung läuft bereits.')
    const view=financeOverview(store,financeMonth(input.month))
    const entries=view.entries.filter(entry=>entry.kind==='subscription'&&!entry.refund).slice(0,12)
    subscriptionReviewRunning=true
    const place=[view.settings.location,personalProfile(store).fields.location].find(value=>outfitLocation(value))?.trim() ?? ''
    try { return reply(res,200,await reviewSubscriptions(entries,place,AbortSignal.timeout(175_000))) }
    finally { subscriptionReviewRunning=false }
  }
  if (path === '/api/finance/settings' && method === 'POST') {
    const input=await body(req,['settings','revision','confirm'])
    confirmLocalChange(input.confirm)
    return reply(res,200,store.transaction(()=>saveFinanceSettings(store,input.settings,input.revision)))
  }
  if (path === '/api/finance/chat-draft' && method === 'POST') {
    const input=await body(req,['run','draft','confirm','index'])
    confirmLocalChange(input.confirm)
    const index=input.index??0
    if(typeof index!=='number'||!Number.isSafeInteger(index)||index<0||index>=12) throw new Problem(400,'Ungültige Position.')
    return reply(res,200,store.reviseFinance(id(input.run),input.draft,client,index))
  }
  if(path==='/api/tasks-board'&&method==='GET')return reply(res,200,taskBoard(store))
  if(path==='/api/tasks-board'&&method==='POST'){
    const {source,revision,patch,confirm}=await body(req,['source','revision','patch','confirm'])
    confirmLocalChange(confirm)
    store.transaction(()=>changeBoardSource(store,source,revision,patch))
    return reply(res,200,{ok:true})
  }
  if(path==='/api/projects'&&method==='GET'){
    const hasMail=store.db.prepare('SELECT 1 FROM project_email_suggestions LIMIT 1').get()
    const address=acceptance?'fixture':hasMail?await confirmedMailAccount(google).catch(()=>undefined):undefined
    return reply(res,200,{...projectOverview(store,address?(acceptance?address:mailAccountKey(address)):undefined),gmail:acceptance?undefined:address})
  }
  if(path==='/api/projects'&&method==='POST'){
    const {plan,project,step,revision,confirm}=await body(req,['plan','project','step','revision','confirm'])
    confirmLocalChange(confirm)
    const draft=manualProjectPlan(plan)
    const target=project===undefined?undefined:{id:id(project),revision:Number(revision),...(step!==undefined&&{stepId:id(step)})}
    if(draft.projectIntent!=='create'&&(!target||!Number.isSafeInteger(target.revision)||target.revision<1))
      throw new Problem(400,'Projektbezug fehlt.')
    const projectId=store.transaction(()=>applyProjectChange(store,prepareProjectChange(store,draft,target)))
    return reply(res,200,{id:projectId})
  }
  if(path==='/api/projects/editor'&&method==='POST'){
    const {plan,steps,project,revision,confirm}=await body(req,['plan','steps','project','revision','confirm'],100_000)
    confirmLocalChange(confirm)
    const identity=project===undefined?undefined:{id:id(project),revision:Number(revision)}
    if(identity&&(!Number.isSafeInteger(identity.revision)||identity.revision<1))throw new Problem(400,'Projektbezug fehlt.')
    const projectId=store.transaction(()=>applyProjectChange(store,prepareProjectEditor(store,plan,steps,identity)))
    return reply(res,200,{id:projectId})
  }
  if(path==='/api/projects/mail'&&method==='POST'){
    const {suggestion,revision,approved,confirm}=await body(req,['suggestion','revision','approved','confirm'])
    confirmLocalChange(confirm)
    if(typeof approved!=='boolean'||typeof revision!=='number'||!Number.isSafeInteger(revision))
      throw new Problem(400,'Bestätige einen aktuellen Terminvorschlag.')
    const address=acceptance?'fixture':await confirmedMailAccount(google)
    if(!address)throw new Problem(409,'Das Gmail-Konto ist nicht verbunden.')
    decideProjectMail(store,id(suggestion),acceptance?address:mailAccountKey(address),revision,approved)
    return reply(res,200,{ok:true,revision:approved?revision+1:revision})
  }
  if (path === '/api/depot' && method === 'GET') return reply(res, 200, depotState(store,cloudModel===true))
  if (path === '/api/depot/recognize' && method === 'POST') {
    if (!imageApproval(req)) throw new Problem(400,'Bestätige, dass der Screenshot zur Erkennung an das Modell gesendet wird.')
    const photo=await uploadOutfitPhoto(req,4*1024*1024)
    const format=imageFormat(photo)
    if (!format) throw new Problem(415,'Verwende einen Screenshot als PNG oder JPEG.')
    const positions=await recognizeDepot(photo,format)
    if (!positions.length) throw new Problem(422,'Im Bild wurden keine Depotpositionen erkannt. Du kannst sie auch über die Suche anlegen.')
    return reply(res, 200, {positions})
  }
  if (path === '/api/depot/import' && method === 'POST') {
    const input=await body(req,['positions','removeMissing','confirm'])
    confirmLocalChange(input.confirm)
    store.transaction(()=>importHoldings(store,input.positions,input.removeMissing===true))
    return reply(res, 200, depotState(store,cloudModel===true))
  }
  if (path === '/api/depot/search' && method === 'POST') {
    const input=await body(req,['query','confirm'])
    confirmLocalChange(input.confirm)
    if (!cloudModel) throw new Problem(423,'Die Suche mit Websuche ist in diesem Profil gesperrt. Du kannst Positionen von Hand anlegen.')
    return reply(res, 200, {results:await searchInstruments(searchQuery(input.query))})
  }
  if (path === '/api/depot/holding' && method === 'POST') {
    const input=await body(req,['holding','id','confirm'])
    confirmLocalChange(input.confirm)
    store.transaction(()=>saveHolding(store,input.holding,input.id))
    return reply(res, 200, depotState(store,cloudModel===true))
  }
  if (path === '/api/depot/holding/remove' && method === 'POST') {
    const input=await body(req,['id','confirm'])
    confirmLocalChange(input.confirm)
    store.transaction(()=>removeHolding(store,input.id))
    return reply(res, 200, depotState(store,cloudModel===true))
  }
  if (path === '/api/depot/history/remove' && method === 'POST') {
    const input=await body(req,['id','confirm'])
    confirmLocalChange(input.confirm)
    store.transaction(()=>removeSnapshot(store,input.id))
    return reply(res, 200, depotState(store,cloudModel===true))
  }
  if (path === '/api/depot/news' && method === 'POST') {
    const input=await body(req,['confirm'])
    confirmLocalChange(input.confirm)
    if (!cloudModel) throw new Problem(423,'Der Depot-Überblick mit Websuche ist in diesem Profil gesperrt.')
    startDepotNews(store,depotState(store,true).holdings)
    return reply(res, 202, depotState(store,cloudModel===true))
  }
  if (path === '/api/depot/refresh' && method === 'POST') {
    const input=await body(req,['confirm'])
    confirmLocalChange(input.confirm)
    if (!cloudModel) throw new Problem(423,'Die Kursabfrage mit Websuche ist in diesem Profil gesperrt.')
    startRefresh(store)
    return reply(res, 202, depotState(store,cloudModel===true))
  }
  if (path === '/api/news' && method === 'GET') return reply(res, 200, newsState(store))
  if (path === '/api/news/preferences' && method === 'POST') {
    const input=await body(req,['preferences','confirm'])
    confirmLocalChange(input.confirm)
    savePreferences(store,input.preferences)
    return reply(res, 200, newsState(store))
  }
  if (path === '/api/news/refresh' && method === 'POST') {
    const input=await body(req,['confirm'])
    confirmLocalChange(input.confirm)
    if (!cloudModel) throw new Problem(423,'Das News-Briefing mit Websuche ist in diesem Profil gesperrt.')
    startNews(store,newsPlace())
    return reply(res, 202, newsState(store))
  }
  if (path === '/api/appointments' && method === 'POST') {
    const input = await body(req, ['title', 'date', 'allDay', 'start', 'end', 'repeat', 'until', 'alert1', 'alert2', 'category', 'note', 'place', 'origin', 'originPlace', 'mode', 'confirm'])
    confirmLocalChange(input.confirm)
    return reply(res, 201, { ...createAppointment(store, input), repeats: appointmentRepeats })
  }
  if (path === '/api/event-place') {
    if (method === 'GET') return reply(res, 200, eventPlace(store, planningSettings(store), id(url.searchParams.get('task'))))
    const input = await body(req, ['task', 'place', 'origin', 'originPlace', 'mode', 'confirm'])
    confirmLocalChange(input.confirm)
    return reply(res, 200, saveEventPlace(store, planningSettings(store), id(input.task), input))
  }
  if (path === '/api/reminders') {
    if (method === 'GET') { syncLinkedReminders(store); return reply(res, 200, { items: listReminders(store), kinds: reminderKinds, repeats: reminderRepeats, alerts: reminderAlerts }) }
    const input = await body(req, ['action', 'id', 'revision', 'title', 'due_date', 'time', 'kind', 'repeat', 'deadline', 'alert1', 'alert2', 'note', 'done', 'confirm'])
    confirmLocalChange(input.confirm)
    const values = Object.fromEntries(['title', 'due_date', 'time', 'kind', 'repeat', 'deadline', 'alert1', 'alert2', 'note'].filter(key => input[key] !== undefined).map(key => [key, input[key]]))
    if (input.action === 'add') addReminder(store, { ...values, title: input.title, deadline: input.deadline === true })
    else if (input.action === 'edit') editReminder(store, id(input.id), input.revision, values)
    else if (input.action === 'done') completeReminder(store, id(input.id), input.done !== false)
    else if (input.action === 'remove') removeReminder(store, id(input.id))
    else throw new Problem(400, 'Ungültige Aktion.')
    return reply(res, 200, { items: listReminders(store), kinds: reminderKinds, repeats: reminderRepeats, alerts: reminderAlerts })
  }
  if (path === '/api/mobile') {
    // Schlüssel und Einrichtung gibt es nur in der angemeldeten Oberfläche, nicht über Adapter oder Chat.
    if (client !== 'ui') throw new Problem(403, 'Nur in der LifePilot-Oberfläche.')
    if (method === 'GET') return reply(res, 200, mobile.status())
    const input = await body(req, ['action','host','areas','code','confirm','auto','shortcut','widget','push','id','choice','notify'])
    confirmLocalChange(input.confirm)
    if (input.action === 'key') return reply(res, 200, { key: mobile.pairing() })
    if (input.action === 'shortcut-url') return reply(res, 200, { url: mobile.shortcutUrl() })
    if (input.action === 'setup') mobile.setup(input.host)
    else if (input.action === 'update') await mobile.update(input.areas, phoneExtras)
    else if (input.action === 'lock') await mobile.setLock(input.areas, input.code)
    else if (input.action === 'options') { mobile.setOptions({ auto: input.auto, shortcut: input.shortcut, widget: input.widget, push: input.push }); if (typeof input.widget === 'boolean') await mobile.update(mobile.status().areas, phoneExtras) }
    else if (input.action === 'push-test') { if (!await mobile.push({ title: 'LifePilot', body: 'Mitteilungen ans iPhone funktionieren.' })) throw new Problem(409, 'Das iPhone ist noch nicht für Mitteilungen gekoppelt.') }
    else if (input.action === 'notify') mobile.setNotify(input.notify)
    else if (input.action === 'resolve') mobile.resolve(input.id, input.choice)
    else if (input.action === 'disable') mobile.disable()
    else throw new Problem(400, 'Ungültige iPhone-Aktion.')
    return reply(res, 200, mobile.status())
  }
  if (path === '/api/planning-settings' && method === 'GET') return reply(res, 200, planningSettings(store))
  // „Jetzt dran“ auf Start: dieselbe kurze Auswahl wie im Widget.
  // Wetterkarte auf Start; ohne Wohnort im Profil bleibt sie leer.
  if (path === '/api/weather' && method === 'GET') return reply(res, 200, { forecast: acceptance ? null : await homeForecast(), place: Boolean(weatherPlace()) })
  if (path === '/api/now' && method === 'GET') return reply(res, 200, await widgetData())
  if (path === '/api/day-plan' && method === 'GET') {
    const { entries: _, ...overview } = await dayOverview()
    return reply(res, 200, overview)
  }
  if (path === '/api/planning-settings' && method === 'POST') {
    const { settings, revision, confirm } = await body(req, ['settings','revision','confirm'])
    confirmLocalChange(confirm)
    return reply(res, 200, savePlanningSettings(store, settings, revision))
  }
  if (path === '/api/planning-settings/places' && method === 'POST') {
    const { query, confirm } = await body(req, ['query','confirm'])
    confirmLocalChange(confirm)
    return reply(res, 200, { hits: await searchPlanningPlaces(query) })
  }
  if (path === '/api/planning-settings/stops' && method === 'POST') {
    const { query, confirm } = await body(req, ['query','confirm'])
    confirmLocalChange(confirm)
    if (acceptance) return reply(res, 200, { hits: [] })
    return reply(res, 200, { hits: await searchStops(query) })
  }
  if (path === '/api/planning-settings/suggestions' && method === 'POST') {
    const { blocks, confirm } = await body(req, ['blocks','confirm'])
    confirmLocalChange(confirm)
    const known = knownBlocks(blocks)
    return reply(res, 200, await planningSuggestions(known))
  }
  if (path === '/api/profile' && method === 'GET') return reply(res, 200, personalProfile(store))
  if (path === '/api/profile' && method === 'POST') {
    const { fields, revision, confirm } = await body(req, ['fields','revision','confirm'])
    confirmLocalChange(confirm)
    return reply(res, 200, savePersonalProfile(store, fields, revision))
  }
  const draftRoute = /^\/api\/trips\/draft\/([\w-]+)$/.exec(path)
  if (draftRoute && method==='GET') return reply(res,200,readTripPreview(store,id(draftRoute[1])))
  if (path === '/api/trips/places' && method === 'GET') {
    const kind=url.searchParams.get('kind')
    if (kind==='address') {
      return reply(res,200,{addresses:await searchTripAddresses(url.searchParams.get('q')??'',url.searchParams.get('destination')??'')})
    }
    if (kind!=='destination' && kind!=='departure') throw new Problem(400,'Wähle Reiseziel oder Abreiseort.')
    return reply(res,200,{places:await searchTripPlaces(url.searchParams.get('q')??'',kind==='departure')})
  }
  if (path === '/api/currency' && method === 'GET') {
    if (acceptance) return reply(res,200,{from:'EUR',to:'USD',rate:1.08,date:'2026-01-01',source:'Testprofil',fetched:new Date().toISOString()})
    return reply(res,200,await exchangeRate(url.searchParams.get('from'),url.searchParams.get('to'),url.searchParams.get('refresh')==='1'))
  }
  if (path === '/api/trips/guide-progress' && method === 'GET') {
    const entry=guideProgress.get(id(url.searchParams.get('preview')))
    return reply(res,200,entry ? {done:entry.done,total:entry.total,seconds:Math.round((Date.now()-entry.started)/1000)} : {done:0,total:0,seconds:0})
  }
  if (path === '/api/trips/map' && method === 'GET') return reply(res,200,loadMapState(store,id(url.searchParams.get('trip'))))
  if (path === '/api/trips' && method === 'GET') return reply(res,200,trips(store).map(entry=>({...entry,picture:destinationPicture(store,entry.destination)})))
  if (path === '/api/trips/extras' && method === 'GET') return reply(res,200,tripExtras(id(url.searchParams.get('trip'))))
  if (path === '/api/trips/mail' && method === 'GET') return reply(res,200,{open:openMailBookings(store),mail:readsMail()})
  if (path === '/api/trips/picture' && method === 'GET') {
    const key=url.searchParams.get('id') ?? '', photo=/^[a-f0-9]{32}$/u.test(key) ? travelPicture(store,key) : undefined, type=photo && imageType(photo)
    if (!photo || !type) throw new Problem(404,'Bild nicht gefunden.')
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff'})
    return res.end(photo)
  }
  if (path === '/api/trips/document' && method === 'GET') {
    const file=tripDocument(store,id(url.searchParams.get('id')))
    res.writeHead(200,{'Content-Type':file.type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Disposition':"inline; filename*=UTF-8''"+encodeURIComponent(file.name).replace(/['()*]/gu,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase())})
    return res.end(file.data)
  }
  if (path === '/api/trips/document' && method === 'POST') {
    confirmLocalChange(req.headers['x-lifepilot-confirm']==='trip-document')
    if (req.headers['content-type']!=='application/octet-stream') throw new Problem(415,'Wähle ein PDF, JPEG oder PNG.')
    const tripId=id(url.searchParams.get('trip')), booking=url.searchParams.get('booking') ? id(url.searchParams.get('booking')) : ''
    const data=await uploadOutfitPhoto(req,documentLimit).catch(error=>{throw error instanceof Problem && error.status===413 ? new Problem(413,'Die Datei darf höchstens 10 MB groß sein.') : error})
    return reply(res,200,{documents:addTripDocument(store,tripId,booking,(url.searchParams.get('name') ?? '').slice(0,200),data)})
  }
  const tripDetail = /^\/api\/trips\/([a-f0-9-]{36})$/iu.exec(path)
  if (tripDetail && method === 'GET') return reply(res,200,trip(store,id(tripDetail[1])))
  if (method === 'POST' && path.startsWith('/api/trips/')) {
    if (path === '/api/trips/media') {
      const { tripId, refresh, confirm } = await body(req,['tripId','refresh','confirm'])
      confirmLocalChange(confirm)
      prepareTrip(trip(store,id(tripId)).id,refresh===true)
      return reply(res,200,tripExtras(id(tripId)))
    }
    if (path === '/api/trips/phrases') {
      const { tripId, category, text, remove, confirm } = await body(req,['tripId','category','text','remove','confirm'])
      confirmLocalChange(confirm)
      const key=id(tripId)
      if (remove!==undefined) { removePhrase(store,key,id(remove)); return reply(res,200,{added:[],phrases:tripPhrases(store,key)}) }
      return reply(res,200,await translatePhrases(key,{category,text}))
    }
    if (path === '/api/trips/chat-phrases') {
      // Sätze aus einer Pilot-Antwort in die passende Reise übernehmen; der Inhalt kommt aus dem gespeicherten Lauf, nicht aus der Anfrage.
      const { run, tripId, confirm } = await body(req,['run','tripId','confirm'])
      confirmLocalChange(confirm)
      const view=store.present(store.run(id(run))), plan=view.result?.skill==='travel' ? view.result.skillData : undefined
      if (!plan || !('intent' in plan) || plan.intent!=='phrases') throw new Problem(409,'Diese Antwort enthält keine Sätze.')
      const target=tripId===undefined ? phraseTrip(store,plan.destination) : trips(store).find(entry=>entry.id===id(tripId))
      if (!target) return reply(res,200,{choices:trips(store)})
      const added=savePhrases(store,target.id,translatedCategory,chatPhrases(plan.brief))
      return reply(res,200,{destination:target.destination,trip:target.id,added:added.length})
    }
    if (path === '/api/trips/document-remove') {
      const { tripId, item, confirm } = await body(req,['tripId','item','confirm'])
      confirmLocalChange(confirm)
      return reply(res,200,{documents:removeTripDocument(store,id(tripId),id(item))})
    }
    if (path === '/api/trips/mail-booking') {
      const { item, tripId, confirm } = await body(req,['item','tripId','confirm'])
      confirmLocalChange(confirm)
      return reply(res,200,{open:decideMailBooking(store,id(item),tripId===undefined ? undefined : id(tripId))})
    }
    if (path === '/api/trips/mail-search') {
      const { tripId, auto, confirm } = await body(req,['tripId','auto','confirm'])
      confirmLocalChange(confirm)
      const key=trip(store,id(tripId)).id
      if (acceptance || auto===true && (!readsMail() || scanningInbox || searchedRecently(store,key))) return reply(res,200,{checked:0,found:0,added:0,skipped:true})
      if (!readsMail()) throw new Problem(409,'Verbinde zuerst den Gmail-Lesezugriff unter Einstellungen → Verbindungen.')
      if (scanningInbox) throw new Problem(409,'Ein Mail-Abgleich läuft bereits. Versuche es gleich erneut.')
      scanningInbox=true
      try {
        const now=Math.ceil(Date.now()/1000), result=await google.searchTravelMails(now-300*86_400,now)
        const outcome=scanBookingMails(store,result.mails,result.account)
        markSearched(store,key)
        return reply(res,200,{checked:result.mails.length,...outcome})
      } finally {scanningInbox=false}
    }
    if (path === '/api/trips/map') {
      const input = await body(req,['tripId','state','confirm'],65_536)
      confirmLocalChange(input.confirm)
      return reply(res,200,saveMapState(store,id(input.tripId),input.state))
    }
    if (path === '/api/trips/windows') {
      const input = await body(req,['start','end','weekdays','state','maxLeave','approved','shiftWork','includeCalendar','tripId','confirm'])
      confirmLocalChange(input.confirm)
      const lodging=input.tripId===undefined ? [] : trip(store,id(input.tripId)).bookings.filter(entry=>entry.kind==='stay' && entry.status==='confirmed')
      if (lodging.length>1) throw new Problem(409,'Mehrere Unterkünfte sind bestätigt. Wähle einen Zeitraum ohne Buchungsabgleich.')
      return reply(res,200,travelWindows(store,input,lodging[0]))
    }
    if (path === '/api/trips/chat-change') {
      const { run, turn, tripId, confirm } = await body(req,['run','turn','tripId','confirm'])
      confirmLocalChange(confirm)
      if (typeof turn!=='number' || !Number.isSafeInteger(turn) || turn<0) throw new Problem(400,'Ungültiger Dialogstand.')
      return reply(res,200,await previewTripChange(store,id(run),turn,tripId===undefined ? undefined : id(tripId),cloudModel ? rewriteActivities : undefined))
    }
    if (path === '/api/trips/chat-decision') {
      const { offer, approved, confirm } = await body(req,['offer','approved','confirm'])
      confirmLocalChange(confirm)
      if (typeof approved!=='boolean') throw new Problem(400,'Wähle Ja oder Nein.')
      return reply(res,200,await decideTripFromChat(id(offer),approved))
    }
    if (path === '/api/trips/chat-preview') {
      const { run, turn, confirm } = await body(req,['run','turn','confirm'])
      confirmLocalChange(confirm)
      if (typeof turn!=='number' || !Number.isSafeInteger(turn) || turn<0) throw new Problem(400,'Ungültiger Dialogstand.')
      return reply(res,200,chatTripPreview(store,{run:id(run),turn}))
    }
    if (path === '/api/trips/preview') {
      const { draft, confirm } = await body(req,['draft','confirm'])
      confirmLocalChange(confirm)
      return reply(res,200,previewTrip(draft,undefined,undefined,store))
    }
    if (path === '/api/trips/guide') {
      const { preview, confirm } = await body(req,['preview','confirm'])
      confirmLocalChange(confirm)
      if (!cloudModel) throw new Problem(423,'Der externe Reiseguide ist in diesem Profil gesperrt. Speichere bei Bedarf die lokale Reisevorschau.')
      return reply(res,200,await generateTripPreview(store,id(preview),async plan=>{
        const forecast=fetchOutfitWeather(plan.draft.destination.split(',')[0].trim(),plan.draft.start).catch(()=>undefined)
        const key=id(preview)
        guideProgress.set(key,{done:0,total:0,started:Date.now()})
        const guide=await createTripGuide(plan,AbortSignal.timeout(GUIDE_MS),undefined,(done,total)=>guideProgress.set(key,{done,total,started:guideProgress.get(key)?.started ?? Date.now()}))
          .finally(()=>setTimeout(()=>guideProgress.delete(key),60_000))
        const weather=await forecast
        return weather ? {...guide,packingTemperature:weather.max} : guide
      }))
    }
    if (path === '/api/trips/save') {
      const { preview, confirm } = await body(req,['preview','confirm'])
      confirmLocalChange(confirm)
      const made=saveTrip(store,id(preview))
      attachMailBookings(store)
      prepareTrip(made.id)
      return reply(res,200,trip(store,made.id))
    }
    if (path==='/api/trips/google' || path==='/api/trips/remove') {
      const {tripId,confirm}=await body(req,['tripId','confirm'])
      confirmLocalChange(confirm)
      const key=id(tripId)
      if (tripCalendarJobs.has(key)) throw new Problem(409,'Für diese Reise läuft bereits eine Kalenderaktion.')
      tripCalendarJobs.add(key)
      try {
        const removing=path.endsWith('/remove')
        const saved=trip(store,key)
        if (!removing && saved.googleCalendar==='saved') return reply(res,200,saved)
        if (removing && !saved.googleCalendar) return reply(res,200,removeSavedTrip(store,key))
        if (removing) {
          const calendar=googleLifePilotCalendar(store)
          // Ohne bekannten Kalender wurde nie etwas eingetragen: Dann genügt das Löschen in LifePilot.
          if (calendar && calendar!=='pending') {
            if (!googleWritable()) throw new Problem(409,'Verbinde zuerst den Google-Kalender für Schreibzugriffe.')
            await google.removeTrip(calendar,key)
          }
          return reply(res,200,removeSavedTrip(store,key))
        }
        // Klappt es gerade nicht, bleibt die Freigabe gemerkt und LifePilot holt den Eintrag im Hintergrund nach.
        store.db.prepare('INSERT OR IGNORE INTO trip_google_events (trip_id) VALUES (?)').run(key)
        if (googleWritable()) await syncTripBlock(store,google,key).catch(()=>console.warn('Der Reiseblock wird später bei Google eingetragen.'))
        return reply(res,200,trip(store,key))
      } finally {tripCalendarJobs.delete(key)}
    }
    if (path==='/api/trips/packing-weather') {
      const {tripId,confirm}=await body(req,['tripId','confirm'])
      confirmLocalChange(confirm)
      const current=trip(store,id(tripId))
      const destination=current.draft.destination.split(',')[0].trim()
      const date=current.draft.start>=dateInBerlin() ? current.draft.start : dateInBerlin()
      const forecast=await fetchOutfitWeather(destination,date)
      return reply(res,200,changeTrip(store,current.id,current.revision,{kind:'packing-weather',temperature:forecast.max}))
    }
    if (path === '/api/trips/change') {
      const { tripId, revision, patch, confirm } = await body(req,['tripId','revision','patch','confirm'])
      confirmLocalChange(confirm)
      if (typeof revision!=='number' || !Number.isSafeInteger(revision) || revision<1) throw new Problem(400,'Ungültiger Reisestand.')
      const key=id(tripId)
      if (tripCalendarJobs.has(key)) throw new Problem(409,'Für diese Reise läuft bereits eine Kalenderaktion.')
      if (patch && typeof patch==='object' && Reflect.get(patch,'kind')==='dates') {
        const saved=trip(store,key)
        if (saved.revision!==revision) throw new Problem(409,'Die Reise wurde seitdem geändert. Lade sie erneut.')
        const next=tripDateChange(saved,Reflect.get(patch,'start'),Reflect.get(patch,'end')).draft
        if (next.start===saved.draft.start && next.end===saved.draft.end) return reply(res,200,saved)
        if (saved.googleCalendar) {
          tripCalendarJobs.add(key)
          try {
            if (saved.googleCalendar==='pending' && googleWritable()) await syncTripBlock(store,google,key).catch(()=>undefined)
            const calendar=googleLifePilotCalendar(store)
            const event=store.db.prepare('SELECT event_id FROM trip_google_events WHERE trip_id=?').get(key)?.event_id
            // Noch kein Kalender bei Google: Der Eintrag entsteht später gleich mit den neuen Daten.
            if (!calendar || calendar==='pending') return reply(res,200,changeTrip(store,key,trip(store,key).revision,patch))
            if (typeof event!=='string') throw new Problem(409,'Google ist gerade nicht erreichbar. Ändere den Zeitraum später erneut.')
            await google.moveTrip(calendar,event,tripCalendarTitle(saved.draft.destination),
              {start:saved.draft.start,end:shiftDay(saved.draft.end,1)},
              {start:next.start,end:shiftDay(next.end,1)})
            return reply(res,200,changeTrip(store,key,trip(store,key).revision,patch))
          } finally {tripCalendarJobs.delete(key)}
        }
      }
      return reply(res,200,changeTrip(store,key,revision,patch))
    }
  }
  if (path==='/api/outfits/resale' && method==='GET') return reply(res,200,resaleList(store))
  if (path==='/api/outfits/resale' && method==='POST') {
    const {item,action,details,confirm}=await body(req,['item','action','details','confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,store.transaction(()=>changeResale(store,id(item),action,details)))
  }
  if (path==='/api/outfits/travel' && method==='GET') return reply(res,200,travelWardrobe(store,id(url.searchParams.get('trip'))))
  if (path==='/api/outfits/travel' && method==='POST') {
    const {tripId,items,item,removeItem,confirm}=await body(req,['tripId','items','item','removeItem','confirm'])
    confirmLocalChange(confirm)
    const tripKey=id(tripId)
    if (removeItem!==undefined) {
      if (item!==undefined || items!==undefined) throw new Problem(400,'Wähle ein Teil zum Auspacken.')
      return reply(res,200,store.transaction(()=>{
        store.db.prepare('DELETE FROM wardrobe_travel WHERE trip_id=? AND wardrobe_id=?').run(tripKey,id(removeItem))
        return travelWardrobe(store,tripKey)
      }))
    }
    if (item!==undefined && items===undefined) {
      return reply(res,200,store.transaction(()=>addTravelWardrobeItem(store,tripKey,id(item))))
    }
    if (item!==undefined || !Array.isArray(items) || items.length>80) throw new Problem(400,'Wähle bis zu 80 Kleidungsstücke.')
    return reply(res,200,store.transaction(()=>saveTravelWardrobe(store,tripKey,items.map(id))))
  }
  if (path==='/api/outfits/fragrance-edit' && method==='POST') {
    const {scent,confirm,...fields}=await body(req,['scent','name','brand','containerMl','profile','character','purpose','intensity','notes','pairing','occasions','seasons','times','confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,updateFragrance(store,id(scent),fields))
  }
  // Vorschlag fürs Bearbeiten-Fenster; gespeichert wird erst mit „Speichern“.
  if (path==='/api/outfits/fragrance-fill' && method==='POST') {
    const {name,brand,confirm}=await body(req,['name','brand','confirm'])
    confirmLocalChange(confirm)
    if (!cloudModel || acceptance) throw new Problem(423,'Die KI-Suche ist in diesem Profil gesperrt.')
    const title=field(name,120).trim()
    if (title.length<3) throw new Problem(400,'Gib zuerst den Namen des Dufts ein.')
    const found=await lookUpScent({name:title,brand:typeof brand==='string'?brand.slice(0,75):''},runStructuredCodex).catch(()=>{throw new Problem(502,'Die KI-Suche hat nicht geklappt. Versuche es gleich noch einmal.')})
    if (!found) throw new Problem(404,'Zu diesem Duft gab es keine verlässlichen Angaben. Prüfe Name und Marke.')
    return reply(res,200,found)
  }
  if (path==='/api/outfits/fragrances' && method==='GET') {
    researchScents(fragrancesToResearch(store))
    return reply(res,200,shownScents())
  }
  if (path==='/api/outfits/fragrance-photo' && method==='GET') {
    const image=fragrancePhoto(store,id(url.searchParams.get('scent')))
    if (!image) throw new Problem(404,'Produktfoto nicht gefunden.')
    res.writeHead(200,{'Content-Type':image.mime,'Cache-Control':'private, no-store'})
    return res.end(image.photo)
  }
  if (path==='/api/outfits/fragrance-label' && method==='POST') {
    confirmLocalChange(req.headers['x-lifepilot-confirm']==='image')
    const {recognizedText}=await analyzeOutfitPhoto(await uploadOutfitPhoto(req,outfitUploadLimit))
    const query=recognizedText.split('\n').map(line=>line.trim()).filter(Boolean).slice(0,5).join(' ').slice(0,150)
    return reply(res,200,{query})
  }
  if (path==='/api/outfits/fragrance-search' && method==='POST') {
    const input=await body(req,['query','confirm'])
    confirmLocalChange(input.confirm)
    const query=field(input.query,500)
    if (query.trim().length<3) throw new Problem(400,'Gib den Duftnamen ein.')
    const candidates=await searchFragrances(query)
    return reply(res,200,{candidates,query:normalizedFragranceQuery(query)})
  }
  if (path==='/api/outfits/fragrances' && method==='POST') {
    const {draft,photoToken,remove,confirm}=await body(req,['draft','photoToken','remove','confirm'])
    confirmLocalChange(confirm)
    if (remove) {
      if (!store.db.prepare('DELETE FROM wardrobe_fragrances WHERE id=?').run(id(remove)).changes) throw new Problem(404,'Duft nicht gefunden.')
      return reply(res,200,{removed:true})
    }
    return reply(res,200,keepFragrance(id(photoToken),draft))
  }
  if (path === '/api/outfits' && method === 'GET') return reply(res, 200, {
    ...outfitOverview(store, acceptance), canPaint:canPaint(), weatherPlace: weatherPlace(),
  })
  if (path === '/api/clothing-orders/photo' && method === 'GET') {
    const photo = orderItemPhoto(store,id(url.searchParams.get('item')))
    if (!photo) throw new Problem(404,'Kein Artikelbild vorhanden.')
    res.writeHead(200,{ 'Content-Type':'image/png', 'Cache-Control':'private, no-store' })
    return res.end(photo)
  }
  if (path === '/api/outfits/today' && method === 'GET') { const day=await dayLook(); return reply(res,200,day ? {look:day.look,proposal:day.proposal} : {}) }
  if (path === '/api/outfits/pieces' && method === 'POST') {
    if (!imageApproval(req)) throw new Problem(403,'Bestätige zuerst die Übertragung an dein KI-Modell.')
    return reply(res,200,{pieces:await photoPieces(await uploadOutfitPhoto(req,outfitUploadLimit))})
  }
  if (path === '/api/outfits/prepared-photo' && method === 'GET') {
    const file = preparedPhoto(id(url.searchParams.get('token')))
    res.writeHead(200,{ 'Content-Type':'image/png', 'Cache-Control':'private, no-store' })
    return res.end(file)
  }
  if (path === '/api/outfits/analyze-photo' && method === 'POST') {
    const allowCodex=imageApproval(req)
    const upload = await uploadOutfitPhoto(req,outfitUploadLimit)
    const { draft, photo:cutout, feature, personFree, cutout:isolated } = await analyzeOutfitPhoto(upload)
    let photo = cutout, usable = personFree
    const catalog = matchProductPhoto(feature)
    if (catalog && (!draft.model || draft.model===catalog.model)) {
      return reply(res,200,{draft:{...draft,...catalog},photoToken:stageOutfitPhoto(photo),usable,
        note:'Ähnliches Herstellerfoto im lokalen Katalog gefunden. Prüfe Modell und Variante.'})
    }
    let modelFailed = false
    const visual=allowCodex && !draft.model ? await analyzeCodexImage(photo,'png','garment',() => { modelFailed = true }) : undefined
    const result={...visual,...draft}
    if (visual?.name && !draft.brand && !draft.model) result.name=visual.name
    if (result.model && !draft.model && draft.brand && visual?.brand?.toLowerCase()!==draft.brand.toLowerCase()) delete result.model
    // Getragenes Teil (Spiegelselfie): lokal aus dem Foto lösen. Gelingt das nicht sauber, wird das Foto nicht als Kachel angeboten.
    const kind = personFree ? undefined : wornKind(result.category ?? outfitGarment(result.name ?? '')?.category,result.name)
    const cut = kind && await analyzeOutfitPhoto(upload,kind).catch(() => undefined)
    if (cut?.wornClean) { photo = cut.photo; usable = true }
    const note = draft.model ? 'Modell aus dem sichtbaren Etikett erkannt. Prüfe die Variante vor dem Speichern.' :
      'Prüfe die erkannten Angaben. Ein Foto vom Etikett oder ein Produktlink hilft beim genauen Modell.'
    return reply(res,200,{draft:{...result,...outfitGarment(result.name ?? '')},photoToken:stageOutfitPhoto(photo),usable,isolated,modelFailed,note})
  }
  if (path === '/api/outfits/look-photo') {
    if (method === 'GET') {
      const file = lookPhoto(store,id(url.searchParams.get('photo')))
      if (!file) throw new Problem(404,'Foto nicht gefunden.')
      res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'private, no-store'})
      return res.end(file)
    }
    confirmLocalChange(req.headers['x-lifepilot-confirm'] === 'image')
    const look = url.searchParams.get('look')
    const lookId = look === null ? undefined : id(look)
    const name = url.searchParams.get('name') ?? undefined
    const replacement = url.searchParams.get('replace')
    const photo = await prepareFullOutfitPhoto(await uploadOutfitPhoto(req,outfitUploadLimit))
    return reply(res,200,store.transaction(()=>saveLookPhoto(store,photo,lookId,name,replacement ? id(replacement) : undefined)))
  }
  if (path === '/api/outfits/photo') {
    const target = url.searchParams.get('item')
    const item = target === 'profile' ? target : id(target)
    if (method === 'GET') {
      const file = url.searchParams.get('original')==='1' ? originalPhoto(store,item) ?? outfitPhoto(store,item) : outfitPhoto(store,item)
      if (!file) throw new Problem(404,'Foto nicht gefunden.')
      res.writeHead(200, { 'Content-Type': file.mime, 'Cache-Control': 'private, no-store' })
      return res.end(file.photo)
    }
    confirmLocalChange(req.headers['x-lifepilot-confirm'] === 'image')
    const bytes = await uploadOutfitPhoto(req)
    if (target === 'profile') return reply(res, 200, attachOutfitPhoto(store,item,bytes,photoMime(bytes),'own'))
    return reply(res, 200, attachOutfitPhoto(store,item,(await analyzeOutfitPhoto(bytes)).photo,'image/png','own'))
  }
  if (method === 'POST' && path.startsWith('/api/outfits/')) {
    if (path==='/api/outfits/look-pieces') {
      const {look,items,confirm}=await body(req,['look','items','confirm'])
      confirmLocalChange(confirm)
      if (!Array.isArray(items) || items.length>16) throw new Problem(400,'Wähle bis zu 16 Kleidungsstücke.')
      return reply(res,200,store.transaction(()=>assignLookPieces(store,id(look),items.map(id))))
    }
    if (path==='/api/outfits/look-analyze') {
      const {photo,confirm,codex}=await body(req,['photo','confirm','codex'])
      confirmLocalChange(confirm)
      const allowCodex=confirmCodexImage(codex===true)
      const image=lookPhoto(store,id(photo))
      if (!image) throw new Problem(404,'Tragefoto nicht gefunden.')
      const bytes=Buffer.from(image)
      const names=allowCodex ? await analyzeCodexImage(bytes,'jpeg','look') : []
      if (!names.length) {
        const {draft}=await analyzeOutfitPhoto(bytes)
        if (draft.name && outfitGarment(draft.name)) names.push(draft.name)
      }
      const wardrobe=outfitOverview(store).wardrobe
      return reply(res,200,{pieces:names.map(name=>{
        const type=outfitGarment(name)?.garmentType
        return {name,suggestions:type ? wardrobe.filter(item=>
          (item.garmentType || outfitGarment(item.name)?.garmentType)===type).slice(0,8).map(item=>item.id) : []}
      })})
    }
    if (path === '/api/outfits/item') {
      const { draft, item, confirm, photoToken, removePhoto } = await body(req,['draft','item','confirm','photoToken','removePhoto'])
      confirmLocalChange(confirm)
      if (removePhoto !== undefined && (removePhoto !== true || photoToken !== undefined || item === undefined)) throw new Problem(400,'Ungültige Fotoauswahl.')
      outfitOverview(store, acceptance)
      const key = photoToken === undefined ? undefined : id(photoToken)
      const photo = key ? preparedPhoto(key) : undefined
      const result = store.transaction(() => {
        const saved = saveWardrobe(store,draft,item === undefined ? undefined : id(item))
        if (photo) attachOutfitPhoto(store,saved.id,photo,photoMime(photo),key?preparedPhotos.get(key)?.origin:undefined,key?preparedPhotos.get(key)?.original:undefined)
        if (removePhoto) detachOutfitPhoto(store,saved.id)
        return saved
      })
      if (key) preparedPhotos.delete(key)
      return reply(res,200,result)
    }
    if (path === '/api/outfits/paint') {
      const { photoToken, item, part, confirm } = await body(req,['photoToken','item','part','confirm'])
      confirmLocalChange(confirm)
      if ((photoToken===undefined)===(item===undefined)) throw new Problem(400,'Wähle genau ein Foto.')
      return reply(res,200,{photoToken:await paintProduct(photoToken===undefined ? undefined : id(photoToken),item===undefined ? undefined : id(item),field(part ?? '',160))})
    }
    if (path === '/api/outfits/original') {
      const { item, confirm } = await body(req,['item','confirm'])
      confirmLocalChange(confirm)
      return reply(res,200,store.transaction(()=>restoreOutfitPhoto(store,id(item))))
    }
    if (path === '/api/outfits/vote') {
      const { items, vote, confirm } = await body(req,['items','vote','confirm'])
      confirmLocalChange(confirm)
      const saved=voteLook(store,items,vote)
      today=undefined
      return reply(res,200,saved)
    }
    if (path === '/api/outfits/swap') {
      const { proposal, item, confirm } = await body(req,['proposal','item','confirm'])
      confirmLocalChange(confirm)
      return reply(res,200,outfits.swap(store,id(proposal),id(item)))
    }
    if (path === '/api/outfits/profile') {
      const { profile, confirm } = await body(req,['profile','confirm'])
      confirmLocalChange(confirm)
      return reply(res,200,saveStyle(store,profile))
    }
    if (path === '/api/outfits/generate') {
      const { query, useCalendar, stylist, confirm } = await body(req,['query','useCalendar','stylist','confirm'])
      confirmLocalChange(confirm)
      if (useCalendar !== undefined && typeof useCalendar !== 'boolean') throw new Problem(400,'Ungültige Kalenderwahl.')
      return reply(res,200,await composeOutfit(query,useCalendar===true,stylist===true))
    }
    if (path === '/api/outfits/save') {
      const { proposal, confirm } = await body(req,['proposal','confirm'])
      confirmLocalChange(confirm)
      return reply(res,200,outfits.save(store,id(proposal)))
    }
    if (path === '/api/outfits/remove') {
      const { target, item, confirm } = await body(req,['target','item','confirm'])
      confirmLocalChange(confirm)
      if (target === 'look-photo') return reply(res,200,removeLookPhoto(store,id(item)))
      if (target !== 'item' && target !== 'look' && target !== 'profile-photo') throw new Problem(400,'Ungültige Löschaktion.')
      return reply(res,200,removeOutfitData(store,target,target === 'profile-photo' ? '' : id(item)))
    }
    if (path === '/api/outfits/product-search') {
      const { query, brand, confirm } = await body(req,['query','brand','confirm'])
      confirmLocalChange(confirm)
      const text=field(query,420).trim(), wantedBrand=brand===undefined ? '' : field(brand,70).trim()
      if (text.length<3) throw new Problem(400,'Gib mindestens drei Zeichen für die Produktsuche ein.')
      return reply(res,200,{candidates:await searchProducts(text,wantedBrand)})
    }
    if (path === '/api/outfits/find-photos') {
      const input = await body(req,['item','photoToken','draft','compare','confirm'])
      confirmLocalChange(input.confirm)
      if (findingPhotos >= 2) throw new Problem(429,'Es werden gerade Produktfotos gesucht. Versuche es gleich erneut.')
      findingPhotos++
      try { return reply(res,200,await findGarmentPhotos(input)) } finally { findingPhotos-- }
    }
    if (path === '/api/outfits/product') {
      const { address, prepareImage, confirm, color } = await body(req,['address','prepareImage','confirm','color'])
      confirmLocalChange(confirm)
      if (prepareImage !== undefined && typeof prepareImage !== 'boolean') throw new Problem(400,'Ungültige Bildauswahl.')
      return reply(res,200,await readProduct(address,color===undefined ? undefined : field(color,100),prepareImage===true))
    }
    if (path === '/api/outfits/import-photo') {
      const { address, item, confirm } = await body(req,['address','item','confirm'])
      confirmLocalChange(confirm)
      const target = id(item)
      const image = await prepareProductImage([String(address)],Date.now()+30_000,false,outfitOverview(store).wardrobe.find(entry => entry.id === target) ?? {name:''})
      if (!image) throw new Problem(422,'Auf dem Bild ist eine Person oder das Teil ist abgeschnitten. Wähle ein anderes Produktfoto.')
      return reply(res,200,attachOutfitPhoto(store,target,image.photo,'image/png','web'))
    }
  }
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
    readingChatDocument = true
    try { return reply(res, 200, await uploadChatDocument(req)) }
    finally { readingChatDocument = false }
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
    analysingUni = true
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
    } finally { analysingUni = false }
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
  if (path==='/api/inbox/finance' && method==='GET') {
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    return reply(res,200,account ? pendingMailFinances(store,acceptance ? account : mailAccountKey(account),false) : [])
  }
  if (path==='/api/inbox/paypal' && method==='GET') {
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    return reply(res,200,account ? paypalOverview(store,acceptance ? account : mailAccountKey(account),financeMonth(url.searchParams.get('month'))) : [])
  }
  if (path==='/api/inbox/paypal' && method==='POST') {
    const {entry,assign,confirm}=await body(req,['entry','assign','confirm'])
    confirmLocalChange(confirm)
    if(typeof assign!=='boolean') throw new Problem(400,'Wähle Zuordnen oder Nicht beachten.')
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    if(!account) throw new Problem(409,'Gmail ist nicht verbunden.')
    return reply(res,200,decidePayPal(store,acceptance ? account : mailAccountKey(account),id(entry),assign))
  }
  if (path==='/api/inbox/finance/bulk' && method==='POST') {
    const {proposals,confirm}=await body(req,['proposals','confirm'],180_000)
    confirmLocalChange(confirm)
    if(!Array.isArray(proposals)||proposals.length<1||proposals.length>100)throw new Problem(400,'Wähle bis zu 100 offene Finanzvorschläge.')
    const selected=new Map(proposals.map(value=>{
      if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.expected!=='string')throw new Problem(400,'Ungültiger Finanzvorschlag.')
      return [id(value.id),value.expected] as const
    }))
    if(selected.size!==proposals.length)throw new Problem(400,'Ein Finanzvorschlag wurde doppelt ausgewählt.')
    const address=acceptance?'fixture':await confirmedMailAccount(google)
    if(!address)throw new Problem(409,'Gmail ist nicht verbunden.')
    const account=acceptance?address:mailAccountKey(address)
    const current=new Map(pendingMailFinances(store,account,false).map(({id,...draft})=>[id,draft]))
    const accepted:string[]=[]
    const failed:{id:string,reason:string}[]=[]
    for(const [id,expected] of selected){
      const draft=current.get(id)
      if(!draft||JSON.stringify(draft)!==expected){
        failed.push({id,reason:'Der Vorschlag hat sich geändert. Prüfe ihn erneut.'})
        continue
      }
      try{
        decideMailFinance(store,account,id,true,draft)
        accepted.push(id)
      }catch(cause){
        failed.push({id,reason:cause instanceof Problem?cause.message:'Übernahme fehlgeschlagen.'})
      }
    }
    return reply(res,200,{accepted,failed})
  }
  if (path==='/api/inbox/finance' && method==='POST') {
    const {proposal,approved,draft,confirm}=await body(req,['proposal','approved','draft','confirm'])
    confirmLocalChange(confirm)
    if(typeof approved!=='boolean') throw new Problem(400,'Wähle Ja oder Nein.')
    const account=acceptance ? 'fixture' : await confirmedMailAccount(google)
    if(!account) throw new Problem(409,'Gmail ist nicht verbunden.')
    return reply(res,200,decideMailFinance(store,acceptance ? account : mailAccountKey(account),id(proposal),approved,draft))
  }
  if (path==='/api/inbox/categorization' && method==='GET') {
    const row=store.db.prepare('SELECT before_epoch FROM gmail_categorization WHERE singleton=1').get()
    return reply(res,200,{enabled:!acceptance && Boolean(row),backlog:Boolean(row?.before_epoch)})
  }
  if (path==='/api/inbox/categorization' && method==='POST') {
    if(acceptance) throw new Problem(403,'Gmail steht im Testprofil nicht zur Verfügung.')
    const {address,afterEpoch,confirm}=await body(req,['address','afterEpoch','confirm'])
    confirmLocalChange(confirm)
    await enableMailCategorization(store,google,field(address,320),afterEpoch)
    void runAutomaticMailSync()
    return reply(res,200,{enabled:true})
  }
  if (path === '/api/inbox/trash' && method === 'POST') {
    const { message, account, confirm } = await body(req, ['message','account','confirm'])
    confirmLocalChange(confirm)
    if (acceptance) throw new Problem(403, 'Der Gmail-Papierkorb ist im Testprofil gesperrt.')
    const address = await confirmedMailAccount(google)
    if (!address || mailAccountKey(address) !== account) throw new Problem(409, 'Das Gmail-Konto hat sich geändert. Aktualisiere den Posteingang.')
    await google.trashInboxMessage(mailAccountKey(address), message)
    return reply(res, 200, { ok:true })
  }
  if (path === '/api/inbox/label' && method === 'POST') {
    const { message, account, label, confirm } = await body(req, ['message','account','label','confirm'])
    confirmLocalChange(confirm)
    if (typeof message !== 'string' || !/^[\w.-]{1,128}$/u.test(message)) throw new Problem(400, 'Ungültige Mail.')
    if (label !== '' && (typeof label !== 'string' || !Object.hasOwn(inboxLabelNames, label))) throw new Problem(400, 'Unbekannte Kategorie.')
    let key = 'fixture'
    if (!acceptance) {
      const address = await confirmedMailAccount(google)
      if (!address || mailAccountKey(address) !== account) throw new Problem(409, 'Das Gmail-Konto hat sich geändert. Aktualisiere den Posteingang.')
      key = mailAccountKey(address)
    }
    if (label === '') store.db.prepare('DELETE FROM mail_label_overrides WHERE account=? AND message_id=?').run(key, message)
    else store.db.prepare('INSERT INTO mail_label_overrides (account,message_id,label,changed_at) VALUES (?,?,?,?) ON CONFLICT(account,message_id) DO UPDATE SET label=excluded.label,changed_at=excluded.changed_at')
      .run(key, message, label, new Date().toISOString())
    return reply(res, 200, { ok: true })
  }
  if (path==='/api/inbox/feed' && method==='GET') return reply(res,200,await readInboxFeed(google,acceptance,store,false))
  if (path==='/api/inbox/feed' && method==='POST') {
    const {confirm}=await body(req,['confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,await refreshAttentionFeed())
  }
  if (path==='/api/clothing-orders/refresh' && method==='POST') {
    const {confirm,month}=await body(req,['confirm','month'])
    confirmLocalChange(confirm)
    if(scanningInbox) throw new Problem(409,'Ein Mail-Abgleich läuft bereits. Versuche es gleich erneut.')
    const selected=month===undefined ? dateInBerlin().slice(0,7) : financeMonth(month)
    const start=selected+'-01'
    const end=shiftDay(selected+'-28',4).slice(0,7)+'-01'
    const from=Math.floor(Date.parse(berlinInstant(start+'T00:00'))/1000)-1
    const through=Math.min(Math.ceil(Date.now()/1000),Math.floor(Date.parse(berlinInstant(end+'T00:00'))/1000))
    scanningInbox=true
    try {
      const row=store.db.prepare('SELECT account FROM gmail_categorization WHERE singleton=1').get()
      const result=acceptance ? {account:'fixture',mails:clothingDemoMail,limited:false} :
        await google.searchOrderMails(from,through,typeof row?.account==='string' ? row.account : undefined)
      const changed=scanClothingOrders(store,result.mails,result.account)
      refreshReturnDeadlines()
      queueOrderPhotos()
      return reply(res,200,{checked:result.mails.length,changed,limited:result.limited})
    } finally {scanningInbox=false}
  }
  if (path==='/api/clothing-orders/finance' && method==='POST') {
    const {order,kind,date,cents,confirm}=await body(req,['order','kind','date','cents','confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,bookOrderFinance(store,id(order),kind,date,cents))
  }
  if (path==='/api/clothing-orders' && method==='GET') {
    const month=url.searchParams.get('month'), focus=url.searchParams.get('focus')
    refreshReturnDeadlines()
    return reply(res,200,clothingOrders(store,month===null?undefined:financeMonth(month),focus===null?undefined:id(focus)))
  }
  if (path==='/api/model-provider' && method==='POST') {
    const {provider,confirm}=await body(req,['provider','confirm'])
    confirmLocalChange(confirm)
    if(acceptance)throw new Problem(403,'Im Testprofil bleibt der Modellanbieter fest.')
    try{return reply(res,200,{provider:setModelProvider(provider)})}catch{throw new Problem(400,'Wähle ChatGPT oder Claude.')}
  }
  if (path==='/api/model-area' && method==='POST') {
    const {area,model,confirm}=await body(req,['area','model','confirm'])
    confirmLocalChange(confirm)
    if(acceptance)throw new Problem(403,'Im Testprofil bleibt der Modellanbieter fest.')
    try{return reply(res,200,{choice:setAreaModel(area,model)})}catch{throw new Problem(400,'Wähle einen Bereich und ein Modell aus der Liste.')}
  }
  if (path==='/api/clothing-orders/change' && method==='POST') {
    const {order,item,action,value,confirm}=await body(req,['order','item','action','value','confirm'])
    confirmLocalChange(confirm)
    const result=changeClothingOrder(store,id(order),action,item===undefined?undefined:id(item),value)
    if(action==='kept') queueOrderPhotos(result.id)
    return reply(res,200,result)
  }
  if (path==='/api/clothing-orders/photos' && method==='POST') {
    const {order,confirm}=await body(req,['order','confirm'])
    confirmLocalChange(confirm)
    return reply(res,200,await loadClothingPhotos(id(order)))
  }
  if (path === '/api/replies' && method === 'GET') return reply(res, 200, { items: listReplies(store), model: Boolean(cloudModel) && !acceptance })
  if (path === '/api/replies/decision' && method === 'POST') {
    const input = await body(req, ['id', 'decision', 'confirm'])
    confirmLocalChange(input.confirm)
    return reply(res, 200, decideReply(store, input.id, input.decision))
  }
  if (path === '/api/replies/suggest' && method === 'POST') {
    if (req.headers['x-lifepilot-confirm'] !== 'reply-model') throw new Problem(403, 'Bestätige die Antwortvorschläge.')
    if (!cloudModel || acceptance) throw new Problem(423, 'Dafür braucht LifePilot den freigegebenen privaten Chat.')
    const input = await body(req, ['id'])
    const item = replyById(store, input.id)
    if (suggestingReply) throw new Problem(409, 'Antwortvorschläge werden bereits erstellt.')
    suggestingReply = true
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 90_000)
    try {
      const outcome = await runStructuredCodex(replyPrompt(item), replyContract, controller.signal, raw => raw, undefined, { area: 'feed' })
      if (!outcome.result) throw new Problem(502, outcome.error ?? 'Das Modell hat nicht geantwortet.')
      return reply(res, 200, { id: item.id, suggestions: saveSuggestions(store, item.id, outcome.result) })
    } finally { clearTimeout(timer); suggestingReply = false }
  }
  if (path === '/api/inbox' && method === 'GET') return reply(res, 200, await inboxWithLectureTargets(store,acceptance?undefined:google))
  if (path === '/api/inbox/refresh' && method === 'POST') {
    const { confirm, restart, deep } = await body(req, ['confirm','restart','deep'])
    confirmLocalChange(confirm)
    if (restart !== undefined && typeof restart !== 'boolean') throw new Problem(400, 'Ungültiger Synchronisierungsmodus.')
    if (scanningInbox) throw new Problem(409, 'Ein Mail-Durchlauf läuft bereits.')
    scanningInbox = true
    try {
      const result = await refreshInbox(store, google, acceptance, restart === true, deep === true)
      return reply(res, 200, { ...result, ...await planRefreshedInbox(store, google, acceptance) })
    } finally { scanningInbox = false }
  }
  if (path === '/api/inbox/scan' && method === 'POST') {
    const { confirm, restart } = await body(req, ['confirm', 'restart'])
    confirmLocalChange(confirm)
    if (restart !== undefined && typeof restart !== 'boolean') throw new Problem(400, 'Ungültiger Synchronisierungsmodus.')
    if (scanningInbox) throw new Problem(409, 'Ein Mail-Durchlauf läuft bereits.')
    scanningInbox = true
    try {
      if (acceptance) return reply(res, 200, { ...scanInbox(store, mailDemoFixtures), limited: false, classified: mailDemoFixtures.map(classifyMail) })
      const gmail = await google.recentInbox(account => readGmailPage(store, account), restart === true)
      return reply(res, 200, { ...scanInbox(store, gmail.mails, gmail), limited: Boolean(gmail.next), classified: gmail.mails.map(classifyMail) })
    } finally { scanningInbox = false }
  }
  if (path === '/api/inbox/decision' && method === 'POST') {
    const values = await body(req, ['proposal', 'decision', 'confirm', 'slot', 'lectureTarget', 'overlapToken', 'replaceLecture'])
    confirmLocalChange(values.confirm)
    if (values.decision !== 'accept' && values.decision !== 'deny') throw new Problem(400, 'Ungültige Entscheidung.')
    const proposal = id(values.proposal)
    const existing=inboxProposal(store,proposal)
    if(values.decision==='accept'&&existing?.lectureCancellation){
      await approveLectureCancellation(store,acceptance?undefined:google,existing,values.lectureTarget,client)
      return reply(res,200,{id:proposal,state:'accepted'})
    }
    if (values.decision === 'deny') {
      if (values.slot !== undefined || values.replaceLecture !== undefined) throw new Problem(400, 'Ungültiger Zeitblock.')
      return reply(res, 200, decideInbox(store, proposal, 'deny', client))
    }
    let slot: Awaited<ReturnType<typeof planRefreshedInbox>>['plans'][number] | undefined
    if (values.slot !== undefined) {
      if (typeof values.slot !== 'string') throw new Problem(400, 'Ungültiger Zeitblock.')
      const { plans } = await planRefreshedInbox(store, google, acceptance)
      slot = plans.find(plan => plan.id === proposal && plan.at === values.slot)
      if (!slot) throw new Problem(409, 'Zeitfenster inzwischen nicht verfügbar. Aktualisiere die Übersicht.')
    }
    // „Vorlesung ersetzen“: der angezeigte reguläre Termin zählt nicht als Überschneidung und wird entfernt.
    if (values.replaceLecture !== undefined && !existing) throw new Problem(404, 'Der Terminvorschlag ist nicht vorhanden.')
    const lectureGoogle = acceptance ? undefined : google
    const replaced = values.replaceLecture === undefined ? undefined : await replacementTarget(store, lectureGoogle, existing!, values.replaceLecture)
    const windows = inboxWindows(store, proposal, slot).map(window => ({ ...window, exclude: replaced?.local?.slot ?? undefined }))
    if (windows.some(window => window.at <= new Date().toISOString())) throw new Problem(409, 'Dieser Termin liegt bereits in der Vergangenheit.')
    const checked = await googleConflicts(windows)
    const external = checked && { ...checked, windows: checked.windows.filter(window => window.id !== replaced?.google?.id) }
    const confirmationKey = JSON.stringify(['inbox', proposal, client, windows, replaced ?? null])
    const calendarConfirmation = store.calendarConfirmations.check(confirmationKey, windows, values.overlapToken, external)
    if (calendarConfirmation) return reply(res, 200, { calendarConfirmation })
    if (replaced) await removeReplacedLecture(store, lectureGoogle, replaced, existing!.event!.date, client)
    const decided = decideInbox(store, proposal, 'accept', client, slot, windows.length > 0)
    store.calendarConfirmations.finish(confirmationKey)
    return reply(res, 200, decided)
  }
  if (path.startsWith('/api/mac-calendar/')) {
    if (acceptance || method !== 'POST') throw new Problem(403, 'Der Mac-Kalender ist nur im Hauptprofil verfügbar.')
    if (path === '/api/mac-calendar/list') {
      const { confirm } = await body(req, ['confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await macCalendar.calendars())
    }
    if (path === '/api/mac-calendar/free-windows') {
      const { confirm, date, days, start, end, minutes } = await body(req, ['confirm', 'date', 'days', 'start', 'end', 'minutes'])
      confirmLocalChange(confirm)
      const query = validateFreeQuery({ date: field(date, 10), start: field(start, 5), end: field(end, 5),
        days: typeof days === 'number' ? days : 0, minutes: typeof minutes === 'number' ? minutes : 0 })
      const busy = nightbot || audit ? [] : await macCalendar.occupied(berlinInstant(query.date + 'T00:00'),
        berlinInstant(shiftDay(query.date, query.days) + 'T00:00'))
      return reply(res, 200, availability(store.workspace, query, Date.now(), busy, planningSettings(store)))
    }
    if (path === '/api/mac-calendar/preview') {
      const { slot, calendar } = await body(req, ['slot', 'calendar'])
      return reply(res, 200, macCalendar.preview(store, id(slot), calendar === undefined ? undefined : field(calendar, 256)))
    }
    if (path === '/api/mac-calendar/approve') {
      const { approval, confirm } = await body(req, ['approval', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await macCalendar.approve(store, id(approval)))
    }
    throw new Problem(403, 'Diese Kalenderaktion ist nicht verfügbar.')
  }
  if (path.startsWith('/api/google/')) {
    if (acceptance) throw new Problem(403, 'Google ist nur im Hauptprofil verfügbar.')
    if (method === 'GET' && path === '/api/google/account') return reply(res, 200, { gmail: await google.mailboxAddress() })
    if (method === 'GET' && path === '/api/google/status') return reply(res, 200, google.status())
    if (method === 'GET' && path === '/api/google/trips') return reply(res, 200, pendingTripBlocks(store))
    if (method === 'POST' && path === '/api/google/sync-appointment') {
      const { run, confirm } = await body(req, ['run', 'confirm'])
      confirmLocalChange(confirm)
      const key = id(run)
      if (!await finishAppointmentChange(store, google, key)) await syncApprovedAppointment(store, google, key)
      return reply(res, 200, store.present(store.run(key)))
    }
    if (method === 'POST' && path === '/api/google/appointment-change') {
      const { run, operation, title, start, minutes, confirm } = await body(req, ['run', 'operation', 'title', 'start', 'minutes', 'confirm'])
      confirmLocalChange(confirm)
      if (!google.status().some(item => item.service === 'calendar-test' && item.connected)) throw new Problem(409,'Verbinde zuerst Google Kalender.')
      const key = id(run)
      if (operation === 'remove') queueAppointmentChange(store,key,client,null)
      else if (operation === 'update' && typeof start === 'string' && typeof minutes === 'number' && Number.isInteger(minutes) && minutes>=5 && minutes<=480) {
        const at=localInstant(start)
        if (Date.parse(at)<=Date.now()) throw new Problem(400,'Wähle einen zukünftigen Termin.')
        queueAppointmentChange(store,key,client,{title:field(title,120),start:at,end:new Date(Date.parse(at)+minutes*60000).toISOString(),day:start.slice(0,10)})
      } else throw new Problem(400,'Ungültige Terminänderung.')
      try { await finishAppointmentChange(store,google,key) } catch { /* The confirmed change stays queued for a retry. */ }
      return reply(res,200,store.present(store.run(key)))
    }
    if (method === 'POST' && path === '/api/google/calendar-test') {
      const { start, confirm } = await body(req, ['start', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof start !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) throw new Problem(400, 'Gib eine Berliner Ortszeit an.')
      let instant: string
      try { instant = berlinInstant(start) } catch { throw new Problem(400, 'Ungültige Berliner Ortszeit.') }
      const at = Date.parse(instant)
      if (at <= Date.now() || at > Date.now() + 30 * 86400_000) throw new Problem(400, 'Wähle einen Zeitpunkt in den nächsten 30 Tagen.')
      return reply(res, 200, await google.calendarTest(instant, new Date(at + 15 * 60_000).toISOString(),
        () => store.db.prepare('SELECT calendar_id FROM google_calendar_test WHERE singleton=1').get()?.calendar_id as string | undefined,
        calendar => { store.db.prepare('INSERT OR REPLACE INTO google_calendar_test VALUES (1,?)').run(calendar) }))
    }
    if (method === 'POST' && path === '/api/google/gmail-label') {
      const { message, category, confirm } = await body(req, ['message', 'category', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof category !== 'string' || !Object.hasOwn(mailCategoryNames, category)) throw new Problem(400, 'Ungültige Mailkategorie.')
      return reply(res, 200, await google.gmailSortTest(message, category as MailClassificationCategory))
    }
    if (method === 'POST' && path === '/api/google/gmail-sort-test') {
      const { message, confirm } = await body(req, ['message', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await google.gmailSortTest(message))
    }
    if (method === 'POST' && path === '/api/google/calendar') {
      const { days, confirm } = await body(req, ['days', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof days !== 'number') throw new Problem(400, 'Gib eine Anzahl von Tagen an.')
      return reply(res, 200, await google.calendar(days))
    }
    if (method === 'POST' && path === '/api/google/gmail') {
      const { limit, confirm } = await body(req, ['limit', 'confirm'])
      confirmLocalChange(confirm)
      if (typeof limit !== 'number') throw new Problem(400, 'Gib eine Anzahl von Nachrichten an.')
      return reply(res, 200, await google.gmail(limit))
    }
    if (method === 'POST' && path === '/api/google/mail-search') {
      const { category, confirm } = await body(req, ['category', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await google.gmail(10, field(category, 16)))
    }
    if (method === 'POST' && path === '/api/google/mail-content') {
      const { message, confirm } = await body(req, ['message', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, await google.mailContent(message))
    }
    if (method === 'POST' && path === '/api/google/check') {
      await body(req, [])
      return reply(res, 200, await google.check())
    }
    if (method === 'POST' && path === '/api/google/configure') {
      const { service, credentials, confirm } = await body(req, ['service', 'credentials', 'confirm'])
      confirmLocalChange(confirm)
      return reply(res, 200, google.configure(googleService(service), credentials))
    }
    if (method === 'POST' && (path === '/api/google/connect' || path === '/api/google/disconnect')) {
      const { service, confirm } = await body(req, ['service', 'confirm'])
      confirmLocalChange(confirm)
      const selected=googleService(service)
      if(path.endsWith('/disconnect'))return reply(res,200,google.disconnect(selected))
      const account=selected==='calendar-write'?await google.mailboxAddress():undefined
      if(selected==='calendar-write'&&!account)throw new Problem(409,'Verbinde zuerst das Gmail-Hauptkonto.')
      return reply(res,200,google.begin(selected,account))
    }
    throw new Problem(403, 'Diese Google-Aktion ist nicht verfügbar.')
  }

  if (method === 'GET') {
    if (path === '/api/status') return reply(res, 200, { version, acceptance, ready: !stopping })
    if (path === '/api/state') {
      store.expire()
      const target = acceptance ? undefined : macCalendar.preferred(store)
      return reply(res, 200, { version, acceptance, nightbot, backup: { ...backupState(join(data, 'backups')), failed: backupFailed }, chatMode,directTestChat:audit, modelName: cloudModel ? providerNames[modelFor('chat').provider] : 'LifePilot (lokal)', modelProvider: modelProvider(), modelChoice: modelChoice(), codexInstalled: codexInstalled(), claudeInstalled: await claudeAvailable(), cloudModel,
        googleAppointmentWrite: !acceptance && google.status().some(item => item.service === 'calendar-test' && item.connected), calendarTarget: target ? { name: target.name, account: target.account } : null,
        agents: [manifest], connectors, runs: store.list(), tasks: store.workspace.list(), schedule: store.workspace.schedule(), fixtures: acceptance ? fixtures : null })
    }
    if (path === '/api/tasks') return reply(res, 200, store.workspace.list())
    if (path === '/api/schedule') return reply(res, 200, store.workspace.schedule())
    if (path === '/api/calendar-grid') {
      await runCalendarImport()
      const start = url.searchParams.get('start')
      const days = Number(url.searchParams.get('days'))
      if (!isDate(start) || !Number.isInteger(days) || days < 1 || days > 56) throw new Problem(400, 'Ungültiger Kalenderzeitraum.')
      const from = berlinInstant(start + 'T00:00')
      const through = berlinInstant(shiftDay(start, days) + 'T00:00')
      const local = store.workspace.week(start, from, through, days)
      const region=holidayRegion(personalProfile(store).fields.location)
      const holidays=region?travelDays(start,shiftDay(start,days-1)).flatMap(date=>{
        const name=publicHoliday(date,region)
        return name?[{date,name}]:[]
      }):[]
      const target = googleLifePilotCalendar(store)
      const statuses = acceptance ? [] : google.status()
      const sources = [
        ...(statuses.some(item => item.service === 'calendar' && item.connected) ? [undefined] : []),
        ...(target && target !== 'pending' && statuses.some(item => item.service === 'calendar-test' && item.connected) ? [target] : []),
      ]
      const external = await Promise.allSettled([...sources, ...(acceptance ? [] : calendarSources().filter(source => source?.startsWith('read:')))].map(calendar => google.calendarRange(from, through, calendar)))
      const sent = new Set((store.db.prepare(`SELECT event_id FROM google_appointment_sync WHERE event_id IS NOT NULL AND slot_id IN
        (SELECT id FROM schedule WHERE state='pending' AND at>=? AND at<?)`).all(from, through)).map(row => row.event_id))
      for (const row of store.db.prepare('SELECT event_id FROM trip_google_events WHERE event_id IS NOT NULL').all()) sent.add(row.event_id)
      // Google (Haupt- und weitere Kalender) plus Mac-Kalender, jeder Termin nur einmal.
      const merged = new Map<string, GoogleEvent>(), seen = new Set<string>()
      for (const item of external) if (item.status === 'fulfilled') for (const event of item.value.events) {
        const key = event.allDay ? event.title.toLocaleLowerCase('de-DE') + '|' + event.start : sameEvent(event.title, event.start)
        if (!sent.has(event.id) && !seen.has(key)) { seen.add(key); merged.set(event.id, event) }
      }
      if (!acceptance) await addMacEvents(merged, from, through)
      syncLinkedReminders(store)
      const reminders = remindersBetween(store, start, shiftDay(start, days - 1)).map(({ day, item }) => ({ day, id: item.id, title: item.title, kind: item.kind,
        icon: reminderKinds[item.kind][1], time: item.time, deadline: item.deadline, repeat: item.repeat }))
      return reply(res, 200, { ...local, holidays, reminders, external: [...merged.values()],
        calendarIncomplete: external.some(item => item.status === 'rejected' || item.value.limited) })
    }
    if (path === '/api/free-windows') return reply(res, 200, availability(store.workspace, {
      date: url.searchParams.get('date') ?? dateInBerlin(), days: Number(url.searchParams.get('days') ?? '7'),
      start: url.searchParams.get('start') ?? '09:00', end: url.searchParams.get('end') ?? '20:00',
      minutes: Number(url.searchParams.get('minutes') ?? '60'),
    }, Date.now(), [], planningSettings(store)))
    if (path === '/api/week') {
      const day = url.searchParams.get('date') ?? dateInBerlin()
      if (!isDate(day) || day < '2000-01-03' || day > '9998-12-31') throw new Problem(400, 'Wähle ein gültiges Datum ab dem Jahr 2000.')
      const start = mondayOf(day)
      return reply(res, 200, store.workspace.week(start, berlinInstant(start + 'T00:00'), berlinInstant(shiftDay(start, 7) + 'T00:00')))
    }
    const taskRoute = /^\/api\/tasks\/([\w-]+)$/.exec(path)
    if (taskRoute) {
      const key = id(taskRoute[1])
      return reply(res, 200, { task: store.workspace.get(key), history: store.workspace.history(key) })
    }
    if (path === '/api/memory') return reply(res, 200, store.memory(scope(url.searchParams.get('scope') ?? 'lifepilot'), (url.searchParams.get('q') ?? '').slice(0, MAX_INPUT), principal))
    const preview = /^\/api\/runs\/([\w-]+)\/model-preview$/.exec(path)
    if (preview) return reply(res, 200, store.previewModel(id(preview[1]), id(url.searchParams.get('approval'))))
    const one = /^\/api\/runs\/([\w-]+)$/.exec(path)
    if (one) {
      store.expire()
      return reply(res, 200, store.present(store.run(id(one[1]))))
    }
  }

  if (method === 'POST') {
    if (path === '/api/ticket' && client === 'cli') {
      await body(req, [])
      prune(tickets)
      const ticket = token()
      tickets.set(ticket, { expires: Date.now() + 60_000, principal })
      return reply(res, 200, { url: `${origin}/#${ticket}` })
    }
    if (path === '/api/stop' && client === 'cli') {
      await body(req, [])
      reply(res, 200, { ok: true })
      stop()
      return
    }
    if (path === '/api/runs') {
      const values = await body(req, ['input', 'agent', 'key', 'synthetic', 'sourceNote','sendNow','previous'],MAX_CHAT_BODY_BYTES)
      return reply(res, 201, store.create(field(values.input, MAX_CHAT_INPUT), field(values.agent, 60), id(values.key), client,
        values.synthetic === true, values.sourceNote,audit && values.synthetic===true && values.sendNow===true,values.previous===undefined?null:id(values.previous)))
    }
    const action = /^\/api\/runs\/([\w-]+)\/(decision|cancel|revise|followup)$/.exec(path)
    if (action) {
      if (chatMode === 'disabled') throw new Problem(423, 'Der persönliche KI-Chat wartet auf seine Trinity-Freigabe.')
      if (action[2] === 'cancel') {
        await body(req, [])
        const result = store.cancel(id(action[1]), client)
        syncWorker()
        return reply(res, 200, result)
      }
      if (action[2] === 'followup') {
        const { input, key, turn, synthetic,sendNow } = await body(req, ['input', 'key', 'turn', 'synthetic','sendNow'],MAX_CHAT_BODY_BYTES)
        if (typeof turn !== 'number' || !Number.isSafeInteger(turn) || turn < 0) throw new Problem(400, 'Ungültiger Dialogstand.')
        return reply(res, 201, store.followup(id(action[1]), field(input, MAX_CHAT_INPUT), id(key), turn, client, synthetic === true,audit && synthetic===true && sendNow===true))
      }
      if (action[2] === 'revise') {
        const { result, confirm } = await body(req, ['result', 'confirm'])
        confirmLocalChange(confirm)
        return reply(res, 200, store.revise(id(action[1]), result, client))
      }
      const { approval, decision, googleSync, overlapToken } = await body(req, ['approval', 'decision', 'googleSync', 'overlapToken'])
      if (decision !== 'approve' && decision !== 'deny') throw new Problem(403, 'Diese Entscheidung ist nicht erlaubt.')
      return reply(res, 200, await decideRun(id(action[1]), id(approval), decision, googleSync === true, overlapToken, client))
    }
    if (path === '/api/tasks') {
      const { title, detail, date, kind, confirm, category, project, priority } = await body(req, ['title', 'detail', 'date', 'kind', 'confirm', 'category', 'project', 'priority'])
      confirmLocalChange(confirm)
      if ((kind !== 'task' && kind !== 'appointment') || (date !== null && !isDate(date)) || (kind === 'appointment' && date === null)) {
        throw new Problem(400, 'Ungültiger Aufgabentyp oder Termin.')
      }
      if (category !== undefined && category !== null && !isCategory(category)) throw new Problem(400, 'Ungültige Kategorie.')
      // Jede Aufgabe hat eine Frist: ohne Angabe in einer Woche.
      return reply(res, 201, store.transaction(() => store.workspace.add(null, {
        title: field(title, 120), detail: taskDetail(detail), date: kind === 'task' && date === null ? shiftDay(dateInBerlin(), 7) : date, kind, projectId:project==null?null:id(project),priority:taskPatch(priority===undefined?{}:{priority}).priority,
        category: category === null || isCategory(category) ? category : undefined,
      }, client)))
    }
    const edit = /^\/api\/tasks\/([\w-]+)\/(edit|schedule)$/.exec(path)
    if (edit) {
      const key = id(edit[1])
      if (edit[2] === 'edit') {
        const { patch, revision, confirm } = await body(req, ['patch', 'revision', 'confirm'])
        confirmLocalChange(confirm)
        if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) throw new Problem(400, 'Ungültiger Aufgabenstand.')
        return reply(res,200,updateClothingTask(store,key,revision,taskPatch(patch),client))
      }
      const { kind, at, minutes, confirm, overlapToken } = await body(req, ['kind', 'at', 'minutes', 'confirm', 'overlapToken'])
      confirmLocalChange(confirm)
      if (kind !== 'reminder' && kind !== 'slot') throw new Problem(400, 'Ungültige Terminart.')
      const starts = localInstant(at)
      let ends = null
      if (kind === 'slot') {
        if (typeof minutes !== 'number' || !Number.isSafeInteger(minutes) || minutes < 5 || minutes > 480) throw new Problem(400, 'Ungültige Dauer.')
        ends = new Date(Date.parse(starts) + minutes * 60000).toISOString()
      }
      const external=ends?await googleConflicts([{title:store.workspace.get(key).title,at:starts,endsAt:ends}]):undefined
      const result=store.transaction(()=>{
        const task=store.workspace.get(key)
        const windows=ends?[{title:task.title,at:starts,endsAt:ends}]:[]
        const confirmationKey=JSON.stringify([key,client,kind,starts,ends])
        const calendarConfirmation=store.calendarConfirmations.check(confirmationKey,windows,overlapToken,external)
        if(calendarConfirmation)return {calendarConfirmation}
        const saved=store.workspace.addSchedule(key,kind,starts,ends,client,windows.length>0)
        store.calendarConfirmations.finish(confirmationKey)
        return saved
      })
      return reply(res,'calendarConfirmation' in result?200:201,result)
    }
    const dismiss = /^\/api\/schedule\/([\w-]+)\/dismiss$/.exec(path)
    if (dismiss) {
      const { confirm } = await body(req, ['confirm'])
      confirmLocalChange(confirm)
      store.transaction(() => store.workspace.dismiss(id(dismiss[1]), client))
      return reply(res, 200, { ok: true })
    }
    if (path === '/api/memory') {
      const values = await body(req, ['content', 'scope', 'expires', 'replaces', 'confirm', 'synthetic'])
      if (values.confirm !== true) throw new Problem(403, 'Bestätige den genauen Memory-Inhalt.')
      const record = store.addMemory(field(values.content, 1200), scope(values.scope), client, expiration(values.expires),
        values.replaces == null ? null : id(values.replaces), values.synthetic === true)
      syncWorker()
      return reply(res, 201, record)
    }
    const forget = /^\/api\/memory\/([\w-]+)\/(revoke|erase)$/.exec(path)
    if (forget) {
      const { confirm } = await body(req, ['confirm'])
      if (confirm !== true) throw new Problem(403, 'Bestätige diese Memory-Aktion.')
      store.forget(id(forget[1]), forget[2] === 'erase')
      syncWorker()
      return reply(res, 200, { ok: true })
    }
    if (path === '/api/improvements') {
      const { content } = await body(req, ['content'])
      const request = randomUUID()
      store.db.prepare('INSERT INTO improvements VALUES (?,?,?,?)')
        .run(request, field(content, 1200), client, new Date().toISOString())
      return reply(res, 202, { id: request, status: 'gesperrt', reason: 'Builder, Isolationsnachweis und unabhängige Prüfungen fehlen.' })
    }
    if (path === '/api/backup' && client === 'cli') {
      const { confirm } = await body(req, ['confirm'])
      if (confirm !== true) throw new Problem(403, 'Bestätige die Sicherung.')
      return reply(res, 201, store.backup())
    }
    throw new Problem(403, 'Diese Aktion ist für LifePilot gesperrt.')
  }
  throw new Problem(404, 'Aktion nicht gefunden.')
}

const server = createServer({ requestTimeout: 10_000, headersTimeout: 5000, keepAliveTimeout: 1500 }, (req, res) => {
  void route(req, res).catch((error: unknown) => {
    if (res.headersSent) return res.destroy()
    const where=(req.method ?? '')+' '+(req.url ?? '').split('?')[0].replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/giu,':id').slice(0,80)
    // Fehlerprotokoll für die Fehlersuche: nur Zeit, Aktion, Status und die feste Hub-Meldung, keine Inhalte oder Kennungen.
    if (error instanceof Problem) {
      if (error.status>=500) console.warn(new Date().toISOString(),'Fehler',where,error.status,error.message.replace(/[\u0000-\u001f]/gu,' ').slice(0,160))
      return reply(res, error.status, { error: error.message })
    }
    console.error(new Date().toISOString(),'Interner Dienstfehler.', where, error instanceof Error ? error.name : '')
    reply(res, 500, { error: 'Der Hub konnte diese Aktion nicht abschließen.' })
  })
})
const adapter = createSocketServer(socket => { server.emit('connection', socket) })
adapter.once('error', () => { console.error('Lokaler Adapter nicht erreichbar.'); stop(); process.exitCode = 1 })
let interval: NodeJS.Timeout | undefined
let backupFailed = false
/** Einmal am Tag sichern; nicht, während Pilot gerade arbeitet. */
function saveDay() {
  if (stopping || active) return
  try { dailyBackup(store.db, join(data, 'backups'), dateInBerlin()); backupFailed = false }
  catch { backupFailed = true; console.error(new Date().toISOString(), 'Die tägliche Sicherung ist fehlgeschlagen.') }
}
function stop() {
  if (stopping) return
  stopping = true
  clearInterval(interval)
  mobile.stop()
  active?.controller.abort()
  if (adapter.listening) adapter.close()
  server.close(() => {
    store?.recover()
    store?.db.close()
  })
  server.closeIdleConnections()
}
server.once('error', () => {
  console.error('Der lokale Port ist belegt oder nicht erreichbar.')
  process.exitCode = 1
})
if (nightbot && !acceptance) {
  setInterval(()=>{
    if (!stopping && !scanningInbox && !store.db.prepare('SELECT 1 FROM gmail_categorization WHERE singleton=1').get() &&
      google.status().some(service=>service.service==='gmail-content' && service.connected)) {
      void refreshAttentionFeed().catch(()=>{})
    }
  },120_000).unref()
}

server.listen(port, '127.0.0.1', () => {
  try {
    mkdirSync(data, { recursive: true, mode: 0o700 })
    chmodSync(data, 0o700)
    secret = Buffer.from(adapterToken(secretPath, true))
    if (audit) probeSecret = Buffer.from(adapterToken(probeSecretPath, true))
    adapter.listen(prepareAdapterSocket())
    store = new Store()
    store.recover()
    let seriesDay=''
    let nextReminderCheck = 0
    interval = setInterval(() => {
      if (Date.now() >= nextReminderCheck) {
        nextReminderCheck = Date.now() + 5000
        try {
          const day=dateInBerlin()
          if(day!==seriesDay){extendReminders(store);seriesDay=day}
          store.workspace.tick()
        } catch { console.error('Erinnerungsprüfung unterbrochen.') }
      }
      void work().catch(() => console.error('Auftragsverarbeitung unterbrochen.'))
    }, 350)
    if (!acceptance && !audit) {
      setTimeout(saveDay, 45_000).unref()
      setInterval(saveDay, 10 * 60_000).unref()
    }
    try { mobile.start() } catch { console.error('Der iPhone-Zugriff konnte nicht starten.') }
    setInterval(() => void sendBriefings(), 30_000).unref()
    setInterval(() => void sendNotifications(), 60_000).unref()
    setInterval(() => void runCalendarImport(), 10 * 60_000).unref()
    if (!acceptance && !audit && !nightbot) {
      setTimeout(() => void retryTripBlocks(), 20_000).unref()
      setInterval(() => void retryTripBlocks(), 10 * 60_000).unref()
    }
    if (!acceptance && !audit) {
      // Bilder und Sehenswürdigkeiten für alle vorhandenen und neuen Reisen, ohne dass man sie öffnen muss.
      const pictures = (first = false) => { if (!stopping) void completeTripMedia(store, dateInBerlin(), cloudModel ? runStructuredCodex : undefined, { first }).catch(() => console.warn('Reisebilder konnten nicht vollständig geladen werden.')) }
      setTimeout(() => pictures(true), 15_000).unref()
      setInterval(() => pictures(), 10 * 60_000).unref()
    }
    // iPhone-Kopie automatisch aktuell halten (nicht im Test- oder Prüfprofil).
    if (!acceptance && !audit && !nightbot) setInterval(() => void mobile.auto(phoneExtras).catch(() => undefined), 30_000).unref()
    console.log(`LifePilot ${version} wartet lokal auf ${origin}`)
  } catch {
    console.error('LifePilot konnte seinen lokalen Datenspeicher nicht öffnen.')
    stop()
    process.exitCode = 1
  }
})
process.once('SIGTERM', stop)
process.once('SIGINT', stop)
