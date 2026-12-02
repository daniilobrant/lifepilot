import type {TicketEvent} from './event-mail.ts'
import {hfuMail,noticeDates} from '../../agents/lifepilot/tools/university-mail.ts'

/*
 * Terminlisten wie „Anna - 11:00 / Max - 11:30 … seid 20 Min vorher da“: Aus der Liste zählt nur die eigene Zeile.
 * Läuft vollständig lokal; die Namen der anderen werden weder gespeichert noch an ein Modell übertragen.
 */
const slotLine=/^(\p{Lu}[\p{L}'’.]*(?:[ -]\p{L}[\p{L}'’.]*){0,2})\s*(?:[-–—:]\s*|\s+um\s+)([01]?\d|2[0-3])[:.]([0-5]\d)\s*(?:uhr)?\.?$/iu
const headerLine=/^(?:von|from|absender|gesendet|sent|datum|date|an|to|cc|betreff|subject|reply-to)\s*:/iu
const leadTime=/(?<!\d)(\d{1,3})\s*min(?:uten|\.)?\s*(?:vor(?:her|ab)?(?![\p{L}])|früher)/iu

type Mail={subject:string,text:string,from:string,at?:string|null,mailingList?:boolean,previewOnly?:boolean,originalRecipients?:string}

/** „[100-100: Data Science und KI (4 SWS) ]“ → „Data Science und KI“ */
export function courseFromSubject(subject:string){
  return /\[\s*\d{2,}(?:-\d+)*\s*:\s*([^[\]()]{3,80})/u.exec(subject)?.[1].trim()
}

/** Eigener Vorname aus der Empfängerzeile der (weitergeleiteten) Mail, nur bei genau einem Empfänger. */
function ownFirstName(lines:string[]){
  const names=new Set<string>()
  for(const line of lines){
    const header=/^(?:an|to)\s*:\s*([^;<@]+?)\s*(?:<[^>]*>)?$/iu.exec(line)?.[1]
    const footer=/\ban (\p{Lu}[\p{L}-]+) \p{Lu}[\p{L}-]+ \([\w.%+-]+@/u.exec(line)?.[1]
    if(footer)names.add(footer.toLowerCase())
    if(!header)continue
    const parts=header.replace(/["']/gu,'').split(',').map(part=>part.trim())
    if(parts.length>2)continue
    const first=(parts[1]??parts[0]).split(' ')[0]
    if(first.length>1)names.add(first.toLowerCase())
  }
  return names.size===1?[...names][0]:undefined
}

const clock=(minutes:number)=>String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')

export function readSlotMail(mail:Mail):TicketEvent|undefined{
  if(mail.mailingList||mail.previewOnly)return
  const lines=mail.text.split(/\r?\n/u).map(line=>line.replace(/\s+/gu,' ').trim()).filter(line=>!line.startsWith('>')).slice(0,150)
  const slots=lines.flatMap(line=>{
    const match=headerLine.test(line)?null:slotLine.exec(line)
    return match?[{name:match[1].toLowerCase(),minutes:Number(match[2])*60+Number(match[3])}]:[]
  })
  if(slots.length<3)return
  const own=ownFirstName(lines)
  const mine=own?slots.filter(slot=>slot.name===own||slot.name.startsWith(own+' ')):[]
  if(mine.length!==1)return
  const body=lines.filter(line=>line&&!headerLine.test(line))
  const dates=noticeDates([mail.subject,...body].join('\n'),mail.at)
  if(dates.length!==1)return
  const at=mine[0].minutes
  const later=slots.map(slot=>slot.minutes).filter(value=>value>at).sort((a,b)=>a-b)[0]
  const earlier=slots.map(slot=>slot.minutes).filter(value=>value<at).sort((a,b)=>b-a)[0]
  const step=later!==undefined?later-at:earlier!==undefined?at-earlier:30
  const end=Math.min(at+(step<=120?step:30),23*60+59)
  const lead=Number(leadTime.exec(body.join(' '))?.[1]??0)
  const start=lead<=120&&at-lead>=0?at-lead:at
  const university=hfuMail(mail)
  const subject=university?.subject??mail.subject
  const course=courseFromSubject(subject)??courseFromSubject(mail.subject)
  const kind=/feedback/iu.test(subject)?'Feedback':/präsentation|vortrag/iu.test(subject)?'Präsentation':/prüfung|klausur/iu.test(subject)?'Prüfung':'Dein Termin'
  const title=(course?kind+' · '+course:kind+' · '+subject.replace(/^(?:(?:wg|fw|fwd|aw|re)\s*:\s*)+/iu,'').replace(/\[[^\]]*\]/gu,'').trim()).slice(0,100)
  const note='Dein Platz in der Liste: '+clock(at)+' Uhr'+(start<at?' · '+(at-start)+' Minuten vorher da sein':'')
  return {title,date:dates[0],time:clock(start),doors:'',end:clock(end),venue:'',reference:'',cents:0,merchants:[],note,...(course&&{course})}
}
