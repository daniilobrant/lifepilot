# LifePilot-Skills

Als Skill zählt, was der Pilot im Chat als Skill nutzt (Ordner `agents/lifepilot/skills`) oder was ein Modell einsetzt. Reine Funktionen (Aufgabenliste, Reisekarten-Export, Kleiderschrank und Verkaufspreise, allgemeine Fragen im Chat) stehen in ihrem Bereich und nicht hier. Reihenfolge wie die Leiste in der App.

**Übersicht**

| Skill | Zuständigkeit |
| --- | --- |
| [Alltag](../agents/lifepilot/skills/alltag/SKILL.md) | Pilot-Aufträge, Rückfragen, Aufgaben, Erinnerungen, Smart Planning (spart den Wochenrhythmus samt Fahrzeiten aus) und Deadline Guardian |
| [Kalenderplanung](../agents/lifepilot/skills/calendar-planning/SKILL.md) | Termine, Zeitfenster, Serien und Kalenderänderungen; Ort & Weg je Termin (Suche, Google-Maps-Link, Startpunkt), auch direkt im Chat mit Rückfrage nach dem Verkehrsmittel und aktueller Verbindung |
| Erinnerungen (Hub, ab 1.7.3) | „Erinner mich …“ im Chat, einmalig oder als Serie; fehlt Tag oder Uhrzeit, fragt Pilot mit Antwortknöpfen nach. Vier Listen (Gesundheit, Uni & Prüfungen, Verträge & Geld, Bestellungen & Alltag), Hinweis 1 und 2, Mitteilungen ans iPhone; Retouren-Fristen, Kündigungsfristen von Abos und Kalenderserien wie „Vitamine nehmen“ und die Erinnerungen der Mac-App werden automatisch Erinnerungen; angezeigt im Kalender als eigene Kategorie |
| Direkte Antworten im Pilot-Chat (Hub, ab 1.13.0) | Beantwortet alle Fragen zum Antippen und viele Alltagssätze ohne Modell: Aufgaben, Termine und Erinnerungen ändern, Noten, Bestellungen, Ausgaben, Kleiderschrank, Reisetag, Tagesplan, Abfahrt, Einstellungen, Bereiche öffnen, letzte Änderung zurücknehmen. Ungewohnte Sätze übersetzt das Modell in eine klare Form |
| [Mail-Posteingang](../agents/lifepilot/skills/mail-inbox/SKILL.md) | Relevanz, Labels und Vorschläge; nur die neueste Nachricht einer Kette zählt; Teams-, Zoom- und Outlook-Einladungen mit Datum aus dem Kalenderteil und Beitritts-Link |
| Antwortvorschläge (Hub, ab 1.5.6) | „Wartet auf Antwort“: persönliche Mails, deren neueste Nachricht fragt; drei Entwürfe auf Knopfdruck, nur mit Betreff, Anrede und neuester Nachricht ohne Kontaktdaten |
| [Mail-Tiefenprüfung](../agents/lifepilot/skills/mail-tiefenpruefung/SKILL.md) | Absender, Betreff, Vorschau und bei Bedarf Nachrichtentext einordnen |
| News-Briefing (Hub) | Sechs Kategorien mit Quellen, Themenwünsche, Aktien nach Depot; Fragen im Chat holen zuerst Meldungen von heute |
| Wetter und Feiertage (Hub) | Wetterkarte auf Start und Wetterfragen im Chat (Open-Meteo, Wohnort oder Reiseziel), Feiertage des Wohnorts |

**Planen**

| Skill | Zuständigkeit |
| --- | --- |
| [Projektplaner](../agents/lifepilot/skills/projektplaner_skill/SKILL.md) | Projekte in Uni, Arbeit und Privat, Unterpunkte, Prioritäten und Fristen |
| Unirechner (Hub, in Projekte › Uni) | Studienplan aus der öffentlichen Prüfungsordnung (Websuche) oder aus der Leistungsübersicht (nur Kursnamen, Credits, Noten, Semester); Pflicht-, Wahl- und Freimodule, Gewichtung, Notenskala Deutschland und Österreich, Auslandssemester ersetzen, Ziel und benötigte Noten; gerechnet wird lokal |
| [Bewerbungsmanager](../agents/lifepilot/skills/bewerbungsmanager/SKILL.md) | Bestehende Bewerbungen und konkrete Rückmeldungen einordnen |
| Stellensuche (Hub) | Passende Stellen finden, Ausschreibungen lesen, Anschreiben und gekürzten Lebenslauf aus belegten Fakten erstellen (Deutsch oder English, Text, Word oder PDF) |
| [Urlaubsplaner](../agents/lifepilot/skills/urlaubsplaner/SKILL.md) | Reiseentwurf, Vorbereitung, Packlisten, Reiseguide, Sehenswürdigkeiten und Übersetzer für Reisesätze |

