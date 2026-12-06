import { randomUUID } from 'node:crypto'
import { Problem } from './settings.ts'
import type { Store } from './store.ts'
import { changeTrip, trip, trips } from './trips.ts'
import { tripPeriods, type TripActivity, type TripChangeOffer, type TripChangeResult, type TripDay } from './trip-types.ts'

type Pending = { offer:TripChangeOffer, run:string, turn:number, tripId:string, revision:number, items:string[], period?:TripActivity['period'], keyword:string,
  texts?:{id:string,text:string}[], expires:number }
const pending=new Map<string,Pending>()
const normalize=(value:string)=>value.trim().toLocaleLowerCase('de-DE')

function currentRequest(store:Store,run:string,turn:number) {
  const view=store.present(store.run(run))
  const plan=view.result?.skillData
  if (view.turn!==turn || !['review','accepted'].includes(view.state) || view.result?.skill!=='travel' ||
      view.result.questions.length || !plan || !('intent' in plan) || plan.intent!=='change') {
    throw new Problem(409,'Diese Änderung gehört nicht mehr zur aktuellen Chat-Nachricht.')
  }
  return plan
}
function decision(store:Store,run:string,turn:number) {
  return store.db.prepare('SELECT approved FROM trip_chat_decisions WHERE run_id=? AND turn=?').get(run,turn)
}

const fold=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/gu,'').toLocaleLowerCase('de-DE')
const filler=new Set(['machen','mache','will','wollen','moechte','lieber','gerne','besuch','besuchen','ausflug','fahren','fahrt','tour',
  'tagespunkt','aktivitaet','verschieben','verschiebe','stattdessen','statt','dann','erst','zuerst','spaeter','frueher','morgens','vormittags',
  'vormittag','mittags','nachmittags','nachmittag','abends','abend','nachts','dezember','januar','februar','maerz','april','juni','juli',
  'august','september','oktober','november','reise','urlaub','bitte','alle','alles','betroffenen','betroffene','tagestitel','titel','programm',
  'aktualisierte','aktualisierten','aktualisieren','anpassen','passe','kombinieren','kombiniert','sollen','soll','sollte','liegen','stattfinden',
  'auschecktag','anreisetag','abreisetag','checkout','tage','tagen','gemeinsam','zusammen','legen','packen','planen','einplanen','eine','einen','einem','einer','dort','nach','zum','zur','dem','den','der','die','das','und','mit','auf','von','vom','beim','ins','im','am'])

/** Liest eine Tageszeit aus der Anfrage, falls genannt. */
export function periodOf(text:string):TripActivity['period']|undefined {
  const value=fold(text)
  if (/\b(?:abends?|nachts?)\b/u.test(value)) return 'Abend'
  if (/\b(?:nachmittags?|mittags?)\b/u.test(value)) return 'Nachmittag'
  if (/\b(?:morgens|vormittags?|frueh)\b/u.test(value)) return 'Vormittag'
  return tripPeriods.find(period=>value.includes(fold(period)))
}

/** Findet die gemeinten Tagespunkte über Stichworte (z. B. „Altstadt“ oder „Vulkan“). Wortgleiche Titel haben Vorrang. */
/** Abstand zweier Wörter (Einfügen, Löschen, Ersetzen) – für Tippfehler wie „Lisabon“ statt „Lissabon“. */
export function distance(a:string,b:string) {
  let row=Array.from({length:b.length+1},(_,index)=>index)
  for (let i=1;i<=a.length;i++) {
    const next=[i]
    for (let j=1;j<=b.length;j++) next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1))
    row=next
  }
  return row[b.length]
}
type Found={date:string,items:TripActivity[],corrected?:{from:string,to:string}}|{dates:string[]}

