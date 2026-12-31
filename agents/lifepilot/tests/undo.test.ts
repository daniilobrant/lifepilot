import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {Store} from '../../../hub/runtime/store.ts'
import {addReminder,completeReminder,editReminder,listReminders} from '../../../hub/runtime/reminders.ts'

const bundle=await build({entryPoints:[new URL('../../../hub/ui/undo.tsx',import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'node',external:['react','react/jsx-runtime']})
const source=bundle.outputFiles[0]!.text.replace(/^import .*?from ?["']react["'];?$/gmu,'const useEffect=()=>{},useRef=()=>({}),useState=()=>[];').replace(/^import .*?["']react\/jsx-runtime["'];?$/gmu,'const jsx=()=>{},jsxs=()=>{},Fragment=0;')
const {undoFor}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')) as typeof import('../../../hub/ui/undo.tsx')

const recorder=(answers:Record<string,unknown>={})=>{const calls:{path:string,payload?:any}[]=[]
  return {calls,send:async(path:string,payload?:object)=>{calls.push({path,payload});return (payload?{}:answers[path]) as any}}}

test('Rückgängig gibt es nur nach dem Abhaken',async()=>{
  const {send,calls}=recorder()
  for(const [path,payload] of [['/tasks-board',undefined],['/tasks/a1/edit',{patch:{status:'open'}}],['/tasks/a1/edit',{patch:{title:'Neu'}}],
    ['/tasks-board',{patch:{dismissed:true}}],['/projects',{project:'p',plan:{projectIntent:'update_step',completed:false},step:'s'}],['/reminders',{action:'done',id:'r',done:false}]] as const)
    assert.equal(await undoFor(send,path,payload),undefined)
  assert.equal(calls.length,0)
})
test('Aufgabe, Projektschritt und Frist werden mit aktuellem Stand wieder geöffnet',async()=>{
  const {send,calls}=recorder({'/tasks/a1':{task:{revision:7}},'/projects':{projects:[{id:'p',revision:4}]}})
  await (await undoFor(send,'/tasks/a1/edit',{revision:5,patch:{status:'done'}}))!.run()
  assert.deepEqual(calls.at(-1),{path:'/tasks/a1/edit',payload:{revision:7,confirm:true,patch:{status:'open'}}})
  await (await undoFor(send,'/projects',{project:'p',step:'s',plan:{projectIntent:'update_step',completed:true}}))!.run()
  assert.deepEqual(calls.at(-1)!.payload,{project:'p',revision:4,confirm:true,step:'s',plan:{projectIntent:'update_step',completed:false}})
  await (await undoFor(send,'/tasks-board',{source:'application:x:2026-01-01',revision:0,patch:{completed:true}}))!.run()
  assert.deepEqual(calls.at(-1)!.payload,{source:'application:x:2026-01-01',revision:1,patch:{completed:false},confirm:true})
})
test('Tägliche Erinnerung springt beim Zurücknehmen auf den alten Tag',async()=>{
  const store=new Store(':memory:')
  addReminder(store,{title:'Vitamine nehmen',due_date:'2030-01-01',time:'08:00',repeat:'daily'})
  const id=listReminders(store)[0]!.id
  const send=async(path:string,payload?:any)=>{
    if(payload?.action==='edit')editReminder(store,payload.id,payload.revision,{due_date:payload.due_date})
    return {items:listReminders(store)} as any
  }
  const undo=await undoFor(send,'/reminders',{action:'done',id,done:true})
  completeReminder(store,id,true,'2030-01-01')
  assert.equal(listReminders(store)[0]!.due_date,'2030-01-02')
  await undo!.run()
  assert.equal(listReminders(store)[0]!.due_date,'2030-01-01')
})
