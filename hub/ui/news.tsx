import {savedStories,toggleStory,type SavedStory} from './news-saved.ts'
import {SettingsButton,SettingsDrawer} from './settings-button.tsx'
import {Icon,type IconName} from './icon.tsx'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { newsCategories, newsOptions, newsTitles, type NewsBriefing, type NewsCategory, type NewsItem, type NewsPreferences, type NewsState } from '../runtime/news-types.ts'

type Api=<T>(path:string,payload?:object,timeout?:number)=>Promise<T>

/*
 * Der Auftrag läuft auf dem Server weiter, auch wenn du den Bereich wechselst oder die Seite neu lädst.
 * Hier liegt nur der Anzeigezustand außerhalb der Seite; während der Auftrag läuft, wird alle 3 Sekunden nachgefragt.
 */
type View={state:NewsState|null,error:string,starting:boolean}
let view:View={state:null,error:'',starting:false}
const listeners=new Set<()=>void>()
const publish=(next:Partial<View>)=>{view={...view,...next};listeners.forEach(listener=>listener())}
const subscribe=(listener:()=>void)=>{listeners.add(listener);return ()=>{listeners.delete(listener)}}
export const useNews=()=>useSyncExternalStore(subscribe,()=>view)
let timer:ReturnType<typeof setTimeout>|undefined

export async function loadNews(api:Api) {
  clearTimeout(timer)
  try {
    const state=await api<NewsState>('/news',undefined,10_000)
    publish({state,error:state.error??''})
    if(state.running) timer=setTimeout(()=>{void loadNews(api)},3000)
  } catch(reason) {
    publish({error:reason instanceof Error?reason.message:'News konnten nicht geladen werden.'})
    timer=setTimeout(()=>{void loadNews(api)},8000)
  }
}
export async function startNews(api:Api) {
  if(view.starting||view.state?.running) return
  publish({starting:true,error:''})
  try {
    const state=await api<NewsState>('/news/refresh',{confirm:true},15_000)
    publish({state,starting:false})
    timer=setTimeout(()=>{void loadNews(api)},3000)
  } catch(reason) {
    publish({starting:false,error:reason instanceof Error?reason.message:'Das News-Briefing konnte nicht gestartet werden.'})
  }
}

export async function savePreferences(api:Api,preferences:NewsPreferences) {
  const state=await api<NewsState>('/news/preferences',{preferences,confirm:true},10_000)
  publish({state:{...(view.state??state),preferences:state.preferences}})
}

