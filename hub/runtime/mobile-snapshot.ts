import type { Forecast } from './weather-shared.ts'
import { trip } from './trips.ts'
// Handy-Stand: eine schmale Kopie der lokalen Daten. Nur die hier aufgezählten Felder verlassen die Datenbank.
import { activitySymbol, bookingSymbols, bookingTones, emergencyNumber, firstSentence, splitActivity, isEmergency, packSymbols, packTones, shortTitle, sightSymbols, sightTones, taskSymbols, taskTones, tipFact, tipSymbol, topicOrder, topicSymbols } from './trip-symbols.ts'
import { tripMedia } from './trip-media.ts'
import { tripPhrases } from './trip-phrases.ts'
import type { PictureCredit } from './trip-extra-types.ts'
import { outfitOverview } from './outfits.ts'
import { outfitSlot, type Outfit, type WardrobeItem } from './outfit-types.ts'
import { fragranceList, resaleList, travelWardrobe } from './wardrobe-extras.ts'
import type { ScentUsage } from './wardrobe-extras-types.ts'
import { garmentTitle } from './garment-title.ts'
import { displayColor } from './garment-color.ts'
import { groceryCategory, groceryEmoji, grocerySearchKey, knownGroceries } from './grocery-catalog.ts'
import { groceryCategories } from './grocery-types.ts'
import { scrubSecrets, maskContact } from './model-redact.ts'
import type { Store } from './store.ts'
import { taskBoard } from './tasks-board.ts'
import { sourceLabels } from './tasks-board-types.ts'
import { groceryOverview, listRecipes } from './grocery.ts'
import { clothingOrders } from './clothing-orders.ts'
import { listProjects } from './projects.ts'
import { applicationOverview } from './applications.ts'
import { financeOverview } from './finance.ts'
import { budgetCategory, monthlyCents } from './finance-types.ts'
import { depotState } from './depot.ts'
import { bookingKinds, type TripPlan } from './trip-types.ts'
import { routeSteps, type DayPlan, type WeekReview } from './day-plan.ts'
import { listReminders, reminderKinds, syncLinkedReminders } from './reminders.ts'
import { personalProfile } from './personal-profile.ts'
import { planningSettings } from './planning-settings.ts'
import { notifyCatalog, type NotifyPrefs } from './notify-prefs.ts'
import { loadUni } from './uni.ts'
import { counted, goalStatus, gradeTrend, neededAverage, range, summarize, termLabel, formatGrade } from './uni-calc.ts'
import { eventPlaces } from './event-places.ts'
import { importedLocation } from './calendar-import.ts'
import { allergies, diets, interestGroups, languages, occupations, rhythms, transports } from '../ui/profile-options.ts'

