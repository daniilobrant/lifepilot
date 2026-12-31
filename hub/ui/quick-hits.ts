import type {IconName} from './icon.tsx'

export type QuickGroup='Bereiche'|'Direkt zu'|'Aufgaben'|'Projekte'|'Einträge'
export type QuickEntry={title:string,detail?:string,group:QuickGroup,icon:IconName,words?:string,open:()=>void}
export const groups:QuickGroup[]=['Bereiche','Direkt zu','Aufgaben','Projekte','Einträge']
const plain=(text:string)=>text.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu,'').trim()

/** Einträge aus Reisen, Bestellungen, Vorrat und Co. erscheinen erst mit Suchtext, höchstens so viele, wie man überblickt. */
const MOST=12
/** Treffer in fester Reihenfolge der Gruppen, darin zuerst Titel, die mit dem Suchtext beginnen. Ohne Suchtext alle Ziele. */
export function quickHits(entries:QuickEntry[],query:string){
  const words=plain(query).split(/\s+/u).filter(Boolean)
  const rank=(entry:QuickEntry)=>{const title=plain(entry.title);return !words.length||title.startsWith(words[0])?0:title.includes(words[0])?1:2}
  return groups.flatMap(group=>group==='Einträge'&&!words.length?[]:entries.filter(entry=>entry.group===group&&words.every(word=>plain([entry.title,entry.detail,entry.words].join(' ')).includes(word)))
    .sort((a,b)=>rank(a)-rank(b)).slice(0,group==='Einträge'?MOST:undefined))
}
