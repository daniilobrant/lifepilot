import { fileURLToPath } from 'node:url'
import { phoneScript } from '../../../hub/runtime/mobile.ts'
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
  const phone=phoneScript(fileURLToPath(new URL('../../../mobile/app', import.meta.url))).toString('utf8').split('\n').filter(line=>!line.startsWith('const groups='))
  assert.deepEqual(hits(phone.join('\n'),emoji),[])
})
test('Abstände kommen aus den festen Stufen',()=>{
  // Erlaubt sind var(--s-…), 0, auto, 1px-Linien und die Sicherheitsränder des iPhones, siehe docs/DESIGN.md.
  for(const [name,css] of styles){
    const free=[...css.matchAll(/[\s;{](?:(?:row-|column-)?gap|(?:padding|margin)(?:-[a-z-]+)?):\s*([^;}]+)/g)]
      .filter(hit=>/(?<![\w-])(?!1px)\d*\.?\d+(?:px|rem|em)\b/.test(hit[1])).map(hit=>hit[0].trim().slice(0,80))
    assert.deepEqual(free,[],name)
  }
})
test('Zusammengehörige Knöpfe bleiben in einer Reihe',()=>{
  const [desk,phone]=styles.map(([,css])=>css)
  // Nebeneinander, solange der Platz reicht; sonst in die nächste Zeile statt übereinander (Fehler vom 31.12.2026).
  assert.match(desk,/\.actions \{ flex-wrap:wrap; \}/)
  assert.match(desk,/\.actions > button \{[^}]*min-width:min-content;[^}]*max-width:100%;/)
  assert.deepEqual(hits(desk,/^\.chat[^{\n]*\.actions[^{\n]*button[^{\n]*\{[^}\n]*min-width:\d/gm),[])
  assert.match(phone,/\.row2\{flex-wrap:nowrap\}/)
  // Am iPhone folgt nach der grünen Hauptaktion kein zweiter Knopf in einer eigenen Zeile.
  const code=phoneScript(fileURLToPath(new URL('../../../mobile/app', import.meta.url))).toString('utf8')
  assert.deepEqual(hits(code,/class="primary">[^<]*<\/button><button type="button" class="(?:danger|secondary)"/g),[])
  assert.deepEqual(hits(code,/class="primary">[^<]*<\/button><div class="row2">/g),[])
})
