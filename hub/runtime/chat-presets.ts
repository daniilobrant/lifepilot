// Fragen zum Antippen. Jede hat eine feste Antwort auf dem Mac, ohne KI; alles frei Getippte versteht das Modell.
// Reine Funktionen ohne Node-Importe, auch für die Oberfläche. Neue Startfragen brauchen hier einen Eintrag (chat-presets.test.ts prüft das).
export const presets = {
  'Was steht heute an?': 'today', 'Welche Fristen kommen?': 'deadlines', 'Welche Fristen sind offen oder überfällig?': 'deadlines',
  'Prüf meine Mails': 'mails', 'Wie wird das Wetter morgen?': 'weather', 'Aktuelle News?': 'news', 'Was gibt es Neues in der Technik?': 'newsTech',
  'Wann habe ich 2 Stunden frei?': 'free', 'Welche freien Zeitfenster habe ich diese Woche?': 'free',
  'Stand meiner Projekte?': 'projects', 'Stand meiner Bewerbungen?': 'jobs', 'Wann ist meine nächste Reise?': 'trip',
  'Was koche ich mit meinem Vorrat?': 'recipes', 'Was kann ich heute aus meinem Vorrat kochen?': 'recipes',
  'Was fehlt beim Einkauf?': 'shopping', 'Was ziehe ich heute an?': 'outfit', 'Offene Rückgaben?': 'returns',
  'Was bleibt mir übrig?': 'left', 'Was bleibt nach Fixkosten und Sparplan übrig?': 'room', 'Wie hoch ist meine Sparquote?': 'savings',
  'Wie viel Prozent vom Gehalt gehen für Abos und Fixkosten drauf?': 'fixedShare', 'Wie viel vom Gehalt kann ich noch investieren?': 'invest',
  'Wie steht mein Depot?': 'depot', 'Wie hat sich mein Depot in 30 Tagen entwickelt?': 'depotTrend', 'Wie ist mein Depot verteilt?': 'depotSplit',
  'Wie viele Monatsgehälter stecken in meinem Depot?': 'depotSalaries', 'Gibt es Meldungen zu meinen Positionen?': 'depotNews',
  'Gibt es Meldungen zu meinen Aktien?': 'depotNews', 'Was ist der Ausblick für mein Depot?': 'depotOutlook',
} as const satisfies Record<string, string>
export type Preset = typeof presets[keyof typeof presets]
const plain = (text: string) => text.toLocaleLowerCase('de-DE').replace(/[?!.\s]+/gu, ' ').trim()
const known = new Map<string, Preset>(Object.entries(presets).map(([text, key]) => [plain(text), key]))
/** Nur der genaue Wortlaut zählt, nichts Ähnliches. */
export const presetOf = (text: string): Preset | undefined => known.get(plain(text)) ?? (/^was kann ich heute mit meinem vorrat für \d{1,2} portion(?:en)? kochen$/u.test(plain(text)) ? 'recipes' : undefined)
/** Eine selbst getippte Frage (kein Auftrag): Die liest das Modell. */
export const typedQuestion = (text: string) => !presetOf(text) && (/\?\s*$/u.test(text) || /^(?:was|wer|wie|wo|wann|welche[rsnm]?|hab|habe|steht|gibt|ist|sind|kommt)(?!\p{L})/iu.test(text.trim()))
