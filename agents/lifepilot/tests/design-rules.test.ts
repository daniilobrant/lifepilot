import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'

const root=new URL('../../../',import.meta.url)
const read=(path:string)=>readFileSync(new URL(path,root),'utf8')
const screens=readdirSync(new URL('hub/ui/',root)).filter(name=>name.endsWith('.tsx')).map(name=>['hub/ui/'+name,read('hub/ui/'+name)] as const)
const styles=['hub/ui/app.css','mobile/app/app.css'].map(name=>[name,read(name)] as const)
const hits=(text:string,rule:RegExp)=>[...text.matchAll(rule)].map(hit=>hit[0].slice(0,80))

test('Schriftgrößen kommen aus den festen Stufen',()=>{
  for(const [name,css] of styles)assert.deepEqual(hits(css,/font-size:\s*\d[\d.]*px/g),[],name)
})
test('Keine Großbuchstaben-Überschriften und keine Zierschrift',()=>{
  for(const [name,css] of styles)assert.deepEqual(hits(css,/text-transform:\s*uppercase|Georgia/g),[],name)
})
test('Rückfragen und Dateiauswahl nutzen die gemeinsamen Bausteine',()=>{
  for(const [name,code] of screens){
    assert.deepEqual(hits(code,/window\.(?:confirm|alert|prompt)\(/g),[],name)
    // Sichtbare Browser-Felder sind nicht erlaubt: entweder FilePick, versteckt hinter einem Knopf oder in einer eigenen Ablagefläche (ward-).
    if(!name.endsWith('/dialog.tsx')&&!/className="ward-(?:file|drop)/.test(code))assert.deepEqual(hits(code,/<input(?![^>]*\bhidden\b)[^>]*type="file"/g),[],name)
  }
})
test('Datumsfelder nutzen DateInput und TimeInput',()=>{
  for(const [name,code] of screens)if(!name.endsWith('/presentation.tsx'))assert.deepEqual(hits(code,/<input[^>]*type="(?:date|time)"/g),[],name)
})
test('Emojis gibt es nur als Produktbild im Einkauf',()=>{
  const emoji=/[\u{1F300}-\u{1FAFF}]/gu
  for(const [name,code] of screens)if(!name.includes('grocery'))assert.deepEqual(hits(code,emoji),[],name)
  const phone=read('mobile/app/app.js').split('\n').filter(line=>!line.startsWith('const groups='))
  assert.deepEqual(hits(phone.join('\n'),emoji),[])
})
