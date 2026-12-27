import type {IconName} from './icon.tsx'

export type QuickGroup='Bereiche'|'Direkt zu'|'Aufgaben'|'Projekte'
export type QuickEntry={title:string,detail?:string,group:QuickGroup,icon:IconName,words?:string,open:()=>void}
export const groups:QuickGroup[]=['Bereiche','Direkt zu','Aufgaben','Projekte']
const plain=(text:string)=>text.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu,'').trim()

/** Treffer in fester Reihenfolge der Gruppen, darin zuerst Titel, die mit dem Suchtext beginnen. Ohne Suchtext alles. */
export function quickHits(entries:QuickEntry[],query:string){
  const words=plain(query).split(/\s+/u).filter(Boolean)
  const rank=(entry:QuickEntry)=>{const title=plain(entry.title);return !words.length||title.startsWith(words[0])?0:title.includes(words[0])?1:2}
  return groups.flatMap(group=>entries.filter(entry=>entry.group===group&&words.every(word=>plain([entry.title,entry.detail,entry.words].join(' ')).includes(word)))
    .sort((a,b)=>rank(a)-rank(b)))
}
