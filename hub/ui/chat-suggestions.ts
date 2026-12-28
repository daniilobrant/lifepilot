import {chatTopics,strip} from '../runtime/chat-topics.ts'

/* Vorschläge zum Antippen: Startfragen im leeren Chat und passende Anschlussfragen nach einer Antwort zu Finanzen, Depot oder News. */
/* Eine alltagstaugliche Frage je Bereich. Nur Fragen, für die LifePilot eigene Daten oder einen Skill hat; bei Finanzen die zwei wichtigsten. */
export const starterGroups=[
  {title:'Heute',items:['Was steht heute an?','Welche Fristen kommen?','Prüf meine Mails','Wie wird das Wetter morgen?','Aktuelle News?']},
  {title:'Planen',items:['Wann habe ich 2 Stunden frei?','Stand meiner Projekte?','Stand meiner Bewerbungen?','Wann ist meine nächste Reise?']},
  {title:'Persönlich',items:['Was bleibt mir übrig?','Wie steht mein Depot?','Was koche ich mit meinem Vorrat?','Was fehlt beim Einkauf?','Was ziehe ich heute an?','Offene Rückgaben?']},
]
/** Drei Fragen, die zur offenen Seite passen. */
export const pageQuestions:Record<string,string[]|undefined>={
  Start:['Was steht heute an?','Welche Fristen kommen?','Was ziehe ich heute an?'],
  Kalender:['Was steht heute an?','Wann habe ich 2 Stunden frei?','Wann ist meine nächste Reise?'],
  Aufgaben:['Welche Fristen kommen?','Wann habe ich 2 Stunden frei?','Stand meiner Projekte?'],
  Posteingang:['Prüf meine Mails','Welche Fristen kommen?','Offene Rückgaben?'],
  News:['Aktuelle News?','Wie wird das Wetter morgen?','Gibt es Meldungen zu meinen Positionen?'],
  Projekte:['Stand meiner Projekte?','Wann habe ich 2 Stunden frei?','Welche Fristen kommen?'],
  Unirechner:['Stand meiner Projekte?','Welche Fristen kommen?','Wann habe ich 2 Stunden frei?'],
  Bewerbungen:['Stand meiner Bewerbungen?','Prüf meine Mails','Welche Fristen kommen?'],
  Urlaubsplaner:['Wann ist meine nächste Reise?','Wie wird das Wetter morgen?','Was ziehe ich heute an?'],
  'Finanzen & Abos':['Was bleibt mir übrig?','Wie steht mein Depot?','Wie hoch ist meine Sparquote?'],
  'Vorrat & Einkauf':['Was koche ich mit meinem Vorrat?','Was fehlt beim Einkauf?','Was bleibt mir übrig?'],
  'Outfit-Assistent':['Was ziehe ich heute an?','Wie wird das Wetter morgen?','Was steht heute an?'],
  Bestellungstracker:['Offene Rückgaben?','Prüf meine Mails','Was bleibt mir übrig?'],
}
export const starterSuggestions=starterGroups.flatMap(group=>group.items)

type Follow={text:string,skip:RegExp}
const follow={
  depot:[
    {text:'Wie hat sich mein Depot in 30 Tagen entwickelt?',skip:/\b(?:30 tage|entwickelt|trend|verlauf)/u},
    {text:'Wie ist mein Depot verteilt?',skip:/\b(?:verteilt|verteilung|anteil)/u},
    {text:'Gibt es Meldungen zu meinen Positionen?',skip:/\b(?:meldung|meldungen|news|nachrichten)/u},
    {text:'Wie viel vom Gehalt kann ich noch investieren?',skip:/\b(?:gehalt|investieren)/u},
  ],
  finance:[
    {text:'Wie hoch ist meine Sparquote?',skip:/\bsparquote/u},
    {text:'Was bleibt nach Fixkosten und Sparplan übrig?',skip:/\b(?:uebrig|bleibt)/u},
    {text:'Wie viel Prozent vom Gehalt gehen für Abos und Fixkosten drauf?',skip:/\b(?:prozent|fixkosten)/u},
    {text:'Wie viele Monatsgehälter stecken in meinem Depot?',skip:/\bmonatsgehalt/u},
  ],
  news:[
    {text:'Was ist der Ausblick für mein Depot?',skip:/\b(?:ausblick|prognose)/u},
    {text:'Was gibt es Neues in der Technik?',skip:/\btechnik/u},
    {text:'Gibt es Meldungen zu meinen Aktien?',skip:/\b(?:aktie|aktien|meldungen)/u},
  ],
} satisfies Record<string,Follow[]>

/** Höchstens drei Anschlussfragen, die zur gestellten Frage passen und nicht dasselbe nochmal fragen. */
export function followUpSuggestions(input:string):string[] {
  const topics=chatTopics([input])
  const text=strip(input)
  const order:(keyof typeof follow)[]=topics.depot?['depot','finance','news']:topics.finance?['finance','depot']:topics.news?['news','depot']:[]
  const picked:string[]=[]
  for(const key of order)for(const item of follow[key])
    if(!item.skip.test(text)&&!picked.includes(item.text)&&picked.length<3)picked.push(item.text)
  return picked
}
