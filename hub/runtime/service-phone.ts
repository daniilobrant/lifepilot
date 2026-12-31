import { taskBoard } from './tasks-board.ts'
import { dueReminderPushes,markReminderPushed,reminder,reminderKinds,remindersOn,syncLinkedReminders } from './reminders.ts'
import { holidayRegion } from './calendar-series.ts'
import { publicHoliday,travelDays } from './trip-windows.ts'
import { emptyWardrobe,type WardrobeDraft } from './outfit-types.ts'
import { garmentTitle } from './garment-title.ts'
import { clothingOrders } from './clothing-orders.ts'
import { transcribeDictation } from '../connectors/local-dictation.ts'
import { scanGroceries } from './grocery-scan.ts'
import { personalProfile } from './personal-profile.ts'
import { planningSettings } from './planning-settings.ts'
import { searchPlanningPlaces } from '../connectors/place-search.ts'
import { dueEventAlerts,markEventAlert } from './appointments.ts'
import { rewriteActivities } from './trip-titles.ts'
import { previewTripChange,tripOfferRun } from './trip-chat-change.ts'
import { fetchOutfitWeather,outfitLocation } from '../connectors/outfit-weather.ts'
import { outfitGarment } from './outfit-fields.ts'
import { analyzeOutfitPhoto } from '../connectors/outfit-vision.ts'
import { randomUUID } from 'node:crypto'
import { readFileSync,writeFileSync } from 'node:fs'
import { notifyMac } from '../connectors/mac-notify.ts'
import { clockOf } from './day-plan.ts'
import { upcoming } from './day-plan-shared.ts'
import { phoneRun } from './phone-chat.ts'
import { join } from 'node:path'
import { acceptance,audit,chatMode,cloudModel,data,nightbot,Problem } from './settings.ts'
import { modelFor } from '../adapters/model-choice.ts'
import { providerNames } from './model-areas.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { dateInBerlin,shiftDay } from './values.ts'
import { recognizeDocument } from '../connectors/application-ocr.ts'
import { refreshInbox,planRefreshedInbox,readInboxFeed } from './refresh-inbox.ts'
import { displayColor } from './garment-color.ts'
import { outfitCalendarContext } from './outfit-calendar.ts'
import { phoneLook } from './mobile-snapshot.ts'
import { canPaint } from '../adapters/codex-paint.ts'
import { garmentBrand } from './garment-brand.ts'
import type { Area,Extras } from './mobile-snapshot.ts'
import { google,mobile,outfits,scanningInbox,setScanningInbox,stopping,store } from './live.ts'
import { addMacEvents,calendarSources,dayOverview,googleWritable,macEvents,runCalendarImport } from './service-calendar.ts'
import { decideRun,decideTripFromChat,homeForecast,syncWorker,weatherPlace } from './service-chat.ts'
import { composeOutfit,dayLook,findingPhotos,keepFragrance,paintProduct,phoneScents,photoPieces,preparedPhoto,preparedPhotos,readProduct,readyLooks,searchFragrances,searchProducts,setFindingPhotos,setReady,setToday,stageOutfitPhoto } from './service-outfits.ts'
import { id } from './http-input.ts'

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
      setScanningInbox(true)
      try {
        const done = await refreshInbox(store, google, acceptance, false, false)
        await planRefreshedInbox(store, google, acceptance).catch(() => undefined)
        return { run: show(request.run), note: `${done.checked} Mails geprüft, ${done.added} neu im Posteingang.` + (done.limited ? ' Der Abruf hat sein Limit erreicht.' : '') }
      } finally { setScanningInbox(false) }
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
  voted: () => { setToday(undefined); setReady(undefined) }, paint: canPaint,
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
    setFindingPhotos(findingPhotos + 1)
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
    } finally { setFindingPhotos(findingPhotos - 1) }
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
/** Was nicht in der Datenbank liegt: Google-Termine und wichtige Mails. Fehlt etwas, wird es benannt statt verschwiegen. */
export async function phoneExtras(areas: Area[]): Promise<Extras> {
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
/** Daten fürs Widget (Scriptable): Termine von heute (eigene und Google, auch ganztägige), nächster Weg, Fristen bis morgen,
 * Wetter und Ausblick auf morgen. Nur Titel und Zeiten; Orte bleiben auf dem Mac. Wetter höchstens einmal pro Stunde abgefragt. */
export let widgetWeather: { key: string, value: { min: number, max: number, rain: number | null, now: number | null, snow: boolean } | null } | undefined
export async function widgetData(now = new Date()) {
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
export type NotifyState = { tasks?: string, orders?: Record<string, string>, inbox?: string[], leave?: string[], events?: string[], ready?: boolean }
export const notifyStateFile = () => join(data, 'notify-state.json')
export const readNotifyState = (): NotifyState => { try { return JSON.parse(readFileSync(notifyStateFile(), 'utf8')) as NotifyState } catch { return {} } }
export const writeNotifyState = (state: NotifyState) => writeFileSync(notifyStateFile(), JSON.stringify(state), { mode: 0o600 })
export let notifying = false, lastPlanCheck = 0
export async function sendNotifications(now = new Date()) {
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
export async function notifyPhoneChat(id: string) {
  try {
    if (!mobile.pushReady()) return
    const view = store.present(store.run(id))
    if (view.state === 'queued' || view.state === 'running' || view.state === 'cancelled') return
    const state = view.state === 'failed' ? 'failed' : view.result?.questions.length ? 'question' : view.approvals.some(item => item.state === 'pending') ? 'approval' : 'answer'
    await mobile.notifyChat(id, state)
  } catch { console.warn('Die iPhone-Mitteilung zum Pilot-Auftrag konnte nicht gesendet werden.') }
}
