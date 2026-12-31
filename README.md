# LifePilot 1.18.2

<p align="center"><strong>Ansicht wählen:</strong>&nbsp; 🌙 <strong>Dunkler Modus</strong> (diese Seite) &nbsp;·&nbsp; <a href="docs/README-HELL.md">☀️ Heller Modus</a></p>

LifePilot ist eine lokale macOS-App für persönliche Organisation, dazu eine iPhone-App für unterwegs. Startseite, Kalender, Aufgaben und Projekte greifen auf denselben SQLite-Datenbestand zu. Pilot hilft bei Rückfragen und bereitet Änderungsvorschläge vor, die du einzeln bestätigst.

[Zum Durchklicken](#zum-durchklicken) · [Installation](#installation) · [Funktionen am Mac](#funktionen-am-mac) · [iPhone-App](#iphone-app) · [Skills](docs/SKILLS.md) · [Entwicklungsverlauf](docs/ENTWICKLUNG.md) · [Sicherheit](docs/SICHERHEIT.md) · [Design-Durchgang](docs/HIG-DURCHGANG.md) · [Sicherheitsbericht](SECURITY_REPORT.md)

Alle Aufnahmen zeigen die fiktive Testperson Max Mustermann in einem getrennten Demo-Profil, im dunklen Design „Graphit“. Namen, Mails, Beträge, Orte und Depotwerte sind erfunden. Die Produktbilder für Kleidung und Düfte wurden für diese Demo erstellt. Klicke auf ein Bild, um es in voller Größe zu sehen.

## Zum Durchklicken

Probiere LifePilot direkt im Browser aus, ohne Installation. Beide Vorführungen nutzen die echte Oberfläche mit der Testperson Max Mustermann.

<table>
<tr>
<td width="72%" valign="top" align="center"><a href="https://daniilobrant.github.io/lifepilot/demo/?ansicht=mac&amp;design=dark"><img src="docs/screenshots/dunkel/00-vorfuehrung-mac.png" alt="Klickbare Vorführung der Mac-App"></a><br><strong><a href="https://daniilobrant.github.io/lifepilot/demo/?ansicht=mac&amp;design=dark">▶ Mac-Version öffnen</a></strong></td>
<td width="28%" valign="top" align="center"><a href="https://daniilobrant.github.io/lifepilot/demo/?ansicht=iphone&amp;design=dark"><img src="docs/screenshots/dunkel/00-vorfuehrung-iphone.png" alt="Klickbare Vorführung der iPhone-App"></a><br><strong><a href="https://daniilobrant.github.io/lifepilot/demo/?ansicht=iphone&amp;design=dark">▶ iPhone-Version öffnen</a></strong></td>
</tr>
</table>

- **Das geht:** alle Bereiche öffnen, Aufgaben und Erinnerungen abhaken, Termine und Artikel anlegen, im Kalender blättern, Pilot die Fragen zum Antippen stellen.
- **Das geht nur in der installierten App:** freie Nachrichten an Pilot, Google-Anbindung, Fotos und Aktualisierungen aus dem Internet.
- **Datenschutz:** Die Seite hat keinen Server und keine KI. Was du änderst, bleibt in deinem Browser und ist nach dem Neuladen weg.

## Funktionen am Mac

Die Reihenfolge folgt der linken Leiste der App.

### 1. Start

<a href="docs/screenshots/dunkel/01-start.png"><img src="docs/screenshots/dunkel/01-start.png" alt="Startseite mit nächstem Termin, Wetterkarte, Wochenübersicht, Fristen, Aufgaben und Freigaben"></a>

- **Begrüßung und Tagesbriefing:** Wochenübersicht mit den heutigen Terminen, Fristen und Abgaben der nächsten sieben Tage sowie Aufgaben ohne Datum, alle direkt abhakbar und mit „Rückgängig“ oder ⌘Z zurückzunehmen. Der nächste Termin steht oben mit Restzeit.
- **Wann muss ich los?** Direkt unter dem Datum: „Los um 14:30 zur Uni“ mit Weg und Verbindung. Abends steht dort die Aufstehzeit für morgen.
- **Wartet auf dein OK:** Pilot-Vorschläge, Mails mit Antwortbedarf (drei Antwortentwürfe auf Knopfdruck), Finanzvorschläge, Bestellungen und Bewerbungen aus Mails. Leere Bereiche sind in einer Zeile „Alles erledigt“ zusammengefasst.
- **Wichtige Nachrichten:** bis zu fünf Mails von echten Personen, je Absender die neueste.
- **Wetterkarte:** Symbol, Temperatur und Regen in Prozent Stunde für Stunde, Sonnenauf- und -untergang, sieben Tage auf Klick. Ort ist dein Wohnort, auf Reisen das Reiseziel. Quelle ist Open-Meteo mit der Vorhersage des Deutschen Wetterdienstes.
- **Morgen- und Abendbriefing:** um 7:30 Uhr und am Vorabend um 20 Uhr als Mac-Mitteilung, mit Losgehzeit, Fristen, Wetter und Aufstehzeit. Uhrzeiten änderbar, abschaltbar.
- **Sonntags Wochenrückblick und Ausblick:** erledigte Aufgaben und Termine der Woche, dazu Termine, Fristen, vollster Tag und Aufstehzeit am Montag.

### 2. Pilot-Chat

Pilot steht rechts neben jeder Seite. Aus einer einzigen Nachricht entstehen Termine, Aufgaben, Buchungen oder Listeneinträge; jeder Vorschlag wird einzeln bestätigt. Ein neuer Chat beginnt mit Startfragen zu jedem Bereich. Angetippte Fragen beantwortet der Mac sofort aus deinen Daten, ohne KI. Getippte Fragen, die eine feste Regel nicht sicher erkennt, liest das gewählte Modell.

<table>
<tr>
<td width="50%" valign="top"><strong>Mehrere Aufträge auf einmal</strong><br>Termin eintragen, Termin entfernen und Notenschnitt aus einer Nachricht.<br><a href="docs/screenshots/dunkel/15-pilot.png"><img src="docs/screenshots/dunkel/15-pilot.png" alt="Pilot-Chat mit einer Karte für drei Aufträge"></a></td>
<td width="50%" valign="top"><strong>Startfragen</strong><br>Eine alltagstaugliche Frage je Bereich, gruppiert nach Heute, Planen und Persönlich.<br><a href="docs/screenshots/dunkel/15b-pilot-startfragen.png"><img src="docs/screenshots/dunkel/15b-pilot-startfragen.png" alt="Neuer Chat mit Startfragen"></a></td>
</tr>
</table>

#### Was Pilot im Chat verknüpft

Pilot kennt ein kompaktes Verzeichnis deiner Daten und ordnet jede Nachricht dem passenden Bereich zu. Mehrere Anliegen in einer Nachricht werden getrennt vorgeschlagen und einzeln von dir bestätigt. Jeder Bereich ist mit den anderen verknüpft:

| Du schreibst … | Pilot bereitet vor … | Verknüpft mit |
| --- | --- | --- |
| „Zahnarzt am 3.12. um 10 Uhr“ | Kalendertermin mit Dauer, Kollisionsprüfung | Aufgaben, Freie Zeit, Projekte |
| „Jeden Dienstag 18 Uhr Volleyball“ | Terminserie mit Feiertagsausnahmen | Kalender, Freie Zeit |
| „Morgen präsentieren“, „Abgabe am 15.“ | Aufgabe mit Frist, optional mit Termin oder Projekt verlinkt | Kalender, Projekte, Frist-Wächter |
| „Wann habe ich diese Woche 2 Stunden?“ | Freie Zeitfenster aus Kalender und Fristen | Kalender, Aufgaben |
| „Füg der Bachelorarbeit den Schritt Literatur hinzu“ | Projektschritt mit Phase, Frist und Zeitblöcken | Aufgaben, Kalender |
| „12 € fürs Kino“, „Netflix kostet 13 €“ | Buchung oder Abo, Monatsübersicht, Abgleich doppelter Buchungen | Finanzen, PayPal, Posteingang |
| „Setz 5 Bananen und 500 g Mehl auf die Liste“, „Eier sind leer“ | Einkaufsliste mit Mengenabgleich zum Vorrat, nur die Fehlmenge kommt drauf | Vorrat, Rezepte, Belegscan |
| „Was koche ich mit meinem Vorrat?“ | Rezeptideen mit Fleisch, vegetarisch oder Zutatenwunsch; fehlende Zutaten auf die Liste | Vorrat, Einkauf |
| „Was ziehe ich zum Vorstellungsgespräch an?“ | Outfit aus dem Kleiderschrank mit Basisschicht, Farbpalette und Duft | Bewerbungen, Kalender, Urlaubsgarderobe |
| „Plan 4 Tage Lissabon im März“ | Reisevorschau, Zeitraum, Packliste, Garderobe | Kalender, Outfit, Finanzen |
| „Ich habe mich bei Bosch beworben“ | Bewerbungsstatus, Gespräch als Termin | Posteingang, Outfit, Aufgaben |
| „Die Jeans schicke ich zurück“ | Entscheidung je Artikel (behalten, für jemand anderen, Retoure), Kleiderschrank | Bestellungen, Posteingang, Finanzen |
| „Schau in meine Mails“ | Relevante Nachrichten mit Vorschlägen für Termine, Fristen, Bestellungen | Posteingang, Kalender, Aufgaben |
| „Verschieb das Kino auf Donnerstag“, „Fahrrad ist erledigt“ | Änderung mit neuem und bisherigem Stand, auch als Reihe; „Mach das rückgängig“ holt sie zurück | Kalender, Aufgaben, Erinnerungen |
| „Wie ist mein Schnitt?“, „Was brauche ich für 2,0?“ | Sofortige Antwort, die auf dem Mac bleibt | Unirechner |
| „Wann muss ich morgen los?“, „Plan mir morgen den Tag“ | Abfahrt mit Verbindung oder ein fertiger Tagesplan | Kalender, Planung, Wege |
| „Trag Kochen ein, lösch das Kino und wie wird das Wetter?“ | Eine Karte mit allen Teilen und „Alle übernehmen“ | alle Bereiche |
| „News aktualisieren“, „Aktuelle News?“ | Meldungen von heute; ist der Stand älter, holt Pilot zuerst neue | News |
| „Freitag 20 Uhr Kino im Filmhaus Freiburg“ | Termin mit gesuchtem Ort, Verkehrsmittel und aktueller Verbindung | Kalender, Wege |
| „Was steht heute an?“ | Antwort aus deinem Verzeichnis: eigene und Google-Termine, Fristen, Projektschritte | alle Bereiche |
| „Sintra statt Belém am 15.“ | Reiseänderung mit altem und neuem Text, erst nach „Ja“ gespeichert | Urlaubsplaner, Kalender |

**Rückfragen mit Kurzantworten.** Fehlt eine Angabe, stellt Pilot genau eine gezielte Frage und zeigt dazu anklickbare Antworten, etwa „Bis 16 Uhr“, „Bis 17 Uhr“ oder „Ja“ und „Nein“. „Etwas anderes …“ ist immer dabei und führt in das Eingabefeld. Ein Klick sendet die Antwort wie eine getippte Nachricht. Beginnt die Antwort ein neues Anliegen, bearbeitet Pilot es neu und übernimmt nichts aus der offenen Frage. Die Kurzantworten sind reiner Text, werden lokal geprüft und lösen nichts aus, was du nicht auch tippen könntest.

**Knöpfe aus deinen Daten.** Fragt Pilot „Welche Reise meinst du?“, „Welches Abo?“ oder „Welchen Termin?“, stehen deine echten Einträge als Knöpfe da, am Mac und am iPhone. Dazu Ja/Nein auch nach einem längeren Satz, Priorität, Kategorie, Wiederholung, Uhrzeit, Dauer und bei Zeiträumen zwei Datumsfelder.

**Pilot kennt deinen Kalender.** Für Fragen wie „Was steht heute an?“ bekommt Pilot neben den LifePilot-Terminen auch deine Google-Termine der nächsten acht Wochen, nur mit Titel und Uhrzeit. Steht etwas nicht in deinen Daten, sagt Pilot das offen, statt es zu bestätigen, und bietet an, es einzutragen.

### 3. Kalender

<a href="docs/screenshots/dunkel/02-kalender.png"><img src="docs/screenshots/dunkel/02-kalender.png" alt="Monatskalender mit Terminen nach Bereichen"></a>

**Neuer Termin über das „+“** (wie im Apple Kalender): Titel, Ort (Name, Adresse oder Google-Maps-Link), ganztägig oder Beginn und Ende, Wiederholen (täglich, an Werktagen, wöchentlich, bis zu einem Datum), Hinweis 1 und 2 als Mitteilung, Startpunkt und Verkehrsmittel für den Weg, Kategorie und Notiz. Weiteres steht in aufklappbaren Bereichen. Dasselbe „+“ legt auch Erinnerungen an.

- Tag und Woche mit Uhrzeiten im Raster, dazu die Monatsansicht. Serientermine mit Feiertagsausnahmen, Feiertage des Wohnorts, freie Zeit finden.
- **Wann muss ich los?** für heute und morgen. Online-Termine (Teams, Zoom, Anruf) brauchen keinen Weg; bei Bus und Bahn kommt die echte Verbindung samt Fußweg, Linie und Umstieg. Ist die erste Losgehzeit vorbei, zählt der nächste Termin am selben Ort.
- **Terminvorschläge aus Mails:** Überschneidungen werden genannt und erst nach zweiter Bestätigung eingetragen; Teams-, Zoom- und Outlook-Einladungen kommen mit Beitritts-Link.

<table>
<tr>
<td width="50%" valign="top"><strong>Wann muss ich los?</strong><br>Losgehzeit mit Verbindung, Aufstehzeit für morgen.<br><a href="docs/screenshots/dunkel/28-wann-muss-ich-los.png"><img src="docs/screenshots/dunkel/28-wann-muss-ich-los.png" alt="Karte Wann muss ich los über dem Kalender"></a></td>
<td width="50%" valign="top"><strong>Terminvorschläge</strong><br>Aus Mails abgeleitete Termine, Fristen und Aufgaben, einzeln oder gesammelt übernehmen.<br><a href="docs/screenshots/dunkel/05b-mailvorschlaege.png"><img src="docs/screenshots/dunkel/05b-mailvorschlaege.png" alt="Aufgeklappte Terminvorschläge unter dem Kalender"></a></td>
</tr>
</table>

### 4. Aufgaben

<a href="docs/screenshots/dunkel/03-aufgaben.png"><img src="docs/screenshots/dunkel/03-aufgaben.png" alt="Aufgaben in Uni, Privat und Arbeit, jede mit Frist"></a>

Aufgaben aus Projekten, Bewerbungen, Reisen und eigenen Einträgen in drei Spalten Uni, Privat und Arbeit. Jede Aufgabe hat eine Frist (neue Aufgaben schlagen eine Woche vor), sortiert nach Frist, mit Priorität und Quelle; ältere Aufgaben ohne Frist zeigen „Frist setzen“. Rückgabe- und Kündigungsfristen stehen unter Erinnerungen.

### 5. Erinnerungen (im Kalender)

<a href="docs/screenshots/dunkel/32-erinnerungen.png"><img src="docs/screenshots/dunkel/32-erinnerungen.png" alt="Erinnerungen nach Überfällig, Heute, Morgen, Nächste 7 Tage und Später"></a>

Für Dinge, die man nicht vergessen darf, aber nicht als Termin haben will: Vitamine nehmen, Prüfungsanmeldung, Abo kündigen, Retoure abgeben. Kein eigener Bereich, sondern eine eigene Kategorie im Kalender (🔔, violett): direkt am Tag abhaken, antippen zum Bearbeiten, das „+“ oben im Kalender (Auswahl Termin oder Erinnerung) und darunter „Alle Erinnerungen“ nach Listen. Auf der Startseite stehen die Erinnerungen der nächsten sieben Tage.

- **Vier Listen**, am Titel automatisch erkannt: 💊 Gesundheit, 🎓 Uni & Prüfungen, 📄 Verträge & Geld, 📦 Bestellungen & Alltag.
- **Einfaches Formular:** vorne nur Titel, Tag und Uhrzeit. Aufklappbar: Hinweis 1 und Hinweis 2 (5 Minuten bis 1 Woche vorher), Wiederholen (täglich, wöchentlich, monatlich), Liste, Frist und Notiz.
- **Alles verbunden:** Rückgabefristen aus dem Bestellungstracker („Retoure abgeben · Shop“) und Kündigungsfristen aus Finanzen & Abos erscheinen automatisch und erledigen sich, wenn die Retoure abgegeben oder das Abo beendet ist. Erinnerungen aus der App „Erinnerungen“ am Mac werden übernommen (nur lesend, einmalige macOS-Erlaubnis); dort erledigt, verschwinden sie auch hier. Terminserien wie „Vitamine nehmen“ aus dem Google- oder Mac-Kalender werden eine wiederkehrende Erinnerung statt vieler Termine.
- **Im Kalender** als schmale violette Zeile mit 🔔 oben am Tag, ohne Zeitblock und ohne freie Zeit zu blockieren; auf der Startseite unter „Heute nicht vergessen“ und im Widget.
- **Pilot-Chat:** „Erinner mich morgen um 9 an die Prüfungsanmeldung“ legt sie direkt an, auch als Serie („jeden Montag um 7 Uhr Müll rausbringen“). Fehlt Tag oder Uhrzeit, fragt Pilot gezielt nach, mit Knöpfen wie „Morgen“ oder „Um 09:00 Uhr“.
- **Mitteilungen ans iPhone:** zur Uhrzeit (ohne Uhrzeit um 9 Uhr), zu Hinweis 1 und 2 (Fristen anfangs 3 Tage und 1 Tag vorher), einmal Nachfassen nach 2 Stunden und gesammelt im Morgenbriefing.

<table>
<tr>
<td width="50%" valign="top"><strong>Neue Erinnerung</strong><br>Titel, Tag, Uhrzeit; Hinweise und Wiederholung aufklappbar.<br><a href="docs/screenshots/dunkel/32b-erinnerung-neu.png"><img src="docs/screenshots/dunkel/32b-erinnerung-neu.png" alt="Formular Neue Erinnerung mit Hinweis 1 und 2"></a></td>
<td width="50%" valign="top"><strong>Ort &amp; Weg im Termin</strong><br>Ort aus dem Kalender übernehmen oder suchen (Name, Adresse, Google-Maps-Link), Startpunkt Zuhause, Arbeit oder ein anderer Ort.<br><a href="docs/screenshots/dunkel/33-ort-und-weg.png"><img src="docs/screenshots/dunkel/33-ort-und-weg.png" alt="Termin mit aufgeklapptem Bereich Ort und Weg"></a></td>
</tr>
</table>

### 6. Posteingang

<a href="docs/screenshots/dunkel/05-posteingang.png"><img src="docs/screenshots/dunkel/05-posteingang.png" alt="Posteingang mit wichtigen Nachrichten und Kategorien"></a>

Relevante Nachrichten der letzten sieben Tage, per Klick nach Kategorie gefiltert, mit Begründung, warum sie wichtig sind, und Vorschlägen für Folgeaktionen. Falsche Zuordnungen lassen sich per Stift korrigieren.

### 7. News

<table>
<tr>
<td width="50%" valign="top"><strong>News-Briefing</strong><br>Je Bereich drei bis fünf Meldungen, zugeklappt nur die Schlagzeile, aufgeklappt die Einordnung mit Quelle.<br><a href="docs/screenshots/dunkel/22-news.png"><img src="docs/screenshots/dunkel/22-news.png" alt="News-Briefing mit Kacheln"></a></td>
<td width="50%" valign="top"><strong>News-Einstellungen</strong><br>Ein kleiner Fragebogen je Bereich mit Schwerpunkten und Freitext.<br><a href="docs/screenshots/dunkel/22b-news-einstellungen.png"><img src="docs/screenshots/dunkel/22b-news-einstellungen.png" alt="Einstellungen für das News-Briefing"></a></td>
</tr>
</table>

### 8. Projekte und Unirechner

<a href="docs/screenshots/dunkel/04-projekte.png"><img src="docs/screenshots/dunkel/04-projekte.png" alt="Projekte im Reiter Uni mit Phasen und Fortschritt"></a>

Projekte in den Reitern Uni, Arbeit und Privat plus Archiv, mit Phasen, Checkpoints, Fristen und Fortschritt. Im Reiter Uni steht der Unirechner.

<table>
<tr>
<td width="50%" valign="top"><strong>Unirechner</strong><br>Aktueller Schnitt mit Ziel, Semester zugeklappt, „Noten durchspielen“ ohne die echten Noten zu ändern.<br><a href="docs/screenshots/dunkel/25-unirechner.png"><img src="docs/screenshots/dunkel/25-unirechner.png" alt="Unirechner mit Schnitt und Semestern"></a></td>
<td width="50%" valign="top"><strong>Kurse verschieben und wählen</strong><br>Kurse in ein anderes Semester verschieben, Freimodule selbst belegen.<br><a href="docs/screenshots/dunkel/25b-unirechner-kurse.png"><img src="docs/screenshots/dunkel/25b-unirechner-kurse.png" alt="Unirechner mit verschobenem Kurs"></a></td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top"><strong>Studienplan aus der Prüfungsordnung</strong><br>Kurse, Credits und Regeln aus der öffentlichen Prüfungsordnung, Auslandssemester mit eigenem Schnitt.<br><a href="docs/screenshots/dunkel/25c-unirechner-studienplan.png"><img src="docs/screenshots/dunkel/25c-unirechner-studienplan.png" alt="Studienplan im Unirechner"></a></td>
<td width="50%"></td>
</tr>
</table>

### 9. Bewerbungen

<a href="docs/screenshots/dunkel/11-bewerbungen.png"><img src="docs/screenshots/dunkel/11-bewerbungen.png" alt="Bewerbungstracker nach Status"></a>

Bewerbungen nach Status, Gespräche als Termine, Vorschläge aus Mails, dazu Stellensuche und ein Generator für Anschreiben und Lebenslauf (Deutsch oder Englisch, als Text, Word oder PDF).

<table>
<tr>
<td width="50%" valign="top"><strong>Stellensuche</strong><br>Passende Stellen per Klick oder per Stellen-Link.<br><a href="docs/screenshots/dunkel/14-stellen.png"><img src="docs/screenshots/dunkel/14-stellen.png" alt="Stellensuche mit Treffern"></a></td>
<td width="50%" valign="top"><strong>Anschreiben und Lebenslauf</strong><br>Sprache und Ausgabe vorab wählen, fehlende Details werden nachgefragt.<br><a href="docs/screenshots/dunkel/13-stellen-generator.png"><img src="docs/screenshots/dunkel/13-stellen-generator.png" alt="Bewerbung vorbereiten"></a></td>
</tr>
</table>

### 10. Urlaubsplaner

<a href="docs/screenshots/dunkel/08-reise.png"><img src="docs/screenshots/dunkel/08-reise.png" alt="Reiseplan Lissabon mit Tagesplan"></a>

Reisevorschau für Städte, Regionen und Inseln, freie Reisezeiträume, Anreise, Unterkunft, Tagesplan, Tipps und Buchungen. Zu jeder Stadt stehen alle wichtigen Sehenswürdigkeiten mit Foto und kurzer Beschreibung bereit und kommen mit einem Klick in den Reiseplan. Gerichte haben ebenfalls Fotos, jedes Thema hat sein Symbol, Notruf und Rettungsdienst stehen rot unter Sicherheit und Gesundheit. Ein Übersetzer liefert Sätze mit Aussprache, auch im Pilot-Chat. Buchungsbestätigungen erkennt LifePilot in den E-Mails und trägt Unterkunft, Adresse und Zeiten ein, Unterlagen hängst du als PDF oder Foto an. Termine lassen sich in den Google-Kalender übernehmen. Im Pilot-Chat planst du eine gespeicherte Reise um: Tagespunkte per Stichwort verschieben („Altstadt lieber am 14. nachmittags“), ändern, löschen oder Tage umbenennen. Tagestitel und Texte passen sich an, gespeichert wird erst nach deinem „Ja“.

<table>
<tr>
<td width="50%" valign="top"><strong>Sehenswürdigkeiten</strong><br>Alle wichtigen Orte mit Foto, Dauer und Karte, per Klick im Reiseplan.<br><a href="docs/screenshots/dunkel/08d-reise-sehenswuerdigkeiten.png"><img src="docs/screenshots/dunkel/08d-reise-sehenswuerdigkeiten.png" alt="Sehenswürdigkeiten in Lissabon mit Fotos"></a></td>
<td width="50%" valign="top"><strong>Nützliche Sätze</strong><br>Übersetzer mit Aussprache und Sätze nach Kategorien.<br><a href="docs/screenshots/dunkel/08e-reise-saetze.png"><img src="docs/screenshots/dunkel/08e-reise-saetze.png" alt="Nützliche Sätze mit Übersetzer"></a></td>
</tr>
<tr>
<td width="50%" valign="top"><strong>Vorbereitung und Packliste</strong><br>Checkliste und Packliste zum Abhaken, auch am iPhone.<br><a href="docs/screenshots/dunkel/08b-reise-vorbereitung.png"><img src="docs/screenshots/dunkel/08b-reise-vorbereitung.png" alt="Reisevorbereitung mit Checkliste"></a></td>
<td width="50%" valign="top"><strong>Karten für Google My Maps</strong><br>Orte nach Kategorien als CSV, ZIP oder KML.<br><a href="docs/screenshots/dunkel/08c-reise-karten.png"><img src="docs/screenshots/dunkel/08c-reise-karten.png" alt="Kartenexport einer Reise"></a></td>
</tr>
</table>

### 11. Finanzen & Abos

<a href="docs/screenshots/dunkel/07-finanzen.png"><img src="docs/screenshots/dunkel/07-finanzen.png" alt="Monatsübersicht mit Einnahmen, Ausgaben und Abos"></a>

Monatsübersicht mit festem Einkommen als Grundlage, Fixkosten, Abos, Sparplan und Ausgaben nach Kategorien, PayPal-Abgleich und Vorschläge aus Mails. Daneben das Depot mit Positionen, Verlauf, Aufteilung nach Branche und Schlagzeilen.

<table>
<tr>
<td width="50%" valign="top"><strong>Abo-Prüfung</strong><br>Pilot sucht günstigere Tarife; gekündigt oder gebucht wird nichts.<br><a href="docs/screenshots/dunkel/07b-abo-pruefung.png"><img src="docs/screenshots/dunkel/07b-abo-pruefung.png" alt="Abo-Prüfung mit Tarifalternative"></a></td>
<td width="50%" valign="top"><strong>Finanz-Einstellungen</strong><br>Sparplan, Sparquote, Notgroschen, Zahltag, Sparziele und Monatslimits.<br><a href="docs/screenshots/dunkel/07c-sparplan.png"><img src="docs/screenshots/dunkel/07c-sparplan.png" alt="Finanz-Einstellungen"></a></td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top"><strong>Depot</strong><br>Depotwert, Gewinn und Verlust, Verlauf und Positionen (Beispielwerte).<br><a href="docs/screenshots/dunkel/23-depot.png"><img src="docs/screenshots/dunkel/23-depot.png" alt="Depot mit Diagrammen"></a></td>
<td width="50%" valign="top"><strong>Schlagzeilen und Ausblick</strong><br>Meldungen zu den Positionen; gesendet werden nur Namen, nie Beträge.<br><a href="docs/screenshots/dunkel/23b-depot-news.png"><img src="docs/screenshots/dunkel/23b-depot-news.png" alt="Depot-Schlagzeilen"></a></td>
</tr>
</table>

### 12. Vorrat & Einkauf

<a href="docs/screenshots/dunkel/10-einkauf.png"><img src="docs/screenshots/dunkel/10-einkauf.png" alt="Einkaufsliste nach Warengruppen"></a>

Einkaufsliste nach Abteilungen in der Reihenfolge, in der man durch den Laden läuft, mit Schnellsuche über 400 Artikel, Vorrat mit Lagerort und Bestand, eigene Rezepte mit Portionsrechner, Belegscan und Rezeptideen. Fehlende Zutaten wandern mit einem Klick auf die Liste. Schreibst du Pilot „Setz 5 Bananen auf die Liste“, vergleicht LifePilot mit dem Vorrat: Sind 2 da, kommen 3 auf die Liste; ist genug da, steht es unter „Im Vorrat“, und ein Knopf „Alle auf die Liste, auch vorhandene“ setzt es trotzdem drauf.

<table>
<tr>
<td width="50%" valign="top"><strong>Mein Vorrat</strong><br>Bestand nach Kategorien und Lagerort pflegen.<br><a href="docs/screenshots/dunkel/18-vorrat.png"><img src="docs/screenshots/dunkel/18-vorrat.png" alt="Vorrat nach Kategorien"></a></td>
<td width="50%" valign="top"><strong>Meine Rezepte</strong><br>Portionen umstellen, Zutatenstatus folgt dem Vorrat.<br><a href="docs/screenshots/dunkel/19-rezepte.png"><img src="docs/screenshots/dunkel/19-rezepte.png" alt="Rezeptliste"></a></td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top"><strong>Einstellungen</strong><br>Ernährung, Haushalt, Allergien und Abneigungen für Rezeptvorschläge.<br><a href="docs/screenshots/dunkel/24-vorrat-einstellungen.png"><img src="docs/screenshots/dunkel/24-vorrat-einstellungen.png" alt="Einstellungen Vorrat und Einkauf"></a></td>
<td width="50%"></td>
</tr>
</table>

### 13. Outfit-Assistent

<a href="docs/screenshots/dunkel/16-styling.png"><img src="docs/screenshots/dunkel/16-styling.png" alt="Styling-Studio mit Outfit-Vorschlag"></a>

Outfits nach Anlass, Tageszeit und Wetter aus dem eigenen Kleiderschrank, mit Basisschicht, Farbpalette und passendem Duft. Das Outfit des Tages steht schon bereit, einzelne Teile tauschst du mit einem Klick. Ein Foto mit mehreren Teilen genügt zum Ablegen, und aus einem Handyfoto wird auf Wunsch ein sauberes Produktbild. Dazu Looks, Urlaubsgarderobe, Düfte und Verkaufsentwürfe.

<table>
<tr>
<td width="50%" valign="top"><strong>Kleiderschrank</strong><br>Kleidung mit Bildern, Kategorien, Farben und Passform.<br><a href="docs/screenshots/dunkel/09-kleiderschrank.png"><img src="docs/screenshots/dunkel/09-kleiderschrank.png" alt="Kleiderschrank"></a></td>
<td width="50%" valign="top"><strong>Meine Looks</strong><br>Kombinationen und eigene Outfit-Fotos.<br><a href="docs/screenshots/dunkel/17-looks.png"><img src="docs/screenshots/dunkel/17-looks.png" alt="Gespeicherte Looks"></a></td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top"><strong>Urlaubsgarderobe</strong><br>Packauswahl aus dem Schrank für eine Reise.<br><a href="docs/screenshots/dunkel/20-urlaubsgarderobe.png"><img src="docs/screenshots/dunkel/20-urlaubsgarderobe.png" alt="Urlaubsgarderobe"></a></td>
<td width="50%" valign="top"><strong>Parfüm und Düfte</strong><br>Die KI trägt Anlass, Jahreszeit, Intensität und Duftnoten ein.<br><a href="docs/screenshots/dunkel/14-duefte.png"><img src="docs/screenshots/dunkel/14-duefte.png" alt="Duftsammlung"></a></td>
</tr>
</table>

<table>
<tr>
<td width="50%" valign="top"><strong>Verkaufen</strong><br>Verkaufsentwurf mit Zustand, Preisrahmen und Inseratstext.<br><a href="docs/screenshots/dunkel/21-verkaufen.png"><img src="docs/screenshots/dunkel/21-verkaufen.png" alt="Verkaufsentwurf"></a></td>
<td width="50%"></td>
</tr>
</table>

### 14. Bestellungstracker

<a href="docs/screenshots/dunkel/06-bestellungen.png"><img src="docs/screenshots/dunkel/06-bestellungen.png" alt="Bestellungen mit Lieferstatus und Artikeln"></a>

Lieferstatus, Rückgabefristen und Entscheidungen je Artikel, Erstattungen und Übernahme in den Kleiderschrank.

- **Behalten, zurückschicken oder „Behalten, nicht für mich“:** Für jemand anderen Bestelltes wird gebucht, kommt aber nicht in deinen Kleiderschrank. „Doch in meinen Kleiderschrank“ macht es rückgängig.
- **Rückgabefrist automatisch:** aus einer Frist in der Mail, aus der Rückgabedauer im Mailtext („30 Tage Rückgaberecht“), aus der üblichen Regel großer Shops oder einmal per Websuche nur mit dem Shopnamen, jeweils ab dem Lieferdatum. Unter der Frist steht, woher sie kommt; sie lässt sich jederzeit ändern, eigene Eingaben bleiben.
- **Frist in den Kalender:** Mit einem Haken trägt LifePilot drei Tage vor Fristende „Retoure abgeben · Shop“ in den Kalender ein und schickt an dem Tag eine Mitteilung aufs iPhone. Ist alles zurückgegeben oder behalten, verschwindet der Termin von selbst.

### 15. Skills

<a href="docs/screenshots/dunkel/12-skills.png"><img src="docs/screenshots/dunkel/12-skills.png" alt="Übersicht der Skills"></a>

Unter Einstellungen → Skills: alle Pilot-Skills und Abläufe mit Modell, sortiert wie die linke Leiste. [Liste der Skills](docs/SKILLS.md)

### 16. Einstellungen

<a href="docs/screenshots/dunkel/13-einstellungen.png"><img src="docs/screenshots/dunkel/13-einstellungen.png" alt="Profil der fiktiven Testperson"></a>

Profil (alle Angaben freiwillig und lokal), Planung, Erscheinungsbild, Verbindungen zu Google und KI-Anbieter sowie der iPhone-Zugriff.

**Tägliche Sicherung:** LifePilot sichert den Datenbestand jeden Tag selbst und prüft die Kopie. Es bleiben sieben Tage und vier Wochenstände, nur auf dem eigenen Mac. Wiederhergestellt wird im Terminal. Stand und Anleitung stehen unter Einstellungen → Allgemein → Datensicherung.

**Suche mit ⌘K:** findet Bereiche und Einträge, von Aufgaben über Reisen und Bestellungen bis zu Rezepten und Kleidung.

<a href="docs/screenshots/dunkel/13b-ki-modelle.png"><img src="docs/screenshots/dunkel/13b-ki-modelle.png" alt="KI-Modelle je Bereich wählen"></a>

KI-Modelle: Claude oder ChatGPT antippen, LifePilot belegt vier Bereiche vor, jeder lässt sich einzeln ändern.

<table>
<tr>
<td width="50%" valign="top"><strong>Planung</strong><br>Wochenrhythmus, Orte mit Fahrzeit, bei Bus und Bahn eine feste Einstiegshaltestelle, Morgenroutine und Uhrzeiten der Briefings.<br><a href="docs/screenshots/dunkel/27-planung.png"><img src="docs/screenshots/dunkel/27-planung.png" alt="Planung mit Orten, Haltestelle und Briefing"></a></td>
<td width="50%" valign="top"><strong>Erscheinungsbild</strong><br>Hell oder dunkel „Graphit“, mit „Anwenden“ bestätigen.<br><a href="docs/screenshots/dunkel/26c-erscheinungsbild.png"><img src="docs/screenshots/dunkel/26c-erscheinungsbild.png" alt="Auswahl des Erscheinungsbilds"></a></td>
</tr>
</table>

## iPhone-App

LifePilot fürs iPhone: eine verschlüsselte Kopie deiner Daten, die der Mac auf Knopfdruck erzeugt. Sie kommt nur über dein eigenes Tailscale-Netz aufs Handy, bleibt offline nutzbar und sieht aus wie die Mac-App, hell und dunkel. Kein Export, keine Cloud, kein Konto bei einem weiteren Dienst.

### Was die App kann

- **Start:** Wetter Stunde für Stunde (Wohnort oder Reiseziel), „Unterwegs“ mit Losgehzeit und Bus- und Bahnverbindung, nächster Termin, heute fällige Fristen, überfällige und kommende Aufgaben; sonntags Wochenrückblick und Ausblick.
- **Kalender:** Tag, Woche und Monat; an Terminen steht „los 14:30“. Das „+“ unten rechts fragt „Termin oder Erinnerung“; ein neuer Termin hat dieselben Felder wie am Mac und gilt sofort (ohne Verbindung beim nächsten Abgleich). Eigene Termine abschließen, umbenennen oder entfernen; Google-Termine über „Mit Pilot ändern“. Unter „Ort & Weg“ Ort suchen (Name, Adresse oder Google-Maps-Link), Startpunkt und Verkehrsmittel wählen.
- **Aufgaben:** Uni, Privat und Arbeit zum Umschalten; anlegen mit Frist, Frist ändern, abhaken.
- **Erinnerungen:** im Kalender als violette Zeile mit 🔔 und Haken, über das „+“ im Kalender, auf der Startseite die nächsten sieben Tage; dieselben vier Listen, Hinweis 1 und 2 und Wiederholung wie am Mac. Antippen einer Mitteilung öffnet sie direkt.
- **News:** das zuletzt erstellte Briefing mit Quellen.
- **Mehr:** Urlaubsplaner, Projekte, Bewerbungen, Posteingang, Einkauf, Bestellungen mit Produktbildern und Finanzen mit Ausgaben und Depot, alles bearbeitbar wie am Mac, nur kompakter.
- **Einkauf und Vorrat:** Liste nach Abteilungen in Laufrichtung durch den Laden, Menge mit Einheit zum Auswählen (aus „Knoblauch“ wird „Stück“), Kategorie, Mindesthaltbarkeit, „Einkauf beenden“ wandert in den Vorrat.
- **Suche:** ein Feld für Termine, Aufgaben, Projekte, Bestellungen und mehr.
- **Outfit-Assistent:** Outfit des Tages auf der Startseite, Looks für Anlass, Termin und Wetter erstellen und speichern, Teile per Foto, Name oder Link ablegen, Koffer packen, Düfte pflegen und Kleidung mit Preisvorschlag und Inseratstext verkaufen.
- **Bestellungen:** behalten, für jemand anderen behalten, zurückschicken, Rückgabefrist ändern.
- **Pilot-Chat:** Symbol oben rechts. Schreiben, Sprachnachricht, Datei, Foto oder Kassenbon anhängen, Rückfragen per Knopf beantworten und Änderungen bestätigen, auch Reiseänderungen mit Ja/Nein. Ist eine Antwort fertig, kommt eine Mitteilung.
- **Widget „Heute“:** für den Home-Bildschirm oder die Heute-Ansicht, siehe unten.
- **Unirechner:** Schnitt, Ziel, Notenverlauf und Kurse; Noten eintragen. Anfangs aus, Freigabe am Mac unter Einstellungen → iPhone.
- **Offline:** Einkaufen, Outfits aus vorbereiteten Looks, Kalender, Aufgaben, Finanzen und alle übrigen Bereiche funktionieren mit dem letzten Stand. Fotos von Kassenbons und Kleidung werden verschlüsselt aufgehoben. Den Mac brauchen nur Pilot-Chat, Diktat sowie Orts- und Produktsuche. Änderungen warten und gehen automatisch an den Mac, sobald er erreichbar ist. Der Abgleich läuft unsichtbar im Hintergrund; eine neue App-Version lädt sich beim Öffnen selbst.
- **Code-Sperre:** einzelne Bereiche nur mit Code lesbar, am Mac wählbar.
- **Schwaches Netz:** Antwortet der Mac nicht, startet die App nach wenigen Sekunden aus ihrer Kopie.
- **Bedienung:** Blätter und Seiten folgen dem Finger, vom linken Rand zurück, seitlich wischen für Reiter; mit „Bewegung reduzieren“ bleibt es ruhig; jeder Tab behält seinen Verlauf. Einstellungen nach Persönlich (Profil und Planung wie am Mac), Mitteilungen (je Art ein- und ausschaltbar, Ruhezeit), App, Verbindung sowie Schutz & Info sortiert. Änderungen gehen sofort an den Mac oder, ohne Verbindung, beim nächsten Abgleich.

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p17-erinnerungen.png"><img src="docs/screenshots/dunkel/p17-erinnerungen.png" alt="iPhone Erinnerungen" width="260"></a><br><sub><strong>Erinnerungen</strong><br>vier Listen, Abhaken, Serien</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p18-erinnerung-neu.png"><img src="docs/screenshots/dunkel/p18-erinnerung-neu.png" alt="iPhone neue Erinnerung" width="260"></a><br><sub><strong>Neue Erinnerung</strong><br>Hinweis 1 und 2, Wiederholen</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p19-ort-und-weg.png"><img src="docs/screenshots/dunkel/p19-ort-und-weg.png" alt="iPhone Termin mit Ort und Weg" width="260"></a><br><sub><strong>Ort &amp; Weg</strong><br>suchen oder Maps-Link</sub></td></tr>
</table>

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p20-mitteilungen.png"><img src="docs/screenshots/dunkel/p20-mitteilungen.png" alt="iPhone Mitteilungen je Art" width="260"></a><br><sub><strong>Mitteilungen</strong><br>je Art, mit Ruhezeit</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p21-profil.png"><img src="docs/screenshots/dunkel/p21-profil.png" alt="iPhone Profil bearbeiten" width="260"></a><br><sub><strong>Profil</strong><br>alle Angaben wie am Mac</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p12-einstellungen.png"><img src="docs/screenshots/dunkel/p12-einstellungen.png" alt="iPhone Einstellungen" width="260"></a><br><sub><strong>Einstellungen</strong><br>nach Kategorien sortiert</sub></td></tr>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p23-outfit.png"><img src="docs/screenshots/dunkel/p23-outfit.png" alt="iPhone Outfit" width="260"></a><br><sub><strong>Outfit</strong><br>Looks mit Begründung und Duft</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p22-kleiderschrank.png"><img src="docs/screenshots/dunkel/p22-kleiderschrank.png" alt="iPhone Kleiderschrank" width="260"></a><br><sub><strong>Kleiderschrank</strong><br>Foto, Name oder Link</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p24-verkaufen.png"><img src="docs/screenshots/dunkel/p24-verkaufen.png" alt="iPhone Verkaufen" width="260"></a><br><sub><strong>Verkaufen</strong><br>Preis und fertiges Inserat</sub></td></tr>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p25-unirechner.png"><img src="docs/screenshots/dunkel/p25-unirechner.png" alt="iPhone Unirechner" width="260"></a><br><sub><strong>Unirechner</strong><br>Schnitt, Verlauf, Noten eintragen</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p26-offline.png"><img src="docs/screenshots/dunkel/p26-offline.png" alt="iPhone ohne Verbindung" width="260"></a><br><sub><strong>Ohne Verbindung</strong><br>Fotos und Änderungen warten</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p07-einkauf.png"><img src="docs/screenshots/dunkel/p07-einkauf.png" alt="iPhone Einkaufsliste nach Abteilungen" width="260"></a><br><sub><strong>Einkaufsliste</strong><br>nach Abteilungen im Laden</sub></td></tr>
</table>

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p14-chat.png"><img src="docs/screenshots/dunkel/p14-chat.png" alt="iPhone Pilot-Chat mit Antwortknöpfen" width="260"></a><br><sub><strong>Pilot-Chat</strong><br>Startfragen, Anhang, Foto, Sprache</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p15-aufnahme.png"><img src="docs/screenshots/dunkel/p15-aufnahme.png" alt="iPhone Sprachnachricht mit Wellenform" width="260"></a><br><sub><strong>Sprachnachricht</strong><br>Aufnahmeleiste mit Wellenform</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p16-termin.png"><img src="docs/screenshots/dunkel/p16-termin.png" alt="iPhone Termin bearbeiten" width="260"></a><br><sub><strong>Termin</strong><br>abschließen, umbenennen, Pilot</sub></td></tr>
</table>

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p02-start.png"><img src="docs/screenshots/dunkel/p02-start.png" alt="iPhone Startseite" width="260"></a><br><sub><strong>Start</strong><br>Unterwegs, nächster Termin, Fristen</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p03-kalender.png"><img src="docs/screenshots/dunkel/p03-kalender.png" alt="iPhone Kalender" width="260"></a><br><sub><strong>Kalender</strong><br>mit Losgehzeit am Termin</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p04-aufgaben.png"><img src="docs/screenshots/dunkel/p04-aufgaben.png" alt="iPhone Aufgaben" width="260"></a><br><sub><strong>Aufgaben</strong><br>Uni, Privat, Arbeit</sub></td></tr>
</table>

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p05-news.png"><img src="docs/screenshots/dunkel/p05-news.png" alt="iPhone News" width="260"></a><br><sub><strong>News</strong><br>Briefing mit Quellen</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p06-mehr.png"><img src="docs/screenshots/dunkel/p06-mehr.png" alt="iPhone Mehr" width="260"></a><br><sub><strong>Mehr</strong><br>alle weiteren Bereiche</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p07-einkauf.png"><img src="docs/screenshots/dunkel/p07-einkauf.png" alt="iPhone Einkaufsliste" width="260"></a><br><sub><strong>Einkauf</strong><br>abhaken und Einkauf beenden</sub></td></tr>
</table>

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p08-vorrat.png"><img src="docs/screenshots/dunkel/p08-vorrat.png" alt="iPhone Vorrat bearbeiten" width="260"></a><br><sub><strong>Vorrat bearbeiten</strong><br>Menge, Bestand, Lagerort</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p09-reise.png"><img src="docs/screenshots/dunkel/p09-reise.png" alt="iPhone Packliste" width="260"></a><br><sub><strong>Reise</strong><br>Packliste zum Abhaken</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p10-bestellung.png"><img src="docs/screenshots/dunkel/p10-bestellung.png" alt="iPhone Bestellung" width="260"></a><br><sub><strong>Bestellung</strong><br>mit Produktbildern</sub></td></tr>
</table>

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p11-finanzen.png"><img src="docs/screenshots/dunkel/p11-finanzen.png" alt="iPhone Finanzen" width="260"></a><br><sub><strong>Finanzen</strong><br>Übersicht, Ausgaben, Depot</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p13-sperre.png"><img src="docs/screenshots/dunkel/p13-sperre.png" alt="iPhone gesperrter Bereich" width="260"></a><br><sub><strong>Code-Sperre</strong><br>gesperrter Bereich</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p12-einstellungen.png"><img src="docs/screenshots/dunkel/p12-einstellungen.png" alt="iPhone Einstellungen" width="260"></a><br><sub><strong>Einstellungen</strong><br>nach Kategorien sortiert</sub></td></tr>
</table>

### Widget „Heute“

<table>
<tr><td width="50%" valign="top" align="center"><a href="docs/screenshots/dunkel/31-widget.png"><img src="docs/screenshots/dunkel/31-widget.png" alt="Widget Heute mit Begrüßung, Wetter, Losgehzeit, Terminen und Fristen" width="340"></a><br><sub><strong>Großes Widget</strong><br>Begrüßung, Wetter, Losgehzeit, Termine, Fristen, morgen</sub></td><td width="50%" valign="top" align="center"><a href="docs/screenshots/dunkel/p17-widget.png"><img src="docs/screenshots/dunkel/p17-widget.png" alt="iPhone Einstellungen Widget mit Anleitung" width="260"></a><br><sub><strong>Einrichtung</strong><br>Skript und Adresse kopieren</sub></td></tr>
</table>

Ein Widget für den Home-Bildschirm oder die Heute-Ansicht (vom ersten Home-Bildschirm nach rechts wischen) über die kostenlose App **Scriptable**, hell und dunkel wie dein iPhone. Groß zeigt es alles Wichtige des Tages: Begrüßung, Wetter, „Los um …“, Termine (auch Google und ganztägige) mit Farbe nach Bereich, Fristen bis morgen, Überfälliges in Rot und eine Vorschau auf morgen. Mittel und klein zeigen eine kompakte Auswahl.

1. Am Mac **Einstellungen → iPhone → Widget für den Home-Bildschirm** einschalten.
2. **Scriptable** aus dem App Store laden (kostenlos).
3. In LifePilot am iPhone **Einstellungen → Widget → Skript kopieren**. In Scriptable oben rechts **+**, einfügen, Namen **LifePilot** eingeben, **Fertig**.
4. **Widget-Adresse kopieren** und das Skript in Scriptable einmal antippen. Die Adresse landet im Schlüsselbund, eine Vorschau erscheint.
5. Home-Bildschirm lange drücken → **Bearbeiten** → **Widget hinzufügen** → **Scriptable** → Größe wählen, dann das Widget antippen und bei **Script** „LifePilot“ wählen.

Das Widget aktualisiert sich etwa alle 15 bis 30 Minuten (iOS entscheidet) und hält bei fehlender Verbindung den letzten Stand mit Uhrzeit. Neue Fassungen des Skripts holt es sich selbst vom eigenen Mac. Die Adresse ist nur im Tailnet erreichbar, hat einen eigenen Schlüssel, liefert nur Titel und Uhrzeiten, keine Orte, und kann nichts ändern.

### Einrichtung Schritt für Schritt

**Voraussetzungen:** LifePilot läuft auf dem Mac (Hauptprofil), und auf Mac und iPhone ist [Tailscale](https://tailscale.com/download) mit demselben Konto angemeldet. Tailscale ist für den privaten Gebrauch kostenlos.

1. **Tailscale vorbereiten.** In der Tailscale-Verwaltung unter **DNS** „MagicDNS“ und „HTTPS Certificates“ einschalten. Die Adresse deines Macs steht im Tailscale-Menü, zum Beispiel `mac.beispiel.ts.net`. Wähle einen neutralen Gerätenamen, denn er erscheint in öffentlichen Zertifikatslisten.
2. **In LifePilot einrichten.** Am Mac **Einstellungen → iPhone** öffnen, die Tailscale-Adresse eintragen und **Einrichten** wählen.
3. **Weiterleitung einschalten.** Einmal im Terminal ausführen (bleibt dauerhaft aktiv):

       /Applications/Tailscale.app/Contents/MacOS/Tailscale serve --bg http://127.0.0.1:45188

   Verwende nie `tailscale funnel`, das würde die App öffentlich machen.
4. **Bereiche wählen.** Unter **Bereiche auf dem iPhone** festlegen, was aufs Handy darf, und auf Wunsch unter **Code-Sperre** Bereiche mit einem Code schützen (siehe unten).
5. **Fürs iPhone aktualisieren** klicken. Der Mac erzeugt die verschlüsselte Kopie.
6. **App aufs iPhone holen.** In Safari `https://mac.beispiel.ts.net` (deine Adresse) öffnen, auf **Teilen → Zum Home-Bildschirm** tippen und LifePilot über das neue Symbol starten.
7. **Koppeln.** Am Mac unter **iPhone koppeln** auf **Schlüssel kopieren** klicken, am iPhone einfügen (zum Beispiel über die gemeinsame Zwischenablage) und **Koppeln** tippen.

<a href="docs/screenshots/dunkel/30-iphone-mac.png"><img src="docs/screenshots/dunkel/30-iphone-mac.png" alt="Einstellungen iPhone am Mac mit Bereichen, Code-Sperre und Kopplung"></a>

<table>
<tr><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p01-koppeln.png"><img src="docs/screenshots/dunkel/p01-koppeln.png" alt="iPhone Kopplung" width="260"></a><br><sub><strong>Koppeln</strong><br>Schlüssel vom Mac einfügen</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p02-start.png"><img src="docs/screenshots/dunkel/p02-start.png" alt="iPhone nach dem Koppeln" width="260"></a><br><sub><strong>Fertig</strong><br>der Stand vom Mac ist da</sub></td><td width="33%" valign="top" align="center"><a href="docs/screenshots/dunkel/p12-einstellungen.png"><img src="docs/screenshots/dunkel/p12-einstellungen.png" alt="iPhone Einstellungen" width="260"></a><br><sub><strong>Einstellungen</strong><br>Verbindung, App, Schutz & Info</sub></td></tr>
</table>

**Im Alltag:** Der Mac aktualisiert den iPhone-Stand nach Änderungen von selbst. Das iPhone holt ihn im Hintergrund und schickt dabei wartende Änderungen an den Mac. Unter **Einstellungen → Mitteilungen** lassen sich Briefings und Antworten von Pilot als Mitteilung einschalten.

### Code-Sperre für einzelne Bereiche

Am Mac unter **Einstellungen → iPhone → Code-Sperre** wählst du, welche Bereiche am iPhone erst nach Eingabe eines Codes lesbar sind, zum Beispiel Finanzen, Posteingang oder Bewerbungen. Anfangs ist kein Bereich gesperrt.

- Gesperrte Bereiche werden zusätzlich mit einem Schlüssel verschlüsselt, der aus deinem Code entsteht (PBKDF2, 600 000 Runden). Der Code selbst wird nirgends gespeichert.
- Am iPhone fehlen sie ohne Code ganz, auch in der gespeicherten Kopie. Nach dem Entsperren bleiben sie offen, bis du die App verlässt oder in den Einstellungen **Wieder sperren** tippst.
- Bereiche ändern geht ohne neuen Code; ein neuer Code ersetzt den alten. Ohne Bereiche ist die Sperre aufgehoben.

### Sicherheit der iPhone-App

- Der iPhone-Server hört nur auf dem eigenen Mac (127.0.0.1), kennt keine LifePilot-Schnittstellen und liefert nur App und verschlüsselte Datei (AES-256-GCM mit zufälligem Geräteschlüssel).
- Zurück an den Mac geht nur eine feste Liste von Änderungen, jeweils nur für freigegebene Bereiche und mit Konfliktschutz. Der Pilot-Chat läuft über den Mac; Sprachnachrichten und Anhänge werden dort lokal gelesen und nicht gespeichert.
- Das Widget hat eine eigene, nur lesende Adresse mit eigenem Schlüssel, der im Schlüsselbund des iPhones liegt, nicht im Skript.
- Nie auf dem Handy: Passwörter, Tokens, Lebenslauf, ganze Mails, Gehalt und Notizen bei Bewerbungen, Buchungsnummern und Reiseunterlagen. Profil und Planung kommen nur mit, wenn du den Bereich freigibst.
- Am iPhone **Einstellungen → Daten vom Handy löschen** entfernt alles; am Mac schaltet **iPhone-Zugriff ausschalten** den Zugang ab und löscht die Kopie. [Alle Einzelheiten](docs/SICHERHEIT.md)


## Installation

Vorausgesetzt sind macOS, Node.js 24 ab 24.13, npm, Git und die Xcode Command Line Tools. Dieser Stand wurde auf einem Mac mit Apple Silicon geprüft. Der Download enthält Quellcode, aus dem auch die nativen Helfer gebaut werden.

    git clone https://github.com/daniilobrant/lifepilot.git
    cd lifepilot
    xcode-select -p
    node --version
    npm ci
    npm run build
    npm test

Fehlen die Xcode Command Line Tools, installiere sie mit **xcode-select --install**. Node muss im PATH liegen.

### Einstieg im Testprofil

    ./bin/lifepilot --acceptance start
    ./bin/lifepilot --acceptance open

Öffne **Projekte**, lege ein fiktives Projekt mit Unterpunkten an und setze für einen Punkt eine Frist. Die Frist erscheint in **Aufgaben**. Probiere danach eine erfundene Frage als Pilot-Entwurf aus. Das Testprofil speichert seine Daten getrennt und sperrt externe Modellaufrufe und den Cloud-Reiseguide. Lokale Planung und Reisevorschauen stehen im Testprofil zur Verfügung. Verwende dort ausschließlich fiktive Daten.

    ./bin/lifepilot --acceptance stop

Für das Hauptprofil verwende dieselben Befehle ohne **--acceptance**. Die App öffnet sich lokal auf Port 45137, das Testprofil auf Port 45138. Der Checkout enthält keine Berechtigung für den persönlichen Chat und keine Kontodaten. Google, Codex und Claude Code sind optionale Integrationen. [Einrichtung, Datenspeicher und Grenzen](docs/SICHERHEIT.md)

## KI-Anbindung: Codex oder Claude Code

Pilot, der Reiseguide und die Bildanalyse nutzen ein Sprachmodell über eine lokal installierte Kommandozeile. LifePilot unterstützt zwei Anbieter. Unter **Einstellungen › Allgemein › KI-Modelle** wählst du Claude oder ChatGPT, LifePilot belegt vier Bereiche passend vor und du kannst jeden einzeln ändern:

| Bereich | Claude | ChatGPT |
|---|---|---|
| Pilot-Chat | Sonnet | GPT-6.2 Sol |
| Mails und News | Sonnet | GPT-6.2 Sol |
| Reisen, Bewerbungen, Finanzen | Opus | GPT-6.3 Astra |
| Outfits und Fotos | Opus | GPT-6.3 Astra |

Mischst du beide Anbieter, gehen Angaben aus einem Bereich an die Firma des dort gewählten Modells. Produktbilder zeichnet nur ChatGPT.

| | Codex | Claude Code (Standard) |
|---|---|---|
| Anbieter | OpenAI | Anthropic |
| Programm | Codex CLI aus der ChatGPT-App für macOS | Claude Code CLI |
| Abrechnung | ChatGPT-Konto bzw. Codex-Kontingent | Claude-Abo (Pro/Max) |

**So funktioniert die Anbindung:** Jede Pilot-Nachricht wird lokal vorbereitet – ein kompaktes Verzeichnis deiner Termine, Aufgaben, Projekte, Abos, Bestellungen, Bewerbungen und Reisen ([agent-directory.ts](hub/runtime/agent-directory.ts)) und eine Vorzerlegung langer, diktierter Nachrichten ([message-analysis.ts](hub/runtime/message-analysis.ts)). Zusammen mit den [Skills](agents/lifepilot/skills) und einer Entscheidungstabelle ([routing](agents/lifepilot/skills/routing/SKILL.md)) geht das an das Modell. Das Modell muss in einem festen JSON-Format antworten ([output.schema.json](agents/lifepilot/output.schema.json)); LifePilot prüft die Antwort ([validate.ts](agents/lifepilot/tools/validate.ts)) und speichert erst nach deiner Freigabe. Das Modell läuft ohne Werkzeuge, ohne Shell, Dateien, Web oder MCP-Server ([codex.ts](hub/adapters/codex.ts), [claude.ts](hub/adapters/claude.ts)).

### Schritt 1: Privaten Chat freigeben

Der Chat im Hauptprofil arbeitet nur mit einer lokalen Freigabe für genau den installierten Build: `user-data/local/private-chat-release.json` mit `version`, `approved: true`, `manifest` (SHA-256 der Datei `SHA256SUMS`) und `ui` (SHA-256 von `dist/app.js`). Ohne gültige Freigabe bleibt der Chat aus. [Details](docs/SICHERHEIT.md)

### Schritt 2a: Codex anbinden

1. ChatGPT-App für macOS installieren und anmelden. Die App bringt die Codex CLI mit (`/Applications/ChatGPT.app/Contents/Resources/codex-cli`).
2. In LifePilot unter **Einstellungen › Allgemein** „ChatGPT“ wählen. LifePilot prüft vor jedem Aufruf die Signatur der Codex CLI.

### Schritt 2b: Claude Code anbinden

1. Claude Code CLI installieren (offizieller Installer von Anthropic):

       curl -fsSL https://claude.ai/install.sh | bash

2. Den Installationsordner in den Suchpfad aufnehmen, falls `claude` danach „command not found“ meldet:

       echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc

3. `claude` starten, das Farbschema bestätigen und **„Claude account with subscription“** wählen; die Anmeldung im Browser bestätigen. Mit `/exit` beenden.
4. In LifePilot unter **Einstellungen › Allgemein** „Claude“ wählen. LifePilot findet die CLI unter `~/.local/bin/claude` und nutzt deren Anmeldung aus dem macOS-Schlüsselbund.

### Schritt 3: Anbindung prüfen

    npm test                 # 550 Tests ohne Modell, u. a. Verzeichnis, Vorzerlegung, Bewertung
    npm run eval:chat        # 48 Beispielsätze live gegen das eingestellte Modell

`npm run eval:chat` läuft im installierten Hauptprofil mit Freigabe und verbraucht Modellkontingent. Es prüft einzelne Skills, Kombinationen aus zwei und drei Skills, Diktatfehler („Fauer und Game Design“, „B2Car.“), Fragen zu eigenen Daten und Rückfragen bei unklaren Aufträgen ([Testfälle](agents/lifepilot/evals/chat-cases.json)). Das Ergebnis steht in `agents/lifepilot/evals/LAST_RUN.md`.

### Die Einrichtung einer KI überlassen

Codex oder Claude Code können die Anbindung selbst übernehmen. Öffne das geklonte Repository in Codex bzw. Claude Code und gib diesen Auftrag:

> Richte LifePilot auf diesem Mac mit **[Codex | Claude Code]** als Modell ein. Lies zuerst README.md und docs/SICHERHEIT.md. Führe `npm ci`, `npm run build` und `npm test` aus. Prüfe, ob die gewählte CLI installiert und angemeldet ist; falls nicht, nenne mir die Befehle, die ich selbst ausführe – Anmeldungen und Passwörter gebe ich selbst ein. Erstelle die private Chat-Freigabe für den gebauten Stand nur nach meiner Bestätigung, starte die App mit `./bin/lifepilot start`, stelle in den Einstellungen den Anbieter ein und führe danach `npm run eval:chat` aus. Fasse zusammen, welche Fälle bestanden haben und welche nicht.

## Technik

Das React-Frontend und der CLI-Adapter greifen auf denselben Node.js-Hub zu. SQLite speichert Daten je Profil. Die Laufzeit prüft Agentenantworten gegen ein Schema und übernimmt bestätigte Änderungen. Mit **./bin/lifepilot help** findest du die Terminalaktionen. [Hub](hub) · [Agenten und Tests](agents)

Der öffentliche Git-Verlauf beginnt mit einem bereinigten Import. Dieser Release erteilt keine zusätzliche Open-Source-Lizenz.
