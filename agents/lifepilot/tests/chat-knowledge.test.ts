import {test} from 'node:test'
import assert from 'node:assert/strict'
import {agentDirectory} from '../../../hub/runtime/agent-directory.ts'
import {chatKnowledge,chatTopics,depotKnowledge,financeKnowledge} from '../../../hub/runtime/chat-knowledge.ts'
import {endTimeChoices,fitChoices,questionKind} from '../../../hub/runtime/choice-rules.ts'
import {cleanChoices} from '../tools/validate.ts'
import {quickReplyFor} from '../../../hub/ui/chat-quick-replies.ts'
import {followUpSuggestions,starterSuggestions} from '../../../hub/ui/chat-suggestions.ts'
import {seededStore,seedDay} from '../evals/wissen-seed.ts'

test('Themen werden in der Nachricht erkannt, neutrale Nachrichten bleiben ohne Zahlen',()=>{
  assert.deepEqual(chatTopics(['Wie hoch ist mein Depot gerade?']),{depot:true,finance:false,news:false})
  assert.equal(chatTopics(['Wie viel vom Gehalt kann ich investieren?']).finance,true)
  assert.equal(chatTopics(['Wie passt mein Depot zu meinem Gehalt?']).finance,true)
  assert.equal(chatTopics(['Gibt es aktuelle Meldungen zu meinen Aktien?']).news,true)
  for(const neutral of ['Zahnarzt am 3.12. um 10 Uhr','Erinner mich morgen an die Wäsche','Was koche ich heute?','Plan 4 Tage Lissabon','Welche Termine habe ich morgen?'])
    assert.deepEqual(chatTopics([neutral]),{depot:false,finance:false,news:false},neutral)
  // Kurze Folgefrage übernimmt das Thema der Nachricht davor.
  assert.equal(chatTopics(['Wie steht mein Depot?','Und wie viel davon ist Krypto?']).depot,true)
  assert.equal(chatTopics(['Wie steht mein Depot?','Zahnarzt morgen um 10 Uhr bitte eintragen und danach Einkaufen gehen']).depot,false)
})

test('Das Verzeichnis enthält Zahlen nur bei passender Frage',()=>{
  const store=seededStore()
  try{
    assert.equal(agentDirectory(store,'Zahnarzt morgen um 10 Uhr',seedDay,['Zahnarzt morgen um 10 Uhr']).wissen,undefined)
    const asked=agentDirectory(store,'Wie hoch ist mein Depot?',seedDay,['Wie hoch ist mein Depot?']).wissen as any
    assert.equal(asked.depot.gesamtwert,11710)
    assert.equal(asked.finanzen,undefined)
    assert.ok(!JSON.stringify(asked).includes('Gehalt Werkstudent'))
  }finally{store.db.close()}
})

test('Depot-Wissen rechnet Anteile, Rendite und Trend lokal',()=>{
  const store=seededStore()
  try{
    const depot=depotKnowledge(store,seedDay) as any
    assert.equal(depot.gesamtwert,11710)
    assert.equal(depot.investiert,8640)
    assert.equal(depot.gewinnVerlust.euro,2270)
    assert.equal(depot.nachKategorie[0].name,'ETF')
    assert.equal(depot.nachKategorie[0].anteilProzent,46.6)
    assert.equal(depot.nachKategorie.find((item:any)=>item.name==='Krypto').anteilProzent,35)
    assert.equal(depot.verlauf.trend.dreissig.veraenderungEuro,520)
    assert.equal(depot.verlauf.trend.dreissig.veraenderungProzent,4.6)
    assert.equal(depot.positionen[0].name,'iShares Core MSCI World')
    assert.equal(depot.positionen.find((item:any)=>item.name==='Apple').renditeProzent,32.4)
  }finally{store.db.close()}
})

