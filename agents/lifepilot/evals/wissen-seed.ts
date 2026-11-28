import {Store} from '../../../hub/runtime/store.ts'
import {saveFinance,saveFinanceSettings,financeSettings} from '../../../hub/runtime/finance.ts'
import {saveHolding} from '../../../hub/runtime/depot.ts'
import {randomUUID} from 'node:crypto'

/** Erfundenes Profil „Max Mustermann“ für Tests des Chat-Wissens (Finanzen, Depot, News). Keine echten Daten. */
export const seedDay='2026-11-28'
export function seededStore(){
  const store=new Store(':memory:')
  const month='2026-01'
  const add=(kind:string,title:string,cents:number,extra:Record<string,unknown>={})=>saveFinance(store,{kind,title,cents,cycle:'monthly',category:'',...extra},month)
  add('income','Gehalt Werkstudent',240000)
  add('fixed','Miete',72000,{category:'Wohnen & Haushalt',dueDay:1})
  add('fixed','Krankenversicherung',12000,{category:'Versicherung & Verwaltung'})
  add('subscription','Spotify Premium',1099,{category:'Abos'})
  add('subscription','Fitnessstudio',2999,{category:'Abos'})
  saveFinanceSettings(store,{savingsPlan:30000,buffer:50000,target:2000000,variablePlan:40000},financeSettings(store).revision)
  store.db.prepare('UPDATE finance_settings SET data=json_set(data,\'$.savingsFrom\',\'2026-01\') WHERE singleton=1').run()
  saveHolding(store,{name:'iShares Core MSCI World',isin:'IE00B4L5Y983',symbol:'EUNL',category:'ETF',sector:'Breit gestreut',quantity:52.5,buyPrice:88,buyDate:'2026-02-03',price:104})
  saveHolding(store,{name:'Apple',isin:'US0378331005',symbol:'AAPL',category:'Aktie',sector:'Technologie',quantity:6,buyPrice:170,buyDate:'2026-03-10',price:225})
  saveHolding(store,{name:'Bitcoin',isin:'',symbol:'BTC',category:'Krypto',sector:'Krypto',quantity:0.05,buyPrice:60000,buyDate:'2026-05-01',price:82000})
  saveHolding(store,{name:'Tagesgeld',isin:'',symbol:'',category:'Cash',sector:'Cash',valueCents:80000})
  store.db.prepare('DELETE FROM depot_snapshots').run()
  const days=[[0,11710],[7,11520],[30,11190],[60,10850],[90,10400],[150,9300]] as const
  const base=new Date(seedDay+'T12:00:00Z')
  for(const [ago,total] of days){
    const date=new Date(base.getTime()-ago*86400000).toISOString().slice(0,10)
    store.db.prepare('INSERT INTO depot_snapshots (id,taken_on,total_cents,invested_cents) VALUES (?,?,?,?)').run(randomUUID(),date,total*100,Math.min(total,9100)*100)
  }
  const news={created:seedDay+'T08:00:00.000Z',headlines:[
    {position:'Apple',headline:'Apple stellt neue iPhone-Reihe vor',summary:'Analysten erwarten stärkere Nachfrage im Weihnachtsgeschäft.',source:'Handelsblatt',url:'https://example.com/a',published:'2026-11-27'},
    {position:'Bitcoin',headline:'Bitcoin schwankt vor Zinsentscheid',summary:'Anleger warten auf die US-Notenbank.',source:'Reuters',url:'https://example.com/b',published:'2026-11-26'},
  ],outlook:[{title:'Zinsentscheid der US-Notenbank im Dezember',reason:'Kann Technologiewerte und Krypto kurzfristig bewegen.'}]}
  store.db.prepare('INSERT INTO depot_news (id,data,created_at) VALUES (1,?,?)').run(JSON.stringify(news),news.created)
  const empty=Object.fromEntries(['wirtschaft','technik','politik','aktien','regional','sport'].map(key=>[key,[]]))
  const briefing={created:seedDay+'T08:00:00.000Z',location:'Musterstadt',overview:'Ruhiger Börsentag, Fokus auf Zinsen.',categories:{...empty,
    aktien:[{headline:'DAX legt leicht zu',summary:'Der DAX schloss 0,4 Prozent im Plus.',details:'',source:'Tagesschau',url:'https://example.com/c',published:'2026-11-27'}],
    technik:[{headline:'Neue KI-Modelle für Laptops',summary:'Hersteller bringen lokale KI-Funktionen.',details:'',source:'heise',url:'https://example.com/d',published:'2026-11-27'}]}}
  store.db.prepare('INSERT INTO news_briefing (id,data,created_at) VALUES (1,?,?)').run(JSON.stringify(briefing),briefing.created)
  return store
}
