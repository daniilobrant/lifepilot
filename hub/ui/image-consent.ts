export function confirmImageTransfer(count = 1) {
  return window.confirm(count === 1
    ? 'Das aufbereitete Bild zur Erkennung und zum Abgleich mit Produktfotos an dein gewähltes KI-Modell (Codex oder Claude) senden? Das kann dein Kontingent nutzen. Abbrechen verwendet nur die lokale Erkennung.'
    : `Die ${count} aufbereiteten Bilder zur Erkennung und zum Abgleich mit Produktfotos an dein gewähltes KI-Modell (Codex oder Claude) senden? Das kann dein Kontingent nutzen. Abbrechen verwendet nur die lokale Erkennung.`)
}
