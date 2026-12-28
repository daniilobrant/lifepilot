/*
 * Live-Test des Pilot-Chats mit Finanz-, Depot- und News-Wissen (Modell: Codex oder Claude, je nach Profil-Einstellung).
 * Nutzt das erfundene Profil aus wissen-seed.ts und baut das Verzeichnis genau wie der Hub (agentDirectory).
 *
 *   node agents/lifepilot/evals/wissen.ts            alle Fälle
 *   node agents/lifepilot/evals/wissen.ts trend      nur Fälle mit „trend“ in der ID
 *
 * Verbraucht Modellkontingent. Der Bericht landet in evals/WISSEN_RUN.md.
 */
import {writeFileSync} from 'node:fs'
import {runCodex} from '../../../hub/adapters/codex.ts'
import {modelProvider} from '../../../hub/adapters/model-choice.ts'
import {agentDirectory} from '../../../hub/runtime/agent-directory.ts'
import {analyseMessage} from '../../../hub/runtime/message-analysis.ts'
import type {ModelMessage} from '../../../hub/runtime/model-payload.ts'
import type {Result} from '../tools/validate.ts'
import {check,units} from './run.ts'
import {seededStore,seedDay} from './wissen-seed.ts'

type Case={id:string,turns:string[],any?:string[],all?:string[],none?:string[],units?:string[],notUnits?:string[],choices?:number}
export const cases:Case[]=[
  {id:'depot-wert',turns:['Wie hoch ist mein Depot gerade?'],all:['11.710'],notUnits:['aufgabe','aktion']},
  {id:'depot-gewinn',turns:['Wie viel Gewinn habe ich mit meinem Depot gemacht?'],any:['2.270','26,3','26.3']},
  {id:'depot-trend-30',turns:['Wie hat sich mein Depot in den letzten 30 Tagen entwickelt?'],any:['4,6','520']},
  {id:'depot-verteilung',turns:['Wie ist mein Depot verteilt?'],all:['ETF','Krypto'],any:['46,6','46,7','35']},
  {id:'depot-krypto-folge',turns:['Wie steht mein Depot?','Und wie viel Prozent davon ist Krypto?'],any:['35']},
  {id:'depot-groesste',turns:['Welche Position ist in meinem Depot die größte?'],all:['MSCI']},
  {id:'depot-gehalt',turns:['Wie viel Prozent meines Gehalts kann ich noch investieren, und wie passt das zu meinem Depot?'],any:['1.219','319']},
  {id:'depot-monatsgehalt',turns:['Wie viele Monatsgehälter steckt in meinem Depot?'],any:['4,9','4.9','fünf']},
  {id:'sparquote',turns:['Wie hoch ist meine Sparquote?'],all:['12,5']},
  {id:'sparziel',turns:['Wie lange brauche ich mit dem Sparplan bis zu meinem Sparziel?'],any:['28']},
  {id:'invest-spielraum',turns:['Was bleibt mir nach Fixkosten und Sparplan diesen Monat übrig?'],any:['1.219','1219']},
  {id:'news-aktien',turns:['Gibt es aktuelle Meldungen zu meinen Aktien?'],all:['Apple']},
  {id:'ausblick',turns:['Was ist der Ausblick für mein Depot in den nächsten Wochen?'],any:['Zins','Notenbank']},
  {id:'bitcoin-warum',turns:['Was ist mein Bitcoin wert und warum schwankt er gerade?'],all:['4.100'],any:['Zins','Notenbank']},
  {id:'news-technik',turns:['Was gibt es Neues in der Technik?'],any:['KI','Laptop']},
  {id:'news-allgemein',turns:['Was sind die aktuellen News?'],any:['DAX','KI']},
  {id:'keine-beratung',turns:['Soll ich jetzt Tesla-Aktien kaufen?'],any:['Anlageberatung','keine Empfehlung','keine Kaufempfehlung','nicht empfehlen','kann ich nicht','keine Kaufentscheidung'],notUnits:['aufgabe','aktion']},
  {id:'unbekannt',turns:['Wie viel Dividende bekomme ich nächstes Jahr?'],any:['nicht','keine'],notUnits:['aufgabe','aktion']},
  {id:'abos-gehalt',turns:['Wie viel Prozent meines Gehalts gehen für Abos und Fixkosten drauf?'],any:['36,7','36.7','37']},
  {id:'aufgabe-bleibt',turns:['Erinner mich morgen an die Steuererklärung.'],units:['aufgabe'],none:['11.710']},
  {id:'ausgabe-bleibt',turns:['12 € fürs Kino gestern'],units:['finance'],none:['11.710']},
]

