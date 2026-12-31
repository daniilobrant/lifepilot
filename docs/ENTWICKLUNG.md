# Entwicklungsverlauf von LifePilot

Ein persönlicher Alltagsassistent, gebaut in kleinen Schritten gemeinsam mit KI-Assistenten. Diese Zeitleiste zeigt in der richtigen Reihenfolge, was wann passiert ist, was ich jeweils beauftragt habe und was dabei herauskam. Zu jedem Eintrag stehen mein Auftrag, das Vorgehen und das Ergebnis.

Dieselbe Zeitleiste gibt es als [HTML-Ansicht](entwicklungsverlauf.html) mit aufklappbaren Aufträgen (Datei herunterladen und im Browser öffnen).

**über 100** Versionen · **14** Skills · **64** Migrationen · **550** Tests · **2** Modellanbieter

## Der Ablauf bei jeder Version

1. **Wunsch.** Ich beschreibe ein Problem oder eine Idee, oft per Sprache und mit Bildschirmfoto.
2. **Verstehen.** Der Assistent fasst zusammen und legt bei großen Vorhaben einen Plan vor.
3. **Bauen.** Umsetzung mit Typprüfung, Tests und statischer Analyse.
4. **Installieren.** Die Version läuft in meinem privaten Profil und liegt auf GitHub.
5. **Ausprobieren.** Ich teste mit eigenen Daten. Die Rückmeldung ist der nächste Auftrag.

## Zeitleiste

### Vor dem 24. November 2026

#### Lokaler Hub und erster Agent (Version 0.1 bis 0.3)

*ChatGPT und Codex* · Erst die Bestandsaufnahme des Rechners, dann Dienst, Datenbank, Freigaben, Kommandozeile und Weboberfläche.

Schwerpunkte: Hintergrunddienst, Migrationen, Freigaben, Echte Codex-Läufe

- **Mein Auftrag:** Ich ließ zuerst prüfen, was auf dem Rechner vorhanden ist (Betriebssystem, Git, Node, Codex-Anmeldung) und gab das Oberflächenkonzept „Nocturne V7“ frei. Danach wollte ich einen lauffähigen Kern mit echter Modellausführung. Mein erster Skill-Wunsch: Der Agent soll aus unstrukturiertem Alltagstext prüfbare Aufgaben machen, Rechtschreibfehler verbessern und den Kontext verstehen.
- **Vorgehen:** Dienst, Datenbank mit Migrationen, Auftragsverwaltung mit Freigaben, CLI und Weboberfläche mit gemeinsamem Speicher. Aus meiner Rückmeldung folgten Rückfragen im selben Vorgang, Dialogtests, ein Rückweg bei fehlgeschlagenen Updates und eine Ansicht, die vor jeder Analyse zeigt, welche Daten ans Modell gehen.
- **Ergebnis:** Ein Hub mit Sicherung, Wiederherstellung, Sperren und erfolgreichen echten Modellläufen.

#### Bedienbarkeit mit echten Daten (Version 0.4 bis 0.6)

*ChatGPT und Codex* · Die erste Oberfläche war kaum benutzbar. Jetzt lassen sich Aufgaben und Termine anlegen und behalten.

Schwerpunkte: Texteingabe, Wochenplanung, Dauerhaft gespeichert

- **Mein Auftrag:** Ich meldete zurück: Text lässt sich nicht einfügen, Ergebnisse werden nicht gespeichert. Dazu die Frage, warum der KI-Chat noch fehlt.
- **Vorgehen:** Texteingabe und freie Aufträge, Wochenplanung, bearbeitbare Aufgaben und Termine. Eine Prüfung gegen die Trinity-Anforderungen fand einen Fehler, der behoben wurde.
- **Ergebnis:** Aus dem Prüfstand wurde eine nutzbare Verwaltung. Meine Chat-Frage lenkte die Planung auf den Agenten als Kern.

#### Google-Anbindung und Postfach (Version 0.7 bis 0.13)

*ChatGPT und Codex* · Kalender und Gmail anbinden, Mails sortieren, wichtige Nachrichten hervorheben.

Schwerpunkte: Google Kalender, Gmail-Labels, Pilot-Chat, Bewerbungsmanager

- **Mein Auftrag:** Der Agent sollte Kalender und Mails kennen, Termine eintragen und Mails sortieren, ohne dass ich Einrichtungsdateien bearbeite. Getestet wurde zunächst mit einem Testkonto, dann stellte ich das Projekt auf mein normales Konto um.
- **Vorgehen:** Getrennte Anmeldungen, vereinfachte Einrichtung (nur noch bestätigen), Gmail-Labels für sieben Kategorien, Aktualisieren-Knopf, Auswahl relevanter Nachrichten, Bewerbungsmanager und der persönliche Pilot-Chat, der Aufträge selbst erkennt.
- **Ergebnis:** Ein Postfach, das Mails kategorisiert und Vorschläge für Termine und Aufgaben macht. Jede Übernahme bleibt meine Entscheidung.

#### Design und Navigation (Version 0.9 bis 0.25.3)

*Gemini und Antigravity* · Die Oberfläche wirkte überladen. Ein neues Design wurde erarbeitet und auf alle Bereiche übertragen.

Schwerpunkte: Helles Design, Feste Navigation, Einheitlicher Seitenkopf, Kalenderfarben

- **Mein Auftrag:** Ich erarbeitete mit Gemini und Antigravity ein neues Design und ließ es Bereich für Bereich umsetzen: einheitliche Kacheln, deutlich unterscheidbare Farben für Arbeit, Uni und Freizeit, feste Plätze für Navigation und Pilot-Chat.
- **Vorgehen:** Die Entwürfe kamen als Markdown-Anleitung, der Assistent setzte sie schrittweise um. Die Startseite zeigt die Woche mit Aufgaben, Fristen und dem nächsten Termin.
- **Ergebnis:** Eine durchgängige Oberfläche. Spätere Versionen verfeinerten sie bereichsweise.

#### Fachbereiche mit Markdown-Plänen (Version 0.5 bis 0.25)

*Gemini und Antigravity* · Finanzen, Vorrat und Einkauf, Bestellungen, Serien, Projekte und Fristen entstanden nach nummerierten Anleitungen.

Schwerpunkte: Finanz-Skill, Projektseite, Bestellungstracker, Serientermine