/** Wie findActivities, korrigiert aber einen vertippten Ortsnamen, wenn genau ein ähnliches Wort in der Reise vorkommt. */
export function findWithTypos(days:TripDay[],detail:string,loose=false):Found|undefined {
  const direct=findActivities(days,detail,loose)
  if (direct) return direct
  const vocabulary=new Map<string,string>()
  for (const day of days) for (const text of [day.title,...day.activities.flatMap(entry=>[entry.text,entry.place??''])]) {
    for (const word of text.split(/[^\p{L}\p{N}]+/u)) if (word.length>=4 && /^\p{Lu}/u.test(word)) vocabulary.set(fold(word),word)
  }
  for (const word of detail.split(/[^\p{L}\p{N}]+/u)) {
    const key=fold(word)
    if (key.length<4 || filler.has(key)) continue
    const limit=key.length>=5 ? 2 : 1
    const close=[...vocabulary].filter(([known])=>known!==key && Math.abs(known.length-key.length)<=limit && distance(known,key)<=limit)
    const best=Math.min(...close.map(([known])=>distance(known,key)))
    const nearest=close.filter(([known])=>distance(known,key)===best)
    if (nearest.length!==1) continue
    const found=findActivities(days,detail.replace(word,nearest[0][1]),loose)
    if (found && 'items' in found) return {...found,corrected:{from:word,to:nearest[0][1]}}
  }
  return undefined
}

const small=new Set(['eine','einen','einem','einer','dort','nach','dem','den','der','die','das','und','mit','auf','von','vom','zum','zur','beim','ins','bitte','diese','dieser','diesen'])
/** loose: innerhalb eines einzelnen Tages zählen auch allgemeine Wörter wie „Fahrt“ oder „Abendessen“. */
export function findActivities(days:TripDay[],detail:string,loose=false):{date:string,items:TripActivity[]}|{dates:string[]}|undefined {
  const exact=days.flatMap(day=>day.activities.filter(entry=>normalize(entry.text)===normalize(detail)).map(entry=>({date:day.date,entry})))
  if (exact.length===1) return {date:exact[0].date,items:[exact[0].entry]}
  const tokens=(value:string)=>fold(value).replace(/ae/gu,'a').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  // Ganze Wörter (oder Wortanfänge wie „Burg“ in „Burg-Rundgang“), nie Wortteile wie „alle“ in „Markthalle“.
  const has=(value:string,word:string)=>tokens(value).some(token=>token===word || (word.length>=4 && token.startsWith(word)))
  const text=(entry:TripActivity)=>entry.text+' '+(entry.place??'')
  // Wörter, die an vielen Tagen vorkommen, sind kein Stichwort für einen bestimmten Ort.
  const words=[...new Set(tokens(detail))].filter(word=>word.length>=4 && (loose ? !small.has(word) : !filler.has(word) &&
    days.filter(day=>day.activities.some(entry=>has(text(entry),word))).length<=2))
  if (!words.length) return undefined
  const score=(entry:TripActivity)=>words.filter(word=>has(text(entry),word)).length
  const best=Math.max(0,...days.flatMap(day=>day.activities.map(score)))
  // Beginnt ein Tagestitel mit dem Stichwort („Vulkan-Nationalpark …“), ist der ganze Ausflug gemeint – ebenso, wenn es nur im Titel steht.
  // Nur bei Titeln mit einem Thema (ohne Komma, z. B. „Vulkan-Nationalpark mit Seilbahn …“); „Bergdorf, Bootstour … und Abendessen“ deckt mehrere Dinge ab.
  const single=(title:string)=>!title.includes(',')
  const leading=days.filter(day=>day.activities.length && single(day.title) && words.some(word=>tokens(day.title)[0]?.startsWith(word)))
  const titled=best ? [] : days.filter(day=>day.activities.length && single(day.title) && words.some(word=>has(day.title,word)))
  const whole=loose ? [] : leading.length===1 ? leading : titled.length===1 ? titled : []
  if (whole.length===1 && whole[0].activities.some(entry=>!entry.booking)) return {date:whole[0].date,items:whole[0].activities.filter(entry=>!entry.booking)}
  if (!best) return undefined
  const hits=days.map(day=>({date:day.date,title:day.title,items:day.activities.filter(entry=>score(entry)>0)})).filter(day=>day.items.length)
  if (hits.length===1) return {date:hits[0].date,items:hits[0].items}
  const strongest=hits.filter(day=>day.items.some(entry=>score(entry)===best))
  if (strongest.length===1) return {date:strongest[0].date,items:strongest[0].items}
  return {dates:hits.map(day=>day.date)}
}
const day=(date:string)=>new Intl.DateTimeFormat('de-DE',{day:'numeric',month:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))

export type Rewrite=(destination:string,stay:string,day:TripDay,items:TripActivity[],instruction:string)=>Promise<{id:string,text:string}[]|null>
const noRewrite:Rewrite=async()=>null

