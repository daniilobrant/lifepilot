import { addTravelWardrobeItem,changeResale,fragrancePhoto,updateFragrance,fragrancesToResearch,resaleList,saveTravelWardrobe,travelWardrobe } from './wardrobe-extras.ts'
import { normalizedFragranceQuery } from './fragrance-research.ts'
import { lookUpScent } from './fragrance-facts.ts'
import { orderItemPhoto } from './clothing-orders.ts'
import { outfitGarment } from './outfit-fields.ts'
import { matchProductPhoto } from './outfit-catalog.ts'
import { analyzeOutfitPhoto,prepareFullOutfitPhoto,wornKind } from '../connectors/outfit-vision.ts'
import { outfitOverview,saveWardrobe,saveStyle,attachOutfitPhoto,detachOutfitPhoto,originalPhoto,outfitPhoto,restoreOutfitPhoto,voteLook,removeOutfitData,lookPhoto,saveLookPhoto,removeLookPhoto,assignLookPieces } from './outfits.ts'
import { photoMime,uploadOutfitPhoto,outfitUploadLimit } from '../connectors/outfit-import.ts'
import { acceptance,cloudModel,Problem } from './settings.ts'
import { analyzeCodexImage } from '../adapters/codex-image.ts'
import { runStructuredCodex } from '../adapters/codex.ts'
import { canPaint } from '../adapters/codex-paint.ts'
import { body,confirmCodexImage,confirmLocalChange,field,id,imageApproval,next,reply,type Call } from './http-input.ts'
import { outfits,store } from './live.ts'
import { composeOutfit,dayLook,findGarmentPhotos,findingPhotos,keepFragrance,paintProduct,photoPieces,prepareProductImage,preparedPhoto,preparedPhotos,readProduct,researchScents,searchFragrances,searchProducts,setFindingPhotos,setToday,shownScents,stageOutfitPhoto } from './service-outfits.ts'
import { weatherPlace } from './service-chat.ts'

/** Outfit-Assistent. Gibt `next` zurück, wenn der Pfad nicht hierher gehört. */
export async function outfitRoutes({ path, method, url, req, res }: Call) {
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
      setToday(undefined)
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
      setFindingPhotos(findingPhotos + 1)
      try { return reply(res,200,await findGarmentPhotos(input)) } finally { setFindingPhotos(findingPhotos - 1) }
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
  return next
}
