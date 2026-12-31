import { clothingOrders,ordersNeedingPolicy,updateReturnDeadline } from './clothing-orders.ts'
import { policyChecked,savePolicy } from './return-policies.ts'
import { syncCategorizedMail } from './mail-sync.ts'
import { trip } from './trips.ts'
import { loadTripMedia,mediaRunning,missingPictures,tripMedia } from './trip-media.ts'
import { askPhrases,tripPhrases } from './trip-phrases.ts'
import { tripDocuments } from './trip-documents.ts'
import { openMailBookings } from './trip-mail.ts'
import { type TripExtras } from './trip-extra-types.ts'
import { acceptance,cloudModel,Problem } from './settings.ts'
import { dateInBerlin,shiftDay } from './values.ts'
import { runStructuredCodex } from '../adapters/codex.ts'
import { readInboxFeed } from './refresh-inbox.ts'
import { google,scanningInbox,setScanningInbox,stopping,store } from './live.ts'
import { clothingPhotoJobs,loadClothingPhotos } from './service-outfits.ts'

/** Rückgabefristen aller offenen Bestellungen nachziehen; unbekannte Shops einmal per Websuche nachschlagen (nur Shopname und Domain). */
export let researchingPolicies=false
export const returnPolicyContract={type:'object',additionalProperties:false,required:['days','basis','source'],properties:{
  days:{type:['integer','null']},basis:{type:['string','null'],enum:['delivery','order',null]},source:{type:['string','null']}}}
export function refreshReturnDeadlines(){
  for(const row of store.db.prepare("SELECT id FROM clothing_orders WHERE cancelled_on IS NULL AND ordered_on>=?").all(shiftDay(dateInBerlin(),-120)) as {id:string}[])
    try{updateReturnDeadline(store,row.id)}catch{/* einzelne Bestellung überspringen */}
  void researchReturnPolicies()
}
export async function researchReturnPolicies(){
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
export function queueOrderPhotos(order?:string){
  if(acceptance || stopping || clothingPhotoJobs.size>=2) return
  const target=order ?? clothingOrders(store).find(row=>!clothingPhotoJobs.has(row.id) && row.items.some(item=>item.canLoadPhoto&&!item.hasPhoto))?.id
  if(target) void loadClothingPhotos(target).catch(()=>{})
}
export let attentionFeed:ReturnType<typeof readInboxFeed>|undefined
export async function runAutomaticMailSync() {
  if(acceptance || scanningInbox || attentionFeed || stopping) return
  setScanningInbox(true)
  try {
    const synced = await syncCategorizedMail(store,google)
    if (synced) { refreshReturnDeadlines(); queueOrderPhotos() }
  }
  catch (error) {
    if (!(error instanceof Problem && error.status===503)) console.warn('LifePilot-Mailabgleich pausiert.',error instanceof Problem ? error.status : '')
  } finally { setScanningInbox(false) }
}
export let analysingUni = false
/** Bilder und Sehenswürdigkeiten im Hintergrund holen; ein Fehlschlag wird beim nächsten Öffnen erneut versucht. */
export function prepareTrip(tripId:string,refresh=false) {
  if (acceptance) return
  void loadTripMedia(store,tripId,cloudModel ? runStructuredCodex : undefined,{refresh}).catch(()=>console.warn('Reisebilder konnten nicht vollständig geladen werden.'))
}
export const readsMail=()=>google.status().some(entry=>entry.service==='gmail-content' && entry.connected)
export function tripExtras(tripId:string):TripExtras {
  const current=trip(store,tripId), media=tripMedia(store,current)
  return {...media,state:mediaRunning(tripId) ? 'loading' : !acceptance && current.draft.end>=dateInBerlin() && (!media.complete && Boolean(cloudModel) || missingPictures(store,current).length) ? 'missing' : 'ready',
    phrases:tripPhrases(store,tripId),documents:tripDocuments(store,tripId),open:openMailBookings(store),mail:readsMail(),model:Boolean(cloudModel) && !acceptance}
}
export let translating=0
export async function translatePhrases(tripId:string,input:{category?:unknown,text?:unknown}) {
  if (!cloudModel || acceptance) throw new Problem(423,'Zum Übersetzen braucht LifePilot den freigegebenen privaten Chat.')
  if (translating>=2) throw new Problem(429,'Es laufen schon zwei Übersetzungen. Warte einen Moment.')
  translating++
  try { return await askPhrases(store,tripId,input,runStructuredCodex) } finally {translating--}
}
export let suggestingReply = false
export const mailSyncTimer=setInterval(()=>void runAutomaticMailSync(),120_000)
export function refreshAttentionFeed() {
  if (!attentionFeed) attentionFeed=readInboxFeed(google,acceptance,store).then(feed=>{
    queueOrderPhotos()
    return feed
  }).finally(()=>{attentionFeed=undefined})
  return attentionFeed
}
export const setAnalysingUni = (value: typeof analysingUni) => analysingUni = value
export const setSuggestingReply = (value: typeof suggestingReply) => suggestingReply = value
