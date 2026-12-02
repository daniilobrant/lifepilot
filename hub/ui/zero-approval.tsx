/** Freigabe-Bereich ohne offene Einträge: gleiche aufklappbare Karte wie die gefüllten Bereiche, damit alle Zeilen auf der Startseite einheitlich aussehen. */
export function ZeroApproval({title}:{title:string}) {
  return <details className="card settings mail-finance disclosure zero-approval" aria-label={title+', nichts offen'}>
    <summary><strong>{title}</strong><span className="count-badge">0 offen</span></summary>
    <p className="empty">Hier wartet gerade nichts auf dich.</p></details>
}
