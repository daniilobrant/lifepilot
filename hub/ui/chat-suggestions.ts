import {chatTopics,strip} from '../runtime/chat-topics.ts'

/* Vorschläge zum Antippen: Startfragen im leeren Chat und passende Anschlussfragen nach einer Antwort zu Finanzen, Depot oder News. */
export const starterSuggestions=['Wie steht mein Depot?','Was bleibt mir diesen Monat übrig?','Was gibt es Neues bei meinen Aktien?','Was steht diese Woche an?']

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
    {text:'Wie viele Monatsgehälter steckt in meinem Depot?',skip:/\bmonatsgehalt/u},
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
