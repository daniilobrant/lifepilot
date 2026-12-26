import {useEffect,useState} from 'react'
import {FormWindow} from './dialog.tsx'

export type QuickEntry={title:string,detail:string,open:()=>void}
/** ⌘K: springt zu Bereichen, Aufgaben und Projekten. Sucht nur in bereits geladenen Daten. */
export function QuickSearch({entries,onClose,onAsk}:{entries:QuickEntry[],onClose:()=>void,onAsk?:(text:string)=>void}){
  const [query,setQuery]=useState('')
  const [active,setActive]=useState(0)
  const text=query.toLocaleLowerCase('de').trim()
  const hits=entries.filter(entry=>!text||entry.title.toLocaleLowerCase('de').includes(text)).slice(0,8)
  const ask=text&&onAsk?{title:'Pilot fragen: „'+query.trim()+'“',detail:'Chat',open:()=>onAsk(query.trim())}:undefined
  const rows=ask?[...hits,ask]:hits
  useEffect(()=>setActive(0),[query])
  const go=(entry?:QuickEntry)=>{if(!entry)return;onClose();entry.open()}
  return <FormWindow title="Suchen" onClose={onClose} guard={false}>
    <div className="quick-search" onKeyDown={event=>{
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setActive(value=>rows.length?(value+(event.key==='ArrowDown'?1:rows.length-1))%rows.length:0)}
      if(event.key==='Enter'){event.preventDefault();go(rows[active])}
    }}>
      <input type="search" autoFocus aria-label="Bereich, Aufgabe oder Projekt suchen" placeholder="Bereich, Aufgabe oder Projekt" value={query} onChange={event=>setQuery(event.target.value)}/>
      <ul>{rows.map((entry,index)=><li key={entry.detail+entry.title+index}><button type="button" className="quiet" data-active={index===active||undefined}
        onMouseEnter={()=>setActive(index)} onClick={()=>go(entry)}><span>{entry.title}</span><small>{entry.detail}</small></button></li>)}</ul>
      {!rows.length?<p className="empty">Nichts gefunden.</p>:null}
    </div>
  </FormWindow>
}
