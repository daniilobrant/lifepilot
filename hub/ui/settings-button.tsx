import { useEffect, type ReactNode } from 'react'

/** Einheitlicher Einstellungen-Knopf: nur das Zahnrad, rechts in der Kopfzeile jedes Bereichs. */
export function SettingsButton({ open, onClick, disabled, label = 'Einstellungen' }: { open: boolean, onClick: () => void, disabled?: boolean, label?: string }) {
  return <button type="button" className="settings-button" aria-label={label} title={label} aria-pressed={open} aria-expanded={open} disabled={disabled} onClick={onClick}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 3h4l.6 2.5 2 .9 2.3-1.3 2 3.4-1.8 1.8.2 2.3 2 1.6-2 3.5-2.5-.8-1.9 1.2-.3 2.9h-4l-.6-2.5-2-.9-2.3 1.3-2-3.4 1.8-1.8-.2-2.3-2-1.6 2-3.5 2.5.8 1.9-1.2Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  </button>
}

/** Einheitliches Einstellungsfenster: öffnet sich von rechts, schließt mit „Schließen“ oder Esc. */
export function SettingsDrawer({ title, onClose, children, wide = false }: { title: string, onClose: () => void, children: ReactNode, wide?: boolean }) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose])
  return <div className="settings-drawer-backdrop" role="presentation">
    <aside className={wide ? 'settings-drawer wide' : 'settings-drawer'} role="dialog" aria-modal="true" aria-label={title}>
      <div className="editor-title"><h3>{title}</h3><button className="quiet" type="button" onClick={onClose}>Schließen</button></div>
      {children}
    </aside>
  </div>
}
