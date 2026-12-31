import { addReminder,completeReminder,editReminder,listReminders,reminderAlerts,reminderKinds,reminderRepeats,removeReminder,syncLinkedReminders } from './reminders.ts'
import { personalProfile,savePersonalProfile } from './personal-profile.ts'
import { planningSettings,savePlanningSettings,knownBlocks } from './planning-settings.ts'
import { searchPlanningPlaces } from '../connectors/place-search.ts'
import { eventPlace,saveEventPlace } from './event-places.ts'
import { appointmentRepeats,createAppointment } from './appointments.ts'
import { startDepotNews } from './depot-news.ts'
import { depotState,imageFormat,importHoldings,recognizeDepot,removeHolding,removeSnapshot,saveHolding,searchInstruments,searchQuery,startRefresh } from './depot.ts'
import { newsState,savePreferences,startNews } from './news.ts'
import { uploadOutfitPhoto } from '../connectors/outfit-import.ts'
import { searchStops } from '../connectors/transit.ts'
import { acceptance,cloudModel,Problem } from './settings.ts'
import { body,confirmLocalChange,id,imageApproval,next,reply,type Call } from './http-input.ts'
import { mobile,store } from './live.ts'
import { homeForecast,newsPlace,weatherPlace } from './service-chat.ts'
import { phoneExtras,widgetData } from './service-phone.ts'
import { dayOverview,planningSuggestions } from './service-calendar.ts'

/** Depot, News, Termine, Erinnerungen, iPhone, Planung und Profil. Gibt `next` zurück, wenn der Pfad nicht hierher gehört. */
export async function planRoutes({ path, method, url, req, res, client }: Call) {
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
  return next
}