export async function previewTripChange(store:Store,run:string,turn:number,selection?:string,rewrite:Rewrite=noRewrite):Promise<TripChangeResult> {
  const plan=currentRequest(store,run,turn)
  const previous=decision(store,run,turn)
  if (previous) return {message:previous.approved?'Änderung übernommen.':'Die Reise bleibt wie geplant.'}
  const destination=plan.destination ? normalize(plan.destination) : ''
  const active=trips(store)
  const candidates=destination ? active.filter(row=>normalize(row.destination)===destination ||
    normalize(row.destination.split(',')[0])===destination) : active
  const match=selection ? candidates.find(row=>row.id===selection) : candidates.length===1 ? candidates[0] : undefined
  if (!match) return candidates.length ? {choices:candidates} : {message:'Dazu finde ich keine laufende oder anstehende Reise.'}
  const saved=trip(store,match.id)
  const command=/^\s*(löschen|loeschen|entfernen|ändern|aendern|bearbeiten)\s*:\s*(.+)$/isu.exec(plan.detail ?? '')
  const inTrip=!!plan.start && saved.days.some(day=>day.date===plan.start)
  if (!command && !inTrip) return {message:'Auf welchen Tag innerhalb dieser Reise soll der Tagespunkt?'}
  const now=Date.now()
  for (const [id,entry] of pending) {
    if (entry.expires<=now) pending.delete(id)
    else if (entry.run===run&&entry.turn===turn&&entry.tripId===saved.id&&entry.revision===saved.revision) return {offer:entry.offer}
  }
  if (pending.size>=40) pending.delete(pending.keys().next().value!)
  const rename=/^\s*titel\s*:\s*(.+)$/isu.exec(plan.detail ?? '')
  if (rename) {
    const title=rename[1].replace(/[\u0000-\u001f\u007f]/gu,' ').trim().slice(0,95)
    const target=saved.days.find(entry=>entry.date===plan.start)!
    if (!title) return {message:'Wie soll der Tag heißen?'}
    const offer:TripChangeOffer={id:randomUUID(),destination:saved.draft.destination,activity:target.title,activities:[],from:target.date,to:target.date,title,action:'rename'}
    pending.set(offer.id,{offer,run,turn,tripId:saved.id,revision:saved.revision,items:[],keyword:'',expires:now+10*60_000})
    return {offer}
  }
  if (command) {
    const removing=/^(löschen|loeschen|entfernen)$/iu.test(command[1])
    const [what,how='']=command[2].split('|').map(part=>part.trim())
    const scope=inTrip ? saved.days.filter(day=>day.date===plan.start) : saved.days
    const hit=what ? findWithTypos(scope,what,scope.length===1) : undefined
    if (!hit) return {message:'Welchen Tagespunkt meinst du? Ein Stichwort wie der Ort reicht.'}
    if ('dates' in hit) return {message:'Das kommt an mehreren Tagen vor ('+hit.dates.map(day).join(', ')+'). Nenne zusätzlich den Tag.'}
    if (hit.items.some(entry=>entry.booking)) return {message:'Eine feste Buchung änderst du direkt in der Reise.'}
    if (hit.items.length>4) return {message:'Das betrifft '+hit.items.length+' Tagespunkte. Nenne genauer, welchen du meinst.'}
    const note=hit.corrected ? '„'+hit.corrected.from+'“ als „'+hit.corrected.to+'“ verstanden.' : undefined
    const base={id:randomUUID(),destination:saved.draft.destination,activity:hit.items[0].text,activities:hit.items.map(entry=>entry.text),from:hit.date,to:hit.date,...(note && {note})}
    if (removing) {
      const offer:TripChangeOffer={...base,action:'remove'}
      pending.set(offer.id,{offer,run,turn,tripId:saved.id,revision:saved.revision,items:hit.items.map(entry=>entry.id),keyword:'',expires:now+10*60_000})
      return {offer}
    }
    if (!how) return {message:'Was soll an diesem Tagespunkt anders sein?'}
    const target=saved.days.find(entry=>entry.date===hit.date)!
    const texts=await rewrite(saved.draft.destination,saved.draft.stay,target,hit.items,how)
    if (!texts?.length) return {message:'Pilot konnte den Tagespunkt gerade nicht neu formulieren. Versuche es gleich erneut.'}
    if (trip(store,saved.id).revision!==saved.revision) return {message:'Die Reise wurde inzwischen geändert. Frag bitte noch einmal.'}
    const changes=texts.map(entry=>({before:hit.items.find(item=>item.id===entry.id)!.text,after:entry.text}))
    const offer:TripChangeOffer={...base,action:'edit',changes}
    pending.set(offer.id,{offer,run,turn,tripId:saved.id,revision:saved.revision,items:texts.map(entry=>entry.id),keyword:'',texts,expires:now+10*60_000})
    return {offer}
  }
  const found=plan.detail ? findWithTypos(saved.days,plan.detail) : undefined
  if (!found) return {message:'Welchen Tagespunkt meinst du? Ein Stichwort wie der Ort reicht.'}
  if ('dates' in found) return {message:'Das kommt an mehreren Tagen vor ('+found.dates.map(day).join(', ')+'). Nenne zusätzlich den bisherigen Tag.'}
  const period=periodOf((plan.detail ?? '')+' '+view(store,run))
  if (found.date===plan.start! && (!period || found.items.every(entry=>entry.period===period))) return {message:'Das steht bereits an diesem Tag.'}
  if (found.items.some(entry=>entry.booking)) return {message:'Eine feste Buchung änderst du direkt in der Reise.'}
  const texts=found.items.map(entry=>entry.text)
  const note=found.corrected ? '„'+found.corrected.from+'“ als „'+found.corrected.to+'“ verstanden.' : undefined
  const offer:TripChangeOffer={id:randomUUID(),destination:saved.draft.destination,activity:texts[0],activities:texts,from:found.date,to:plan.start!,action:'move',...(period && {period}),...(note && {note})}
  pending.set(offer.id,{offer,run,turn,tripId:saved.id,revision:saved.revision,items:found.items.map(entry=>entry.id),period,keyword:plan.detail ?? '',expires:now+10*60_000})
  return {offer}
}
/** Die ursprüngliche Nachricht des Nutzers, nur lokal ausgewertet (für „vormittags“, „abends“ …). */
function view(store:Store,run:string) {
  const shown=store.present(store.run(run))
  const input=shown.followups.at(-1)?.input ?? shown.input
  return typeof input==='string' ? input.slice(0,500) : ''
}

