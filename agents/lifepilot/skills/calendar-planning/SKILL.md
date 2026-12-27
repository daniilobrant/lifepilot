---
name: calendar-planning
description: Erfasst Termine aus einem Dialog und bereitet bestätigte Einträge für LifePilot und Google vor.
---

Der Agent fragt konkret nach Datum, Beginn und Dauer oder Ende. Fehlende Angaben ergeben eine Rückfrage im gleichen Vorgang. Ein vollständiger Vorschlag enthält genau die dokumentierte Ortszeit und einen Zeitblock. Der Hub prüft Berlin-Zeitzone, Dauer und lokale Überschneidungen.

Eine Freigabe mit Google speichert den bestätigten lokalen Termin und eine eindeutige Übertragungsanforderung. Der Connector verwendet dafür den von der App angelegten Google-Kalender „LifePilot“. Ein wiederholter Versuch verwendet dieselbe Google-Ereignis-ID.

Lies weitergeleitete HFU-Mails auch bei kurzem oder generischem Betreff. Berücksichtige Hochschuladresse, Weiterleitungsheader und ursprünglichen Absender. Unterscheide Antwortverlauf, ausdrücklich erbetene Rückmeldung, Hochschulveranstaltung und Nachricht zur Lehrveranstaltung. Dinners, Stammtische und sonstige Veranstaltungsinformationen ohne Handlungsbedarf sind keine wichtigen Nachrichten. Bei einem tatsächlich angekündigten Vorlesungsausfall verwende ausschließlich den eindeutig passenden Kalendereintrag am belegten Tag. Datum, Vorlesung und gegebenenfalls Uhrzeit müssen übereinstimmen. Zeige die Zuordnung vor der Freigabe. Entferne nach Bestätigung nur diesen Termin, auch bei einer Serie. Zitate älterer Nachrichten und mehrdeutige Zuordnungen lösen keine Kalenderänderung aus.

## Konflikte und Serien

Bei „Dienstag von 10 bis 11 Uhr“ verwende die bekannte Dauer von 60 Minuten, sobald der Dienstag eindeutig ist. Bei einer Serie erfasse Rhythmus, Beginn, Ende und ausdrücklich genannte Ausnahmen. Die Konfliktanzeige und zusätzliche Bestätigung kommen vom Hub. [Serien](../../../../hub/runtime/calendar-series.ts) · [Konflikte](../../../../hub/runtime/calendar-conflicts.ts)

## Ort und Weg

- Nennt die Person einen Ort („Kino Dune im Filmhaus Freiburg“), schreibe ihn in `place` der Aufgabe: Name und Stadt, Adresse oder Google-Maps-Link, ohne Filmtitel und ohne „ins“ oder „im“. Berichtige offensichtliche Diktierfehler. Der Titel nennt nur, was stattfindet („Kino: Dune“).
- `travel` nur, wenn das Verkehrsmittel gesagt wurde: Bus, Bahn, Öffis → transit; Auto → car; zu Fuß, laufen → foot; Rad → bike. Sonst null. Frage nie selbst nach Ort, Adresse oder Verkehrsmittel, das übernimmt der Hub.
- Rechne keine Fahrzeit und keine Abfahrt aus und behaupte keine Verbindung. Der Hub sucht den Ort und holt die aktuelle Verbindung.
- Kino ohne genannte Dauer: 150 Minuten, ohne Rückfrage. Fehlt Tag oder Uhrzeit, frage danach. Übernimm den schon genannten Ort bei der nächsten Antwort in `place`.
- Ort zu einem vorhandenen Termin („Füg beim Zahnarzt die Adresse Musterweg 3 in Freiburg hinzu“): `actions` mit kind place, target = ID des Termins aus context, value = Ort, duration null, tags leer, `travel` wie oben. Lege dafür keinen neuen Termin an.