import { areas, type Area } from './mobile-areas.ts'
export { areas, areaNames, type Area } from './mobile-areas.ts'
export type ExternalEvent = { title: string, start: string, end: string, allDay: boolean, location?: string }
export type PhoneMail = { from: string, subject: string, preview?: string, at?: string | null }
export type PhoneAsk = { text: string, at: string, state: string, answer: string }
/** Tipps, Sehenswürdigkeiten, Sätze und Bilder einer Reise mit denselben Zeichen und Farben wie am Mac. Unterlagen bleiben auf dem Mac. */
function tripExtras(store: Store, id: string, plan: Partial<TripPlan>, pictureOf: (key: string) => string) {
  const media = tripMedia(store, trip(store, id)), phrases = tripPhrases(store, id), tips = plan.tips ?? [], used = new Map<string, PictureCredit>()
  const show = (credit?: PictureCredit) => { if (!credit) return ''; const picture = pictureOf('t-' + credit.id); if (picture) used.set(credit.id, credit); return picture }
  const place = text(plan.draft?.destination, 100)
  const result = { emergency: text(emergencyNumber(tips), 20), picture: show(media.city),
    sights: media.sights.map(sight => ({ name: text(sight.name, 100), text: text(sight.text, 240), kind: sight.kind, icon: sightSymbols[sight.kind], tone: sightTones[sight.kind], minutes: sight.minutes, area: text(sight.area, 60), top: sight.top, picture: show(sight.picture) })),
    phrases: [...tips.filter(tip => tip.topic === 'Nützliche Sätze').flatMap(tip => tip.content.sections.filter(section => section.style === 'phrases').flatMap(section => section.items)).filter(item => item.translation)
      .map(item => ({ category: 'Grundlagen', original: text(item.title, 200), german: text(item.translation, 200), pronunciation: text((item.pronunciation ?? '').replace(/^\[|\]$/gu, ''), 200) })),
      ...phrases.map(({ category, original, german, pronunciation }) => ({ category, original: text(original, 300), german: text(german, 300), pronunciation: text(pronunciation, 300) }))],
    tips: topicOrder.flatMap(topic => { const tip = tips.find(entry => entry.topic === topic); return !tip ? [] : [{ topic, label: topicSymbols[topic].label, icon: topicSymbols[topic].icon, tone: topicSymbols[topic].tone,
      entries: (tip.content?.sections ?? []).flatMap(section => section.items.map(item => { const fact = tipFact(item.title), avoid = topic === 'Kultur' && /vermeid/iu.test(section.title), good = topic === 'Kultur' && /mach/iu.test(section.title)
        return { title: text(shortTitle(item.title), 120), detail: text(topic === 'Lokales Essen' ? firstSentence(item.detail ?? '') : item.detail ?? item.translation, 600), section: topic === 'Kultur' ? text(section.title, 60) : '', icon: avoid ? 'ban' : good ? 'check' : tipSymbol(topic, item.title),
          tone: avoid ? 'red' : good ? 'green' : topicSymbols[topic].tone, ...(fact && { label: text(fact.label, 40), value: text(fact.value, 60), urgent: isEmergency(fact.label) }), picture: topic === 'Lokales Essen' ? show(media.dishes[item.title]) : '' } })) }] }) }
  return { ...result, credits: [...used.values()].map(entry => ({ title: text(entry.title.replace(/\.\w+$/u, ''), 120), author: text(entry.author, 120), license: text(entry.license, 60), page: link(entry.page) })) }
}
export type Extras = { events?: ExternalEvent[], holidays?: { date: string, name: string }[], mails?: PhoneMail[], incomplete?: string[], pictures?: Record<string, string>, write?: string, asks?: PhoneAsk[],
  /** Für diese Bereiche liegen die Bilder in einer eigenen Datei; im Stand steht dann nur ein Verweis. */
  separatePictures?: readonly Area[],
  plans?: { today: DayPlan, tomorrow: DayPlan, week: WeekReview },
  /** Vorhersage für den Wohnort: sieben Tage stündlich, damit sie auch ohne Mac stimmt. */
  weather?: Forecast | null,
  /** Mitteilungs-Einstellungen aus der Kopplung (nur Schalter, keine Inhalte). */
  notify?: NotifyPrefs,
  /** Outfit des Tages (nur Teile und Text) und ob der Mac Produktbilder zeichnen kann. */
  dayLook?: { proposal: string, look: Record<string, unknown> }, ready?: ReadyLook[], paint?: boolean }