- **Mein Auftrag:** Für große Bereiche ließ ich zuerst mit Gemini und Antigravity eine Markdown-Anleitung in nummerierten Schritten schreiben (Finanz-Skill, Projektseite, Kleiderschrank-Lebenszyklus, Sicherheitscheckliste). Diese Datei schickte ich dann an Codex und ließ sie Schritt für Schritt abarbeiten. Beispiele: Einkaufsliste ähnlich der App „Bring“, Bestellungstracker für „was kommt an, was geht zurück“, wiederkehrende Termine per Satz („Arbeit montags und freitags von 8 bis 16 Uhr“).
- **Vorgehen:** Pro Schritt umsetzen, testen, installieren, ich prüfe im Browser. Die Freigabe der Finanzversion 0.14 gab ich ausdrücklich.
- **Ergebnis:** Finanzen mit Vorschlägen aus Mails, Vorrat und Rezepte mit Mengenabgleich, Bestellungen mit Entscheidung je Artikel, Serientermine mit Feiertagen, Projekte mit Phasen und ein eigenes Fristenboard.

#### Kleiderschrank, Outfit und Reisen (Version 0.9 bis 1.0.10)

*ChatGPT und Codex* · Outfits nach Anlass, Wetter und Passform. Reisen per Formular oder Chat.

Schwerpunkte: Bild- und Linkimport, Lookbook, Parfümsammlung, Reisevorschau, Packliste

- **Mein Auftrag:** Ein eigener Skill für Kleidung und Düfte, der Outfits nach Anlass, Wetter und Passform vorschlägt. Und der Urlaubsplaner mit Tagesplan, Karten-Verknüpfungen und Packliste, ohne Budgetrechner. Eine sehr lange Testreise scheiterte an der Länge der Anfrage, das war mein Fehlerbericht.
- **Vorgehen:** Import per Bild und Link, Schichtung und Jackenwahl nach Temperatur, Reisevorschau erst nach Annahme, abschnittsweises Lesen langer Reiseanfragen.
- **Ergebnis:** Looks aus dem Bestand, übernommene Käufe aus Bestellungen, Reisen aus kurzen oder sehr ausführlichen Eingaben.

#### Mailverständnis (Version 0.25.4 bis 0.25.6)

*ChatGPT und Codex* · Beispiele aus meinem echten Postfach, die nicht erkannt wurden, wurden zu Regeln.

Schwerpunkte: Tickets, PayPal-Abgleich, Weitergeleitete Hochschulmails

- **Mein Auftrag:** Ich nannte echte Beispiele: eine Comedy-Show als Termin mit Ausgabe, Amazon-Bestellungen, wiederkehrende Abbuchungen, weitergeleitete Uni-Mails, Gutschriften. Der Assistent las sie und leitete die Regel ab.
- **Vorgehen:** Tiefenprüfung für Belege, getrennte Vorschläge für Termin und Ausgabe, Abgleich mit PayPal, Zuordnung zu Vorlesungen.
- **Ergebnis:** Aus Mails entstehen belegbare Vorschläge, die ich übernehme oder ablehne. Die Regeln stehen in den Skill-Dateien.

### 24. November 2026

#### Sicherheitsprüfung und Veröffentlichung (Version 1.0)

*ChatGPT und Codex* · Vor dem Veröffentlichen wurde die ganze App auf Hintertüren geprüft. Das öffentliche Repository entstand.

Schwerpunkte: Checkliste, Pull Requests, Google an Konto gebunden, Prüfsummen

- **Mein Auftrag:** Ich wollte vor der Veröffentlichung die gesamte App auf Hintertüren prüfen lassen. Der Professor sollte Stand und Verlauf einsehen können.
- **Vorgehen:** Prüfung nach Checkliste, Befunde als Pull Requests behoben und nach bestandenen Prüfungen zusammengeführt. Google-Anbindung ans bestätigte Konto gebunden, private Releases gegen Prüfsummen geprüft. Dazu Installationsanleitung, README, Screenshot-Galerie, Skill-Beschreibungen und Änderungsverlauf.
- **Ergebnis:** Version 1.0 als öffentlicher Quellstand mit dokumentierten Sicherheitsgrenzen. Ab jetzt wird jede Änderung im Profil installiert und nach GitHub übertragen.

### 25. November 2026

#### Weiterbau mit Claude Code (Version 1.0.11 bis 1.0.35)

*Claude Code* · Rund 25 Versionen an einem Tag, jede getestet, installiert und dokumentiert.

Schwerpunkte: Zahlungen und Erstattungen, Outfit-Palette, Amazon-Bestellungen, Reiseguide parallel, Fünf Mengeneinheiten

- **Mein Auftrag:** Ich wechselte für den Weiterbau zu Claude Code und gab die Projektinformationen weiter. Aufträge kamen als kurze Wünsche und Listen, meist mit Bildschirmfoto: Händlererstattungen, Apple-Abos, Outfit mit Basisschicht und Farbpalette, Looks als Kacheln, Amazon-Bestellungen, Reiseguide mit Währungsrechner und Notrufnummer, Vorrat mit Einheiten.
- **Vorgehen:** Jede Liste wurde als eine Version umgesetzt. Die statische Analyse lief lokal, damit Prüfungen vor dem Hochladen bestehen, vor Änderungen an Daten gab es eine Sicherung.
- **Ergebnis:** Viele Bereiche wurden alltagstauglich: Zahlungserkennung, Bestellungen, Reisen, Vorrat und Outfit.

### 25. und 26. November 2026

#### Den Agenten verbessern (Version 1.0.34 bis 1.0.42)

*Claude Code* · Ziel: möglichst viele Anfragen verstehen, auch kombinierte und diktierte.

Schwerpunkte: Verzeichnis aller Bereiche, Nachrichten zerlegen, Entscheidungstabelle, 48 Beispielsätze, Claude als zweiter Anbieter

- **Mein Auftrag:** Der Agent sollte für die Bewertung durch den Professor viele Anfragen verstehen, auch kombinierte über mehrere Skills und mit Spracheingabe. Ich bat zuerst um eine Analyse: Was kann der Agent heute, was fehlt?
- **Vorgehen:** Analyse aus dem Code (wenig Aufgaben, kein Wissen über Projekte oder Finanzen, keine Verbindungen zwischen Skills). Daraus vier Schritte: Verzeichnis der Bereiche mit fehlertoleranter Suche, Zerlegung langer Nachrichten, Entscheidungstabelle der Skills, Testsatz mit 48 Beispielsätzen. Wegen knappen Kontingents kam Claude Code als umschaltbarer Anbieter dazu, ohne Werkzeuge im leeren Ordner.
- **Ergebnis:** 47 von 48 Beispielsätzen bestanden, der Fehlfall wurde behoben. Die README beschreibt beide Anbieter.

### 26. November 2026

#### Sicherheit und Bereinigung (Version 1.0.43 bis 1.0.59)

*Claude Code* · Hintertüren- und Datenleck-Prüfung, ohne Funktionen einzuschränken.

