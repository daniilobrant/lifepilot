/** Zeile für einen Freigabe-Bereich ohne offene Einträge, damit auf der Startseite alle Bereiche sichtbar bleiben. */
export function ZeroApproval({title}:{title:string}) {
  return <section className="card settings mail-finance zero-approval" aria-label={title+', nichts offen'}>
    <div className="zero-approval-row"><strong>{title}</strong><span className="count-badge">0 offen</span></div></section>
}
