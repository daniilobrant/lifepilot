import {reach} from './reach.ts'
// Mehrere Teile auf einem Foto: alles auf einmal prüfen, benennen und ablegen.
import { useRef, useState } from 'react'
import { GarmentImage } from './wardrobe-add.tsx'
import { confirmPainting, confirmPieces } from './image-consent.ts'
import { productColorName } from '../runtime/outfit-fields.ts'
import { emptyWardrobe, type WardrobeDraft } from '../runtime/outfit-types.ts'

type Api = <T>(path: string, payload?: object, timeout?: number) => Promise<T>
type Seen = { key: string, draft: WardrobeDraft, own: string, painted?: string, show: 'own'|'painted', on: boolean, busy?: boolean }
const preview = (token: string) => '/api/outfits/prepared-photo?token='+encodeURIComponent(token)
const reasonOf = (cause: unknown) => cause instanceof DOMException ? 'Das hat zu lange gedauert. Versuch es noch einmal.' : cause instanceof Error && !(cause instanceof TypeError) ? cause.message : 'Das hat nicht geklappt. Versuch es noch einmal.'

export function WardrobePieces({ api, files, canPaint, onSaved, onClose, onBack }: {
  api: Api, files: File[], canPaint: boolean, onSaved: () => Promise<void>, onClose: () => void, onBack: () => void,
}) {
  const [pieces,setPieces] = useState<Seen[]>([]), [state,setState] = useState<'start'|'read'|'ready'|'save'>('start'), [error,setError] = useState(''), [step,setStep] = useState(0)
  const started = useRef(false)
  const patch = (key: string, change: Partial<Seen>) => setPieces(list => list.map(piece => piece.key===key ? {...piece,...change} : piece))
  async function read() {
    if (started.current) return
    if (!await confirmPieces(files.length)) return onBack()
    started.current = true
    setState('read')
    for (const [index,file] of files.entries()) {
      setStep(index+1)
      try {
        const response = await reach('/api/outfits/pieces',{ method:'POST', body:file, signal:AbortSignal.timeout(140_000), headers:{ 'Content-Type':'application/octet-stream', 'X-LifePilot-Confirm':'codex-image' } })
        const value = await response.json() as { error?: string, pieces: { draft: Partial<WardrobeDraft>, photoToken: string }[] }
        if (!response.ok) throw Error(value.error)
        setPieces(list => [...list,...value.pieces.map(piece => ({ key:crypto.randomUUID(), own:piece.photoToken, show:'own' as const, on:true,
          draft:{...emptyWardrobe,...piece.draft,color:productColorName(piece.draft.color ?? '')} }))])
      } catch (cause) { setError(reasonOf(cause)) }
    }
    setState('ready')
  }
  async function paint(list: Seen[]) {
    if (!list.length || !await confirmPainting(list.length)) return
    setError('')
    for (const piece of list) patch(piece.key,{ busy:true })
    const waiting = [...list]
    // Zwei zugleich, mehr nimmt der Mac nicht an.
    await Promise.all([0,1].map(async () => {
      for (let piece = waiting.shift(); piece; piece = waiting.shift()) {
        const { key, own, draft } = piece
        try { patch(key,{ painted:(await api<{photoToken: string}>('/outfits/paint',{ photoToken:own, part:draft.name.slice(0,160), confirm:true },130_000)).photoToken, show:'painted', busy:false }) }
        catch (cause) { setError(reasonOf(cause)); patch(key,{ busy:false }) }
      }
    }))
  }
  const chosen = pieces.filter(piece => piece.on), busy = pieces.some(piece => piece.busy), plain = chosen.filter(piece => !piece.painted)
  async function save() {
    setState('save'); setError('')
    for (const piece of chosen) {
      try {
        await api('/outfits/item',{ draft:piece.draft, photoToken:piece.show==='painted' ? piece.painted : piece.own, confirm:true })
        setPieces(list => list.filter(entry => entry.key!==piece.key))
      } catch (cause) { setError(reasonOf(cause)); setState('ready'); void onSaved(); return }
    }
    await onSaved(); onClose()
  }
  return <>
    <div className="ward-dialog-body">
      {state==='start' ? <div className="ward-intro"><p>{files.length===1 ? 'LifePilot erkennt alle Teile auf dem Foto' : `LifePilot erkennt alle Teile auf ${files.length} Fotos`} und schneidet sie einzeln aus. Danach prüfst du alles auf einen Blick.</p>
        <button type="button" className="outfit-primary" onClick={() => void read()}>Teile erkennen</button></div> : null}
      {state==='read' ? <div className="ward-working" role="status"><progress aria-label="Teile werden erkannt"/><span>{files.length>1 ? `Foto ${step} von ${files.length} wird gelesen …` : 'Teile werden erkannt und ausgeschnitten …'}</span></div> : null}
      {error ? <p className="ward-note" role="alert">{error}</p> : null}
      {pieces.length ? <div className="ward-pieces">{pieces.map(piece => <article key={piece.key} data-off={!piece.on||undefined}>
        <label className="ward-tick"><input type="checkbox" checked={piece.on} onChange={event => patch(piece.key,{ on:event.target.checked })} aria-label={piece.draft.name+' übernehmen'}/></label>
        <GarmentImage src={preview(piece.show==='painted' && piece.painted ? piece.painted : piece.own)} alt={piece.draft.name} item={piece.draft}/>
        {piece.busy ? <span className="ward-piece-busy" role="status"><progress aria-label="Produktbild entsteht"/>Produktbild entsteht …</span> : null}
        <input type="text" maxLength={120} value={piece.draft.name} aria-label="Name" onChange={event => patch(piece.key,{ draft:{...piece.draft,name:event.target.value} })}/>
        <small>{[piece.draft.garmentType,piece.draft.color].filter(Boolean).join(' · ')}</small>
        {piece.painted ? <div className="ward-pair" role="group" aria-label="Bild wählen">{(['own','painted'] as const).map(value => <button type="button" key={value} aria-pressed={piece.show===value} onClick={() => patch(piece.key,{ show:value })}>{value==='own' ? 'Foto' : 'Produktbild'}</button>)}</div>
          : canPaint ? <button type="button" className="ward-paint" disabled={busy} onClick={() => void paint([piece])}>Produktbild erstellen</button> : null}
      </article>)}</div> : state==='ready' && !error ? <p className="ward-note">Alles abgelegt.</p> : null}
    </div>
    <footer className="ward-dialog-foot">
      <span>{pieces.length ? `${chosen.length} von ${pieces.length} gewählt` : ''}</span>
      {canPaint && plain.length>1 && state==='ready' ? <button type="button" disabled={busy} onClick={() => void paint(plain)}>Alle als Produktbild</button> : <button type="button" disabled={state==='save'||state==='read'} onClick={onBack}>Zurück</button>}
      {pieces.length ? <button type="button" className="outfit-primary" disabled={busy || state!=='ready' || !chosen.length || chosen.some(piece => !piece.draft.name.trim())} onClick={() => void save()}>{state==='save' ? 'Speichert …' : chosen.length===1 ? '1 Teil ablegen' : `${chosen.length} Teile ablegen`}</button> : null}
    </footer>
  </>
}