Schwerpunkte: npm audit, Semgrep, Gitleaks, Sicherheitsbericht, Verlauf bereinigt

- **Mein Auftrag:** Ich wollte das Gesamtprojekt auf Hintertüren und Datenlecks prüfen lassen, ohne Funktionen zu beschneiden, und ein Repository ohne interne Dokumente und private Daten.
- **Vorgehen:** Prüfung 1.0.43 fand keine Hintertüren, behob aber zu offene Dateirechte und einen Abruf mit Weiterleitungen. Aufgeräumt wurden interne Berichte und Prüfskripte. Danach der Audit nach Vorgabe des Professors mit Mustersuche nach privaten Daten. Der Git-Verlauf wurde nach Sicherung und meiner Freigabe bereinigt.
- **Ergebnis:** Ein Sicherheitsbericht und ein Befehl, der die Prüfung jederzeit lokal wiederholt.

#### Feinschliff im Alltag (Version 1.0.44 bis 1.0.88)

*Claude Code* · Fehler und Wünsche aus dem täglichen Gebrauch.

Schwerpunkte: Terminvorschläge unter dem Kalender, Farbvorausschau im Outfit, Tiefere Mailprüfung, Wetterfragen

- **Mein Auftrag:** Kleine Rückmeldungen per Bildschirmfoto: Aufgabe mit Uhrzeit erscheint doppelt, Zutaten gelten nicht als vorhanden, Bestellmails mit Warenkorb-Blöcken, Blau und Weinrot im Outfit.
- **Vorgehen:** Jede Rückmeldung wurde eine eigene kleine Version. Parallel lieferte Codex tiefere Mailprüfung, Löschen mit Bestätigung, Wetterfragen und schonenderen Mailabruf. In 1.0.58 liefen beide Stränge zusammen.
- **Ergebnis:** Nach einer Präsentation (1.2.1), in der Pilot ein neues Anliegen nach einer Terminfrage nicht erkannte, entstanden Dialogfälle, Kurzantworten zum Anklicken und eine einmalige Selbstkorrektur.

### 27. November 2026

#### Kartenexport für Google My Maps (Version 1.1.0 bis 1.2.1)

*Claude Code* · Orte einer Reise nach Kategorien auswählen und für My Maps herunterladen.

Schwerpunkte: CSV, ZIP, KML, Kartenname mit Flagge, Unterkunft nur mit Freigabe, Outfit im Urlaub

- **Mein Auftrag:** Ich gab einen ausführlichen Umsetzungs-Prompt als Markdown-Datei: Button im Urlaubsplaner, feste Kategorien mit Emojis, Auswahl pro Ort, Exportformate, Hinweise zum Import. Wichtig war mir, dass private Unterkunftsadressen nur nach ausdrücklicher Freigabe exportiert werden.
- **Vorgehen:** Umsetzung nach der Datei, danach mehrere Korrekturen durch meinen Test mit dem echten Import. Außerdem Outfit-Vorschläge während der Reise und ein eigener Bereich „Urlaub“ bei den Looks.
- **Ergebnis:** Export, der sich in Google My Maps importieren lässt. Später zog ich den Button ins Aktionen-Menü.

### 27. und 28. November 2026

#### News-Briefing (Version 1.3.0 bis 1.3.6)

*Claude Code* · Sechs Kacheln mit aktuellen Meldungen und Link zur Quelle.

Schwerpunkte: Wirtschaft, Technik, Politik, Aktien, Regional, Sport, Hintergrund-Auftrag, Einstellungen je Bereich

- **Mein Auftrag:** Ich wünschte ein kurzes tägliches Briefing im Programm, nach Bereichen getrennt, mit Einstellungen für Themen, Vereine und Werte.
- **Vorgehen:** Statt eines großen Suchauftrags laufen sechs kleine parallel, fällt eine Kachel aus, bleibt der letzte Stand sichtbar. Die Websuche wurde als zweite dokumentierte Ausnahme der Sicherheitsgrenze mit meiner ausdrücklichen Freigabe aufgenommen.
- **Ergebnis:** Ein Briefing, das bis zur nächsten Aktualisierung gespeichert bleibt. Zugeklappt nur die Schlagzeile, aufgeklappt Einordnung und Quelle.

### 28. November 2026

#### Sparplan und Depot (Version 1.4)

*Claude Code* · Monatliches Sparen einplanen und das Depot im Blick behalten.

Schwerpunkte: Sparplan, Positionen mit Kaufkurs, Screenshot-Erkennung, Kreisdiagramm und Verlauf, Schlagzeilen und Ausblick

- **Mein Auftrag:** Ich beschrieb den Wunsch zuerst frei: Sparplan in den Einstellungen, der vom Budget abgeht, ein Depot-Bereich mit Screenshot-Upload, Kreisdiagramm, Verlauf, Aktualisieren-Knopf und später Empfehlungen. Dann bat ich, vor dem Bauen noch einmal nachzufragen, ob alles richtig verstanden wurde. Vier Rückfragen klärten Reihenfolge, Kursquelle, Empfehlungen und Sparplan. Während des Baus kamen weitere Wünsche: Position mit Suche und Kaufkurs eintragen, Einzelpositionen bearbeiten, Kreisdiagramm nach Branche, eine seriöse Kursquelle, Chart wie bei Trade Republic, aktives Testen mit Beispielwerten.
- **Vorgehen:** Kurs-Quellen wurden vorab getestet, nur finanzen.net lieferte für alle Werte Preise. Suche, Kursabruf, Screenshot-Erkennung und Meldungen liefen live gegen das echte Modell mit Beispielwerten, das Chart wurde im Browser geprüft. Dazu kleine Änderungen derselben Runde: Rezepte-Mengen-Editor, Profil mit anklickbaren Interessen, Bewerbung löschen.
- **Ergebnis:** Depot-Release 1.4 mit neuer Sicherheitsdokumentation für die Websuche. Reine Überarbeitungen vorhandener Bereiche laufen künftig als kleine Schritte, nur neue Bereiche springen eine Minor-Version weiter.

#### Sicherheitsrunde und saubere Doku (Version 1.4)

*Claude Code* · Alle Prüfungen wiederholt, Verlauf bereinigt, Screenshots mit erfundener Testperson.

Schwerpunkte: 0 Schwachstellen, Frische Kopie geprüft, Testperson Max Mustermann

