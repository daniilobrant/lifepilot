/** Einheitlicher Einstellungen-Knopf (Zahnrad und Text), rechts in der Kopfzeile jedes Bereichs. */
export function SettingsButton({ open, onClick, disabled, label = 'Einstellungen' }: { open: boolean, onClick: () => void, disabled?: boolean, label?: string }) {
  return <button type="button" className="settings-button" aria-pressed={open} aria-expanded={open} disabled={disabled} onClick={onClick}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 3h4l.6 2.5 2 .9 2.3-1.3 2 3.4-1.8 1.8.2 2.3 2 1.6-2 3.5-2.5-.8-1.9 1.2-.3 2.9h-4l-.6-2.5-2-.9-2.3 1.3-2-3.4 1.8-1.8-.2-2.3-2-1.6 2-3.5 2.5.8 1.9-1.2Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
    <span>{label}</span>
  </button>
}
