import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {quickHits,type QuickEntry} from '../../../hub/ui/quick-hits.ts'
import {modelProvider} from '../../../hub/adapters/model-choice.ts'

const entry=(title:string,group:QuickEntry['group'],words=''):QuickEntry=>({title,group,words,icon:'home',open(){}})
const entries=[entry('Muster aufräumen','Aufgaben'),...Array.from({length:15},(_,n)=>entry('Bereich '+n,'Bereiche')),entry('Finanzen & Abos','Bereiche','geld budget'),entry('Parfüm','Direkt zu')]

test('Die Suche zeigt ohne Eingabe alles, Bereiche zuerst',()=>{
  const hits=quickHits(entries,'')
  assert.equal(hits.length,entries.length)
  assert.equal(hits[0].group,'Bereiche')
  assert.equal(hits.at(-1)?.group,'Aufgaben')
})
test('Die Suche findet andere Wörter und ignoriert Umlautpunkte',()=>{
  assert.deepEqual(quickHits(entries,'Geld').map(hit=>hit.title),['Finanzen & Abos'])
  assert.deepEqual(quickHits(entries,'parfum').map(hit=>hit.title),['Parfüm'])
  assert.deepEqual(quickHits(entries,'gibtesnicht'),[])
})
test('Jedes Formular mit Startfeld setzt den Cursor nach dem Öffnen',()=>{
  for(const name of ['reminders','appointment-form','tasks-board','finance','grocery','projects'])
    assert.match(readFileSync(new URL('../../../hub/ui/'+name+'.tsx',import.meta.url),'utf8'),/data-autofocus/u,name)
})
test('Ohne eigene Wahl ist Claude der Anbieter',()=>assert.equal(modelProvider(),'claude'))