- **Mein Auftrag:** Ich bat darum, nach dem Release alle Sicherheits- und Hintertüren-Checks zu wiederholen, nachzusehen, dass keine privaten Daten das Gerät verlassen oder im Repository liegen, und die Dokumentation samt Screenshots mit einer erkennbar fiktiven Person zu aktualisieren.
- **Vorgehen:** Tests, npm audit, Semgrep, Mustersuche, Zugangsprüfung der laufenden App (ohne Anmeldung, falscher Host, fremde Herkunft, Pfadtricks) und ein Blick auf alle ausgehenden Verbindungen. Mit meiner Freigabe wurde der Git-Verlauf erneut umgeschrieben und in einer frischen Kopie geprüft. Die Galerie zeigt jetzt Max Mustermann.
- **Ergebnis:** README, Changelog, Entwicklungsverlauf, Sicherheitsbericht und Screenshots stehen auf dem Stand von 1.4.

#### Pilot kennt Finanzen, Depot und News (Version 1.4.1)

*Claude Code* · Der Chat beantwortet Fragen zu Gehalt, Sparplan, Depot und Meldungen und verknüpft sie.

Schwerpunkte: Depot im Verhältnis zum Gehalt, Treffsichere Antwortvorschläge, Test mit Codex und Claude

- **Mein Auftrag:** Ich bat darum, den Pilot-Chat an die neuen Bereiche Depot und News anzuknüpfen, damit er zu aktuellen Themen, Depotverlauf, Trend und Prognosen antworten und Verknüpfungen zu Gehalt und monatlichen Investments ziehen kann. Die Schnellauswahl-Bubbles sollten in allen Bereichen die richtigen Details zeigen. Getestet wurde ausführlich mit Codex, bei leerem Kontingent mit der Claude CLI.
- **Vorgehen:** Der Hub rechnet Anteile, Rendite, Trend, Sparquote und Spielraum lokal und gibt dem Modell diese Zahlen nur, wenn die Nachricht danach fragt. Antwortvorschläge werden jetzt gegen die Art der Rückfrage geprüft (Uhrzeit, Endzeit, Dauer, Tag, Ja/Nein). Dazu kommen Startfragen im leeren Chat und Anschlussfragen unter Antworten. Live-Tests: 21 Wissensfälle mit erfundenem Profil, 64 bestehende Chatfälle, dazu 10 neue Unit-Tests.
- **Ergebnis:** Version 1.4.1: Mit Claude zeigte sich, dass Finanzfragen als Erfassung missverstanden wurden; Prompt, Routing und Finanz-Skill wurden nachgezogen. Danach bestanden alle Wissensfälle mit Codex, die Finanzfälle auch mit Claude.

#### Bewerbungen: Stellensuche (Version 1.5.0)

*Claude Code* · Zweiter Tab in Bewerbungen: Stellen finden, Anschreiben aus belegten Fakten vorbereiten und per Haken im Tracker eintragen.

Schwerpunkte: Einstellungen der Stellensuche, Wahrheitsregel mit Beleg-Prüfung, Auto-Tracker ohne Duplikate

- **Mein Auftrag:** Ich übergab einen Nachtlauf-Prompt mit vier Schritten (Datenmodell und zwei Tabs, Profil mit Lebenslauf und Kriterien, Stellen per Klick und per Link, Casting mit faktenbasierten Vorlagen und Tracker-Verknüpfung) und bat um Rückfragen vor dem Start. Der Stand sollte erst lokal geprüft und noch nicht auf GitHub veröffentlicht werden.
- **Vorgehen:** Der Bewerbungstracker blieb unverändert, der neue Tab nutzt eigene Tabellen (Migration 046). Als Datenumfang habe ich Lebenslauf, Kriterien, Ort und Profil-Hintergrund festgelegt und als Grenzänderung in docs/SICHERHEIT.md dokumentiert; Links liest das Modell per Websuche erst nach Klick. Die Wahrheitsregel prüft LifePilot selbst: jedes Zitat muss wörtlich in Lebenslauf, Profil oder Zusatzinfo stehen, fremde Jahreszahlen werden verworfen. Ein lokales Testmodell mit Beispielfirmen deckt Testprofile und Demo ab.
- **Ergebnis:** Version 1.5.0 mit 9 neuen Tests (302 gesamt), Semgrep und Mustersuche ohne Funde. Der Ablauf Profil, Stellen, Casting, Anschreiben, „beworben“ und Tracker-Eintrag wurde im Demo-Profil durchgespielt; ein bereits vorhandener Eintrag derselben Stelle wird verknüpft statt verdoppelt.

#### Bewerbungsprofil: Werdegang mit Stationen (Version 1.5.1)

*Claude Code* · Lebenslauf-Upload repariert, Werdegang als Stationen mit Auswahlformularen, Auslesen aus Lebenslauf oder LinkedIn.

Schwerpunkte: Stationsformulare, automatisches Auslesen, LinkedIn-Link

- **Mein Auftrag:** Der Upload-Knopf ließ sich nicht anklicken. Der Werdegang sollte sich nach dem Hochladen automatisch füllen, ein LinkedIn-Link sollte ebenfalls funktionieren, und alles sollte als Stationen mit Auswahlformularen bearbeitbar sein. Dazu sollte das Profil in den Einstellungen übersichtlicher werden, ohne doppelte Interessen. Getestet werden sollte mit echten Lebensläufen und einem LinkedIn-Profil; gepusht wird noch nichts.
- **Vorgehen:** Der Knopf war durch einen Einwilligungs-Haken gesperrt; der Haken entfällt, ein Hinweistext ersetzt ihn. Der Werdegang liegt jetzt strukturiert (Studium, Erfahrung, Projekte, Skills, Sprachen) im bestehenden Profil, das alte Textformat wird beim Laden umgewandelt. Das Modell liest den Lebenslauf aus, LifePilot verwirft jede Station, die nicht im Dokument steht; ohne Modell erkennt ein lokaler Parser die Stationen. Interessen sind gruppiert und überlappende Vorschläge entfernt.
- **Ergebnis:** Version 1.5.1 mit 16 Tests für Jobs, darunter Layouts mit Datum in eigener Zeile und englische Lebensläufe.

#### Einheitliche Einstellungen und kompakter Lebenslauf (Version 1.5.2)

*Claude Code* · Zahnrad und Einstellungsfenster überall gleich, runde Knöpfe, Rückfragen und Lebenslauf-Auswahl in der Stellensuche.

Schwerpunkte: Einheitliche Oberfläche, Rückfragen, kompakter Lebenslauf

