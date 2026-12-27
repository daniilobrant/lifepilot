import {ask} from './dialog.tsx'
/** Produktbild: das ausgeschnittene Foto geht an Codex. Die Funktion gibt es nur, wenn Codex gewählt ist. */
export function confirmPainting(count = 1) {
  return ask({title:count===1?'Produktbild zeichnen lassen?':'Produktbilder zeichnen lassen?',action:'Senden',text:count === 1
    ? 'Codex (dein ChatGPT-Konto) zeichnet aus dem Foto ein Produktbild. Dafür wird das Foto des Teils übertragen. Das dauert etwa 40 Sekunden und nutzt dein Kontingent. Dein echtes Foto bleibt erhalten.'
    : `Codex (dein ChatGPT-Konto) zeichnet ${count} Produktbilder. Dafür werden die Fotos der Teile übertragen. Das dauert etwa ${Math.ceil(count/2)*40} Sekunden und nutzt dein Kontingent. Deine echten Fotos bleiben erhalten.`})
}
export function confirmPieces(count = 1) {
  return ask({title:'Teile erkennen lassen?',action:'Senden',text:`${count===1?'Das Foto':'Die '+count+' Fotos'} zum Erkennen aller Teile an dein gewähltes KI-Modell (Codex oder Claude) senden? Achte darauf, dass nur Kleidung zu sehen ist.`})
}
export function confirmImageTransfer(count = 1) {
  return ask({title:'Bild an dein KI-Modell senden?',action:'Senden',cancel:'Nur lokal erkennen',text:count === 1
    ? 'Das aufbereitete Bild zur Erkennung und zum Abgleich mit Produktfotos an dein gewähltes KI-Modell (Codex oder Claude) senden? Das kann dein Kontingent nutzen. Ohne Senden läuft nur die lokale Erkennung.'
    : `Die ${count} aufbereiteten Bilder zur Erkennung und zum Abgleich mit Produktfotos an dein gewähltes KI-Modell (Codex oder Claude) senden? Das kann dein Kontingent nutzen. Ohne Senden läuft nur die lokale Erkennung.`})
}