test('Finanzwissen verknüpft Gehalt, Sparplan und Depot',()=>{
  const store=seededStore()
  try{
    const finance=financeKnowledge(store,seedDay) as any
    assert.equal(finance.einnahmenGehalt,2400)
    assert.equal(finance.fixkosten,840)
    assert.equal(finance.sparplanMonatlich,300)
    assert.equal(finance.spielraumNachFixkostenAbosSparplan,1219.02)
    assert.equal(finance.rechnung.sparquoteProzent,12.5)
    assert.equal(finance.rechnung.depotInMonatsgehaeltern,4.9)
    assert.equal(finance.rechnung.fixkostenAnteilProzent,36.7)
    assert.equal(finance.rechnung.sparplanProJahr,3600)
    assert.equal(finance.rechnung.monateSparplanBisZiel,28)
  }finally{store.db.close()}
})

test('News-Wissen nennt gespeicherte Meldungen und den Depot-Ausblick, nichts erfundenes',()=>{
  const store=seededStore()
  try{
    const both=chatKnowledge(store,['Was ist der Ausblick für mein Depot?'],seedDay) as any
    assert.match(JSON.stringify(both.news.depotMeldungen.ausblick),/Zinsentscheid/u)
    const tech=chatKnowledge(store,['Was gibt es Neues in der Technik?'],seedDay) as any
    assert.deepEqual(Object.keys(tech.news.kategorien),['Technik'])
    store.db.prepare('DELETE FROM news_briefing').run();store.db.prepare('DELETE FROM depot_news').run()
    const none=chatKnowledge(store,['Was sind die aktuellen News?'],seedDay) as any
    assert.match(none.news.hinweis,/noch kein News-Briefing/u)
  }finally{store.db.close()}
})

test('Ohne Positionen meldet das Depot-Wissen das offen',()=>{
  const store=seededStore()
  try{
    store.db.prepare('DELETE FROM depot_holdings').run()
    assert.equal((depotKnowledge(store,seedDay) as any).vorhanden,false)
  }finally{store.db.close()}
})

test('Rückfragearten werden erkannt',()=>{
  assert.equal(questionKind('Willst du ein bestimmtes Teil anziehen?'),'yesno')
  assert.equal(questionKind('Soll ich den Termin eintragen?'),'yesno')
  assert.equal(questionKind('Soll ich Raps oder Rapsöl nehmen?'),'other')
  assert.equal(questionKind('Wann endet er?'),'endtime')
  assert.equal(questionKind('Er beginnt um 15 Uhr. Wann endet er?'),'endtime')
  assert.equal(questionKind('Um wie viel Uhr beginnt der Termin?'),'time')
  assert.equal(questionKind('Wie lange dauert der Termin?'),'duration')
  assert.equal(questionKind('An welchem Tag findet das statt?'),'date')
  assert.equal(questionKind('Wie heißt der Termin?'),'other')
})

test('Antwortvorschläge passen zur Frage, sonst entfallen sie',()=>{
  // Uhrzeit-Frage: Datumsvorschläge sind falsch und fallen weg.
  assert.equal(cleanChoices(['Heute','Morgen','Übermorgen'],['Um wie viel Uhr beginnt der Termin?']),undefined)
  assert.deepEqual(cleanChoices(['Um 9 Uhr','Um 14 Uhr','Um 18 Uhr'],['Um wie viel Uhr beginnt der Termin?']),['Um 9 Uhr','Um 14 Uhr','Um 18 Uhr'])
  // Endzeit: nur spätere Zeiten als der Start.
  assert.deepEqual(cleanChoices(['Bis 14 Uhr','Bis 16 Uhr','Bis 17 Uhr'],['Er beginnt um 15 Uhr. Wann endet er?']),['Bis 16 Uhr','Bis 17 Uhr'])
  // Datum: Uhrzeiten sind falsch.
  assert.equal(cleanChoices(['Um 9 Uhr','Um 14 Uhr'],['An welchem Tag findet das statt?']),undefined)
  assert.deepEqual(cleanChoices(['Samstag, 28. November','Samstag, 5. Dezember'],['An welchem Tag findet das statt?']),['Samstag, 28. November','Samstag, 5. Dezember'])
  // Dauer.
  assert.equal(cleanChoices(['Bis 16 Uhr','Bis 17 Uhr'],['Wie lange dauert der Termin?']),undefined)
  assert.deepEqual(cleanChoices(['30 Minuten','1 Stunde'],['Wie lange dauert der Termin?']),['30 Minuten','1 Stunde'])
  // Ja/Nein wird immer exakt Ja und Nein.
  assert.deepEqual(cleanChoices(['Okay','Lieber nicht'],['Soll ich den Termin eintragen?']),['Ja','Nein'])
  // Mehrere Fragen: keine Bubbles, weil unklar wäre, zu welcher sie gehören.
  assert.equal(cleanChoices(['Ja','Nein'],['Wann?','Wo?']),undefined)
  // Auswahl zwischen Dingen bleibt, wie sie ist.
  assert.deepEqual(cleanChoices(['Weekday-Jeans','Zara-Hemd'],['Welches Teil meinst du?']),['Weekday-Jeans','Zara-Hemd'])
  assert.equal(fitChoices(['Wie heißt du?'],['A']) ?.length,1)
})