- **Mein Auftrag:** Alle Einstellungen sollten gleich aussehen (nur Zahnrad, Fenster von rechts), alle Knöpfe einheitlich rund sein. Die Stellensuche sollte fehlende Details erfragen und einen kompakten Lebenslauf mit den wichtigsten Punkten je Stelle bauen.
- **Vorgehen:** Gemeinsame Komponenten für Zahnrad und Einstellungsfenster in vier Bereichen; eine CSS-Regel für runde Knöpfe nach Prüfung aller Bereiche per Skript. Das Modell wählt nur Zeilen aus den gespeicherten Stationen, den Aufbau erzeugt LifePilot lokal; Rückfragen werden je Entwurf gespeichert (Migration 047).
- **Zusatz:** Vorrat & Einkauf hat eigene Einstellungen (Ernährung, Haushalt, Allergien, Abneigungen mit Suche) statt Profilfeldern; sie filtern die Rezeptvorschläge.
- **Ergebnis:** Version 1.5.2 mit 312 Tests, Semgrep und Mustersuche ohne Funde.

#### Finanz-Einstellungen und Chat-Anbindung (Version 1.5.3)

*Claude Code* · Einstellungen nach Vorbild üblicher Finanz-Apps ausgebaut, Auswertung lokal, Pilot nutzt dieselben Zahlen.

Schwerpunkte: Sparziele, Notgroschen, Monatslimits, nächste Schritte

- **Mein Auftrag:** Die Finanz-Einstellungen sollten so erweitert werden, dass der Agent damit arbeiten kann, orientiert an Finanz-Apps, und der Chat sollte mit neuen Funktionen verknüpft sein.
- **Vorgehen:** Aus dem, was Finanz-Apps abfragen, habe ich umgesetzt, was LifePilot mit vorhandenen Daten auswerten kann: Zahltag, Sparquote, Notgroschen, Sparziele, Kategorie-Limits. Eine lokale Auswertung liefert nächste Schritte; dieselben Zahlen gehen nur bei passenden Fragen an den Chat. Stellensuche- und Ernährungsdaten gehen bewusst nicht an das Modell, bis das abgestimmt ist.
- **Ergebnis:** Version 1.5.3 mit 313 Tests.

#### Bewerbungsvorlage, Sprachen und Ausgabeformat (Version 1.5.4)

*Claude Code* · Bewerbung vorbereiten im Einstellungsfenster, feste Vorlage nach dem eigenen Lebenslauf, Deutsch und English, Text, Word oder PDF.

Schwerpunkte: Vorlage, Zweisprachigkeit, Dateien erst auf Klick, Stellen aktualisieren

- **Mein Auftrag:** „Bewerbung vorbereiten“ sollte im selben Fenster wie die Einstellungen aufgehen, ohne Lebenslauf-Chips, mit einem Hinweisfeld. Lebenslauf und Anschreiben sollten sauber und bearbeitbar sein, nach dem Aufbau meines hochgeladenen Lebenslaufs und des Muster-Anschreibens, auf Deutsch und Englisch. Außerdem eine Auswahl, ob nur Text oder eine Datei entstehen soll, und ein Knopf „Stellen aktualisieren“.
- **Vorgehen:** Drei Entwürfe wurden gezeigt, gewählt wurde der Aufbau des eigenen Lebenslaufs. Daraus ist eine lokale Vorlage ohne Abhängigkeiten geworden (PDF mit Times und Helvetica, DOCX selbst gepackt). Der Prompt folgt dem Absatzaufbau des Muster-Anschreibens; für Englisch liefert das Modell Übersetzungen der gewählten Zeilen, die Überschriften und Zeiträume übersetzt LifePilot selbst. Die Kontaktdaten bleiben lokal.
- **Ergebnis:** Version 1.5.4 mit 318 Tests; die Vorlagen wurden mit Max Mustermann als PDF gerendert und geprüft.

#### Aufräumen in News und Depot (Version 1.5.5)

*Claude Code* · Zahnrad in News ganz rechts, Depot-Aktionen sauberer aufgeteilt.

- **Mein Auftrag:** In News sollte das Zahnrad wie überall ganz rechts stehen. Im Depot wirkten „Position hinzufügen“, „Screenshot hochladen“ und „Aktualisieren“ lose über den Karten und sollten sauberer gestaltet werden.
- **Vorgehen:** Die Aktionen wandern dorthin, wo sie wirken: Kurse aktualisieren in den Depotwert, Position und Screenshot in den Kopf der Positionen, im Stil der Finanz-Karten.

#### Projekte in Uni, Arbeit, Privat und der Unirechner (Version 1.5.6)

*Claude Code* · Neue Reiter in Projekte, Notenrechner im Reiter Uni, Mails, die auf eine Antwort warten, und mehr Datensparsamkeit bei allen Modellaufrufen.

Schwerpunkte: Unirechner, Prüfungsordnung per Websuche, Wartet auf Antwort, Teams-Einladungen, Skills wie die Leiste

- **Mein Auftrag:** Projekte sollten in Uni, Arbeit und Privat aufgeteilt werden, mit einem Archiv. Im Reiter Uni wollte ich einen Notenrechner wie in meinem ChatGPT-Verlauf: Leistungsübersicht hochladen oder am Studienanfang den Plan aus der Prüfungsordnung holen, Schnitt immer oben, Semester zum Aufklappen, feste Credits, Noten nur eintippen, Kurse verschieben, Freimodule, Auslandssemester ersetzen. Das sollte für jede Hochschule funktionieren, getestet mit meiner Übersicht, der Uni Konstanz und der Uni Wien. Bei den Mails sollte eine Kategorie „Wartet auf Antwort“ mit Antwortvorschlägen kommen, Teams-Einladungen sollten mit richtigem Datum und Link erkannt werden, und die Skills-Seite sollte wie die Leiste geordnet sein und nur echte Skills zeigen. Dazu: so wenig private Daten wie möglich an Codex oder Claude.
- **Vorgehen:** Gerechnet wird lokal; das Modell liest nur Kursnamen, Credits, Noten und Semester und sucht die Ordnung nur mit Hochschule, Studiengang, Abschluss und Version. Eine zentrale Schutzschicht entfernt Matrikelnummer, Geburtsdatum, Steuer-ID, IBAN und Kartennummern aus jedem Modellaufruf. Mit meiner echten Übersicht stimmte die Rechnung erst nach einer verbesserten Gewichtungsregel mit der Gesamtnote der Übersicht überein; seitdem vergleicht LifePilot beide selbst. Mail-Ketten werden auf die neueste Nachricht gekürzt, Kalendereinladungen (.ics) werden als einzige Anhänge lokal gelesen, nach ausdrücklicher Freigabe.
- **Ergebnis:** Version 1.5.6 mit 343 Tests; Uni Konstanz (31 Kurse, Gewichtung 30/50/5/15 %) und Uni Wien (36 Lehrveranstaltungen, österreichische Notenskala) im Testprofil geprüft.

#### Dunkler Modus „Graphit“ und klügere Terminvorschläge (Version 1.6.0)

