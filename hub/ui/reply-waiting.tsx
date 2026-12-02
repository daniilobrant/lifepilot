import { useEffect, useState } from 'react'
import { ZeroApproval } from './zero-approval.tsx'

type Suggestion = { label: string, text: string }
type Item = { id: string, mailId: string, subject: string, sender: string, excerpt: string, receivedAt: string | null, suggestions: Suggestion[] }
const day = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Berlin' })

async function request<T>(path: string, payload?: object, headers: Record<string, string> = {}, timeout = 10_000): Promise<T> {
  const response = await fetch('/api/replies' + path, { method: payload ? 'POST' : 'GET', headers: payload ? { 'Content-Type': 'application/json', ...headers } : undefined,
    body: payload ? JSON.stringify(payload) : undefined, signal: AbortSignal.timeout(timeout) })
  const value = await response.json()
  if (!response.ok) throw Error(value.error)
  return value
}

/** „Wartet auf Antwort“: Mails, deren neueste Nachricht dich etwas fragt. Antwortvorschläge auf Knopfdruck. */
export function ReplyWaiting({ refreshKey, showEmpty = false }: { refreshKey?: string, showEmpty?: boolean }) {
  const [items, setItems] = useState<Item[]>()
  const [model, setModel] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  useEffect(() => {
    let active = true
    request<{ items: Item[], model: boolean }>('').then(value => { if (active) { setItems(value.items); setModel(value.model) } }, cause => active && setError(cause.message))
    return () => { active = false }
  }, [refreshKey])
  if (!items?.length && !error) return showEmpty ? <ZeroApproval title="Wartet auf Antwort" /> : null
  async function decide(item: Item, decision: 'done' | 'dismissed') {
    setBusy(item.id); setError('')
    try { await request('/decision', { id: item.id, decision, confirm: true }); setItems(list => list?.filter(entry => entry.id !== item.id)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Das hat nicht geklappt.') } finally { setBusy('') }
  }
  async function suggest(item: Item) {
    setBusy(item.id); setError('')
    try {
      const value = await request<{ suggestions: Suggestion[] }>('/suggest', { id: item.id }, { 'X-LifePilot-Confirm': 'reply-model' }, 100_000)
      setItems(list => list?.map(entry => entry.id === item.id ? { ...entry, suggestions: value.suggestions } : entry))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Keine Vorschläge erhalten.') } finally { setBusy('') }
  }
  async function copy(key: string, text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(current => current === key ? '' : current), 2000) }
    catch { setError('Kopieren ist hier nicht erlaubt. Markiere den Text und kopiere ihn selbst.') }
  }
  return <details className="card settings mail-finance disclosure reply-waiting">
    <summary><strong>Wartet auf Antwort</strong><span className="count-badge">{items?.length ?? 0} offen</span></summary>
    {error ? <p role="alert">{error}</p> : null}
    {items?.map(item => <section className="proposal-card" key={item.id}>
      <div className="proposal-head"><strong>{item.subject}</strong>
        <small>{[item.sender, item.receivedAt ? day.format(new Date(item.receivedAt)) : ''].filter(Boolean).join(' · ')}</small></div>
      <details className="proposal-details"><summary>Nachricht</summary><p className="reply-text">{item.excerpt}</p></details>
      {item.suggestions.length ? <div className="reply-suggestions">{item.suggestions.map((suggestion, index) =>
        <details key={index} className="reply-suggestion"><summary>{suggestion.label}</summary>
          <p className="reply-text">{suggestion.text}</p>
          <button type="button" onClick={() => void copy(item.id + index, suggestion.text)}>{copied === item.id + index ? 'Kopiert' : 'Text kopieren'}</button>
        </details>)}</div> : null}
      <div className="proposal-actions">
        {model ? <button type="button" className="primary" disabled={busy === item.id} onClick={() => void suggest(item)}>
          {busy === item.id ? 'Wird geschrieben …' : item.suggestions.length ? 'Neue Vorschläge' : 'Antwortvorschläge'}</button> : null}
        <a className="button-link" href={'https://mail.google.com/mail/u/0/#all/' + encodeURIComponent(item.mailId)} target="_blank" rel="noopener noreferrer">In Gmail öffnen</a>
        <button type="button" disabled={busy === item.id} onClick={() => void decide(item, 'done')}>Beantwortet</button>
        <button type="button" className="quiet" disabled={busy === item.id} onClick={() => void decide(item, 'dismissed')}>Ausblenden</button>
      </div>
    </section>)}
  </details>
}