type Row = Record<string, string | number | null>
type Json = Record<string, any>
const text = (value: unknown, limit = 300) => maskContact(scrubSecrets(typeof value === 'string' ? value : '')).slice(0, limit)
// Bestell- und Sendungsnummern sind für die eigene Ansicht gedacht und dürfen nur aus unverdächtigen Zeichen bestehen.
const code = (value: unknown) => typeof value === 'string' && /^[A-Za-z0-9 ._#/-]{1,60}$/u.test(value) ? value : ''
const link = (value: unknown) => typeof value === 'string' && /^https:\/\/[^\s"'<>]+$/u.test(value) ? value.slice(0, 500) : ''
const json = (value: unknown): Json => { try { return JSON.parse(String(value)) as Json } catch { return {} } }
const berlinDay = (at: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(at)
const berlinTime = (iso: string) => new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
const shift = (day: string, by: number) => new Date(Date.parse(day + 'T12:00:00Z') + by * 86_400_000).toISOString().slice(0, 10)
const shiftMonth = (month: string, by: number) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7) }

/** Ort und Weg eigener Termine fürs iPhone: Ortsname, Startpunkt, Verkehrsmittel und Minuten (keine Koordinaten). */
export function phonePlaces(store: Store) {
  const places = eventPlaces(store, planningSettings(store))
  return (id: string) => { const p = places.get(id); if (p) return { place: { label: text(p.label, 160), from: p.from, origin: p.origin, mode: p.mode, minutes: p.minutes, other: p.originPlace ? text(p.originPlace.label, 160) : '' } }
    const fromCalendar = importedLocation(store, id); return fromCalendar ? { calendarPlace: text(fromCalendar, 160) } : {} }
}

/** Vorrat, Einkaufsliste und Rezepte. */
/** Alle bekannten Artikelnamen je Abteilung: so sortiert das iPhone auch ohne Verbindung richtig ein. Nur die allgemeine Liste, nichts Eigenes. */
const shelfNames = Object.fromEntries(groceryCategories.map(([id]) => [id, knownGroceries.filter(name => groceryCategory(name) === id).map(name => [grocerySearchKey(name), groceryEmoji(name, id)])]))
/** Anlässe, für die das iPhone fertige Looks dabeihat. */
export const readyOccasions = ['Alltag', 'Uni', 'Büro', 'Dinner', 'Ausgehen', 'Sport'] as const
export type ReadyLook = { proposal: string, kind: string, trip?: string, look: Record<string, unknown> }
function shopSection(store: Store) {
  const { shopping, stock } = groceryOverview(store)
  return {
    names: shelfNames,
    list: shopping.map(i => ({ id: i.id, name: text(i.name, 90), emoji: groceryEmoji(i.name, i.category), quantity: text(i.quantity, 50), category: String(i.category ?? 'other'), note: text(i.note, 120), checked: i.checked })),
    stock: stock.map(i => ({ id: i.id, name: text(i.name, 90), emoji: groceryEmoji(i.name, i.category), quantity: text(i.quantity, 50), category: String(i.category ?? 'other'), location: String(i.location), status: String(i.status), expiry: String(i.expiry ?? '') })),
    recipes: listRecipes(store).slice(0, 60).map(r => ({ id: r.id, title: text(r.title, 160), servings: r.servings ?? 0, url: link(r.sourceUrl),
      ingredients: r.ingredients.map((i, n) => ({ name: text(i.name, 90), quantity: text(i.quantity, 50), have: Boolean(r.ingredientChecks[n]) })),
      steps: r.steps.map((s, n) => ({ text: text(s, 600), done: Boolean(r.stepChecks[n]) })) })),
  }
}

/** Alle Teile, deren Bild das iPhone braucht: Schrank, Verkauf und Aussortiertes. */
export const phonePieces = (store: Store) => outfitOverview(store).wardrobe.filter(item => !item.orderState)
const piece = (i: WardrobeItem) => ({ id: i.id, title: text(garmentTitle(i), 120), slot: outfitSlot(i), category: i.category, type: text(i.garmentType ?? '', 45),
  color: text(displayColor(i.color).label, 60), brand: text(i.brand ?? '', 70), size: text(i.size ?? '', 40), photo: i.hasPhoto, ...(i.painted && { painted: true }) })
const usage = (guide?: ScentUsage) => guide ? { character: text(guide.character, 200), purpose: text(guide.purpose, 200), intensity: text(guide.intensity, 200), timing: text(guide.timing, 200), season: text(guide.seasonText, 200) } : undefined
/** Ein Look fürs iPhone: Teile, Begründung, Duft und Wetterspanne. Ort, Reiseziel, Tragefoto und Modellauftrag bleiben auf dem Mac. */
export const phoneLook = (look: Outfit) => ({ title: /^rund um /iu.test(look.title) ? 'Dein Outfit' : text(look.title.replace(/\s+·\s+(?:Schlicht|Auffällig|Eleganz|Streetwear)$/u, ''), 120),
  occasion: /^(?:rund um |freie inspiration)/iu.test(look.occasion) ? '' : text(look.occasion, 120), style: text(look.style, 30), pieces: look.itemIds.slice(0, 12), why: text(look.rationale, 600), tips: look.tips.slice(0, 6).map(tip => text(tip, 240)),
  day: text(look.date ?? '', 10), weather: look.weather ? `${Math.round(look.weather.min)} bis ${Math.round(look.weather.max)} °C${look.weather.rain ? `, Regen bis ${Math.round(look.weather.rain)} %` : ''}` : '', trip: Boolean(look.trip),
  ...(look.fragrance && { scent: { id: look.fragrance.id, name: text(look.fragrance.name, 120), brand: text(look.fragrance.brand, 75), why: text(look.fragrance.usage ? [look.fragrance.usage.character, look.fragrance.usage.timing].filter(Boolean).join(' · ') : look.fragrance.reason, 240) } }) })
/** Was am iPhone als Kleiderschrank gilt: eigene Teile, ohne noch offene Bestellungen und ohne Aussortiertes. */
export const phoneWardrobe = (store: Store) => outfitOverview(store).wardrobe.filter(item => !item.orderState && !item.saleState)

/** Eigene LifePilot-Termine: Titel, Zeit, Ortsname, Startpunkt, Verkehrsmittel und Minuten (keine Koordinaten). Kennung und Stand erlauben Änderungen vom iPhone. */
export function phoneAppointments(store: Store) {
  const rows = (sql: string) => store.db.prepare(sql).all() as Row[], placeOf = phonePlaces(store)
  const slots = rows(`select t.id,t.revision,t.title,t.category,s.at,s.ends_at from schedule s join tasks t on t.id=s.task_id
    where s.kind='slot' and s.state<>'dismissed' and t.kind='appointment' and t.status='open'`)
    .map(r => ({ id: String(r.id), rev: Number(r.revision), title: text(r.title, 120), category: String(r.category ?? ''), day: berlinDay(new Date(String(r.at))), start: berlinTime(String(r.at)), end: r.ends_at ? berlinTime(String(r.ends_at)) : '', ...placeOf(String(r.id)) }))
  const whole = rows(`select id,revision,title,category,due_date from tasks t where kind='appointment' and status='open' and due_date is not null
    and not exists (select 1 from schedule s where s.task_id=t.id and s.kind='slot')`)
    .map(r => ({ id: String(r.id), rev: Number(r.revision), title: text(r.title, 120), category: String(r.category ?? ''), day: String(r.due_date), start: '', end: '', ...placeOf(String(r.id)) }))
  return [...slots, ...whole]
}

export function buildSnapshot(store: Store, selected: readonly Area[], now = new Date(), extras: Extras = {}) {
  const rows = (sql: string, ...args: string[]) => store.db.prepare(sql).all(...args) as Row[]
  const today = berlinDay(now), from = shift(today, -14), until = shift(today, 90)
  const want = (area: Area) => selected.includes(area)
  const data: Json = { format: 3, created: now.toISOString(), today, areas: areas.filter(want), incomplete: extras.incomplete ?? [] }
  // Nur wenn ein veränderbarer Bereich mitkommt, erhält das Handy den Schreibnachweis.
  if ((['shop', 'tasks', 'reminders', 'travel', 'money', 'calendar', 'pilot', 'profile', 'wardrobe'] as Area[]).some(want) && extras.write) data.write = extras.write
  // Mitteilungen: welche Arten kommen (am iPhone umschaltbar), immer dabei.
  if (extras.notify) data.notify = { ...extras.notify, catalog: notifyCatalog() }

  if (extras.weather) data.weather = extras.weather
  const pictureOf = (area: Area, key: string) => extras.pictures?.[key] ? (extras.separatePictures?.includes(area) ? 'pic:' + key : extras.pictures[key]) : ''
  if (want('calendar')) {
    const own = phoneAppointments(store)
    // Google-Termine: nur Titel und Zeit. Ganztägige Termine enden bei Google am Folgetag.
    const external = (extras.events ?? []).flatMap(e => {
      const title = text(e.title, 120)
      if (!e.allDay) return [{ title, category: '', day: berlinDay(new Date(e.start)), start: berlinTime(e.start), end: berlinTime(e.end) }]
      const first = e.start.slice(0, 10), days = Math.min(31, Math.max(1, Math.round((Date.parse(e.end.slice(0, 10)) - Date.parse(first)) / 86_400_000)))
      return Array.from({ length: days }, (_, i) => ({ title, category: '', day: shift(first, i), start: '', end: '' }))
    })
    // Feiertage im eigenen Bundesland: nur als Markierung, kein Termin.
    const holidays = (extras.holidays ?? []).map(h => ({ title: text(h.name, 80), category: 'holiday', day: h.date, start: '', end: '', holiday: true }))
    data.calendar = [...holidays, ...own, ...external].filter(e => e.day >= from && e.day <= until).sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start))
    // Wann muss ich los? Nur Uhrzeiten und Ziel (Uni, Arbeit, Sport); Adressen und Orte bleiben auf dem Mac.
    if (extras.plans) {
      const day = (plan: DayPlan) => ({ day: plan.day, wake: plan.wake ? berlinTime(plan.wake) : '', first: plan.first ? { title: text(plan.first.title, 120), start: berlinTime(plan.first.start) } : null,
        departures: plan.departures.map(d => ({ title: text(d.title, 120), start: berlinTime(d.start), leave: berlinTime(d.leave), to: text(d.to, 20), minutes: d.minutes, later: Boolean(d.later), steps: d.route ? routeSteps(d.route).map(step => text(step, 160)) : [] })) })
      // Aufgabentitel nur, wenn Aufgaben ebenfalls freigegeben sind; sonst bleiben es Zahlen.
      const { week } = extras.plans, titles = want('tasks')
      data.day = { today: day(extras.plans.today), tomorrow: day(extras.plans.tomorrow) }
      data.week = { monday: week.monday, sunday: week.sunday, done: { count: week.done.count, titles: titles ? week.done.titles.map(t => text(t, 120)) : [] }, events: week.events,
        next: { events: week.next.events, busiest: week.next.busiest, highlights: week.next.highlights.map(h => ({ ...h, title: text(h.title, 120) })),
          deadlines: week.next.deadlines.map(d => ({ day: d.day, title: titles ? text(d.title, 120) : 'Frist' })), wake: week.next.wake ? berlinTime(week.next.wake) : '' } }
    }
  }
  // Aufgaben: dieselbe Zusammenstellung wie auf dem Mac, ohne Notizen und Bestellnummern.
  if (want('tasks')) data.tasks = taskBoard(store, today).filter(t => !t.completed)
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')).slice(0, 300)
    .map(t => ({ id: t.source_ref, title: text(t.title, 160), area: t.area, deadline: t.kind === 'deadline', priority: t.priority, due: t.due_date ?? '',
      // Stand, den das iPhone gesehen hat: Änderungen daran prüft der Mac auf Konflikte. Projektschritte bearbeitet nur der Mac.
      rev: t.taskId ? t.revision : t.sourceRevision ?? t.revision, editable: !t.projectId,
      source: [sourceLabels[t.source_type], t.source_type === 'project' ? text(t.source_label, 80) : ''].filter(Boolean).join(' · ') }))
  // Erinnerungen: Titel, Tag, Uhrzeit, Hinweise, Wiederholung. Herkunft nur als Wort (Bestellung, Abo), keine Bestellnummern.
  if (want('reminders')) {
    syncLinkedReminders(store, today)
    data.reminders = listReminders(store).slice(0, 300).map(r => ({ id: r.id, rev: r.revision, title: text(r.title, 120), kind: r.kind, icon: reminderKinds[r.kind][1],
      due: r.due_date, time: r.time ?? '', alert1: r.alert1, alert2: r.alert2, repeat: r.repeat, deadline: r.deadline, note: text(r.note, 300),
      from: r.source?.startsWith('order:') ? 'Bestellung' : r.source?.startsWith('abo:') ? 'Abo' : r.source?.startsWith('import:') ? 'Kalender' : '' }))
  }
  // Profil und Planung zum Bearbeiten am iPhone. Orte (Adressen, Koordinaten) bleiben auf dem Mac.
  if (want('profile')) {
    const profile = personalProfile(store), planning = planningSettings(store)
    data.profile = { rev: profile.revision, fields: Object.fromEntries(Object.entries(profile.fields).map(([key, value]) => [key, text(value, 900)])),
      planning: { rev: planning.revision, routine: planning.routine, blocks: planning.blocks.map(b => ({ ...b, title: text(b.title, 60) })),
        // Nur Namen der Orte (ob hinterlegt), keine Adressen.
        places: { home: Boolean(planning.home.label), work: Boolean(planning.places.work.label), university: Boolean(planning.places.university.label), leisure: Boolean(planning.places.leisure.label) } },
      options: { occupations, interestGroups, allergies, transports, languages, diets, rhythms } }
  }
  if (want('news')) {
    const briefing = json(rows('select data from news_briefing limit 1')[0]?.data)
    data.news = { created: text(briefing.created, 40), items: Object.entries((briefing.categories ?? {}) as Record<string, Json[]>)
      .flatMap(([category, list]) => list.map(n => ({ category, headline: text(n.headline, 200), summary: text(n.summary, 500), details: text(n.details, 1500), source: text(n.source, 80), url: link(n.url) }))) }
  }
  if (want('shop')) data.shop = shopSection(store)
  if (want('travel')) data.travel = rows('select id,revision,plan from trips').map(r => { const p = json(r.plan) as Partial<TripPlan>, d = (p.draft ?? {}) as Json
    return { id: String(r.id), rev: Number(r.revision) || 1, destination: text(d.destination, 100), departure: text(d.departure, 100), start: text(d.start, 10), end: text(d.end, 10), people: Number(d.people) || 0,
      overview: text(p.overview, 600),
      // Eingepackte Kleidung nur, wenn auch der Kleiderschrank freigegeben ist.
      ...(want('wardrobe') && { clothes: travelWardrobe(store, String(r.id)) }),
      days: (p.days ?? []).map(x => ({ date: text(x.date, 10), title: text(x.title, 120), activities: (x.activities ?? []).map(a => ({ id: String(a.id), period: text(a.period, 40), text: text(a.text, 600), place: text(a.place, 120), fixed: Boolean(a.booking), icon: activitySymbol(String(a.text ?? '')), short: text(splitActivity(String(a.text ?? ''))[0], 180) })) })),
      // Buchungsnummern bleiben auf dem Mac.
      bookings: (p.bookings ?? []).map(b => ({ kind: bookingKinds[b.kind] ?? '', name: text(b.name, 120), date: text(b.date, 10), until: text(b.until, 10), time: text(b.time, 20),
        origin: text(b.origin, 120), location: text(b.location, 120), status: String(b.status ?? ''), icon: bookingSymbols[b.kind] ?? 'ticket', tone: bookingTones[b.kind] ?? 'plain' })),
      checklist: [...(p.checklist ?? []).filter(x => !x.notNeeded), ...(p.extra ?? []).map(x => ({ ...x, topic: 'Eigene Aufgabe' }))].map(x => ({ id: String(x.id), text: text(x.text, 120), detail: text(x.detail, 300), topic: text(x.topic, 40), done: Boolean(x.done), icon: taskSymbols[x.topic] ?? 'listtodo', tone: taskTones[x.topic] ?? 'plain' })),
      packing: (p.packing ?? []).map(x => ({ id: String(x.id), text: text(x.text, 100), category: text(x.category, 40), icon: packSymbols[x.category] ?? 'briefcase', tone: packTones[x.category] ?? 'plain', quantity: Number(x.quantity) || 1, done: Boolean(x.done) })),
      ...tripExtras(store, String(r.id), p, key => pictureOf('travel', key)),
    } }).sort((a, b) => a.start.localeCompare(b.start))
  if (want('projects')) data.projects = listProjects(store, today).filter(p => p.status === 'active').map(p => ({
    id: p.id, rev: p.revision, title: text(p.title, 160), area: p.area, priority: p.priority, date: p.date ?? '', approx: text(p.approxLabel, 60), timeframe: p.timeframe, description: text(p.description, 600),
    steps: p.steps.map(s => ({ id: s.id, title: text(s.title, 160), phase: text(s.phase, 60), done: Boolean(s.completed), date: s.date ?? '', approx: text(s.approxLabel, 60) })) }))
  // Kleiderschrank: nur, was zum Ansehen und Ablegen nötig ist. Quelle, Preis, Shop, Tags, Körpermaße, Profilfoto und Looks bleiben auf dem Mac.
  if (want('wardrobe')) {
    const shown = (i: WardrobeItem) => ({ ...piece(i), picture: pictureOf('wardrobe', 'w-' + i.id) }), all = outfitOverview(store), slotOf = new Map(all.wardrobe.map(i => [i.id, outfitSlot(i)]))
    data.wardrobe = phoneWardrobe(store).map(shown)
    if (extras.paint) data.paint = true
    data.outfits = { ...(extras.dayLook && { day: extras.dayLook }), ready: extras.ready ?? [], sorted: all.wardrobe.filter(i => !i.orderState && i.saleState === 'sorted').map(shown),
      looks: all.looks.map(look => ({ id: look.id, saved: text(look.savedAt, 10), own: look.photoIds.length > 0, ...phoneLook(look) })),
      scents: fragranceList(store).map(f => ({ id: f.id, name: text(f.name, 120), brand: text(f.brand, 75), ml: f.containerMl ?? 0, profile: f.profile, notes: text(f.notes, 180), pairing: text(f.pairing ?? '', 220),
        occasions: f.occasions, seasons: f.seasons, times: f.times, guide: usage(f.guide), picture: pictureOf('wardrobe', 's-' + f.id) })),
      sales: resaleList(store).map(r => ({ id: r.id, slot: slotOf.get(r.id) ?? '', name: text(r.name, 120), state: r.state, condition: r.condition, flaws: text(r.flaws, 350), original: r.originalPrice, asking: r.askingPriceCents, priceClass: r.priceClass, quantity: r.quantity,
        created: r.created, sold: r.sold ?? '', title: text(r.listing.title, 120), text: text(r.listing.description, 1200), from: r.listing.minimum, to: r.listing.maximum, start: r.listing.start, note: text(r.estimateNote, 240), picture: pictureOf('wardrobe', 'w-' + r.id) })) }
  }
  if (want('orders')) data.orders = clothingOrders(store).map(o => ({ id: o.id, merchant: text(o.merchant, 80), reference: code(o.reference), status: o.status,
    ordered: o.orderedOn ?? '', shipped: o.shippedOn ?? '', delivered: o.deliveredOn ?? '', estimated: o.estimatedOn ?? '', deadline: o.deadline ?? '', deadlineNote: text(o.deadlineNote ?? '', 200), reminder: Boolean(o.reminder), reminderDay: o.reminderDay ?? '', cancelled: o.cancelledOn ?? '',
    total: o.totals.purchase, refund: o.totals.refund, refundOn: o.totals.refundOn ?? '', tracking: o.tracking.map(code).filter(Boolean).slice(0, 5),
    items: o.items.map(i => ({ id: i.id, name: text(i.draft.name, 120), brand: text(i.draft.brand, 60), color: text(i.draft.color, 60), size: text(i.draft.size, 30),
      cents: i.draft.cents ?? null, arrived: i.arrived, decision: i.decision, forOther: Boolean(i.forOther), picture: pictureOf('orders', i.id) })) }))
  // Posteingang: Absender, Betreff und ein kurzer Anfang. Ganze Mails, Anhänge und Adressen bleiben auf dem Mac.
  if (want('inbox')) data.inbox = extras.mails
    ? extras.mails.slice(0, 40).map(m => ({ from: text(m.from, 80), subject: text(m.subject, 200), preview: text(m.preview, 160), day: m.at ? berlinDay(new Date(m.at)) : '' }))
    : rows(`select subject,created_at from inbox_proposals where state='pending' order by created_at desc limit 40`)
      .map(r => ({ from: '', subject: text(r.subject, 200), preview: '', day: String(r.created_at).slice(0, 10) }))
  // Bewerbungen: Gehalt, Stellentext und Notizen bleiben auf dem Mac.
  if (want('jobs')) data.jobs = applicationOverview(store).items.slice(0, 120).map(j => ({ id: j.id, rev: j.revision, company: text(j.company, 100), role: text(j.role, 120), location: text(j.location, 80),
    status: j.status, followUp: j.follow_up ?? '', applied: j.applied_on ?? '', url: link(j.link) }))
  if (want('uni')) data.uni = uniSection(store)
  if (want('money')) {
    const month = today.slice(0, 7), current = financeOverview(store, month, today)
    const monthly = (key: string) => {
      const view = key === month ? current : financeOverview(store, key, today)
      const { income, fixed, subscriptions, variable, savings, spending, balance } = view.totals
      return { month: key, income, fixed, subscriptions, variable, savings, spending, balance,
        entries: view.entries.slice(0, 300).map(e => ({ id: e.id, rev: e.revision, month: key, title: text(e.title, 90), kind: e.kind, category: budgetCategory(e), cents: monthlyCents(e),
          date: e.date ?? '', day: e.dueDay ?? 0, yearly: e.cycle === 'yearly', renewal: e.renewal ?? '' })) }
    }
    const depot = depotState(store, false)
    data.money = {
      months: [0, -1, -2].map(by => monthly(shiftMonth(month, by))),
      history: current.history.map(h => ({ month: h.month, income: h.income, spending: h.spending, balance: h.balance })),
      perDay: current.perDay, investable: current.investable, limits: current.settings.limits ?? {},
      goals: (current.settings.goals ?? []).map(g => ({ name: text(g.name, 80), target: g.target, saved: g.saved, due: g.due ?? '' })),
      depot: {
        holdings: depot.holdings.slice(0, 100).map(h => ({ name: text(h.name, 100), category: h.category, sector: h.sector, quantity: h.quantity, buyPrice: h.buyPrice, price: h.price, value: h.valueCents })),
        history: depot.history.slice(-120).map(h => ({ date: h.date, total: h.totalCents, invested: h.investedCents })),
        news: (depot.news?.headlines ?? []).slice(0, 12).map(n => ({ position: text(n.position, 80), headline: text(n.headline, 200), summary: text(n.summary, 500), source: text(n.source, 80), url: link(n.url) })),
      },
    }
  }
  // Aufträge an Pilot vom iPhone: nur der eigene Text, der Stand und Pilots kurze Antwort.
  if (want('pilot')) data.pilot = (extras.asks ?? []).slice(-20).reverse().map(a => ({ text: text(a.text, 600), at: a.at, state: text(a.state, 30), answer: text(a.answer, 900) }))
  return data
}