/** Zu welchem Chat-Auftrag ein offener Änderungsvorschlag gehört (für die Prüfung am iPhone). */
export function tripOfferRun(key:string) { const entry=pending.get(key); return entry && entry.expires>Date.now() ? entry.run : undefined }
export function decideTripChange(store:Store,key:string,approved:boolean) {
  const action=pending.get(key)
  if (!action || action.expires<=Date.now()) throw new Problem(410,'Die Bestätigung ist abgelaufen. Lass die Änderung neu vorschlagen.')
  currentRequest(store,action.run,action.turn)
  const previous=decision(store,action.run,action.turn)
  if (previous) return {message:previous.approved?'Änderung übernommen.':'Die Reise bleibt wie geplant.'}
  const record=()=>store.db.prepare('INSERT INTO trip_chat_decisions VALUES (?,?,?)').run(action.run,action.turn,Number(approved))
  if (!approved) {
    record()
    return {message:'Die Reise bleibt wie geplant.'}
  }
  if (action.offer.title) {
    const updated=changeTrip(store,action.tripId,action.revision,{kind:'titles',titles:[{date:action.offer.to,title:action.offer.title}]},record)
    return {message:'Tagestitel geändert.',tripId:updated.id}
  }
  if (action.offer.action==='remove') {
    const updated=changeTrip(store,action.tripId,action.revision,{kind:'remove',items:action.items},record)
    return {message:'Tagespunkt entfernt.',tripId:updated.id,retitle:{dates:[action.offer.from],target:action.offer.from,keyword:'',moved:[] as string[]}}
  }
  if (action.offer.action==='edit' && action.texts) {
    const updated=changeTrip(store,action.tripId,action.revision,{kind:'texts',items:action.texts},record)
    return {message:'Tagespunkt geändert.',tripId:updated.id,retitle:{dates:[action.offer.from],target:action.offer.from,keyword:'',moved:[] as string[]}}
  }
  const updated=changeTrip(store,action.tripId,action.revision,{kind:'moves',items:action.items,date:action.offer.to,period:action.period??null},record)
  return {message:'Reiseplan angepasst.',tripId:updated.id,retitle:{dates:[...new Set([action.offer.from,action.offer.to])],target:action.offer.to,keyword:action.keyword,moved:action.items}}
}