*Claude Code* · Zweites Erscheinungsbild für die ganze App, Überschneidungen mit Nachfrage, Terminlisten aus Hochschulmails, aufgeräumte wichtige Nachrichten.

Schwerpunkte: Dunkler Modus, Farbtoken, Überschneidungen, Terminlisten, wichtige Nachrichten

- **Mein Auftrag:** Bei einer Überschneidung sollte LifePilot den anderen Termin nennen und erst nach einer zweiten Bestätigung eintragen. Aus einer Hochschulmail mit einer Liste von Feedback-Zeiten sollte mein eigener Termin mit Vorlauf entstehen und der Vorlesung zugeordnet werden. „Wichtige Nachrichten“ sollten wirklich wichtig sein. Die Versionsübersicht sollte aus README und Profil verschwinden. Dazu ein dunkler Modus nach einer Lovable-Palette („Graphit“), in den Einstellungen per Klick wählbar und mit „Anwenden“ bestätigt, und Screenshots in beiden Modi.
- **Vorgehen:** Rund 150 fest eingetragene Farben wurden auf gemeinsame Farbtoken umgestellt; der dunkle Modus setzt nur diese Token neu, Aufbau und Abstände bleiben gleich. Eine automatische Prüfung über alle Seiten, Reiter und Klappbereiche fand keine hellen Restflächen und keinen Text unter 4,5:1. Terminlisten werden lokal gelesen, nur die eigene Zeile wird gespeichert. Die README zeigt die Bilder passend zum GitHub-Design, die Galerie gibt es hell und dunkel.
- **Ergebnis:** Version 1.6.0 mit 346 Tests.

#### Planung, Startfragen und Google-Status (Version 1.6.1)

*Claude Code* · Eigene Planungsangaben, mehr sinnvolle Pilot-Fragen und eine ehrliche Anzeige der Google-Anmeldung.

- **Mein Auftrag:** Die Google-Anmeldung sollte dauerhaft bleiben und aktuell angezeigt werden. Danach sollte der erste Schritt aus dem gemeinsamen Brainstorming kommen, ohne die Sicherheit zu lockern, und Pilot sollte zu jedem Bereich eine Frage anbieten.
- **Vorgehen:** Das Google-Projekt wurde auf „In Produktion“ gestellt. Planungsangaben wirken nur lokal auf die Suche nach freier Zeit. Beim Prüfen der Startfragen fiel auf, dass Umlaute die Themenerkennung verhinderten.
- **Nachgebessert:** Die erste Planungsseite fragte zu viel Privates ab. Schlaf und Puffer sind wieder entfernt; dafür kommen Vorschläge aus dem Kalender, Orte per Suche oder Maps-Link mit geschätzter Fahrzeit. Leere Freigabebereiche auf der Startseite sind in einer Zeile „Alles erledigt“ zusammengefasst. Ein Abschnitt mit bereichsübergreifenden Hinweisen wurde gebaut, überzeugte noch nicht und ist wieder herausgenommen.
- **Ergebnis:** Version 1.6.1 mit 352 Tests.

#### iPhone-App, Tagesplan und Briefing (Version 1.7.0)

*Claude Code* · LifePilot aufs iPhone, ohne den Mac zu öffnen, und ein Tagesplan, der sagt, wann es losgeht.

- **Mein Auftrag:** Keine Export-Datei, sondern Aktualisieren auf Knopfdruck, nur im eigenen Netz und zuerst ungepusht testen. Danach Einkauf und Häkchen vom iPhone zurück an den Mac, ein Morgen- und Abendbriefing mit Aufstehzeit, „Wann muss ich los?“ mit echter Bus- und Bahnverbindung ab einer festen Haltestelle und sonntags ein Wochenrückblick. Die App wie ein Webdesigner durchgehen: Wischen, Größen, Zurück, Übersicht, Einstellungen. Einzelne Bereiche am iPhone per Code sperrbar. Zum Release eine README, die wahlweise ganz dunkel oder ganz hell ist, in der Reihenfolge der linken Leiste, mit eigener iPhone-Anleitung.
- **Vorgehen:** Der Mac erzeugt eine mit AES-256-GCM verschlüsselte Kopie, ein eigener Server auf 127.0.0.1 liefert nur App und Chiffrat, Tailscale reicht ihn ins Tailnet weiter. Zurück nimmt er nur eine feste Liste von Änderungen an. Los- und Aufstehzeit entstehen lokal aus Terminen, Wochenrhythmus, Orten und Fahrzeiten; aufs iPhone gehen nur Uhrzeit und Ziel, nie ein Ort.
- **Nachgebessert:** Ein Tab-Wechsel löschte den Verlauf, Tippflächen waren teils unter 44 Punkt, und im Wochenrückblick wären Aufgabentitel auch ohne Freigabe der Aufgaben aufs iPhone gegangen. Safari stapelte lange Titel im Aufgaben-Board übereinander; ein Grid-Fehler in WebKit, behoben mit Flexbox. Im echten Alltag fiel auf: Ein Teams-Termin galt als Weg zum Sport, nach einer ausgelassenen ersten Vorlesung stand keine Losgehzeit mehr da, und die Bahnauskunft schickte über einen ungewollten Umweg. Online-Termine zählen jetzt ohne Weg, der nächste Termin am selben Ort bekommt eine eigene Zeit, und Verbindungen starten an der gewählten Haltestelle. Der zuerst geplante Bahndienst existierte nicht mehr; ersetzt durch Transitous. Screenshots entstehen jetzt im selben Zustand hell und dunkel, damit keine Anleitung Farben mischt.
- **Ergebnis:** Version 1.7.0 mit 370 Tests.

#### Reise im Chat umplanen (Version 1.7.1)

*Claude Code* · Eine fertige Reise im Gespräch anpassen, statt sie neu zu erstellen.

- **Mein Auftrag:** Herausfinden, warum der Reiseguide mit „Vorgang abgebrochen“ endete, und es dauerhaft beheben. Danach im Pilot-Chat bestimmen können, wann ich was mache, mit passenden Tagestiteln, und Tagespunkte ändern oder löschen.
- **Vorgehen:** Der Fehler ließ sich nachstellen: Ein Planungsschritt für vier Tage brauchte länger als sein Zeitlimit, die Wiederholung wurde vom Gesamtlimit abgebrochen. Jetzt plant LifePilot drei Tage pro Schritt mit eigenem Zeitbudget und zeigt den Fortschritt. Im Chat liefert das Modell nur Stichwort, Tag und Anweisung; welche Punkte gemeint sind, entscheidet LifePilot lokal und fragt vor jeder Änderung nach.
- **Nachgebessert:** Die erste Suche verglich Wortteile; „alle“ steckt in „Markthalle“, und so wanderte ein ganzer Tag mit. Gesucht wird jetzt nur über ganze Wörter. Ein Ortsname im Tagestitel nahm den ganzen Tag mit, auch wenn der Titel mehrere Orte nannte; das gilt jetzt nur bei Titeln mit einem Thema. Ein umformulierter Text wurde mitten im Wort abgeschnitten und wird nun am Satzende gekürzt.
- **Ergebnis:** Version 1.7.1 mit 376 Tests.

