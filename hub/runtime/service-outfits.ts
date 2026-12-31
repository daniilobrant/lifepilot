import { fragranceList,fillFragrance,saveFragrance,travelWardrobe } from './wardrobe-extras.ts'
import { researchFragrance } from './fragrance-research.ts'
import { lookUpScent } from './fragrance-facts.ts'
import type { FragranceDraft } from './wardrobe-extras-types.ts'
import { type OutfitChoice,type WardrobeDraft } from './outfit-types.ts'
import { garmentTitle } from './garment-title.ts'
import { clothingPhotoTargets,orderPicture,orderItemPhoto } from './clothing-orders.ts'
import { trip } from './trips.ts'
import { fetchOutfitWeather,outfitLocation } from '../connectors/outfit-weather.ts'
import { outfitGarment,productWardrobeFields,textProductColor } from './outfit-fields.ts'
import { analyzeOutfitPhoto,cropPhoto,prepareFullOutfitPhoto,wornKind } from '../connectors/outfit-vision.ts'
import { styleLooks } from './outfit-stylist.ts'
import { findPackshots,largerImage,type GarmentQuery } from '../connectors/garment-finder.ts'
import { outfitOverview,attachOutfitPhoto,originalPhoto,outfitPhoto } from './outfits.ts'
import { inspectProduct,importProductPhoto,keepSearches,searchProductImages,searchProductPages,photoMime } from '../connectors/outfit-import.ts'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { acceptance,cloudModel,data,Problem } from './settings.ts'
import { analyzeCodexPieces } from '../adapters/codex-image.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import { dateInBerlin,isDate,shiftDay } from './values.ts'
import { runStructuredCodex } from '../adapters/codex.ts'
import { outfitCalendarContext } from './outfit-calendar.ts'
import type { Outfit } from './outfit-types.ts'
import { phoneAppointments,phoneLook,readyOccasions,type ReadyLook } from './mobile-snapshot.ts'
import { paintGarment } from '../adapters/codex-paint.ts'
import { garmentBrand } from './garment-brand.ts'
import { quickProducts } from '../connectors/product-search.ts'
import { confirmCodexImage,field,id } from './http-input.ts'
import { google,outfits,stopping,store } from './live.ts'
import { weatherPlace } from './service-chat.ts'

keepSearches(join(data,'bildersuche.json'))
export const preparedPhotos = new Map<string,{ photo:Buffer, expires:number, origin:'own'|'web', fragranceSource?:string,
  /** Bei gezeichneten Produktbildern: das echte Foto. Bei Ausschnitten: das Rohbild als bessere Vorlage. */ original?:Buffer, raw?:Buffer }>()
export function preparedPhoto(key: string) {
  const match = preparedPhotos.get(key)
  if (match && match.expires > Date.now()) return match.photo
  preparedPhotos.delete(key)
  throw new Problem(410,'Die Bildvorschau ist abgelaufen. Wähle die Quelle erneut.')
}
export function stageOutfitPhoto(photo: Buffer, origin:'own'|'web'='own',fragranceSource?:string,more:{original?:Buffer,raw?:Buffer}={}) {
  for (const [key,entry] of preparedPhotos) if (entry.expires <= Date.now()) preparedPhotos.delete(key)
  const oldest = preparedPhotos.keys().next()
  if (preparedPhotos.size >= 60 && !oldest.done) preparedPhotos.delete(oldest.value)
  const key = randomUUID()
  preparedPhotos.set(key,{photo,origin,fragranceSource,...more,expires:Date.now()+30*60_000})
  return key
}
/** Alle Teile auf einem Foto: das Modell nennt sie samt Lage, ausgeschnitten wird je Teil auf dem Mac. Fotos mit Personen gehen nicht hinaus. */
export async function photoPieces(upload:Buffer) {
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
export async function paintProduct(token:string|undefined,item:string|undefined,part:string) {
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
export let today: { key:string, look:Outfit, proposal:string, at:number } | undefined
/** Outfit des Tages: einmal am Tag lokal gewählt, passend zum ersten Termin mit Anlass und zum Wetter am Wohnort. Ohne Modell. */
export async function dayLook() {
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
export let ready: { key:string, list:ReadyLook[] } | undefined
/** Vorbereitete Looks fürs iPhone ohne Verbindung: je Anlass drei, dazu je kommender Reise aus dem Koffer. Rein lokal, ohne Modell. */
export async function readyLooks():Promise<ReadyLook[]> {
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
export async function composeOutfit(query:unknown,useCalendar:boolean,stylist:boolean):Promise<OutfitChoice> {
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
export async function searchProducts(text:string,wantedBrand:string) {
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
export async function searchFragrances(query:string) {
  const profiles=await researchFragrance(query), deadline=Date.now()+12_000
  return (await Promise.all(profiles.slice(0,6).map(async ({draft,images}) => {
    const image=await prepareProductImage(images,deadline,true).catch(()=>undefined)
    return image ? [{draft,photoToken:stageOutfitPhoto(image.photo,'web',draft.source)}] : []
  }))).flat().slice(0,6)
}
export function keepFragrance(key:string,draft:unknown) {
  const image=preparedPhoto(key), source=preparedPhotos.get(key)?.fragranceSource
  if (!source || !draft || typeof draft!=='object' || Array.isArray(draft)) throw new Problem(400,'Wähle ein Duft-Produktfoto.')
  const result=store.transaction(()=>saveFragrance(store,{...draft,source},image,'image/png'))
  preparedPhotos.delete(key)
  researchScents([result.id])
  return shownScents().find(item=>item.id===result.id)!
}
export const scentQueue = new Set<string>(), scentTried = new Set<string>()
export let researchingScents = false
/** Angaben zu neuen Düften und zu solchen ohne Duftnoten: Die KI sucht sie nacheinander im Hintergrund. Hinaus gehen nur Marke und Name. */
export function researchScents(ids:string[]) {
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
export const shownScents = () => fragranceList(store).map(item=>scentQueue.has(item.id) ? {...item,searching:true} : item)
/** Produktseite lesen und auf Wunsch gleich ein freigestelltes Bild vorbereiten. */
export async function readProduct(address:unknown,color:string|undefined,prepareImage:boolean) {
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
export const phoneScents = new Map<string,FragranceDraft>()
/** Bestes Bild aus einer Liste: immer freigestellt und ohne Person. Notfalls wird das Teil lokal vom Modelfoto gelöst (garment). */
export async function prepareProductImage(images:string[], deadline:number, useCurl=false, garment?:{category?:string,name:string}) {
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
export let findingPhotos = 0
/**
 * Sucht Produktfotos ohne Person zu einem gespeicherten Teil (item) oder einem Entwurf. An das Modell gehen nur öffentliche
 * Shopbilder, Name, Marke und Farbe. Ein eigenes Foto dient ausschließlich lokal zum Vergleichen und verlässt den Mac hier nie.
 */
export async function findGarmentPhotos(input: Record<string,unknown>) {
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
export const clothingPhotoJobs=new Map<string,Promise<{loaded:number}>>()
export async function loadClothingPhotos(order:string) {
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
export const setToday = (value: typeof today) => today = value
export const setFindingPhotos = (value: typeof findingPhotos) => findingPhotos = value
export const setReady = (value: typeof ready) => ready = value