const stamp=(iso:string)=>new Intl.DateTimeFormat('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}).format(new Date(iso))
const day=(value:string)=>value.split('-').reverse().join('.')
const hint:Record<NewsCategory,string> = {wirtschaft:'Konjunktur, Unternehmen, Märkte',technik:'IT, KI, Geräte',politik:'Deutschland, EU, Welt',aktien:'Börse & Depot-Umfeld',regional:'',sport:'Fußball & mehr'}

/** Ein Zeichen je Rubrik gibt der Seite Halt, ohne Bilder von fremden Servern zu laden. */
const categoryIcons:Record<NewsCategory,IconName>={wirtschaft:'briefcase',technik:'chip',politik:'landmark',aktien:'trend',regional:'pin',sport:'trophy'}

type Keep={list:SavedStory[],toggle:(item:SavedStory)=>void}
function KeepButton({item,keep}:{item:SavedStory,keep:Keep}) {
  const on=keep.list.some(entry=>entry.url===item.url)
  return <button type="button" className="news-keep" aria-pressed={on} aria-label={(on?'Nicht mehr merken: ':'Merken: ')+item.headline} onClick={()=>keep.toggle(item)}>{on?'Gemerkt':'Merken'}</button>
}

function Story({item,open,toggle,keep}:{item:NewsItem,open:boolean,toggle:() => void,keep:Keep}) {
  return <li className="news-story" data-open={open||undefined}>
    <button type="button" className="news-headline" aria-expanded={open} onClick={toggle}>
      <span><strong>{item.headline}</strong>{open?null:<small>{item.summary}</small>}</span><span className="news-chevron" aria-hidden="true"/>
    </button>
    {open?<div className="news-detail">
      <p>{item.details}</p>
      <div className="news-meta"><span>{item.source}{item.published?' · '+day(item.published):''}</span>
        <KeepButton item={item} keep={keep}/><a href={item.url} target="_blank" rel="noreferrer noopener">Zur Quelle ↗</a></div>
    </div>:null}
  </li>
}

function Category({id,items,subtitle,missing,loaded,keep}:{keep:Keep,id:NewsCategory,items:NewsItem[],subtitle:string,missing:boolean,loaded:boolean}) {
  const [open,setOpen]=useState(-1)
  return <section className="card news-card" aria-labelledby={'news-'+id} data-category={id}>
    <header><span className="news-icon"><Icon name={categoryIcons[id]}/></span><div><h2 id={'news-'+id}>{newsTitles[id]}</h2>{subtitle?<small>{subtitle}</small>:null}</div></header>
    {items.length?<ul>{items.map((item,index)=><Story key={item.url} keep={keep} item={item} open={open===index} toggle={()=>setOpen(open===index?-1:index)}/>)}</ul>
      :<p className="news-empty">{!loaded?'Noch keine Infos geladen.':missing?'Hier konnte gerade nichts geladen werden. Starte die Aktualisierung erneut.'
        :id==='regional'?'Trage deinen Wohnort im Profil ein, dann erscheinen hier Meldungen aus deiner Region.':'Keine Meldungen.'}</p>}
    {missing&&items.length?<p className="news-empty">Aktualisierung fehlgeschlagen, hier steht der letzte Stand.</p>:null}
  </section>
}

const customHint:Record<NewsCategory,string>={wirtschaft:'z. B. Autoindustrie, Mittelstand',technik:'z. B. Apple, Open-Source',politik:'z. B. Bundestag, Wahlen',
  aktien:'z. B. SAP, NVIDIA, MSCI World',regional:'z. B. Stadtteil, Verein, Thema',sport:'z. B. VfB Stuttgart, Sinner'}

/** Kleiner Fragebogen je Bereich: Überblick oder Schwerpunkte per Kästchen, dazu ein Freitextfeld für Namen und Begriffe. */
function NewsSettings({api,preferences,close}:{api:Api,preferences:NewsPreferences,close:()=>void}) {
  const [draft,setDraft]=useState<NewsPreferences>(preferences)
  const [error,setError]=useState('')
  const [saving,setSaving]=useState(false)
  const change=(id:NewsCategory,patch:Partial<NewsPreferences[NewsCategory]>)=>setDraft(current=>({...current,[id]:{...current[id],...patch}}))
  const save=async()=>{
    setSaving(true);setError('')
    try { await savePreferences(api,draft);close() } catch(reason) { setError(reason instanceof Error?reason.message:'Speichern fehlgeschlagen.') } finally { setSaving(false) }
  }
  return <form className="news-settings" aria-label="News-Einstellungen" onSubmit={event=>{event.preventDefault();void save()}}>
    <p className="muted">Tippe an, was dich interessiert. Ohne Auswahl bekommst du den allgemeinen Überblick.</p>
    {newsCategories.map(id=><fieldset key={id}>
      <legend>{newsTitles[id]}</legend>
      <div className="news-topics">
        <button type="button" aria-pressed={draft[id].general} onClick={()=>change(id,{general:!draft[id].general})}>Allgemeiner Überblick</button>
        {newsOptions[id].map(option=>{const on=draft[id].topics.includes(option)
          return <button type="button" key={option} aria-pressed={on} onClick={()=>change(id,{topics:on?draft[id].topics.filter(topic=>topic!==option):[...draft[id].topics,option]})}>{option}</button>})}
      </div>
      <input type="text" maxLength={120} aria-label={newsTitles[id]+': eigener Schwerpunkt'} placeholder={customHint[id]} value={draft[id].custom} onChange={event=>change(id,{custom:event.target.value})}/>
    </fieldset>)}
    {error?<p role="alert">{error}</p>:null}
    <div className="actions"><button type="button" onClick={close}>Abbrechen</button><button type="submit" className="primary" disabled={saving}>Speichern</button></div>
  </form>
}

export function NewsPage({api}:{api:Api}) {
  const {state,error,starting}=useNews()
  useEffect(()=>{void loadNews(api);return ()=>clearTimeout(timer)},[api])
  const [settings,setSettings]=useState(false)
  const [saved,setSaved]=useState(savedStories)
  const keep:Keep={list:saved,toggle:item=>setSaved(list=>toggleStory(list,item))}
  const running=starting||state?.running===true
  const briefing:NewsBriefing|null=state?.briefing??null
  const all=(id:NewsCategory)=>briefing?.categories?.[id]??[]
  const lead=briefing?newsCategories.flatMap(id=>all(id).slice(0,1).map(item=>({id,item})))[0]:undefined
  const itemsOf=(id:NewsCategory)=>all(id).filter(item=>item!==lead?.item)
  const filled=newsCategories.filter(id=>itemsOf(id).length)
  const failed=newsCategories.filter(id=>briefing?.missing?.includes(id)&&!all(id).length)
  const quiet=newsCategories.filter(id=>briefing&&!all(id).length&&!failed.includes(id))
  return <div className="news">
    <header className="news-toolbar">
      <div>
        {briefing?<p className="news-stand">Stand {stamp(briefing.created)}{briefing.location?' · Region '+briefing.location:''}</p>
          :<p className="news-stand">{state?'Noch kein Briefing erstellt.':'Lade …'}</p>}
        {briefing?.overview?<p className="news-overview">{briefing.overview}</p>:null}
      </div>
      <div className="news-actions">
        <button className="inline-action" type="button" disabled={running} onClick={()=>{void startNews(api)}}>{running?'Briefing wird erstellt …':'News aktualisieren'}</button>
        <SettingsButton open={settings} onClick={()=>setSettings(open=>!open)}/>
      </div>
    </header>
    {settings&&state?<SettingsDrawer title="Einstellungen · News" onClose={()=>setSettings(false)}><NewsSettings api={api} preferences={state.preferences} close={()=>setSettings(false)}/></SettingsDrawer>:null}
    {running?<div className="loading news-status" role="status"><span>Pilot sucht aktuelle Meldungen. Du kannst solange in andere Bereiche wechseln, das Briefing läuft weiter.</span><progress aria-label="Suche läuft"/></div>:null}
    {error&&!running?<p className="news-status news-error" role="alert">{error}</p>:null}
    {lead?<article className="card news-lead"><small><span className="news-icon"><Icon name={categoryIcons[lead.id]}/></span>{newsTitles[lead.id]} · Wichtigste Meldung</small><h2>{lead.item.headline}</h2><p>{lead.item.details}</p>
      <div className="news-meta"><span>{lead.item.source}{lead.item.published?' · '+day(lead.item.published):''}</span><KeepButton item={lead.item} keep={keep}/><a href={lead.item.url} target="_blank" rel="noreferrer noopener">Zur Quelle ↗</a></div></article>:null}
    {!briefing&&state&&!running?<section className="card empty-state"><h2>Noch kein Briefing</h2><p>Pilot sucht Meldungen zu deinen Themen und fasst sie zusammen.</p><button type="button" className="primary" onClick={()=>{void startNews(api)}}>News laden</button></section>:null}
    {briefing?<div className="news-grid">
      {filled.map(id=><Category key={id} keep={keep} id={id} items={itemsOf(id)} loaded missing={briefing.missing?.includes(id)===true}
        subtitle={id==='regional'?(briefing.location?briefing.location+' · Landkreis · Bundesland':''):hint[id]}/>)}
    </div>:null}
    {saved.length?<section className="card news-card news-saved" aria-labelledby="news-saved"><header><span className="news-icon"><Icon name="inbox"/></span><div><h2 id="news-saved">Gemerkt</h2><small>Bleibt auch nach dem nächsten Briefing</small></div></header>
      <ul>{saved.map(item=><li key={item.url} className="news-story"><strong>{item.headline}</strong><p>{item.summary}</p>
        <div className="news-meta"><span>{item.source}{item.published?' · '+day(item.published):''}</span><KeepButton item={item} keep={keep}/><a href={item.url} target="_blank" rel="noreferrer noopener">Zur Quelle ↗</a></div></li>)}</ul></section>:null}
    {briefing&&quiet.length?<p className="news-quiet"><b>Heute ohne Meldung:</b> {quiet.map(id=>newsTitles[id]).join(', ')}{failed.length?'. Nicht geladen: '+failed.map(id=>newsTitles[id]).join(', ')+'. Starte die Aktualisierung erneut.':''}</p>
      :failed.length?<p className="news-quiet">Nicht geladen: {failed.map(id=>newsTitles[id]).join(', ')}. Starte die Aktualisierung erneut.</p>:null}
    <p className="news-footnote">Von Pilot zusammengefasst, Fehler sind möglich. Maßgeblich ist die Quelle. Übermittelt werden nur dein Wohnort, deine Themenwünsche und die Namen deiner Depotwerte.</p>
  </div>
}