#### iPhone als zweiter Arbeitsplatz, Widget und Pilot überall (Version 1.7.2)

*Claude Code* · Vom iPhone aus alles erledigen, solange der Mac per Tailscale erreichbar ist.

- **Mein Auftrag:** Jeden Bereich am iPhone bearbeiten können, den Pilot-Chat mit Sprache, Foto und Anhang wie am Mac, Bestätigungen am iPhone. Danach die ganze App durchgehen (Fristen mit Datum, keine umbrechenden Titel, schlanke Formulare). Aus dem Alltag: Pilot kannte mein Spiel nicht, Rückfragen hatten keine Knöpfe, beim Einkauf fehlte der Mengenvergleich, Bestellungen für andere landeten im Kleiderschrank, Rückgabefristen musste ich selbst eintragen. Zum Schluss ein Widget mit allem Wichtigen für heute, kostenlos und sicher.
- **Vorgehen:** Das iPhone schickt nur eine feste Liste von Änderungen mit Stand und Konfliktschutz. Der Chat läuft über den Mac; zurück gehen nur Verlauf, Antworttext, Rückfragen und Bestätigungen. Sprache wird am iPhone in WAV umgewandelt und am Mac lokal erkannt. Google-Termine gehen nur mit Titel und Zeit an das Modell. Antwortknöpfe entstehen am Mac aus Regeln und eigenen Daten. Das Widget nutzt eine eigene, nur lesende Adresse; der Schlüssel liegt im Schlüsselbund, nicht im Skript.
- **Nachgebessert:** Der Chat schloss sich nach ein paar Sekunden, weil er alle sechs Sekunden neu gezeichnet wurde. Die iOS-Spracherkennung hängt in Home-Bildschirm-Apps; ersetzt durch Aufnahme und Erkennung am Mac. Das Stoppen der Aufnahme wartete auf eine Meldung, die iOS nicht immer schickt. Eine Installation brach nachts einen laufenden Auftrag ab; Neustarts warten jetzt. Die Fristen-Automatik überschrieb eine früher eingetragene Frist; behoben und wiederhergestellt. Zwei Tests nutzten denselben Port.
- **Ergebnis:** Version 1.7.2 mit 419 Tests.

#### Erinnerungen, Mitteilungen nach Wahl und Ort & Weg (Version 1.7.3)

*Claude Code* · Ein eigener Bereich für alles, was man nicht vergessen darf, und ein iPhone, das sich einstellen lässt wie der Mac.

- **Mein Auftrag:** Erinnerungen getrennt von Aufgaben, aufgebaut wie Apple Erinnerungen, mit Push, im Kalender mit eigenem Symbol und mit Retouren, Abos und Kalender verbunden. Aufgaben immer mit Frist. Im Chat Erinnerungen anlegen, auch als Serie, mit gezielten Rückfragen und Knöpfen. Am iPhone Mitteilungen je Art wählen und das ganze Profil bearbeiten, auch offline. Zu jedem Termin den Ort übernehmen oder suchen, mit Startpunkt und Weg.
- **Vorgehen:** Eigene Tabelle für Erinnerungen mit Hinweis 1 und 2; Retouren- und Kündigungsfristen werden aus ihren Bereichen abgeleitet. Die Mitteilungen laufen über eine Schleife am Mac, jede Art abschaltbar, mit Ruhezeit. Der Chat erkennt „Erinner mich …“ lokal ohne Modell. Profil und Planung gehen über dieselbe Warteschlange wie andere iPhone-Änderungen, feldweise mit Konfliktschutz. Orte sucht der Mac wie in der Planung.
- **Nachgebessert:** Die nächtliche Aufräumung von macOS löschte ältere Dateien im temporären Arbeitsordner; der Stand wurde aus Git wiederhergestellt und der Arbeitsordner aus dem temporären Bereich verlegt. Nach den Screenshots: Abstände in Karten, Kalenderzeilen im Monat, Ortssuche und Häkchen am iPhone.
- **Ergebnis:** Version 1.7.3 mit 437 Tests.

### 7. bis 18. Dezember 2026

#### Kalender-Plus und Design-Durchgang (Version 1.7.8)

*Claude Code* · Neuer Termin wie im Apple Kalender, Erinnerungen im Kalender, Prüfung nach Apples Richtlinien.

- **Mein Auftrag:** Ein „+“ im Kalender für Termine und Erinnerungen, aufgebaut wie bei Apple. Danach die ganze App nach Apples Human Interface Guidelines prüfen und verbessern.
- **Vorgehen:** Ein fremder Design-Skill wurde vor der Nutzung auf Hintertüren geprüft. Gemessen wurden Schriftgrößen, Kontrast und Tippflächen auf allen Seiten, am Mac und am iPhone. Erinnerungen bekamen eine eigene Kategorie im Kalender statt eines eigenen Bereichs.
- **Nachgebessert:** Der Pilot-Chat fiel einmal aus, weil zwei Versionsangaben nicht zusammenpassten. Seitdem prüft ein Test alle Versionsangaben.
- **Ergebnis:** Version 1.7.8.

### 26. Dezember 2026

#### Kleiderschrank neu gedacht (Version 1.8.0)

*Claude Code* · Mehrere Teile aus einem Foto, saubere Produktbilder, Outfit des Tages, alles auch am iPhone.

- **Mein Auftrag:** Kleidung schneller erfassen: ein Foto genügt, auch mit mehreren Teilen, und das Bild soll sauber aussehen. Der ganze Outfit-Assistent soll auch am iPhone laufen.
- **Vorgehen:** Die KI beschreibt das Teil, gesucht wird mit dieser Beschreibung in öffentlichen Shops. Eigene Fotos gehen erst nach Zustimmung an ein Modell. Produktadresse, Körpermaße und Tragefotos bleiben auf dem Mac.
- **Nachgebessert:** Suchtreffer zeigten anfangs Personen oder falsche Farben. Die Auswahl wurde mehrfach an Beispielen gemessen und nachgestellt.
- **Ergebnis:** Version 1.8.0.

### 27. Dezember 2026

#### Ein Design für Mac und iPhone (Version 1.9.3)

*Claude Code* · Gleiche Farben, Abstände, Knöpfe und Formulare überall, Suche mit ⌘K.

