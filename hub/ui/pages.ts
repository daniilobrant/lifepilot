

export const navigation = [
  { title: 'Übersicht', links: [['Start', 'home'], ['Kalender', 'calendar'], ['Aufgaben','listtodo'], ['Posteingang', 'inbox'], ['News', 'news']] },
  { title: 'Planen', links: [['Projekte','folder'], ['Unirechner','cap'], ['Bewerbungen', 'briefcase'], ['Urlaubsplaner', 'plane']] },
  { title: 'Persönlich', links: [['Finanzen & Abos','wallet'], ['Vorrat & Einkauf','basket'], ['Outfit-Assistent', 'shirt'], ['Bestellungstracker', 'parcel']] },
] as const
export type Page = typeof navigation[number]['links'][number][0] | 'Einstellungen'
/** Andere Wörter, unter denen man einen Bereich in der Suche findet. */
export const areaWords: Partial<Record<Page,string>> = {
  Start:'übersicht heute', Kalender:'termine erinnerungen woche', Aufgaben:'todo fristen', Posteingang:'mails nachrichten email', News:'nachrichten',
  Projekte:'uni arbeit privat', Unirechner:'noten schnitt studium', Bewerbungen:'jobs stellen', Urlaubsplaner:'reisen urlaub',
  'Finanzen & Abos':'geld budget ausgaben gehalt', 'Vorrat & Einkauf':'einkaufsliste lebensmittel', 'Outfit-Assistent':'kleidung styling studio',
  Bestellungstracker:'pakete lieferung retoure', Einstellungen:'skills funktionen profil verbindungen iphone',
}
