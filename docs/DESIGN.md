# Design-Regeln

Gelten für jede Oberfläche auf Mac und iPhone, auch für alles, was neu dazukommt. Der Test `design-rules.test.ts` meldet die häufigsten Verstöße.

## Haltung

Klar und weiß: hellgrauer Grund, weiße Karten, Systemschrift, Grün nur für das Wichtigste. Erst das Nächste zeigen, Einzelheiten zuklappen. Jede Seite beantwortet eine Frage.

## Stufen

| Was | Werte |
| --- | --- |
| Schrift | `--fs-xs` 12, `--fs-sm` 13, `--fs-md` 15, `--fs-lg` 17, `--fs-xl` 22, `--fs-xxl` 34 |
| Ecken | `--r-sm` 8 für Knöpfe und Felder, `--r-md` 12, `--r-lg` 16 für Karten, `--r-full` nur für Auswahl-Chips, Zähler und runde Symbolknöpfe |
| Höhe | Mac: Knöpfe und Felder gleich hoch (`--h-md`). iPhone: mindestens 44 Punkt |

Felder auf dem iPhone nutzen `--fs-field` (16), sonst zoomt Safari beim Antippen. Keine freien Pixelwerte für Schrift. Keine Großbuchstaben-Überschriften.

## Abstände