/** AES-256-GCM. Ergebnis: 12 Byte Zufallswert, danach Chiffrat mit Prüfsumme. */
export async function seal(data: unknown, key: Uint8Array<ArrayBuffer>) {
  const secret = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, secret, new TextEncoder().encode(JSON.stringify(data))))
  const out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12)
  return out
}

export async function unseal(sealed: Uint8Array, key: Uint8Array<ArrayBuffer>) {
  const secret = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt'])
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(sealed.subarray(0, 12)) }, secret, new Uint8Array(sealed.subarray(12)))
  return JSON.parse(new TextDecoder().decode(plain)) as Json
}

export const lockRounds = 600_000
/** Leitet aus dem Code den Schlüssel für gesperrte Bereiche ab (PBKDF2, 600 000 Runden). Der Code selbst wird nirgends gespeichert. */
export async function lockKey(code: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: lockRounds }, material, 256))
}
/** Was zu einem gesperrten Bereich gehört: beim Kalender auch Tagesplan und Wochenrückblick. */
/** Unirechner zum Nachsehen: Schnitt, Ziel und Kurse. Hochschule, Prüfungsordnung, Regeln und Planspiele bleiben auf dem Mac. */
function uniSection(store: Store): Json | null {
  const state = loadUni(store).data
  if (!state.modules.length) return null
  const now = summarize(state), numbers = [...new Set(state.modules.map(m => m.semester))].sort((a, b) => a - b)
  return { average: formatGrade(now.official), exact: now.exact === null ? '' : formatGrade(now.exact, 2), best: formatGrade(range(state, 'actual').best.official), ects: now.ectsEarned, target: state.targetEcts,
    goal: state.goal === null ? null : { grade: formatGrade(state.goal), state: goalStatus(state, state.goal, 'actual'), need: (value => value === null ? '' : formatGrade(value))(neededAverage(state, state.goal, 'actual')) },
    trend: gradeTrend(state).map(point => ({ semester: point.semester, average: Math.round(point.average * 100) / 100, total: Math.round(point.total * 100) / 100 })),
    semesters: numbers.map(semester => ({ semester, name: text(state.semesterNames[String(semester)] || termLabel(state.startTerm, semester), 40),
      courses: counted(state).filter(m => m.semester === semester).map(m => ({ id: m.id, edit: m.graded && !m.average, name: text(m.name, 80), ects: m.ects, grade: m.grade === null ? '' : formatGrade(m.grade, m.average ? 2 : 1), passed: !m.graded && m.passed })) })) }
}

