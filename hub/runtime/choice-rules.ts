/* Reine Regeln für Antwortvorschläge (Bubbles): Art der Rückfrage erkennen und nur Vorschläge behalten, die dazu passen. Keine Node-Importe. */
export type QuestionKind='yesno'|'endtime'|'time'|'duration'|'date'|'other'

const lower=(text:string)=>text.toLocaleLowerCase('de-DE')
const clock=(text:string)=>/(?:^|\D)(\d{1,2})(?::|\.)?(\d{2})?\s*(?:uhr)?(?:\D|$)/iu.exec(text)

export function questionKind(question:string):QuestionKind {
  const text=lower(question).trim()
  if(/^(?:soll|sollen|möchtest|willst|darf|kann|ist|sind|passt|hast|stimmt|einverstanden|war|wird|gehört)\b[^?]*\?$/u.test(text)&&!/\b(?:oder)\b/u.test(text)&&!/\b(?:welche[rsnm]?|wann|wie|was|wo|wer|wohin|wieso|warum)\b/u.test(text))return 'yesno'
  if(/\bwann\b.{0,40}\b(?:endet|ende|bis|schluss|fertig)\b|\bbis (?:wann|wie viel uhr|um wie viel uhr)\b|\bendzeit\b|\bendet (?:er|sie|es|der|die|das)\b/u.test(text))return 'endtime'
  if(/\bwie lange\b|\bwie viele minuten\b|\bwie viel zeit\b|\bdauer\b/u.test(text)&&!/\b(?:ferien|urlaub|reise|semester|serie)\b/u.test(text))return 'duration'
  if(/\b(?:um wie viel uhr|wie viel uhr|welche uhrzeit|zu welcher uhrzeit|wann (?:beginnt|startet|fängt)|startzeit|uhrzeit)\b/u.test(text))return 'time'
  if(/\b(?:welches datum|welchen tag|an welchem tag|für welchen tag|welcher tag|welcher wochentag|wann soll|wann findet|an welchem datum)\b/u.test(text))return 'date'
  return 'other'
}

const dayWord=/(?:^|\b)(?:heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende|nächste[rnms]?|\d{1,2}\.\s*(?:\d{1,2}\.|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember))/iu
const timeWord=/\d{1,2}(?:[:.]\d{2})?\s*uhr|\b\d{1,2}[:.]\d{2}\b|\bmittag|mitternacht|\bmorgens\b|\bnachmittags\b|\babends\b/iu
const durationWord=/\d+(?:[,.]\d+)?\s*(?:min|minuten|stunden?|std|h)\b|\b(?:eine|anderthalb|zwei|drei)\s+stunden?\b|\bhalbe stunde\b/iu

/** Behält nur Vorschläge, die zur Art der Rückfrage passen; bleiben weniger als zwei, entfällt die Auswahl (die Oberfläche hat eigene Vorschläge). */
export function fitChoices(questions:readonly string[],choices:readonly string[]):string[]|undefined {
  if(questions.length!==1)return undefined
  const question=questions[0], kind=questionKind(question)
  if(kind==='yesno')return ['Ja','Nein']
  let kept=[...choices]
  if(kind==='date')kept=kept.filter(entry=>dayWord.test(entry))
  else if(kind==='time')kept=kept.filter(entry=>timeWord.test(entry)&&!/\bbis\b/iu.test(entry))
  else if(kind==='duration')kept=kept.filter(entry=>durationWord.test(entry)&&!/\buhr\b/iu.test(entry))
  else if(kind==='endtime'){
    const start=clock(question)
    kept=kept.filter(entry=>{
      if(!timeWord.test(entry)&&!durationWord.test(entry))return false
      const end=clock(entry)
      if(!start||!end||/\b(?:minuten|stunden?)\b/iu.test(entry))return true
      return Number(end[1])*60+Number(end[2]??0)>Number(start[1])*60+Number(start[2]??0)
    })
  }
  return kept.length>=2||(kept.length===1&&kind==='other')?kept:undefined
}

const pad=(value:number)=>String(value).padStart(2,'0')
/** Fallback-Vorschläge für „Wann endet er?“ aus der in der Frage genannten Startzeit („Er beginnt um 15 Uhr …“). */
export function endTimeChoices(question:string):string[]|undefined {
  const start=/\b(?:ab|um|von|beginnt um|startet um)\s+(\d{1,2})(?::(\d{2}))?\s*uhr/iu.exec(question)
  if(!start)return undefined
  const minutes=Number(start[1])*60+Number(start[2]??0)
  const label=(total:number)=>{const hour=Math.floor(total/60)%24,rest=total%60;return 'Bis '+(rest?pad(hour)+':'+pad(rest):String(hour))+' Uhr'}
  const ends=[60,90,120].map(step=>minutes+step).filter(total=>total<24*60)
  return ends.length>=2?ends.map(label):undefined
}
