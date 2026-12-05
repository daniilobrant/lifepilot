import type {Store} from './store.ts'
import {financeOverview} from './finance.ts'
import {financeInsights} from './finance-insights.ts'
import {listHoldings,investedCents} from './depot.ts'
import {loadDepotNews} from './depot-news.ts'
import {loadNews} from './news.ts'
import {newsCategories,newsTitles,type NewsCategory} from './news-types.ts'
import {chatTopics,patterns,strip} from './chat-topics.ts'
export {chatTopics}
export type {Topics} from './chat-topics.ts'
import {dateInBerlin,shiftDay} from './values.ts'

/*
 * Fachwissen für den Pilot-Chat: Finanzen, Depot und News. Die Daten bleiben lokal und gehen nur dann an das gewählte Modell,
 * wenn die aktuelle (oder die vorherige) Nutzernachricht erkennbar danach fragt. Alle Rechnungen (Anteile, Renditen, Verhältnisse)
 * erledigt LifePilot selbst, das Modell formuliert nur.
 */
const pct=(value:number)=>Math.round(value*10)/10
const euros=(cents:number)=>Math.round(cents)/100
const change=(from:number,to:number)=>from>0?pct((to-from)/from*100):null

export function depotKnowledge(store:Store,today=dateInBerlin()) {
  const holdings=listHoldings(store)
  if(!holdings.length)return {vorhanden:false,hinweis:'Im Depot sind noch keine Positionen gespeichert.'}
  const total=holdings.reduce((sum,item)=>sum+item.valueCents,0)
  const invested=holdings.reduce((sum,item)=>sum+(investedCents(item)??0),0)
  const knownCost=holdings.filter(item=>investedCents(item)!==null)
  const knownValue=knownCost.reduce((sum,item)=>sum+item.valueCents,0)
  const by=(key:'category'|'sector')=>Object.entries(holdings.reduce<Record<string,number>>((sum,item)=>({...sum,[item[key]]:(sum[item[key]]??0)+item.valueCents}),{}))
    .sort((a,b)=>b[1]-a[1]).map(([name,cents])=>({name,wert:euros(cents),anteilProzent:total?pct(cents/total*100):0}))
  const history=(holdings.length?store.db.prepare('SELECT taken_on,total_cents,invested_cents FROM depot_snapshots ORDER BY taken_on ASC LIMIT 800').all():[]) as {taken_on:string,total_cents:number,invested_cents:number}[]
  const at=(days:number)=>{const day=shiftDay(today,-days);return [...history].reverse().find(row=>row.taken_on<=day)}
  const last=history.at(-1)
  const trend=(days:number)=>{const old=at(days);return old&&last&&old.taken_on!==last.taken_on?{seit:old.taken_on,veraenderungProzent:change(old.total_cents,last.total_cents),veraenderungEuro:euros(last.total_cents-old.total_cents),
    hinweis:last.invested_cents!==old.invested_cents?'Zwischenzeitlich wurde nachinvestiert oder verkauft; die Veränderung enthält das.':undefined}:null}
  const step=Math.max(1,Math.ceil(history.length/12))
  const priceDates=holdings.map(item=>item.priceAt).filter((value):value is string=>!!value).sort()
  return {
    vorhanden:true,stand:today,kurseVom:priceDates.at(-1)?.slice(0,10)??null,quelleKurse:'finanzen.net (per Websuche, kann von der Börse abweichen)',
    gesamtwert:euros(total),investiert:euros(invested),
    gewinnVerlust:knownCost.length?{euro:euros(knownValue-knownCost.reduce((sum,item)=>sum+(investedCents(item)??0),0)),
      prozent:change(knownCost.reduce((sum,item)=>sum+(investedCents(item)??0),0),knownValue),berechnetFuer:knownCost.length+' von '+holdings.length+' Positionen (mit Kaufkurs)'}:null,
    nachKategorie:by('category'),nachBranche:by('sector'),
    positionen:[...holdings].sort((a,b)=>b.valueCents-a.valueCents).slice(0,25).map(item=>{
      const cost=investedCents(item)
      return {name:item.name,isin:item.isin||null,kategorie:item.category,branche:item.sector,stueck:item.quantity,kaufkurs:item.buyPrice,kurs:item.price,wert:euros(item.valueCents),
        anteilProzent:total?pct(item.valueCents/total*100):0,renditeProzent:cost?change(cost,item.valueCents):null,kaufdatum:item.buyDate}}),
    verlauf:{punkte:history.length,erster:history[0]?.taken_on??null,
      trend:{sieben:trend(7),dreissig:trend(30),neunzig:trend(90),seitBeginn:history.length>1&&last?{seit:history[0].taken_on,veraenderungProzent:change(history[0].total_cents,last.total_cents),veraenderungEuro:euros(last.total_cents-history[0].total_cents)}:null},
      werte:history.filter((_,index)=>index%step===0||index===history.length-1).map(row=>({datum:row.taken_on,gesamt:euros(row.total_cents),investiert:euros(row.invested_cents)}))},
    hinweis:'Zahlen sind lokal berechnet. Das ist keine Anlageberatung und keine Kursprognose.',
  }
}

