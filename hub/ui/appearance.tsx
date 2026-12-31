import { Icon } from './icon.tsx'
import { useState } from 'react'

export type Theme = 'light' | 'dark'
export type ThemeChoice = Theme | 'auto'
/** Gespeicherte Wahl; ohne Wahl folgt LifePilot dem Erscheinungsbild von macOS (HIG dark-mode.md › Best practices). */
export function storedChoice(): ThemeChoice {
  try { const value = localStorage.getItem('lifepilot-theme'); if (value === 'light' || value === 'dark') return value } catch { /* ohne Speicher Systemeinstellung */ }
  return 'auto'
}
export const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
export const resolveTheme = (choice: ThemeChoice): Theme => choice === 'auto' ? (systemDark.matches ? 'dark' : 'light') : choice
systemDark.addEventListener('change', () => { if (storedChoice() === 'auto') applyTheme(resolveTheme('auto')) })
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#161719' : '#f3f4f6')
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme)
}
/** Erscheinungsbild: Auswahl per Klick, erst „Anwenden“ übernimmt sie. */
export function AppearanceSettings() {
  const [applied, setApplied] = useState<ThemeChoice>(storedChoice)
  const [choice, setChoice] = useState<ThemeChoice>(applied)
  const [saved, setSaved] = useState(false)
  const apply=()=>{
    const root=document.documentElement
    root.classList.add('theme-switching')
    applyTheme(resolveTheme(choice)); setApplied(choice); setSaved(true)
    try { if (choice === 'auto') localStorage.removeItem('lifepilot-theme'); else localStorage.setItem('lifepilot-theme', choice) } catch { /* Wahl gilt bis zum Neuladen */ }
    setTimeout(()=>root.classList.remove('theme-switching'),400)
  }
  return <section className="card settings appearance-settings" aria-labelledby="appearance-title">
    <h2 id="appearance-title">Erscheinungsbild</h2>
    <p>Wähle das Design und bestätige mit „Anwenden“.</p>
    <div className="appearance-choice" role="radiogroup" aria-label="Erscheinungsbild">
      {([['auto','Wie macOS','settings'],['light','Heller Modus','sun'],['dark','Dunkler Modus','moon']] as const).map(([value,label,icon])=>
        <button type="button" key={value} className="appearance-tile" role="radio" aria-checked={choice===value}
          onClick={()=>{setChoice(value);setSaved(false)}}>
          <span className="appearance-preview" data-preview={resolveTheme(value)} aria-hidden><i/><b/></span>
          <span className="appearance-label"><Icon name={icon}/>{label}{applied===value?<small>Aktiv</small>:null}</span>
        </button>)}
    </div>
    {choice!==applied||saved?<div className="appearance-footer">
      <small role="status">{choice!==applied?'Noch nicht angewendet.':(applied==='auto'?'Erscheinungsbild wie macOS':applied==='dark'?'Dunkler Modus':'Heller Modus')+' ist aktiv.'}</small>
      {choice!==applied?<button type="button" className="primary" onClick={apply}>Anwenden</button>:null}
    </div>:null}
  </section>
}
