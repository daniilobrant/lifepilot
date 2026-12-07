import {useEffect,useRef,useState,type FormEvent} from 'react'
import {DateInput,TimeInput} from './presentation.tsx'
import {PlaceSearch} from './event-place.tsx'
import {shiftDay} from '../runtime/values.ts'
import type {PlaceHit} from '../runtime/planning-types.ts'

type Api=<T>(path:string,payload?:object)=>Promise<T>
const alerts:[number,string][]=[[0,'Zum Zeitpunkt'],[5,'5 Minuten vorher'],[15,'15 Minuten vorher'],[30,'30 Minuten vorher'],[60,'1 Stunde vorher'],[120,'2 Stunden vorher'],[1440,'1 Tag vorher'],[2880,'2 Tage vorher'],[10080,'1 Woche vorher']]
const repeats={none:'Nie',daily:'Täglich',weekdays:'An Werktagen',weekly:'Wöchentlich'}
const origins={home:'Zuhause',work:'Arbeit',university:'Hochschule',leisure:'Sport',other:'Anderer Ort'}
const modes={transit:'Bus und Bahn',car:'Auto',bike:'Fahrrad',foot:'Zu Fuß'}
const plusHour=(time:string)=>{const [h,m]=time.split(':').map(Number);return String(Math.min(23,h+1)).padStart(2,'0')+':'+String(m).padStart(2,'0')}

/** Neuer Termin wie im Apple Kalender: vorne Titel, Ort, Tag und Zeit; Wiederholen, Hinweise, Weg und Weiteres zum Aufklappen. */
export function AppointmentForm({api,day,close,saved}:{api:Api,day:string,close:()=>void,saved:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [allDay,setAllDay]=useState(false)
  const [start,setStart]=useState('10:00')
  const [repeat,setRepeat]=useState<keyof typeof repeats>('none')
  const [place,setPlace]=useState<PlaceHit>()
  const [origin,setOrigin]=useState<keyof typeof origins>('home')
  const [other,setOther]=useState<PlaceHit>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{dialog.current?.showModal()},[])
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    const alert=(name:string)=>{const value=String(data.get(name)??'');return value===''?null:Number(value)}
    if(place&&origin==='other'&&!other){setError('Suche den Ort, von dem du losgehst.');return}
    setBusy(true);setError('')
    try{
      await api('/appointments',{title:String(data.get('title')??'').trim(),date:data.get('date'),allDay,start:allDay?undefined:data.get('start'),end:allDay?undefined:data.get('end'),
        repeat,until:repeat==='none'?undefined:data.get('until'),alert1:alert('alert1'),alert2:alert('alert2'),category:String(data.get('category')??'')||undefined,note:String(data.get('note')??''),
        ...(place&&{place,origin,mode:data.get('mode'),...(origin==='other'&&other&&{originPlace:other})}),confirm:true})
      saved();close()
    }catch(reason){setError((reason as Error).message)}finally{setBusy(false)}
  }
  const alertSelect=(name:string)=><select name={name} defaultValue=""><option value="">Keiner</option>{alerts.map(([minutes,label])=><option key={minutes} value={minutes}>{label}</option>)}</select>
  return <dialog ref={dialog} className="task-dialog board-edit card reminder-form appointment-form" aria-labelledby="appointment-title" onCancel={event=>{event.preventDefault();close()}}>
    <h2 id="appointment-title">Neuer Termin</h2>
    <form onSubmit={submit}>
      <label>Titel<input name="title" maxLength={120} required autoFocus placeholder="Zum Beispiel Zahnarzt"/></label>
      <div className="appointment-place">
        {place?<p className="appointment-chosen">📍 <strong>{place.label}</strong> <button type="button" className="quiet" onClick={()=>setPlace(undefined)}>Ändern</button></p>
          :<><span className="field-label">Ort (optional)</span><PlaceSearch label="Ort suchen" onPick={setPlace}/></>}
      </div>
      <label className="reminder-check"><input type="checkbox" checked={allDay} onChange={event=>setAllDay(event.target.checked)}/>Ganztägig</label>
      <label>Tag<DateInput name="date" defaultValue={day} required/></label>
      {allDay?null:<>
        <label className="half">Beginn<TimeInput name="start" value={start} onChange={event=>setStart(event.target.value)} required/></label>
        <label className="half">Ende<TimeInput name="end" key={start} defaultValue={plusHour(start)} required/></label>
      </>}
      <details className="reminder-more"><summary>Wiederholen &amp; Hinweise</summary>
        <div className="reminder-grid">
          <label>Wiederholen<select value={repeat} onChange={event=>setRepeat(event.target.value as keyof typeof repeats)}>
            {Object.entries(repeats).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          {repeat!=='none'?<label>Endet am<DateInput name="until" defaultValue={shiftDay(day,90)} required/></label>:<span/>}
          <label>Hinweis 1{alertSelect('alert1')}</label>
          <label>Hinweis 2{alertSelect('alert2')}</label>
        </div>
      </details>
      {place?<details className="reminder-more" open><summary>Weg</summary>
        <div className="reminder-grid">
          <label>Von<select value={origin} onChange={event=>setOrigin(event.target.value as keyof typeof origins)}>
            {Object.entries(origins).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          <label>Mit<select name="mode" defaultValue="transit">{Object.entries(modes).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          {origin==='other'?<div className="reminder-wide">{other?<p className="appointment-chosen">Start: <strong>{other.label}</strong> <button type="button" className="quiet" onClick={()=>setOther(undefined)}>Ändern</button></p>
            :<PlaceSearch label="Startort suchen" onPick={setOther}/>}</div>:null}
        </div>
      </details>:null}
      <details className="reminder-more"><summary>Weitere Angaben</summary>
        <div className="reminder-grid">
          <label>Kategorie<select name="category" defaultValue=""><option value="">Automatisch</option><option value="work">Arbeit</option><option value="university">Uni</option><option value="leisure">Freizeit</option></select></label>
          <label className="reminder-wide">Notiz<textarea name="note" maxLength={360} rows={2}/></label>
        </div>
      </details>
      {error?<p role="alert">{error}</p>:null}
      <div className="actions"><span className="spacer"/><button type="button" onClick={close}>Abbrechen</button><button type="submit" className="primary" disabled={busy}>Hinzufügen</button></div>
    </form>
  </dialog>
}