export function financeKnowledge(store:Store,today=dateInBerlin()) {
  const month=today.slice(0,7), view=financeOverview(store,month,today), totals=view.totals, plan=view.settings
  const holdings=listHoldings(store), depot=holdings.reduce((sum,item)=>sum+item.valueCents,0)
  const base=totals.base||totals.income
  const byCategory=new Map<string,number>()
  for(const entry of view.entries)if(entry.kind==='fixed'||entry.kind==='subscription'||entry.kind==='expense'){
    const key=entry.kind==='subscription'?'Abos':entry.kind==='fixed'?'Fixkosten':'Variable Ausgaben'
    byCategory.set(key,(byCategory.get(key)??0)+(entry.cycle==='yearly'?Math.ceil(entry.cents/12):entry.cents))
  }
  return {
    monat:month,hinweis:'Beträge in Euro, netto, pro Monat. Alle Verhältnisse stehen unter rechnung.',
    einnahmenGehalt:euros(totals.base),einnahmenGesamt:euros(totals.income),fixkosten:euros(totals.fixed),abos:euros(totals.subscriptions),
    variableAusgabenBisher:euros(totals.variable),sparplanMonatlich:euros(totals.savings),
    spielraumNachFixkostenAbosSparplan:euros(totals.room),saldoDiesenMonat:euros(totals.balance),
    investierbarLautPlanung:view.investable===null?null:euros(view.investable),puffer:plan.buffer===null?null:euros(plan.buffer),
    geplanteVariableAusgaben:plan.variablePlan===null?null:euros(plan.variablePlan),sparziel:plan.target===null?null:euros(plan.target),
    posten:view.entries.filter(entry=>entry.kind!=='expense').slice(0,40).map(entry=>({art:entry.kind==='income'?'Einnahme':entry.kind==='fixed'?'Fixkosten':'Abo',
      name:entry.title,betrag:euros(entry.cents),rhythmus:entry.cycle==='yearly'?'jährlich':'monatlich',kategorie:entry.category})),
    letzteMonate:view.history.map(item=>({monat:item.month,einnahmen:euros(item.income),ausgaben:euros(item.spending),saldo:euros(item.balance)})),
    rechnung:{
      sparquoteProzent:base>0?pct(totals.savings/base*100):null,
      fixkostenAnteilProzent:base>0?pct((totals.fixed+totals.subscriptions)/base*100):null,
      sparplanProJahr:euros(totals.savings*12),
      depotGesamtwert:holdings.length?euros(depot):null,
      depotInMonatsgehaeltern:holdings.length&&base>0?pct(depot/base):null,
      monateSparplanBisZiel:plan.target&&totals.savings>0?Math.max(0,Math.ceil((plan.target-depot)/totals.savings)):null,
      zusammenMonatlichFrei:euros(totals.room),
    },
    einstellungen:financeInsights(store,today),
    ausgabenNachArt:[...byCategory].map(([name,cents])=>({name,betrag:euros(cents)})),
  }
}

const compact=(item:{headline:string,summary:string,source:string,published:string|null,url?:string})=>({titel:item.headline,zusammenfassung:item.summary.slice(0,220),quelle:item.source,datum:item.published})
export function newsKnowledge(store:Store,message:string) {
  const text=strip(message)
  const briefing=loadNews(store), depot=loadDepotNews(store)
  const wanted=newsCategories.filter(key=>text.includes(strip(newsTitles[key]).split(' ')[0])||
    (key==='aktien'&&/\b(boe?rse|dax|aktie|aktien|etf|zins|markt)/u.test(text))||(key==='technik'&&/\b(ki|tech|software|apple|iphone)\b/u.test(text))) as NewsCategory[]
  const categories=(wanted.length?wanted:newsCategories) as NewsCategory[]
  return {
    briefingVom:briefing?.created.slice(0,10)??null,
    ueberblick:briefing?.overview||null,
    kategorien:briefing?Object.fromEntries(categories.map(key=>[newsTitles[key],(briefing.categories[key]??[]).slice(0,wanted.length?5:3).map(compact)])):null,
    depotMeldungen:depot?{vom:depot.created.slice(0,10),meldungen:depot.headlines.slice(0,6).map(item=>({position:item.position,...compact(item)})),
      ausblick:depot.outlook.slice(0,3).map(item=>({thema:item.title,begruendung:item.reason.slice(0,260)}))}:null,
    hinweis:briefing||depot?'Nur diese gespeicherten Meldungen sind bekannt; sie können veraltet sein. Nenne Datum und Quelle. Erfinde nichts dazu.':
      'Es gibt noch kein News-Briefing und keine Depot-Meldungen. Verweise auf „News aktualisieren“ im Bereich News bzw. „Überblick erstellen“ im Depot.',
  }
}

export function chatKnowledge(store:Store,messages:string[],today=dateInBerlin()) {
  const topics=chatTopics(messages)
  if(!topics.depot&&!topics.finance&&!topics.news)return undefined
  const safe=<T>(read:()=>T)=>{try{return read()}catch{return undefined}}
  return {
    hinweis:'Lokal berechnete Daten zu den Bereichen, nach denen die Nachricht fragt. Antworte nur daraus in summary (ohne Änderungen, tasks und actions leer). Zahlen aus „rechnung“ und den Feldern übernehmen, nicht selbst neu rechnen. Keine Anlageberatung, keine erfundenen Kurse oder Prognosen: Ausblicke nennen nur die gespeicherten Meldungen. Nenne den Stand (Datum).',
    ...(topics.finance?{finanzen:safe(()=>financeKnowledge(store,today))}:{}),
    ...(topics.depot?{depot:safe(()=>depotKnowledge(store,today))}:{}),
    ...(topics.news?{news:safe(()=>newsKnowledge(store,messages.at(-1)??''))}:{}),
  }
}