Es gibt nur diese Stufen: `--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 24, `--s-6` 32, `--s-7` 48. `--s-0` (2) ist nur für winzige Etiketten und Kalenderzellen da. Freie Werte meldet der Test.

| Fall | Abstand |
| --- | --- |
| Text zum Rand einer Karte, eines Fensters oder Blatts | 16 |
| Karte zu Karte, untereinander und nebeneinander | 16 |
| Überschrift zum Inhalt darunter | 12 |
| Titel zur kleinen Zeile darunter | 4 |
| Zeile zu Zeile in einer Liste, mit Trennlinie dazwischen | 16 (8 darüber, 8 darunter) |
| Beschriftung zum Feld | 8 |
| Feld zu Feld | 16, am iPhone nebeneinander 8 |
| Knopf: Text zum Rand | 8 |
| Knopf zu Knopf in einer Gruppe | 4 |
| Filter-Chips | innen 12, dazwischen 4 |
| Dichte Bildraster ab drei Spalten (Einkauf, Schrank am iPhone) | 8 |
| Neuer Abschnitt auf einer Seite | 24 |

### Nichts überlappt, auch nicht in Safari

Zeilen mit umbrechendem Text sind Flex, kein Raster in einem Raster. Knöpfe in `.actions` bekommen keine feste `min-width`: Passen sie nicht in eine Zeile, rutscht einer nach unten. Beschriftungen kurz halten, vor allem im schmalen Chat. Neue Oberflächen mit langen Texten und nach dem Verkleinern des Fensters in Safari ansehen, nicht nur in Chrome.

### Knöpfe stehen immer nebeneinander

1. Zusammengehörige Knöpfe stehen in einer Reihe, auf Mac und iPhone, auch auf schmalen Bildschirmen. Nie untereinander, nie überlappend, nie zweizeilig.
2. Reihenfolge: Löschen links, Nebenaktion in der Mitte, grüne Hauptaktion rechts.
3. Wird es eng, wird der Text kürzer: „Entfernen“ statt „Von der Liste entfernen“. Höchstens drei Knöpfe je Reihe, der Rest gehört in ein Menü. Ausnahme ist die Seite eines Kleidungsstücks am iPhone mit zwei Reihen zu je zwei Knöpfen.
4. Filter-Chips sind Auswahlmarken, keine Knöpfe: am Mac dürfen sie in eine zweite Zeile laufen, am iPhone rollen sie seitlich.
5. Bausteine: am Mac `.actions`, am iPhone `.row2` (gleiche Reihe, Breite nach Text) oder `.twin` (zwei gleich breite).

### Welche Klasse bringt den Abstand schon mit

Karten `.card`, Formulare `FormWindow` und Blätter `.panel` haben alles eingebaut. Neue Bereiche setzen keine eigenen Innenabstände, sondern nutzen diese Bausteine. Abstand entsteht durch `gap` am Elternelement, nicht zusätzlich durch `margin` am Kind, sonst verdoppelt er sich.

## Farben haben eine Bedeutung

| Farbe | Bedeutung |
| --- | --- |
| Grün | Hauptaktion, ausgewählt, gut |
| Gelb/Amber | bald fällig, wartet auf dich |
| Rot | nur überfällig, Fehler, Löschen und Notrufnummern |
| Orange, Gelb, Grün als Marke | Arbeit, Uni, Freizeit |

**Ausnahme Wetter:** Die Wettersymbole haben eigene Töne (`--sky-sun`, `--sky-moon`, `--sky-cloud`, Regen in Blau). Sie stehen einmal in `hub/runtime/weather-shared.ts` und gelten für Mac und iPhone.

Farbe steht nie allein, daneben steht immer ein Wort oder Symbol.

## Bilder und Symbole im Urlaubsplaner

- **Fotos** nur dort, wo man etwas wiedererkennen soll: Stadt, Sehenswürdigkeiten und Gerichte. Quelle ist immer Wikimedia, Urheber und Lizenz stehen unter „Bildnachweise“. Ohne passendes Foto steht das Symbol der Kategorie, nie ein ähnliches Bild.
- **Symbole** für alles andere: Themen, Tagespunkte, Buchungen, Checkliste und Packliste. Zuordnung und Farbton stehen einmal in `hub/runtime/trip-symbols.ts` und gelten für Mac und iPhone.
- **Text** zuerst als kurze Zeile, die Erklärung auf Klick.

## Bausteine

| Aufgabe | Baustein Mac | Baustein iPhone |
| --- | --- | --- |
| Ansicht wechseln (2 bis 5) | `.segmented` | `seg()` |
| Filtern | Chips | `chips_()` |
| Formular | `FormWindow`, Fenster in der Mitte, höchstens 2 Spalten | Blatt von unten |
| Datum, Uhrzeit | `DateInput`, `TimeInput` | `input type=date/time` |
| Frist anzeigen | `DueDate`, `dueText` | `until()` |
| Aufklappen | `details` als Zeile mit Pfeil rechts | `fold()` |
| Fortschritt | `ProgressRing` | `bars()` |
| Nachfragen | `ask`, `removal`, `discard`, immer zwei gleich breite Knöpfe | Rückgängig-Meldung |
| Datei wählen | `FilePick` | eigener Knopf |
| Leerer Bereich | ein Satz und ein Knopf zum Anfangen | `emptyNext()` |
| Symbol | `Icon` | `icon()` |

## Formulare

1. Titel sagt, was entsteht: „Neue Aufgabe“. Der Knopf sagt, was passiert: „Anlegen“, „Speichern“.
2. Beschriftung über dem Feld, Beispiel als Platzhalter.
3. Pflichtfelder zuerst, seltene Angaben unter „Weitere Angaben“.
4. Unten rechts „Abbrechen“ und genau eine grüne Hauptaktion. Auf dem iPhone steht „Abbrechen“ oben rechts.
5. Ungespeicherte Eingaben gehen nie ohne Nachfrage verloren.

## Inhalte

- Emojis nur als Produktbild im Einkauf. Sonst Linien-Symbole.
- Fristen überall gleich: „3 Tage überfällig“, „Heute“, „Morgen“, danach das Datum.
- Zähler stehen neben dem Titel. Nullen und leere Gruppen fallen weg.
- Knöpfe bleiben einzeilig.
- Tag, Woche und Monat sind auf Mac und iPhone derselbe Umschalter. Die Woche hat am Mac immer ein Stundenraster, Ganztägiges steht darüber.
- Ein Hauptknopf je Ansicht. Aktualisieren, Prüfen und Importieren sind nie grün gefüllt.

## Karten, Zähler und Rückgängig

- Karten heben sich hell durch `--card-shadow` ab, dunkel und bei erhöhtem Kontrast durch `--card-line`. Karten in Karten und in Fenstern behalten die Linie und haben keinen Schatten.
- Farbig gefüllt ist auf der Startseite nur „Als Nächstes“. Alles andere bleibt weiß.
- Zähler zeigen nur, was heute wartet: fällige Aufgaben, neue wichtige Mails. Rot nur, wenn alles davon überfällig ist.
- Abhaken nutzt `TickBox` und bietet danach „Rückgängig“ an (`undo.tsx`, 8 Sekunden, auch ⌘Z). Neue Bereiche zum Abhaken ergänzen `undoFor`.

## Bewegung

- Jeder Knopf reagiert beim Berühren, nicht erst beim Loslassen (leichtes Nachgeben).
- Am iPhone folgen Blätter und das Zurückwischen dem Finger. Loslassen entscheidet nach Weg und Schwung, sonst federt es zurück.
- Neue Seiten kommen von rechts, die vorige von links. Reiter wechseln ohne Bewegung.
- Abhaken: Der Haken steht sofort und federt kurz (0,22 s), erst danach geht die Zeile. Am Mac kommt eine neue Seite mit 0,24 s und 8 px von unten.
- Federnd und kurz (bis 0,42 s), jederzeit unterbrechbar. Mit „Bewegung reduzieren“ entfällt die Bewegung.
- Text hat mindestens 4,5 : 1 Kontrast. Nebensächliches bekommt `--muted`, keine Durchsichtigkeit.

## Vor dem Ausliefern

Neue Ansichten im Beispielprofil ansehen: 1440 und 1024 Pixel breit, iPhone, hell und dunkel. Nichts läuft über, nichts überlappt.