export const lockedParts = (area: Area): string[] => area === 'calendar' ? ['calendar', 'day', 'week'] : area === 'wardrobe' ? ['wardrobe', 'outfits', 'paint'] : [area]
export type Lock = { areas: Area[], salt: Uint8Array<ArrayBuffer>, key: Uint8Array<ArrayBuffer> }

/** Gesperrte Bereiche zuerst mit dem Code-Schlüssel verschlüsseln, dann alles mit dem Geräteschlüssel. Ohne Code bleiben sie unlesbar. */
export async function sealSnapshot(snapshot: Json, key: Uint8Array<ArrayBuffer>, lock?: Lock) {
  const open: Json = { ...snapshot }
  delete open.lock
  const hidden: Json = {}
  const names = (lock?.areas ?? []).filter(area => (snapshot.areas as Area[] ?? []).includes(area))
  for (const area of names) for (const part of lockedParts(area)) if (part in open) { hidden[part] = open[part]; delete open[part] }
  if (lock && names.length) open.lock = { areas: names, salt: Buffer.from(lock.salt).toString('base64'), rounds: lockRounds, sealed: Buffer.from(await seal(hidden, lock.key)).toString('base64') }
  return seal(open, key)
}
/** Öffnet den gespeicherten Stand vollständig (nur auf dem Mac, der den Code-Schlüssel kennt). */
export async function openSnapshot(sealed: Uint8Array, key: Uint8Array<ArrayBuffer>, lock?: Lock) {
  const open = await unseal(sealed, key)
  if (open.lock && lock) Object.assign(open, await unseal(new Uint8Array(Buffer.from(String(open.lock.sealed), 'base64')), lock.key))
  delete open.lock
  return open
}
