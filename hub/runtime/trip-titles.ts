// Neue Tagestitel und angepasste Texte nach einer Änderung im Chat. An das Modell gehen nur Ziel, Unterkunftsangabe, Datum und
// die Tagespunkte der betroffenen Tage, also dieselben Reiseangaben, aus denen der Reiseguide ohnehin erstellt wurde.
import { runStructuredCodex } from '../adapters/codex.ts'
import type { TripActivity, TripDay } from './trip-types.ts'

const string={type:'string'}
const refreshContract={type:'object',additionalProperties:false,required:['days','items'],properties:{
  days:{type:'array',items:{type:'object',additionalProperties:false,required:['date','title'],properties:{date:string,title:string}}},
  items:{type:'array',items:{type:'object',additionalProperties:false,required:['id','text'],properties:{id:string,text:string}}}}}
/** Kürzt zu lange Texte am letzten Satzende (sonst an einer Wortgrenze mit „…“), nie mitten im Wort. */
export function clean(value:string,limit:number) {
  const text=value.replace(/[\u0000-\u001f\u007f]/gu,' ').replace(/\s+/gu,' ').trim()
  if (text.length<=limit) return text
  const cut=text.slice(0,limit), sentence=cut.lastIndexOf('. ')
  return sentence>limit*0.5 ? cut.slice(0,sentence+1) : cut.slice(0,limit-1).replace(/\s+\S*$/u,'')+'…'
}
const budget={timeoutMs:60_000,quick:true}

/** Ersatz ohne Modell: leere Tage heißen „Freier Tag“, der Zieltag nennt zusätzlich das verschobene Stichwort. */
export function fallbackTitles(days:TripDay[],target:string,keyword:string) {
  const word=keyword.replace(/\b(?:vormittags?|nachmittags?|abends?|morgens|lieber|am|an|dem|den|der)\b/giu,' ').replace(/\s+/gu,' ').trim().slice(0,40)
  return days.map(day=>({date:day.date,title:!day.activities.length ? 'Freier Tag' :
    day.date===target && word && !day.title.toLocaleLowerCase('de-DE').includes(word.toLocaleLowerCase('de-DE')) ? (day.title+' · '+word).slice(0,95) : day.title}))
}

const dayView=(day:TripDay,marked:Set<string>)=>({date:day.date,bisher:day.title,
  punkte:day.activities.map(entry=>({id:entry.id,zeit:entry.period,text:entry.text.slice(0,240),...(marked.has(entry.id) && {verschoben:true})}))})

/**
 * Nach dem Verschieben: neue Titel für die betroffenen Tage und angepasste Texte der verschobenen Punkte
 * (Startort, Fahrzeiten, Bezüge auf andere Tage). Andere Punkte bleiben unverändert.
 */
export async function refreshDays(destination:string,stay:string,days:TripDay[],target:string,keyword:string,moved:string[],signal=AbortSignal.timeout(70_000)) {
  const titles=fallbackTitles(days,target,keyword)
  const filled=days.filter(day=>day.activities.length)
  if (!filled.length) return {titles,texts:[] as {id:string,text:string}[]}
  const marked=new Set(moved)
  try {
    const prompt='Reise nach '+destination+(stay ? ' (Unterkünfte: '+stay+')' : '')+'. Einige Tagespunkte wurden auf einen anderen Tag oder eine andere Tageszeit verschoben (verschoben: true).\n'+
      '1. Formuliere für jeden Tag einen neuen kurzen Tagestitel auf Deutsch (höchstens 80 Zeichen), der die Tagespunkte zusammenfasst, im Stil „Altstadt, Hafen und Abreise“. Keine Uhrzeiten, keine Emojis.\n'+
      '2. Passe nur die verschobenen Punkte an ihren neuen Tag an: Startort laut Unterkunft an diesem Datum, realistische Fahrzeiten, Reihenfolge zu den anderen Punkten des Tages. Behalte Inhalt, Stil und Länge (höchstens 220 Zeichen). Liefere in items nur die verschobenen Punkte mit ihrer id.\n'+
      JSON.stringify(filled.map(day=>dayView(day,marked)))
    const {result}=await runStructuredCodex(prompt,refreshContract,signal,raw=>{
      const value=raw as {days?:{date?:unknown,title?:unknown}[],items?:{id?:unknown,text?:unknown}[]}
      if (!Array.isArray(value.days) || !Array.isArray(value.items)) throw Error('Antwort unvollständig.')
      return {
        titles:value.days.flatMap(entry=>typeof entry.date==='string' && typeof entry.title==='string' && clean(entry.title,95) ? [{date:entry.date,title:clean(entry.title,95)}] : []),
        texts:value.items.flatMap(entry=>typeof entry.id==='string' && marked.has(entry.id) && typeof entry.text==='string' && clean(entry.text,240) ? [{id:entry.id,text:clean(entry.text,240)}] : []),
      }
    },undefined,budget)
    if (!result) return {titles,texts:[]}
    return {titles:titles.map(entry=>result.titles.find(item=>item.date===entry.date && filled.some(day=>day.date===entry.date)) ?? entry),texts:result.texts}
  } catch { return {titles,texts:[]} }
}

/** Formuliert ausgewählte Tagespunkte nach der Anweisung des Nutzers neu. Gibt null zurück, wenn das Modell nicht liefert. */
export async function rewriteActivities(destination:string,stay:string,day:TripDay,items:TripActivity[],instruction:string,signal=AbortSignal.timeout(70_000)) {
  const ids=new Set(items.map(entry=>entry.id))
  try {
    const prompt='Reise nach '+destination+(stay ? ' (Unterkünfte: '+stay+')' : '')+'. Der Nutzer möchte Tagespunkte am '+day.date+' ändern.\n'+
      'Anweisung des Nutzers: '+clean(instruction,400)+'\n'+
      'Schreibe nur die Punkte mit zu_aendern: true nach dieser Anweisung neu, auf Deutsch, sachlich, mit realistischen Fahrzeiten und Orten, höchstens 220 Zeichen je Punkt. '+
      'Erfinde keine Preise, Buchungen oder Öffnungszeiten. Liefere days als leere Liste und in items die geänderten Punkte mit ihrer id.\n'+
      JSON.stringify({date:day.date,titel:day.title,punkte:day.activities.map(entry=>({id:entry.id,zeit:entry.period,text:entry.text.slice(0,240),...(ids.has(entry.id) && {zu_aendern:true})}))})
    const {result}=await runStructuredCodex(prompt,refreshContract,signal,raw=>{
      const list=(raw as {items?:{id?:unknown,text?:unknown}[]}).items
      if (!Array.isArray(list)) throw Error('Antwort unvollständig.')
      const texts=list.flatMap(entry=>typeof entry.id==='string' && ids.has(entry.id) && typeof entry.text==='string' && clean(entry.text,240) ? [{id:entry.id,text:clean(entry.text,240)}] : [])
      if (!texts.length) throw Error('Keine Änderung geliefert.')
      return texts
    },undefined,budget)
    return result
  } catch { return null }
}