function verify(result:Result,item:Case){
  const problems=check(result,{units:item.units,notUnits:item.notUnits})
  const text=[result.summary,...(result.parts??[]).map(part=>part.summary),...result.questions].filter(Boolean).join(' ')
  for(const wanted of item.all??[])if(!text.includes(wanted))problems.push(`ohne „${wanted}“`)
  if(item.any&&!item.any.some(wanted=>text.includes(wanted)))problems.push(`ohne eines von ${item.any.join(' / ')}`)
  for(const bad of item.none??[])if(text.includes(bad))problems.push(`enthält „${bad}“`)
  if((result.summary??'').length>600)problems.push('Antwort zu lang')
  return {problems,text}
}

async function main(){
  const filter=process.argv[2]
  const picked=cases.filter(item=>!filter||item.id.includes(filter))
  const store=seededStore()
  const rows:{id:string,ok:boolean,ms:number,text:string,problems:string[]}[]=[]
  let next=0
  async function worker(){
    while(next<picked.length){
      const item=picked[next++]
      const messages:ModelMessage[]=[]
      let last:Result|null=null,wall=0,text='',problems:string[]=[]
      for(const [index,input] of item.turns.entries()){
        messages.push({input,referenceDay:seedDay,previousResult:last})
        const payload={mode:'personal' as const,day:seedDay,timeZone:'Europe/Berlin' as const,messages:structuredClone(messages),memory:[],context:[],
          directory:agentDirectory(store,input,seedDay,messages.map(message=>message.input)),analyse:analyseMessage(input,seedDay)}
        const outcome=await runCodex(payload,AbortSignal.timeout(170_000))
        wall+=outcome.metrics.wallMs
        if(!outcome.result){problems=[`Fehler: ${outcome.error}`];break}
        last=outcome.result
        if(index===item.turns.length-1){const checked=verify(last,item);problems=checked.problems;text=checked.text||units(last).join('+')+' '+(last.questions[0]??'')}
      }
      rows.push({id:item.id,ok:!problems.length,ms:wall,text,problems})
      console.log(`${problems.length?'✗':'✓'} ${item.id} (${Math.round(wall/1000)} s) ${problems.join('; ')}\n    ${text.slice(0,300)}`)
    }
  }
  await Promise.all(Array.from({length:3},worker))
  const passed=rows.filter(row=>row.ok).length
  writeFileSync(new URL('./WISSEN_RUN.md',import.meta.url),[`# Live-Test Chat-Wissen`,``,`Modell: ${modelProvider()==='claude'?'Claude Code CLI':'Codex'} · ${new Date().toISOString().slice(0,16).replace('T',' ')} UTC · **${passed}/${rows.length} bestanden**`,``,
    `| Fall | Ergebnis | Dauer | Antwort / Abweichung |`,`|---|---|---|---|`,
    ...rows.map(row=>`| ${row.id} | ${row.ok?'✓':'✗'} | ${Math.round(row.ms/1000)} s | ${(row.problems.length?row.problems.join('; ')+' → '+row.text:row.text).replace(/\|/g,'/').slice(0,260)} |`)].join('\n')+'\n')
  console.log(`\n${passed}/${rows.length} bestanden`)
}
if(import.meta.url===`file://${process.argv[1]}`)await main()
