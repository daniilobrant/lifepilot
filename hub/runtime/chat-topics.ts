/* Erkennung der Themen Finanzen, Depot und News in Chatnachrichten. Reine Funktionen ohne Node-Importe, auch für die Oberfläche. */
export const strip=(text:string)=>text.toLocaleLowerCase('de-DE').normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/gu,'ss')
export const patterns={
  depot:/\b(depot|aktie|aktien|etf|etfs|fonds|krypto|bitcoin|anleihe|rohstoff|portfolio|position|positionen|rendite|performance|kurs|kurse|dividende|boerse|dax|msci|wertpapier|bestand|trend|prognose|ausblick|verlauf|gewinn|verlust|investiert|anlage)/u,
  finance:/\b(gehalt|einkommen|einnahme|einnahmen|netto|budget|ausgabe|ausgaben|fixkosten|abo|abos|spar|sparplan|sparrate|sparquote|ruecklage|puffer|zahltag|notgroschen|sparziel|sparziele|limit|limits|monatslimit|uebrig|geld|finanz|finanzen|monatlich|invest|investier|leisten|verhaeltnis|vermoegen)/u,
  news:/\b(news|nachricht|nachrichten|meldung|meldungen|schlagzeile|schlagzeilen|aktuell|aktuelle|aktuellen|neuigkeit|neuigkeiten|passiert|politik|wirtschaft|technik|sport|regional|boerse|markt|maerkte)/u,
  link:/\b(vergleich|vergleiche|verhaeltnis|anteil|gehalt|einkommen|netto|leisten|sparquote|monatlich|invest|investier|spar|sparplan|insgesamt|zusammen|im verhaeltnis|wie viel|wieviel|prozent)/u,
}
export type Topics={depot:boolean,finance:boolean,news:boolean}
/** Erkennt die gefragten Bereiche in der letzten Nachricht; bei kurzen Folgefragen zählt auch die Nachricht davor. */
export function chatTopics(messages:string[]):Topics {
  const latest=strip(messages.at(-1)??''), before=strip(messages.at(-2)??'')
  const short=latest.split(/\s+/u).filter(Boolean).length<=8
  const text=short?before+' '+latest:latest
  const depot=patterns.depot.test(text), finance=patterns.finance.test(text), news=patterns.news.test(text)
  const both=(depot&&patterns.link.test(text))||(depot&&finance)
  // Reine Nachrichten- oder Wetterfragen brauchen keine Zahlen.
  return {depot:depot||both,finance:finance||both||(depot&&/\b(gehalt|einkommen|monat|spar|invest)/u.test(text)),news:news&&!/\b(termin|aufgabe|kalender)\b/u.test(text)||(depot&&/\b(prognose|ausblick|trend|aktuell|meldung|news|warum|grund)/u.test(text))}
}

