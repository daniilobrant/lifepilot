import { exchangeRate } from './currency.ts'
import { loadMapState,saveMapState } from './trip-maps-store.ts'
import { createTripGuide,GUIDE_MS } from './trip-guide.ts'
import { rewriteActivities } from './trip-titles.ts'
import { previewTripChange } from './trip-chat-change.ts'
import { trips,trip,previewTrip,chatTripPreview,generateTripPreview,saveTrip,changeTrip,tripDateChange,readTripPreview,removeSavedTrip } from './trips.ts'
import { travelWindows } from './trip-windows.ts'
import { destinationPicture,travelPicture } from './trip-media.ts'
import { chatPhrases,phraseTrip,removePhrase,savePhrases,tripPhrases } from './trip-phrases.ts'
import { addTripDocument,documentLimit,removeTripDocument,tripDocument } from './trip-documents.ts'
import { attachMailBookings,decideMailBooking,markSearched,openMailBookings,scanBookingMails,searchedRecently } from './trip-mail.ts'
import { translatedCategory } from './trip-extra-types.ts'
import { imageType } from '../connectors/travel-pictures.ts'
import { tripCalendarTitle } from './trip-types.ts'
import { searchTripAddresses,searchTripPlaces } from '../connectors/trip-places.ts'
import { fetchOutfitWeather } from '../connectors/outfit-weather.ts'
import { uploadOutfitPhoto } from '../connectors/outfit-import.ts'
import { acceptance,cloudModel,Problem } from './settings.ts'
import { dateInBerlin,shiftDay } from './values.ts'
import { googleLifePilotCalendar,syncTripBlock } from './google-appointment.ts'
import { body,confirmLocalChange,id,next,reply,type Call } from './http-input.ts'
import { google,guideProgress,scanningInbox,setScanningInbox,store,tripCalendarJobs } from './live.ts'
import { prepareTrip,readsMail,translatePhrases,tripExtras } from './service-mail.ts'
import { decideTripFromChat } from './service-chat.ts'
import { googleWritable } from './service-calendar.ts'

/** Reisen. Gibt `next` zurück, wenn der Pfad nicht hierher gehört. */
export async function travelRoutes({ path, method, url, req, res }: Call) {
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
      setScanningInbox(true)
      try {
        const now=Math.ceil(Date.now()/1000), result=await google.searchTravelMails(now-300*86_400,now)
        const outcome=scanBookingMails(store,result.mails,result.account)
        markSearched(store,key)
        return reply(res,200,{checked:result.mails.length,...outcome})
      } finally {setScanningInbox(false)}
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
  return next
}
