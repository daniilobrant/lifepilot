import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Store} from '../../../hub/runtime/store.ts'
import {localReply} from '../../../hub/runtime/chat-local.ts'
import {quickIndex} from '../../../hub/runtime/quick-index.ts'
import {quickHits,type QuickEntry} from '../../../hub/ui/quick-hits.ts'
import {surplusManual} from '../../../hub/runtime/backups.ts'
import {confirmedMailAccount} from '../../../hub/runtime/mail-sync.ts'
import {GmailRateLimit} from '../../../hub/connectors/google.ts'
import {growth} from '../../../hub/runtime/depot-types.ts'
import {reach,unreachable} from '../../../hub/ui/reach.ts'

const withStore=(run:(store:Store)=>void)=>{const store=new Store(':memory:','private');try{run(store)}finally{store.db.close()}}

test('„Verschieb das mal“ ohne Tag fragt nach, statt abzubrechen',()=>withStore(store=>{
  store.workspace.add(null,{title:'Kisten besorgen',detail:'',date:'2027-01-01',kind:'task'} as never,'ui')
  for(const text of ['Verschieb das mal','Kannst du das verschieben?','Verschieb es bitte']){
    const reply=localReply({store,text,previous:undefined})
    assert.equal(reply?.result.questions[0],'Welche Aufgabe soll ich verschieben?',text)
    assert.equal(reply?.local.compose,'Verschieb „{}“')
  }
  assert.match(localReply({store,text:'Verschieb das auf übermorgen',previous:undefined})!.result.questions[0]!,/^Welche Aufgabe soll ich auf übermorgen legen/u)
}))
test('Die Suche kennt Einträge aller Bereiche, ohne Beträge und Notizen',()=>withStore(store=>{
  store.db.prepare("INSERT INTO finance_entries (id,kind,month,until_month,revision,data) VALUES ('f1','fixed','2026-12',NULL,1,?)").run(JSON.stringify({kind:'fixed',title:'Miete WG',cents:42000,category:'Wohnen',note:'geheim'}))
  const items=quickIndex(store)
  assert.deepEqual(items.map(item=>[item.area,item.title,item.detail]),[['finance','Miete WG','Finanzen · Wohnen']])
  assert.doesNotMatch(JSON.stringify(items),/42000|geheim/u)
}))
test('Einträge erscheinen in der Suche erst mit Suchtext',()=>{
  const entries:QuickEntry[]=Array.from({length:30},(_,n)=>({title:'Artikel '+n,group:'Einträge',icon:'home',open(){}}))
  assert.equal(quickHits(entries,'').length,0)
  assert.equal(quickHits(entries,'artikel').length,12)
})
test('Von Hand angelegte Sicherungen: zehn bleiben, ältere Dateien ohne neuen Namen sind tabu',()=>{
  const own=Array.from({length:12},(_,n)=>`hand-2027-01-${String(n+1).padStart(2,'0')}T10-00-00-000Z-0b0b0b0b-1111-4222-8333-444444444444.sqlite3`)
  const others=['auto-2026-12-31.sqlite3','before-umbau.sqlite3','2026-11-24T10-00-00-000Z-0b0b0b0b-1111-4222-8333-444444444444.sqlite3','hand-notiz.sqlite3']
  assert.deepEqual(surplusManual([...others,...own]).sort(),own.slice(0,2))
})
test('Die Gmail-Adresse wird gemerkt, bis sich die Verbindung ändert',async()=>{
  let calls=0,grant='gmail-content:1',limited=false
  const google={mailGrant:()=>grant,mailboxAddress:async()=>{calls++;if(limited)throw new GmailRateLimit();return 'Max@example.org'}}
  assert.equal(await confirmedMailAccount(google),'max@example.org');assert.equal(await confirmedMailAccount(google),'max@example.org')
  assert.equal(calls,1)
  grant='gmail-content:2';limited=true
  await assert.rejects(confirmedMailAccount(google),{status:503})
  assert.equal(calls,2)
})
test('Einzahlungen ins Depot zählen nicht als Gewinn',()=>{
  assert.deepEqual(growth({totalCents:100_00,investedCents:100_00},{totalCents:220_00,investedCents:200_00}),{cents:20_00,percent:10})
  assert.equal(growth({totalCents:100_00,investedCents:100_00},{totalCents:200_00,investedCents:200_00}).cents,0)
  assert.equal(growth({totalCents:0,investedCents:0},{totalCents:0,investedCents:0}).percent,null)
})
test('Verbindungsabbruch: Lesen einmal wiederholen, Schreiben nie, Meldung auf Deutsch',async()=>{
  const real=globalThis.fetch;let calls=0
  try{
    globalThis.fetch=(async()=>{calls++;if(calls===1)throw new TypeError('Failed to fetch');return new Response('{}')}) as never
    assert.equal((await reach('/api/x',undefined,1)).status,200);assert.equal(calls,2)
    calls=0;globalThis.fetch=(async()=>{calls++;throw new TypeError('Failed to fetch')}) as never
    await assert.rejects(reach('/api/x',{method:'POST'},1),{message:unreachable});assert.equal(calls,1)
  }finally{globalThis.fetch=real}
})
