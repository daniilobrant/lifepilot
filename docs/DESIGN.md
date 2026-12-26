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

## Farben haben eine Bedeutung

| Farbe | Bedeutung |
| --- | --- |
| Grün | Hauptaktion, ausgewählt, gut |
| Gelb/Amber | bald fällig, wartet auf dich |
| Rot | nur überfällig, Fehler, Löschen |
| Orange, Gelb, Grün als Marke | Arbeit, Uni, Freizeit |

Farbe steht nie allein, daneben steht immer ein Wort oder Symbol.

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
| Nachfragen | `ask`, `removal`, `discard` | Rückgängig-Meldung |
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

## Vor dem Ausliefern

Neue Ansichten im Beispielprofil ansehen: 1440 und 1024 Pixel breit, iPhone, hell und dunkel. Nichts läuft über, nichts überlappt.

- **Kalender:** Tag, Woche und Monat sind auf Mac und iPhone derselbe Umschalter. Woche am Mac immer mit Stundenraster, Ganztägiges darüber.
- **Ein Hauptknopf je Ansicht:** Aktualisieren, Prüfen und Importieren sind nie grün gefüllt.
