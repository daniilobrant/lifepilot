import { Icon,reminderIcons } from './icon.tsx'
import { FormWindow } from './dialog.tsx'
import { type ProjectWork } from '../runtime/project-types.ts'
import { briefingClock,calendarWeek } from './home-briefing.ts'
import { calendarLanes } from './calendar-lanes.ts'
import { DateInput,TimeInput } from './presentation.tsx'
import { useEffect,useState,type FormEvent,type ReactNode,type CSSProperties } from 'react'
import { displayTime } from './workspace.tsx'
import type { CalendarProposal,CalendarTarget } from '../connectors/mac-calendar.ts'
import type { GoogleEvent } from '../connectors/google.ts'
import type { Week } from '../runtime/workspace.ts'
import type { InboxProposal } from '../runtime/inbox.ts'
import type { FreePlan } from '../runtime/availability.ts'
import { categoryLabels,suggestCategory } from '../runtime/categories.ts'
import { dateInBerlin,mondayOf,shiftDay } from '../runtime/values.ts'
import { api } from './server-api.ts'
import { Loading,clockFormat,formatDate } from './common.tsx'
import { type CalendarEntry,type CalendarReminder } from './app-types.ts'

export function CalendarExport({ slot, preferred, onSaved }: { slot: string, preferred: boolean, onSaved: () => void }) {
  const [choices, setChoices] = useState<CalendarTarget[]>()
  const [target, setTarget] = useState('')
  const [proposal, setProposal] = useState<CalendarProposal>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState('')
  async function act(operation: () => Promise<void>) {
    if (busy) return
    setBusy(true); setError('')
    try { await operation() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Kalenderaktion fehlgeschlagen.') }
    finally { setBusy(false) }
  }
  function preview(calendar?: string) {
    return act(async () => setProposal(await api('/mac-calendar/preview', { slot, calendar })))
  }
  return <details>
    <summary>In Mac-Kalender eintragen</summary>
    {saved ? <p role="status">{saved}</p> : proposal ? <>
      <p>{proposal.title} · {displayTime(proposal.start)} bis {displayTime(proposal.end)}</p>
      <p>Ziel: {proposal.target.name} ({proposal.target.account})</p>
      <button type="button" disabled={busy} onClick={() => void act(async () => {
        try {
          await api('/mac-calendar/approve', { approval: proposal.approval, confirm: true }, 65000)
          setSaved('An den Mac-Kalender übergeben. Google synchronisiert über den ausgewählten Account.')
          onSaved()
        } finally { setProposal(undefined) }
      })}>Termin im Zielkalender speichern</button>
      <button type="button" disabled={busy} onClick={() => setProposal(undefined)}>Zurück</button>
    </> : <>
      {preferred ? <button type="button" disabled={busy} onClick={() => void preview()}>Vorschau für gemerkten Kalender</button> : null}
      {choices ? <>
        {choices.length ? <>
          <label>Zielkalender<select value={target} onChange={event => setTarget(event.target.value)}>
            <option value="">Google-Kalender auswählen</option>
            {choices.map(item => <option key={item.id} value={item.id}>{item.name} ({item.account})</option>)}
          </select></label>
          <button type="button" disabled={busy || !target} onClick={() => void preview(target)}>Terminvorschau</button>
        </> : <p>Kein beschreibbarer Internetkalender gefunden.</p>}
      </> : null}
      <button type="button" disabled={busy} onClick={() => void act(async () => {
        setTarget('')
        setChoices(await api('/mac-calendar/list', { confirm: true }, 65000))
      })}>Mac-Kalender laden</button>
    </>}
    {error ? <p role="alert">{error}</p> : null}
  </details>
}
export function FreeWindowFinder({ date, onDraft, allowMac, work }: { date: string, onDraft?: (input: string) => void, allowMac: boolean, work?:ProjectWork }) {
  const [result, setResult] = useState<FreePlan>()
  const [usedMac, setUsedMac] = useState(false)
  const [macReady, setMacReady] = useState(false)
  const [title, setTitle] = useState(work?.title??'')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const query = new URLSearchParams()
    for (const key of ['date', 'start', 'end', 'days', 'minutes']) query.set(key, String(fields.get(key) ?? ''))
    setBusy(true); setError(''); setResult(undefined)
    try {
      const mac = allowMac && fields.has('mac')
      if (mac && !macReady) {
        await api('/mac-calendar/list', { confirm: true }, 65000)
        setMacReady(true)
      }
      setResult(mac ? await api<FreePlan>('/mac-calendar/free-windows', {
        date: query.get('date'), start: query.get('start'), end: query.get('end'),
        minutes: Number(query.get('minutes')), days: Number(query.get('days')), confirm: true,
      }, 65000) : await api<FreePlan>('/free-windows?' + query))
      setUsedMac(mac)
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Zeitfenster konnten nicht berechnet werden.') }
    finally { setBusy(false) }
  }
  return <details className="card settings disclosure calendar-tools" open={work?true:undefined}><summary>Freie Zeit finden</summary>
    {work?<p>{work.title}{work.date?' · Zieldatum '+formatDate(work.date):''}</p>:null}
    <form onSubmit={search}>
      <div className="calendar-filter-fields">
        <label>Ab Datum<DateInput name="date"  defaultValue={date} required /></label>
        <label>Tage<input name="days" type="number" defaultValue={work?.date&&work.date>=date?Math.min(7,Math.floor((Date.parse(work.date)-Date.parse(date))/86_400_000)+1):7} min={1} max={7} required /></label>
        <label>Dauer in Minuten<input name="minutes" type="number" defaultValue={60} min={15} max={480} required /></label>
        <label>Frühestens<TimeInput name="start" defaultValue="09:00" required /></label>
        <label>Spätestens bis<TimeInput name="end" defaultValue="20:00" required /></label>
      </div>
      {allowMac ? <label className="data-check"><input type="checkbox" name="mac" />Mac-Kalender berücksichtigen</label> : null}
      {onDraft ? <label className="calendar-purpose">Vorhaben für den Chat (optional)<input value={title} maxLength={120} onChange={event => setTitle(event.target.value)} /></label> : null}
      <button className="primary" disabled={busy}>{busy ? 'Suche läuft …' : 'Zeitfenster suchen'}</button>
    </form>
    {error ? <p role="alert">{error}</p> : null}
    {result ? <div aria-live="polite">
      <p>{result.windows.length ? (usedMac ? 'Berücksichtigt Mac-Kalender und lokale Zeitblöcke' : 'Berücksichtigt lokale Zeitblöcke') : 'In diesem Zeitraum passt kein Zeitfenster.'}</p>
      {result.datesWithUntimedAppointments.length ? <p>Termine ohne Uhrzeit bitte prüfen · {result.datesWithUntimedAppointments.map(formatDate).join(', ')}</p> : null}
      <ul>{result.windows.map(window => <li key={window.at}>
        <time dateTime={window.at}>{displayTime(window.at)} – {clockFormat.format(new Date(window.endsAt))}</time>
        {onDraft && title.trim() ? <button type="button" onClick={() => onDraft(
          `Lege die Aufgabe „${title.trim()}“ an und plane am ${window.day} um ${clockFormat.format(new Date(window.at))} Uhr einen Block von ${result.query.minutes} Minuten.`
        )}>Im Chat planen</button> : null}
      </li>)}</ul>
    </div> : null}
  </details>
}
export const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
export const monthName = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' })
export const shortMonth = new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' })
export function monthShift(month: string, delta: number) {
  const date = new Date(month + 'T00:00:00Z')
  date.setUTCMonth(date.getUTCMonth() + delta)
  return date.toISOString().slice(0, 10)
}
export const fullDayFormat = new Intl.DateTimeFormat('de-DE', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })
export function CalendarOverview({ today, openTask, openTrip, onReminder, onAppointment, updateKey, mode, onCalendar, lectureNotices=[], briefing }: {
  today: string, openTask: (id: string) => void, openTrip?: (id: string) => void, onReminder?: (id: string) => void, onAppointment?: (day: string) => void, updateKey: string, mode: 'week' | 'month', onCalendar?: () => void, lectureNotices?:InboxProposal[], briefing?:{now:Date,remaining:boolean,tomorrowItems:string[]}
}) {
  // Jeder Eintrag ist anklickbar: Termine und Aufgaben öffnen sich zum Bearbeiten, Reisen im Urlaubsplaner, fremde Einträge zeigen ihre Angaben.
  const [peek,setPeek]=useState<CalendarEntry>()
  const [addOpen,setAddOpen]=useState(false)
  const openEntry=(item:CalendarEntry)=>{ if(item.taskId)openTask(item.taskId); else if(item.tripId&&openTrip)openTrip(item.tripId); else setPeek(item) }
  const currentMonth = today.slice(0, 7) + '-01'
  const [month, setMonth] = useState(currentMonth)
  const [activeDay, setActiveDay] = useState(today)
  const [view,setView]=useState<'day'|'week'|'month'>('month')
  const dayView=view==='day'
  const [plan, setPlan] = useState<Week & { external?: GoogleEvent[], calendarIncomplete?: boolean, holidays?:{date:string,name:string}[], reminders?:CalendarReminder[] }>()
  const [calendarError, setCalendarError] = useState('')
  const [calendarLoading,setCalendarLoading]=useState(true)
  const firstDay = mondayOf(mode === 'month' ? month : today)
  const days = mode === 'month' ? 42 : 8
  const lastDay = shiftDay(firstDay, days - 1)

  useEffect(() => {
    let current = true
    setCalendarLoading(true)
    void api<Week & { external?: GoogleEvent[], calendarIncomplete?: boolean, holidays?:{date:string,name:string}[], reminders?:CalendarReminder[] }>('/calendar-grid?' + new URLSearchParams({ start: firstDay, days: String(days) })).then(result => {
      if (current) { setCalendarError(''); setPlan(result) }
    }, cause => { if (current) setCalendarError(cause.message) }).finally(()=>{if(current)setCalendarLoading(false)})
    return () => { current = false }
  }, [firstDay, days, updateKey])

  const current = plan?.start === firstDay && plan.end === lastDay ? plan : undefined
  function entriesFor(date: string): CalendarEntry[] {
    const local = current?.entries.filter(item => item.day === date && (mode==='month'||['slot','appointment','travel'].includes(item.kind))).map(item => ({
      key: 'local:' + item.id, title: item.title, kind:item.kind, at: item.at ?? undefined, endsAt:item.endsAt??undefined, category: item.category ?? undefined, taskId: item.kind==='travel' ? undefined : item.taskId, tripId: item.kind==='travel' ? item.taskId : undefined,
      cancellation:lectureNotices.some(row=>row.lectureCancellation?.date===date&&row.lectureCancellation.target?.local&&
        (row.lectureCancellation.target.local.slot??row.lectureCancellation.target.local.id)===item.id),
    })) ?? []
    const external = current?.external?.filter(item => item.allDay ? item.start <= date && item.end > date :
      dateInBerlin(new Date(item.start)) === date).map(item => ({
        key: 'google:' + item.id, title: item.title + ' · Google Kalender', at: item.allDay ? undefined : item.start, endsAt:item.allDay?undefined:item.end,
        cancellation:lectureNotices.some(row=>row.lectureCancellation?.date===date&&row.lectureCancellation.target?.google?.id===item.id),
        category: suggestCategory(item.title, '') ?? undefined, source: item.id.startsWith('mac:') ? 'Mac-Kalender' : 'Google-Kalender',
      })) ?? []
    // Feiertage sind keine Einträge: sie markieren den Tag selbst (siehe holidayOf).
    return [...local, ...external.filter(event=>event.title.replace(/ · Google Kalender$/u,'').toLowerCase()!==holidayOf(date)?.toLowerCase())]
      .sort((a, b) => (a.at ? Date.parse(a.at) : 0) - (b.at ? Date.parse(b.at) : 0))
  }
  /** Feiertag im Bundesland aus dem Wohnort (Profil), nur als Markierung des Tages. */
  function holidayOf(date:string){ return current?.holidays?.find(item=>item.date===date)?.name }
  const HolidayBand=({date}:{date:string})=>{const name=holidayOf(date);return name?<p className="holiday-band"><Icon name="sun"/> Feiertag · {name}</p>:null}
  /** Erinnerungen: schmale Zeile oben am Tag, mit Glocke – kein Termin, blockiert keine Zeit. */
  const remindersOf=(date:string)=>current?.reminders?.filter(item=>item.day===date)??[]
  const [ticked,setTicked]=useState<Set<string>>(new Set())
  useEffect(()=>{const clear=()=>setTicked(new Set());addEventListener('lifepilot-undone',clear);return ()=>removeEventListener('lifepilot-undone',clear)},[])
  async function tickReminder(id:string){setTicked(value=>new Set([...value,id]));try{await api('/reminders',{action:'done',id,done:true,confirm:true})}catch{setTicked(value=>{const next=new Set(value);next.delete(id);return next})}}
  const ReminderBand=({date,compact=false}:{date:string,compact?:boolean})=>{const rows=remindersOf(date).filter(item=>!ticked.has(item.id+'|'+item.day)&&!ticked.has(item.id));if(!rows.length)return null
    if(compact)return <button type="button" className="quiet reminder-count" title={rows.map(item=>item.title).join(', ')} aria-label={rows.length+(rows.length===1?' Erinnerung':' Erinnerungen')+' am '+dayLabel(date)} onClick={()=>clickDay(date)}><Icon name="bell"/>{rows.length}</button>
    return <div className={'reminder-band'} role="group" aria-label={'Erinnerungen am '+dayLabel(date)}>{rows.slice(0,6).map(item=>
      <div key={item.id+item.day} className="reminder-line" data-kind={item.kind} title={'Erinnerung · '+(item.time?item.time+' · ':'')+item.title}>
        <input type="checkbox" className="reminder-done" aria-label={item.title+' erledigt'} onChange={()=>void tickReminder(item.id)}/>
        <button type="button" className="quiet reminder-open" onClick={()=>onReminder?.(item.id)}><Icon name={reminderIcons[item.kind]??'bell'}/>{item.time?<small>{item.time}</small>:null}<span className="reminder-line-title">{item.title}</span></button></div>)}</div>}
  const selectedDay = activeDay < firstDay || activeDay > lastDay ? today : activeDay
  const agenda = mode === 'week' ? entriesFor(selectedDay) : []
  const todayHasWork=Boolean(briefing?.remaining||briefing&&entriesFor(today).some(item=>
    item.category!=='holiday'&&(!item.at||Date.parse(item.endsAt??item.at)>briefing.now.valueOf())))
  const clock=briefing?briefingClock(briefing.now):null
  const tomorrow=shiftDay(today,1)
  const showTomorrow=!!clock?.evening&&!todayHasWork
  const passed=(item:CalendarEntry)=>!!(briefing&&selectedDay===today&&item.at&&Date.parse(item.endsAt??item.at)<=briefing.now.valueOf())
  const dayLabel=(date:string)=>fullDayFormat.format(new Date(date))
  const clickDay=(date:string)=>{
    if(!date.startsWith(month.slice(0,7)))setMonth(date.slice(0,7)+'-01')
    setActiveDay(date)
    setView('day')
  }
  /** Blättern um einen Tag, eine Woche oder einen Monat, je nach Ansicht. */
  const page=(step:1|-1)=>{
    if(view==='month'){const next=monthShift(month,step);setMonth(next);setActiveDay(next===currentMonth?today:next);return}
    const next=shiftDay(selectedDay,view==='week'?step*7:step)
    setMonth(next.slice(0,7)+'-01');setActiveDay(next)
  }
  const monday=mondayOf(selectedDay)
  const pageName={day:'Tag',week:'Woche',month:'Monat'}[view]
  const weekTitle=()=>{const end=shiftDay(monday,6);return Number(monday.slice(-2))+'.'+(monday.slice(0,7)===end.slice(0,7)?'':' '+shortMonth.format(new Date(monday)))+' bis '+Number(end.slice(-2))+'. '+monthName.format(new Date(end))}
  return <section className="card settings calendar-overview" aria-label="Kalenderübersicht">
    <div className="editor-title"><h2>{mode==='week'?'Diese Woche · KW '+calendarWeek(today):dayView?dayLabel(selectedDay):view==='week'?weekTitle():monthName.format(new Date(month))}</h2>
      {mode === 'month' ? <div className="actions">
        <div className="segmented" role="group" aria-label="Kalenderansicht">{([['day','Tag'],['week','Woche'],['month','Monat']] as const).map(([key,label])=>
          <button type="button" key={key} aria-pressed={view===key} onClick={()=>{setActiveDay(selectedDay);setMonth(selectedDay.slice(0,7)+'-01');setView(key)}}>{label}</button>)}</div>
        <button type="button" aria-label={(view==='week'?'Vorherige ':'Vorheriger ')+pageName} onClick={()=>page(-1)}>‹</button>
        <button type="button" onClick={()=>{setMonth(currentMonth);setActiveDay(today)}}>Heute</button>
        <button type="button" aria-label={(view==='week'?'Nächste ':'Nächster ')+pageName} onClick={()=>page(1)}>›</button>
{onReminder||onAppointment?<div className="calendar-add">
          <button type="button" className="primary calendar-plus" aria-label="Neu: Termin oder Erinnerung" aria-expanded={addOpen} title="Neu" onClick={()=>setAddOpen(value=>!value)}><Icon name="plus"/></button>
          {addOpen?<div className="calendar-add-menu" role="menu">
            {onAppointment?<button type="button" role="menuitem" onClick={()=>{setAddOpen(false);onAppointment(selectedDay)}}><Icon name="calendar"/><span><strong>Termin</strong><small>mit Zeit, Ort, Hinweisen</small></span></button>:null}
            {onReminder?<button type="button" role="menuitem" onClick={()=>{setAddOpen(false);onReminder('new')}}><Icon name="bell"/><span><strong>Erinnerung</strong><small>ohne Zeitblock, mit Mitteilung</small></span></button>:null}
          </div>:null}
        </div>:null}
      </div> : <button className="quiet" onClick={onCalendar}>Kalender <span aria-hidden>→</span></button>}
    </div>
    {mode==='month'?<div className="calendar-legend" aria-label="Kalenderfarben">{Object.entries(categoryLabels).map(([key, label]) =>
      <span data-category={key} key={key}>{label}</span>)}{current?.holidays?<span data-category="holiday">Feiertage</span>:null}<span data-category="reminder">Erinnerungen</span></div>:null}
    {calendarError ? <p role="alert">{calendarError}</p> : calendarLoading||!current ? <Loading label={mode==='week'?'Briefing wird aktualisiert …':'Kalender wird geladen …'} /> : null}
    {current?.calendarIncomplete ? <p className="calendar-notice">Google-Termine sind nur teilweise verfügbar.</p> : null}
    {mode === 'week' ? <>
      <div className="calendar-week-grid" aria-label="Tag der Woche">
        {weekdays.map((day, offset) => {
          const date = shiftDay(firstDay, offset)
          const markers = entriesFor(date)
          return <button type="button" className="week-date" aria-pressed={date === selectedDay} aria-current={date === today ? 'date' : undefined}
            aria-label={fullDayFormat.format(new Date(date)) + (markers.length ? ', ' + markers.length + ' Einträge' : '')}
            key={date} data-holiday={holidayOf(date)?'true':undefined} title={holidayOf(date)?'Feiertag · '+holidayOf(date):undefined} onClick={() => setActiveDay(date)}>
            <span>{day}</span><time dateTime={date}>{Number(date.slice(-2))}</time>
            <span className="week-dots" aria-hidden>{markers.slice(0, 3).map(item => <i key={item.key} data-category={item.category} />)}{remindersOf(date).length?<i data-category="reminder"/>:null}</span>
          </button>
        })}
      </div>
      {current&&selectedDay===today&&clock?<p className="briefing-status">{todayHasWork?
        clock.morning?'Was steht heute an?':'Was steht heute noch an?':
        showTomorrow?'Für heute stehen keine Sachen an.':'Heute stehen keine Sachen an.'}</p>:null}
      {current ? <div className="week-agenda" aria-label={'Termine am ' + fullDayFormat.format(new Date(selectedDay))}>
        <HolidayBand date={selectedDay}/>
        <DayBand entries={agenda} now={selectedDay===today?briefing?.now??new Date():undefined} open={openEntry}/>
        {/* Heutige Erinnerungen stehen auf Start schon in der eigenen Karte darunter. */}
        {selectedDay===today?null:<ReminderBand date={selectedDay}/>}
        {agenda.length ? <ul>{agenda.map(item => {
          const content = <><span className="agenda-time">{item.at ? clockFormat.format(new Date(item.at)) : '–'}</span>
            <span className="agenda-marker" data-category={item.category} aria-hidden /><span>{item.title}
              {item.category && Object.hasOwn(categoryLabels, item.category) ?
                <small className="agenda-category">{categoryLabels[item.category as keyof typeof categoryLabels]}</small> : null}</span></>
          return <li key={item.key} data-category={item.category} className={passed(item)?'passed-appointment':undefined}><button className="agenda-line quiet" onClick={() => openEntry(item)}>{content}</button></li>
        })}</ul> : selectedDay!==today&&!remindersOf(selectedDay).length?<p className="empty">Keine Einträge für diesen Tag.</p>:null}
      </div> : null}
      {current&&selectedDay===today&&showTomorrow?<div className="briefing-tomorrow">
        <h3>Diese Sachen stehen morgen an:</h3>
        <ul>{entriesFor(tomorrow).map(item=><li key={item.key}>{item.at?clockFormat.format(new Date(item.at))+' · ':''}{item.title}</li>)}
          {briefing?.tomorrowItems.map((item,index)=><li key={index}>{item}</li>)}</ul>
        {!entriesFor(tomorrow).length&&!briefing?.tomorrowItems.length?<p>Keine Einträge.</p>:null}
      </div>:null}
    </> : dayView ? current && <><HolidayBand date={selectedDay}/><DayBand entries={entriesFor(selectedDay)} now={selectedDay===today?new Date():undefined} open={openEntry}/><ReminderBand date={selectedDay}/><CalendarDay entries={entriesFor(selectedDay)} open={openEntry} /></> : view==='week' ? current && <CalendarWeek today={today} open={openEntry} openDay={clickDay} addAt={onAppointment}
      days={Array.from({length:7},(_,offset)=>{const date=shiftDay(monday,offset);return {date,label:dayLabel(date),holiday:holidayOf(date),entries:entriesFor(date),reminders:<ReminderBand date={date} compact/>}})}/> : <div className="calendar-month">
      {weekdays.map(day => <span className="calendar-weekday" key={day}>{day}</span>)}
      {Array.from({ length: days }, (_, offset) => {
        const date = shiftDay(firstDay, offset)
        const entries=entriesFor(date)
        const overlap=calendarLanes(entries.filter(item=>item.endsAt)).some(group=>group.lanes.length>1)
        const holiday=holidayOf(date),remind=remindersOf(date).filter(item=>!ticked.has(item.id+'|'+item.day)&&!ticked.has(item.id))
        return <div key={date} data-today={date === today} data-outside={!date.startsWith(month.slice(0, 7))} data-holiday={holiday?'true':undefined} className="calendar-day">
          <button type="button" className="calendar-date-button quiet" aria-label={dayLabel(date)+(holiday?', Feiertag '+holiday:'')+(overlap?', mit Überschneidungen':'')+(remind.length?', '+remind.length+(remind.length===1?' Erinnerung':' Erinnerungen'):'')}
            title={holiday?'Feiertag · '+holiday:overlap?'Überschneidungen in der Tagesansicht anzeigen':'Tagesansicht öffnen'} onClick={()=>clickDay(date)}>
            <time dateTime={date}>{Number(date.slice(-2))}</time>{overlap?<span className="calendar-overlap-dot" aria-hidden/>:null}
            {remind.length?<span className="calendar-reminder-dot" title={'Erinnerungen: '+remind.map(item=>item.title).join(', ')} aria-hidden/>:null}
          </button>
          {holiday?<span className="holiday-name" title={'Feiertag · '+holiday}>{holiday}</span>:null}
          {entries.slice(0,entries.length>4?3:4).map(item => {
            const time=item.at?clockFormat.format(new Date(item.at)):'',title=item.title.replace(/ · (?:Google|Mac) Kalender$/u,'')+(item.cancellation?' · Ausfall vorgeschlagen':'')
            return <button key={item.key} type="button" className="calendar-entry" data-category={item.category} data-cancellation={item.cancellation}
              title={[time,title].filter(Boolean).join(' ')} onClick={() => openEntry(item)}>{time?<small>{time}</small>:null}<span>{title}</span></button>
          })}
          {entries.length>4?<button type="button" className="quiet calendar-more" onClick={()=>clickDay(date)}>+{entries.length-3} weitere</button>:null}
        </div>
      })}
    </div>}
    {peek?<FormWindow title={peek.title.replace(/ · (?:Google|Mac) Kalender$/u,'')} onClose={()=>setPeek(undefined)} guard={false}>
      <p>{peek.at?fullDayFormat.format(new Date(peek.at))+' · '+clockFormat.format(new Date(peek.at))+(peek.endsAt?'–'+clockFormat.format(new Date(peek.endsAt)):''):'Ganztägig'}</p>
      <p className="muted">{peek.source?'Aus dem '+peek.source+'. Termine aus den letzten und nächsten 60 Tagen übernimmt LifePilot automatisch und du kannst sie dort bearbeiten.':'Dieser Eintrag stammt aus einem anderen Bereich.'}</p>
      </FormWindow>:null}
  </section>
}
export const bandStart=7,bandEnd=22
export const berlinHour=(value:string|Date)=>{const [hour,minute]=clockFormat.format(new Date(value)).split(':').map(Number);return hour+minute/60}
/** Tagesband: der Tag als Zeitstrahl von 7 bis 22 Uhr. Farbige Blöcke sind Termine, die Linie ist jetzt. */
export function DayBand({entries,now,open}:{entries:CalendarEntry[],now?:Date,open:(item:CalendarEntry)=>void}){
  const place=(hour:number)=>(Math.min(bandEnd,Math.max(bandStart,hour))-bandStart)/(bandEnd-bandStart)*100
  const rows=entries.filter(item=>item.at&&item.endsAt)
  if(!rows.length)return null
  const hour=now?berlinHour(now):undefined
  const lanes:number[]=[]
  const placed=rows.map(item=>{
    const from=berlinHour(item.at!),until=Math.max(from+.25,berlinHour(item.endsAt!)<from?24:berlinHour(item.endsAt!))
    let lane=lanes.findIndex(end=>end<=from)
    if(lane<0)lane=lanes.length
    lanes[lane]=until
    return {item,from,until,lane}
  })
  return <div className="day-band" role="group" aria-label="Tagesverlauf von 7 bis 22 Uhr">
    <div className="day-band-track" style={{height:lanes.length*30+4}}>
      {placed.map(({item,from,until,lane})=><button type="button" key={item.key} className="day-band-block calendar-entry" data-category={item.category} title={clockFormat.format(new Date(item.at!))+' '+item.title}
        style={{left:place(from)+'%',width:Math.max(2.5,place(until)-place(from))+'%',top:lane*30+2}} onClick={()=>open(item)}><span>{item.title.replace(/ · (?:Google|Mac) Kalender$/u,'')}</span></button>)}
      {hour!==undefined&&hour>=bandStart&&hour<=bandEnd?<i className="day-band-now" style={{left:place(hour)+'%'}} aria-hidden/>:null}
    </div>
    <div className="day-band-hours" aria-hidden>{[7,10,13,16,19,22].map(value=><span key={value} style={{left:place(value)+'%'}}>{value}</span>)}</div>
  </div>
}
/** Woche mit Uhrzeiten: sieben Spalten, Termine stehen in ihrer Länge, Überschneidungen nebeneinander. */
export function CalendarWeek({days,today,open,openDay,addAt}:{days:{date:string,label:string,holiday?:string,entries:CalendarEntry[],reminders:ReactNode}[],today:string,open:(item:CalendarEntry)=>void,openDay:(date:string)=>void,addAt?:(day:string)=>void}){
  const clean=(title:string)=>title.replace(/ · (?:Google|Mac) Kalender$/u,'')
  const timed=(entries:CalendarEntry[])=>entries.filter(item=>item.at&&item.endsAt)
  const range=(item:CalendarEntry)=>{const from=berlinHour(item.at!),end=berlinHour(item.endsAt!);return [from,Math.max(from+.5,end<=from?24:end)] as const}
  const all=days.flatMap(day=>timed(day.entries).map(range))
  const start=Math.floor(Math.min(8,...all.map(item=>item[0]))),stop=Math.ceil(Math.max(20,...all.map(item=>item[1])))
  const now=berlinHour(new Date()),hours=Array.from({length:stop-start},(_,index)=>start+index)
  return <div className="week-view" style={{'--hours':stop-start} as CSSProperties}>
    <div className="week-head"><span/>{days.map(({date,label,holiday,entries,reminders},index)=><div key={date} data-holiday={holiday?'true':undefined}>
      <button type="button" className="quiet week-head-day" aria-label={label+(holiday?', Feiertag '+holiday:'')} aria-current={date===today?'date':undefined} title={holiday?'Feiertag · '+holiday:'Tagesansicht öffnen'} onClick={()=>openDay(date)}><span>{weekdays[index]}</span><time dateTime={date}>{Number(date.slice(-2))}</time></button>
      {reminders}
      {entries.filter(item=>!item.at||!item.endsAt).map(item=><button type="button" key={item.key} className="calendar-entry" data-category={item.category} title={clean(item.title)} onClick={()=>open(item)}>{clean(item.title)}</button>)}
    </div>)}</div>
    <div className="week-body"><div className="week-hours" aria-hidden>{hours.map(hour=><span key={hour}>{hour}</span>)}</div>
      {days.map(({date,label,entries})=><div className="week-column" key={date} data-today={date===today||undefined} role="group" aria-label={label} onDoubleClick={event=>{if(event.target===event.currentTarget)addAt?.(date)}}>
        {calendarLanes(timed(entries)).flatMap(group=>group.lanes.flatMap((lane,index)=>lane.map(item=>{const [from,until]=range(item)
          return <button type="button" key={item.key} className="calendar-entry week-entry" data-short={until-from<.8||undefined} data-category={item.category} data-cancellation={item.cancellation} title={clockFormat.format(new Date(item.at!))+' '+clean(item.title)} onClick={()=>open(item)}
            style={{top:`calc(${from-start} * var(--hour))`,height:`calc(${until-from} * var(--hour) - 2px)`,left:index/group.lanes.length*100+'%',width:100/group.lanes.length+'%'}}><small>{clockFormat.format(new Date(item.at!))}</small><span>{clean(item.title)}</span></button>})))}
        {date===today&&now>=start&&now<=stop?<i className="week-now" style={{top:`calc(${now-start} * var(--hour))`}} aria-hidden/>:null}
      </div>)}
    </div>
  </div>
}
export function CalendarDay({entries,open}:{entries:CalendarEntry[],open:(item:CalendarEntry)=>void}){
  if(!entries.length)return <p className="empty">Keine Einträge für diesen Tag.</p>
  const time=(value:string)=>clockFormat.format(new Date(value))
  return <div className="calendar-day-agenda" aria-label="Tagesansicht">{calendarLanes(entries).map(group=>
    <div key={group.entries[0].key} className="calendar-lanes" role="group" aria-label={group.lanes.length>1?'Überschneidende Termine':undefined}>
      {group.lanes.map(lane=><div className="calendar-lane" key={lane[0].key}>{lane.map(item=>{
        const text=<><small>{item.at?time(item.at)+(item.endsAt?'–'+time(item.endsAt):''):'Ganztägig'}</small>
          <strong>{item.title}</strong>{item.cancellation?<small>Ausfall vorgeschlagen</small>:null}</>
        return <button type="button" key={item.key} className="calendar-entry" data-category={item.category} data-cancellation={item.cancellation}
            onClick={()=>open(item)}>{text}</button>
      })}</div>)}
    </div>)}</div>
}
