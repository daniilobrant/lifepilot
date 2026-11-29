import { useState } from 'react'

/** Auswahl mit Suche: Eingabe filtert die Vorschläge, Enter oder „Hinzufügen“ übernimmt auch eigene Einträge. */
export function SearchChips({ label, options, value, onChange, placeholder = 'Suchen oder eigenes eintippen' }: { label: string, options: string[], value: string[], onChange: (value: string[]) => void, placeholder?: string }) {
  const [query, setQuery] = useState('')
  const key = (item: string) => item.toLocaleLowerCase('de-DE')
  const has = (item: string) => value.some(entry => key(entry) === key(item))
  const toggle = (item: string) => onChange(has(item) ? value.filter(entry => key(entry) !== key(item)) : [...value, item])
  const needle = key(query.trim())
  const shown = options.filter(item => !has(item) && (!needle || key(item).includes(needle)))
  const exact = options.some(item => key(item) === needle) || has(query.trim())
  function add() { const item = query.trim().replace(/,/gu, ' '); if (item && !has(item)) onChange([...value, item]); setQuery('') }
  return <div className="search-chips" role="group" aria-label={label}>
    {value.length ? <div className="profile-chips" aria-label="Deine Auswahl">{value.map(item =>
      <span className="profile-chip profile-chip-fixed" key={item}>{item}<button type="button" aria-label={item + ' entfernen'} onClick={() => toggle(item)}>×</button></span>)}</div> : null}
    <div className="profile-chip-add"><input type="search" value={query} maxLength={40} placeholder={placeholder} aria-label={label + ' suchen'} onChange={event => setQuery(event.target.value)}
      onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); add() } }} />
      <button type="button" onClick={add} disabled={!query.trim() || exact}>Hinzufügen</button></div>
    <div className="profile-chips">{shown.slice(0, needle ? 24 : 40).map(item => <button type="button" key={item} className="profile-chip" aria-pressed="false" onClick={() => { toggle(item); setQuery('') }}>{item}</button>)}
      {needle && !shown.length ? <span className="muted">Nichts gefunden. Mit „Hinzufügen“ ergänzt du „{query.trim()}“.</span> : null}</div>
  </div>
}
