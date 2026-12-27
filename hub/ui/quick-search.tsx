import {useEffect,useId,useRef,useState} from 'react'
import {FormWindow} from './dialog.tsx'
import {Icon,type IconName} from './icon.tsx'
import {groups,quickHits,type QuickEntry} from './quick-hits.ts'

export type {QuickEntry}

/** ⌘K: springt zu allen Bereichen, Reitern, Aufgaben und Projekten. Sucht nur in bereits geladenen Daten. */
export function QuickSearch({entries,onClose,onAsk}:{entries:QuickEntry[],onClose:()=>void,onAsk?:(text:string)=>void}){
  const [query,setQuery]=useState('')
  const [active,setActive]=useState(0)
  const list=useRef<HTMLDivElement>(null)
  const id=useId()
  const text=query.trim()
  const hits=quickHits(entries,query)
  const count=hits.length+(text&&onAsk?1:0)
  useEffect(()=>{setActive(0);if(list.current)list.current.scrollTop=0},[query])
  const go=(index:number)=>{
    if(index>=count)return
    onClose()
    if(index<hits.length)hits[index].open();else onAsk?.(text)
  }
  const move=(index:number)=>{
    setActive(index)
    if(index===0)list.current?.scrollTo({top:0});else document.getElementById(id+index)?.scrollIntoView({block:'nearest'})
  }
  const row=(index:number,icon:IconName,title:string,detail?:string)=><button key={index} id={id+index} type="button" role="option" tabIndex={-1} aria-selected={index===active}
    onMouseMove={()=>{if(index!==active)setActive(index)}} onClick={()=>go(index)}><Icon name={icon}/><span>{title}</span>{detail?<small>{detail}</small>:null}</button>
  return <FormWindow title="Suchen" onClose={onClose} guard={false}>
    <div className="quick-search" onKeyDown={event=>{
      if((event.key==='ArrowDown'||event.key==='ArrowUp')&&count){event.preventDefault();move((active+(event.key==='ArrowDown'?1:count-1))%count)}
      if(event.key==='Enter'){event.preventDefault();go(active)}
    }}>
      <input type="search" data-autofocus role="combobox" aria-expanded="true" aria-controls={id+'list'} aria-activedescendant={count?id+active:undefined}
        aria-label="Bereich, Aufgabe oder Projekt suchen" placeholder="Bereich, Aufgabe oder Projekt" value={query} onChange={event=>setQuery(event.target.value)}/>
      <div className="quick-list" id={id+'list'} ref={list} role="listbox" aria-label="Treffer">
        {groups.map(group=>hits.some(entry=>entry.group===group)?<section key={group} role="group" aria-label={group}><h3>{group}</h3>
          {hits.map((entry,index)=>entry.group===group?row(index,entry.icon,entry.title,entry.detail):null)}</section>:null)}
        {text&&onAsk?<section role="group" aria-label="Pilot"><h3>Pilot</h3>{row(hits.length,'chat','„'+text+'“ fragen','Chat')}</section>:null}
        {!count?<p className="empty">Nichts gefunden.</p>:null}
      </div>
    </div>
  </FormWindow>
}