- **Mein Auftrag:** Alles soll aus einem Guss sein: gleiche Abstände, Knöpfe nebeneinander, wenig sichtbar und Details auf Klick.
- **Vorgehen:** Feste Stufen für Schrift, Abstand und Rundung in einer Datei, dazu Regeln in docs/DESIGN.md. Ein Test meldet jede Abweichung. Jede Seite wurde per Bildschirmfoto geprüft und bewertet, bis das Ergebnis stimmte.
- **Nachgebessert:** Einzelne Formulare am iPhone wichen noch ab; sie wurden Seite für Seite angeglichen.
- **Ergebnis:** Version 1.9.3.

#### Einkauf nach Abteilungen, Reisen mit Bildern, iPhone ohne Mac (Version 1.12.1)

*Claude Code* · Der Alltag unterwegs: im Laden, auf Reisen und ohne Verbindung.

- **Mein Auftrag:** Die Einkaufsliste in der Reihenfolge des Ladens, der Urlaubsplaner mit Fotos und weniger Text, und nach einem Abgleich soll am iPhone fast alles ohne den Mac gehen. Im Chat soll ein genannter Ort gleich mit Weg und Verbindung übernommen werden.
- **Vorgehen:** Outfits stellt das iPhone aus vorbereiteten Looks zusammen, Fotos und Änderungen warten verschlüsselt. Bilder kommen von Wikipedia und Wikimedia Commons mit Urheber und Lizenz. Buchungsnummern und Unterlagen bleiben auf dem Mac.
- **Nachgebessert:** Beim Beenden des Einkaufs blieben einzelne Artikel stehen, und der Reiseblock im Google-Kalender konnte doppelt erscheinen. Beides ist behoben.
- **Ergebnis:** Version 1.12.1.

### 28. Dezember 2026

#### Pilot führt mehr aus und das Modell ist wählbar (Version 1.14.2)

*Claude Code* · Mehrere Aufträge in einer Nachricht, Änderungen zurücknehmen, Fragen zum Antippen ohne KI.

- **Mein Auftrag:** Pilot soll alles verknüpfen, nichts übersehen und schnell antworten. Außerdem will ich je Bereich wählen, welches Modell arbeitet.
- **Vorgehen:** Vorgefertigte Fragen und viele Alltagssätze beantwortet der Mac selbst. Alles andere liest das gewählte Modell. Noten, Erinnerungen und Ausgaben bleiben bei den direkten Antworten auf dem Mac. Vier Bereiche haben ein eigenes, umstellbares Modell.
- **Nachgebessert:** „Was steht heute an?“ führte einmal zu einer Kleiderfrage. Feste Regeln greifen jetzt nur noch, wenn sie eindeutig sind.
- **Ergebnis:** Version 1.14.2.

#### Wetter auf Start und Düfte mit KI (Version 1.15.3)

*Claude Code* · Wetterkarte mit Zeitstrahl, Duftkarten füllen sich selbst aus.

- **Mein Auftrag:** Das Wetter wie in einer Wetter-App, aber klein und neben dem nächsten Termin. Düfte sollen ihre Angaben selbst finden.
- **Vorgehen:** Das Wetter kommt von Open-Meteo, für den Wohnort oder während einer Reise für das Ziel. Zur Duftrecherche geht nur der Name des Dufts nach außen.
- **Nachgebessert:** Ein Kleidungsstück ließ sich nicht löschen, weil es in einem Look steckte, und die Meldung dazu stand außerhalb des Bildschirms. Jetzt verschwindet es auch aus den Looks, und Fehler bleiben sichtbar.
- **Ergebnis:** Version 1.15.3.

### 31. Dezember 2026

#### Prüfung mit 41 Punkten (Version 1.16.0)

*Claude Code* · Tägliche Sicherung, direktere iPhone-App, Start bei schwachem Netz.

- **Mein Auftrag:** Eine Checkliste für gute Apps und eine Anleitung zu Bewegung auf Mac und iPhone anwenden, testen und gleich verbessern.
- **Vorgehen:** Geprüft wurden Datensicherung, Zugriff ohne Anmeldung, versteckte Anweisungen in Kalendereinträgen, Fehlerfälle, Kontrast und Gesten. Eine Wiederherstellung wurde im Demo-Profil wirklich durchgespielt. Neue Installationen lassen sich zurücknehmen.
- **Nachgebessert:** Die iPhone-App lud sich bei jeder Rückkehr neu, weil zwei Versionsnummern nicht passten. Die Gesten sind im Browser geprüft, nicht auf einem echten iPhone.
- **Ergebnis:** Version 1.16.0 mit 550 Tests.

## Wie ich die Assistenten gebrieft habe

| Muster | Beschreibung |
|---|---|
| Fehler mit Bildschirmfoto | Ein Satz und ein Bild genügen. So entstand der neu geordnete Termineditor. |
| Echtes Beispiel | Eine nicht erkannte Mail oder Bestellung als Vorlage. Der Assistent leitet die Regel ab und schreibt einen Test mit erfundenen Daten. |
| Anforderungsliste | Mehrere Punkte in einer Nachricht, die nacheinander als eine Version umgesetzt werden. |
| Markdown-Plan | Große Vorhaben als nummerierte Schritte, vorab mit Gemini und Antigravity ausgearbeitet und dann in Codex oder Claude Code abgearbeitet. |
| Erst fragen, dann bauen | Der Assistent erklärt zuerst, was möglich ist und was fehlt. Erst danach gebe ich frei. |
| Freigabe und Sparsamkeit | Ausdrückliche Freigaben für Versionen, Datenfreigaben und Löschungen. Wenig Modellkontingent heißt: Prüfungen ohne Modellaufruf. |

## Leitlinien, die ich vorgegeben habe

- **Funktion vor Oberfläche:** Erst funktioniert es, dann wird es schön gemacht.
- **Der Agent erkennt selbst:** Auch bei Tippfehlern, Diktat und langen Nachrichten. Nachfragen nur bei echter Unklarheit.
- **Ich bestätige, der Rest läuft:** Einmalige Freigaben statt ständiger Rückfragen.
- **Keine privaten Daten im Repository:** Profil, Zugangsdaten und Datenbank bleiben lokal.
- **Sicherheitsgrenzen nur nach Rückfrage:** Der Assistent sagt direkt, wenn etwas nicht stimmt.

---

Alle Daten in dieser Übersicht sind aus dem öffentlichen Entwicklungsverlauf des Projekts zusammengefasst. Zugangsdaten, private Netzwerkangaben und persönliche Inhalte sind nicht enthalten. Die frühen 0.x-Versionen sind im Arbeitsprotokoll nicht datiert und nach Reihenfolge eingeordnet.