**Persönlich**

| Skill | Zuständigkeit |
| --- | --- |
| [Finanzen](../agents/lifepilot/skills/finance/SKILL.md) | Buchungsvorschläge, Monatsbudget und wiederkehrende Ausgaben |
| Abo-Prüfung (Hub) | Alternativen und Kündigungsfristen für Abos |
| [PayPal-Zahlungen](../agents/lifepilot/skills/paypal-zahlungen/SKILL.md) | Absender oder Empfänger, Betrag, Datum und Verwendungszweck |
| Depot und Sparplan (Hub) | Fragen zu Depot, Sparplan und Meldungen zu deinen Positionen |
| [Vorrat und Einkauf](../agents/lifepilot/skills/vorrat_einkauf_manager/SKILL.md) | Mengen, Vorrat und Einkaufen nach Abteilungen im Laden; Einstellungen für Ernährung, Allergien und Abneigungen |
| [Kochassistent](../agents/lifepilot/skills/kochassistent/SKILL.md) | Rezepte aus Vorräten und fehlende Zutaten |
| [Outfit-Designer](../agents/lifepilot/skills/outfit-designer/SKILL.md) | Teile per Foto erfassen (auch mehrere auf einem Bild), Produktfoto ohne Person finden oder aus dem eigenen Foto zeichnen, farblich abgestimmte Looks und Düfte passend zum Anlass |
| Duftrecherche (Hub, ab 1.15.2) | Sucht genau den eingetragenen Duft im Netz und trägt Anlass, Jahreszeit, Intensität und Noten ein; jede Angabe bleibt änderbar |
| [Bestellungstracker](../agents/lifepilot/skills/bestellungstracker/SKILL.md) | Versand, Lieferungen, Retouren und Entscheidungen pro Artikel (auch „für jemand anderen“), Rückgabefrist automatisch aus Mail und Shopregel |

Eine Ticketmail kann einen Kalender- und einen Finanzvorschlag auslösen. Passt ein PayPal-Beleg zur Ticketausgabe, wird ein gemeinsamer Buchungsvorschlag vorbereitet. Behaltene Kleidung kann aus dem Bestellungstracker in den Kleiderschrank übernommen werden. Für jemand anderen Behaltenes wird gebucht, aber nicht in den Kleiderschrank übernommen. Eine Vorlesungsabsage erzeugt bei eindeutiger Zuordnung einen Vorschlag für den betroffenen Termin.

[Agentenmanifest](../agents/lifepilot/manifest.json) · [Ergebnisschema](../agents/lifepilot/output.schema.json)

## Welche Anweisungen zur Laufzeit verwendet werden

| Ablauf | Quelle für das Modell oder für die Ausführung |
| --- | --- |
| Allgemeiner Chat | Beide Chat-Adapter laden Alltag und Urlaubsplaner. Codex lädt zusätzlich Projektplanung, Mail-Tiefenprüfung, Bestellungen, PayPal, Finanzen, Vorrat und Kochassistent. |
| Separater KI-Reiseguide | Eigene Anweisungen und Prüfung in der Guide-Runtime. Die Skill-Datei beschreibt die Aufnahme des Reiseauftrags im Chat. |
| Kalender, Posteingang, Styling und Bewerbungen | Chat-Auswahl über Alltag, fachliche Verarbeitung im Hub. Die jeweiligen Skill-Dateien dokumentieren das Vorgehen und seine Grenzen. |
| Freigabe und Speicherung | Der Hub prüft die vorgeschlagenen Daten, den betroffenen Eintrag und die erforderliche Bestätigung. |

[Codex-Adapter](../hub/adapters/codex.ts) · [Lokaler Testadapter](../hub/adapters/local-model.ts) · [Reiseablauf und Herkunft der Triply-Regeln](../agents/lifepilot/skills/urlaubsplaner/references/reiseablauf.md)