test('Fallback-Vorschläge der Oberfläche passen zur Rückfrage',()=>{
  assert.deepEqual(quickReplyFor(['Er beginnt um 15 Uhr. Wann endet er?']),{kind:'choices',choices:['Bis 16 Uhr','Bis 16:30 Uhr','Bis 17 Uhr']})
  assert.equal(quickReplyFor(['Wann endet er?']),undefined)
  assert.deepEqual(quickReplyFor(['Wie lange dauert der Termin?']),{kind:'choices',choices:['30 Minuten','60 Minuten','90 Minuten']})
  assert.deepEqual(quickReplyFor(['Um wie viel Uhr beginnt der Termin?']),{kind:'choices',choices:['Um 09:00 Uhr','Um 14:00 Uhr','Um 17:00 Uhr']})
  assert.equal(quickReplyFor(['Wie heißt der Termin?']),undefined)
  assert.deepEqual(endTimeChoices('Ab 22 Uhr, wann endet es?'),['Bis 23 Uhr','Bis 23:30 Uhr'])
  assert.equal(endTimeChoices('Ab 23 Uhr, wann endet es?'),undefined)
})

test('Anschlussfragen passen zum Thema und wiederholen die gestellte Frage nicht',()=>{
  assert.equal(starterSuggestions.length,15)
  assert.equal(new Set(starterSuggestions).size,15)
  // Die Fragen zu Zahlen und News müssen das passende lokale Wissen auslösen.
  assert.equal(chatTopics(['Was bleibt mir übrig?']).finance,true)
  assert.equal(chatTopics(['Wie steht mein Depot?']).depot,true)
  assert.equal(chatTopics(['Aktuelle News?']).news,true)
  // Umlaute werden zu u/o/a vereinfacht; beide Schreibweisen müssen greifen.
  for(const text of ['Wie viel ist übrig?','Wie viel ist uebrig?','Wie hoch ist meine Rücklage?'])assert.equal(chatTopics([text]).finance,true,text)
  assert.equal(chatTopics(['Was macht die Börse?']).news,true)
  const depot=followUpSuggestions('Wie hoch ist mein Depot gerade?')
  assert.equal(depot.length,3)
  assert.ok(depot.every(text=>/Depot|Gehalt|Meldungen|Positionen/u.test(text)))
  assert.ok(!followUpSuggestions('Wie hat sich mein Depot in den letzten 30 Tagen entwickelt?').includes('Wie hat sich mein Depot in 30 Tagen entwickelt?'))
  assert.ok(followUpSuggestions('Wie hoch ist meine Sparquote?').every(text=>!/Sparquote/u.test(text)))
  assert.deepEqual(followUpSuggestions('Zahnarzt morgen um 10 Uhr'),[])
  assert.deepEqual(followUpSuggestions('Was kochen wir heute?'),[])
})
