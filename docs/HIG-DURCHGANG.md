# Design-Durchgang nach Apples Human Interface Guidelines (18. Dezember 2026)

Geprüft mit dem Skill [apple-design](https://github.com/dickwu/apple-design-skill) (MIT, Stand `eb3fb3a`). Der Skill wurde vorher auf Hintertüren, Netzwerkzugriffe und versteckte Anweisungen geprüft: Er besteht aus Markdown-Anleitungen, Apples HIG-Texten und Wartungsskripten, führt selbst nichts aus und sendet nichts. Gemessen wurde im Demo-Profil (erfundene Daten) mit einem Prüfskript für Schriftgrößen, Kontrast, Tippflächen und Beschriftungen, hell und dunkel, am Mac (1440 px) und als iPhone (390 × 844 pt).

LifePilot ist am Mac eine Web-App im Browser und am iPhone eine Home-Bildschirm-App. Für beide gelten Apples Grundsätze und Grundlagen (Barrierefreiheit, Farbe, Schrift, Layout, Texte); die iPhone-App folgt zusätzlich den iOS-Mustern, weil sie sich wie eine iPhone-App anfühlen soll.

## Zusammenfassung

Vorher: **Kritische Befunde** (zu kleine Tippflächen, Text unter 11 pt am iPhone). Nachher: **Gut**. Keine kritischen Befunde mehr, Kontrast überall mindestens 4,5:1. Die Aufgabe von LifePilot ist „mein Alltag auf einen Blick, alles mit einem Tipp erledigt“; das Kennzeichen ist die ruhige, grün-warme Oberfläche mit den farbigen Bereichen (Arbeit, Uni, Freizeit) und der violetten 🔔-Zeile für Erinnerungen.

| Messwert | Mac vorher → nachher | iPhone vorher → nachher |
| --- | --- | --- |
| Text unter Mindestgröße (Mac 10 pt, iPhone 11 pt) | 0 → 0 | 37 → 0 |
| Kontrast unter 4,5:1 | 204 → 0 | 45 → 0 |
| Tippflächen unter Untergrenze (Mac 20, iPhone 28 pt) | 32 → 0 | 84 → 4¹ |

¹ Häkchen in Zeilen, die als Ganzes antippbar sind (Zeile 44 pt hoch).

## Kritisch (behoben)

- **Abhak-Kreise am iPhone 22–24 pt.** `accessibility.md › Mobility`: Bedienelemente ausreichend groß. Jetzt Tippfläche 44 pt, der Kreis bleibt optisch 26 pt.
- **Häkchen am Mac 18 px, Erinnerungszeilen im Monat 18 px hoch, „×“ an Profil-Chips 12 × 18 px.** Jetzt 22 px, 22 px und 24 × 24 px.
- **Text im iPhone-Monatsraster 9 pt.** `typography.md › Ensuring legibility`. Jetzt 11 pt; die Vorschau zeigt nur noch Titel (keine abgeschnittene Uhrzeit), Erinnerungen als 🔔 mit Anzahl. Antippen wählt wie im Apple-Kalender den Tag, die Einträge darunter öffnen sich in voller Größe.

## Verbesserungen (behoben)

- **Hoch: Grauer Text 4,46:1 im hellen Modus** (Seitenleiste, Segmente). `color.md › Inclusive color`. Mac `#515e56` (≥ 5,6:1), iPhone `#5a635d` (≥ 4,7:1); bei „Kontrast erhöhen“ noch dunkler.
- **Hoch: iPhone-Tableiste ohne Beschriftung.** `tab-bars.md › Best practices`: Tab-Beschriftungen helfen bei der Navigation. Jetzt Symbol plus Wort.
- **Mittel: Kopfknöpfe und Segmente 40 pt, aufklappbare Zeilen 34 pt.** Jetzt 44 pt.
- **Mittel: Schwebendes „+“ im Kalender.** Ein Android-Muster, das Inhalte verdeckte. `toolbars.md`: Aktionen der Ansicht gehören in die Leiste. Jetzt oben rechts neben Pilot und Zahnrad.
- **Mittel: Blatt wegwischen verwirft Eingaben ohne Nachfrage.** `sheets.md › Mobile`. Jetzt „Eingaben verwerfen?“, wenn etwas eingegeben wurde.
- **Mittel: Erscheinungsbild am Mac ohne Wahl immer hell.** `dark-mode.md › Best practices`. Jetzt folgt LifePilot ohne eigene Wahl dem Erscheinungsbild von macOS („Wie macOS“); hell oder dunkel lässt sich weiterhin fest wählen.
- **Niedrig: Fokus und Einstellungen der Bedienungshilfen.** Sichtbarer Tastaturfokus für alle Bedienelemente, „Transparenz reduzieren“ schaltet Unschärfe ab, „Kontrast erhöhen“ verstärkt Linien und grauen Text.

## Bewusst so gelassen

- **„Mehr“-Tab am iPhone.** `tab-bars.md` rät von Überlauf-Tabs ab. LifePilot hat aber mehr Bereiche, als in eine Tableiste passen; die fünf meistgenutzten bleiben direkt erreichbar, der Rest liegt sortiert unter „Mehr“.
- **Eigene Wahl hell/dunkel.** `dark-mode.md` rät davon ab; sie bleibt auf ausdrücklichen Wunsch, Standard ist jetzt das System.
- **Kleiner Text 11–13 pt** für Nebeninformationen (Datum, Quelle). Über dem Minimum, wie Apples Text-Stil „Caption“.

## Gestaltung (Craft)

Die Oberfläche hat einen eigenen Charakter (warme Flächen, Serif-Überschriften, ruhiges Grün) statt einer Vorlage; Farben stehen je für eine Sache (Bereich, Feiertag, Erinnerung). Signatur: die farbigen Bereichsleisten im Kalender und die violette Erinnerungszeile. Ein Element zum Weglassen fand sich im Monatsraster (Uhrzeiten in der Vorschau).

## Nachprüfung am 31. Dezember 2026 (Version 1.16.0)

- **Kontrast:** Zähler, Feiertage und Tage der Nachbarmonate lagen am iPhone knapp unter 4,5:1 und sind angehoben. Danach keine Unterschreitung mehr, hell und dunkel.
- **Tippflächen:** Kleine Textknöpfe haben eine größere Fläche. Ausgenommen ist ein Verweis im Fließtext.
- **Bewegung:** Knöpfe reagieren beim Berühren, Blätter und Seiten folgen dem Finger und lassen sich mitten in der Bewegung greifen. Mit „Bewegung reduzieren“ entfällt das. Regeln dazu stehen in [DESIGN.md](DESIGN.md).
- **Grenze:** Die Gesten sind im Browser mit simulierter Berührung geprüft, nicht auf einem echten iPhone.

## Wie wiederholen

Prüfskript und Demo-Profil liegen lokal (nicht im Repository): `demo-profile.sh` baut das Demo-Profil, `seed.mjs` füllt es mit erfundenen Daten, `audit-mac.mjs` und `audit-phone.mjs` messen. Neue Oberflächen werden vor der Auslieferung so geprüft.
