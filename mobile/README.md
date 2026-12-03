# Handy-App

Die Oberfläche fürs iPhone. Sie zeigt eine verschlüsselte Kopie, die du in LifePilot unter **Einstellungen → iPhone** mit „Fürs iPhone aktualisieren“ erzeugst.

- Der iPhone-Server (`hub/runtime/mobile.ts`) liefert diese Dateien und das Chiffrat und nimmt nur die Änderungen aus `hub/runtime/mobile-sync.ts` an (Einkauf, Vorrat, Rezepte, Häkchen). Er kennt keine LifePilot-Schnittstellen und hört nur auf 127.0.0.1.
- Weiterleitung ins eigene Tailnet: `tailscale serve http://127.0.0.1:45188`. Nie `funnel` verwenden.
- Welche Felder mitgehen, steht allein in `hub/runtime/mobile-snapshot.ts`.
- Änderungen und Häkchen warten offline auf dem Handy und gehen beim nächsten Aktualisieren an den Mac.
- „Unterwegs“ auf Start und „los …“ an Terminen kommen fertig gerechnet vom Mac (`hub/runtime/day-plan.ts`), ohne Orte; bei Bus und Bahn mit den Schritten der Verbindung.
- Gesten: vom linken Rand zurück, seitlich Reiter wechseln, nach unten ziehen zum Aktualisieren, Blatt nach unten schließen. Jeder Tab behält seinen Verlauf.
