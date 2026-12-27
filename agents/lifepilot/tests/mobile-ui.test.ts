// Oberflächentest der iPhone-App in einem unsichtbaren Chrome (nur Demo-Daten). Ohne installiertes Chrome wird er übersprungen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Mobile } from '../../../hub/runtime/mobile.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { taskBoard } from '../../../hub/runtime/tasks-board.ts'
import { putGrocery, groceryOverview } from '../../../hub/runtime/grocery.ts'
import { changeTrip, previewTrip, saveTrip, trip } from '../../../hub/runtime/trips.ts'
import { applicationOverview, saveApplication } from '../../../hub/runtime/applications.ts'
import { applyProjectChange, listProjects, manualProjectPlan, prepareProjectChange } from '../../../hub/runtime/projects.ts'

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function devtools(port: number) {
  for (let i = 0; i < 50; i++) {
    try {
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as { type: string, webSocketDebuggerUrl: string }[]
      const tab = tabs.find(entry => entry.type === 'page')
      if (tab) return tab.webSocketDebuggerUrl
    } catch { /* Chrome startet noch */ }
    await sleep(200)
  }
  throw new Error('Chrome antwortet nicht.')
}

test('iPhone-App im Browser: koppeln, Aufgabe anlegen, Tagespunkt verschieben, Einkauf abhaken – alles kommt am Mac an', { skip: !existsSync(chrome) && 'Chrome ist nicht installiert.', timeout: 90_000 }, async t => {
  const store = new Store(':memory:', 'private')
  const day = new Date().toLocaleDateString('sv-SE')
  store.workspace.add(null, { title: 'Abgabe Statistik', detail: '', date: day, kind: 'task', category: 'university' }, 'ui')
  putGrocery(store, 'shopping', { name: 'Haferflocken', quantity: '500 g' })
  const start = new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10), end = new Date(Date.now() + 23 * 86_400_000).toISOString().slice(0, 10)
  const saved = saveTrip(store, previewTrip({ destination: 'Beispielstadt, Deutschland', departure: 'Musterstadt', start, end, people: 2, interests: 'Kultur', transport: 'rail' }).id)
  changeTrip(store, saved.id, saved.revision, { kind: 'activity', date: start, period: 'Vormittag', text: 'Fiktives Museum besuchen' })
  applyProjectChange(store, prepareProjectChange(store, manualProjectPlan({ projectIntent: 'create', title: 'Hausarbeit Statistik', area: 'uni', steps: [{ title: 'Quellen sammeln' }] })))
  const job = saveApplication(store, { company: 'Beispiel GmbH', role: 'Werkstudium', status: 'applied' })

  // Freie Ports, damit ein noch laufender Browser eines früheren Durchlaufs nicht stört.
  const free = () => new Promise<number>(resolve => { const probe = createServer().listen(0, '127.0.0.1', () => { const { port } = probe.address() as { port: number }; probe.close(() => resolve(port)) }) })
  const folder = mkdtempSync(join(tmpdir(), 'lp-ui-')), port = await free(), debug = await free()
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['tasks', 'travel', 'shop', 'money', 'projects', 'jobs'], async () => ({}))
  const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${join(folder, 'chrome')}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' })
  t.after(() => { browser.kill('SIGKILL'); mobile.disable(); rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) })

  const ws = new WebSocket(await devtools(debug))
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }))
  let id = 0
  const waiting = new Map<number, (value: any) => void>()
  ws.addEventListener('message', event => { const message = JSON.parse(String(event.data)); waiting.get(message.id)?.(message); waiting.delete(message.id) })
  const send = (method: string, params: object = {}) => new Promise<any>(resolve => { const n = ++id; waiting.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })) })
  const run = async (expression: string) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value
  const until = async (expression: string, label: string) => { for (let i = 0; i < 120; i++) { if (await run(expression)) return; await sleep(250) } throw new Error('Nicht erreicht: ' + label) }
  t.after(() => ws.close())
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/#k=${mobile.pairing()}` })
  await until(`document.querySelector('#view')?.innerText.includes('Abgabe Statistik')`, 'Startseite mit Aufgabe')
  // Keine waagrechte Überbreite auf dem iPhone.
  assert.equal(await run('document.documentElement.scrollWidth <= innerWidth'), true)

  // Aufgabe anlegen
  await run(`document.querySelector('[data-tab=tasks]').click()`)
  // „Neue Aufgabe“ öffnet ein Blatt wie am Mac (Bereich, Fälligkeit, Priorität, Projekt).
  await until(`document.querySelector("#add")?.dataset.to?.startsWith("tasknew:")`, 'Knopf Neue Aufgabe')
  await run(`document.querySelector('#add:not([hidden])').click()`)
  await until(`!!document.querySelector('form[data-form=task-new]')`, 'Aufgabenformular')
  await run(`(()=>{const f=document.querySelector('form[data-form=task-new]');f.title.value='Literatur besorgen';f.querySelector('input[name=priority][value=high]').checked=true;f.requestSubmit()})()`)
  await until(`document.querySelector('#view').innerText.includes('Literatur besorgen')`, 'neue Aufgabe sichtbar')
  for (let i = 0; i < 100 && !taskBoard(store).some(item => item.title === 'Literatur besorgen'); i++) await sleep(250)
  assert.ok(taskBoard(store).some(item => item.title === 'Literatur besorgen' && item.area === 'uni'))
  assert.equal(store.workspace.list().find(task => task.title === 'Literatur besorgen')?.priority, 'high')

  // Tagespunkt verschieben
  await run(`document.querySelector('[data-tab=more]').click()`)
  await until(`!!document.querySelector('[data-go=travel]')`, 'Mehr')
  await run(`document.querySelector('[data-go=travel]').click()`)
  await until(`!!document.querySelector('[data-go^="trip:"]')`, 'Reiseliste')
  await run(`document.querySelector('[data-go^="trip:"]').click()`)
  await until(`!!document.querySelector('details[data-k]')`, 'Tagesplan')
  await run(`document.querySelector('details[data-k]').open=true`)
  await until(`!!document.querySelector('button[data-sheet^="act:"]')`, 'Tagespunkt antippbar')
  await run(`[...document.querySelectorAll('button[data-sheet^="act:"]')].find(b=>b.textContent.includes('Fiktives Museum')).click()`)
  await until(`!!document.querySelector('form[data-form=act-move]')`, 'Blatt Tagespunkt')
  await run(`(()=>{const f=document.querySelector('form[data-form=act-move]');f.date.value=${JSON.stringify(end)};f.period.value='Abend';f.requestSubmit()})()`)
  const moved = () => trip(store, saved.id).days.at(-1)!.activities.some(entry => entry.text === 'Fiktives Museum besuchen' && entry.period === 'Abend')
  for (let i = 0; i < 100 && !moved(); i++) await sleep(250)
  assert.ok(moved())

  // Einkauf abhaken
  await run(`document.querySelector('[data-tab=more]').click()`)
  await until(`!!document.querySelector('[data-go=shop]')`, 'Mehr')
  await run(`document.querySelector('[data-go=shop]').click()`)
  await until(`!!document.querySelector('[data-check]')`, 'Einkaufsliste')
  await run(`document.querySelector('[data-check]').click()`)
  for (let i = 0; i < 100 && !groceryOverview(store).shopping[0].checked; i++) await sleep(250)
  assert.equal(groceryOverview(store).shopping[0].checked, true)
  // Nach dem Senden verschwindet der Hinweis „Änderung wartet“ von selbst.
  await until(`document.querySelector('.waiting')===null`, 'Hinweis „wartet“ verschwindet')

  // Projektschritt abhaken und Bewerbungsstatus ändern.
  await run(`document.querySelector('[data-tab=more]').click()`); await run(`document.querySelector('[data-tab=more]').click()`)
  await until(`!!document.querySelector('[data-go=projects]')`, 'Projekte-Kachel')
  await run(`document.querySelector('[data-go=projects]').click()`)
  await until(`!!document.querySelector('[data-go^="project:"]')`, 'Projektliste')
  await run(`document.querySelector('[data-go^="project:"]').click()`)
  await until(`!!document.querySelector('[data-step]')`, 'Schritt abhakbar')
  await run(`document.querySelector('[data-step]').click()`)
  for (let i = 0; i < 100 && !listProjects(store)[0].steps[0].completed; i++) await sleep(250)
  assert.equal(listProjects(store)[0].steps[0].completed, true)
  await run(`document.querySelector('[data-tab=more]').click()`); await run(`document.querySelector('[data-tab=more]').click()`)
  await until(`!!document.querySelector('[data-go=jobs]')`, 'Bewerbungen-Kachel')
  await run(`document.querySelector('[data-go=jobs]').click()`)
  await until(`!!document.querySelector('form[data-form=job-edit]')`, 'Bewerbung bearbeitbar')
  await run(`(()=>{const f=document.querySelector('form[data-form=job-edit]');f.status.value='interview';f.requestSubmit()})()`)
  for (let i = 0; i < 100 && applicationOverview(store).items[0].status !== 'interview'; i++) await sleep(250)
  assert.equal(applicationOverview(store).items.find(item => item.id === job.id)?.status, 'interview')

  // Verbindung weg (wie VPN aus), am Mac kommt etwas dazu, Verbindung wieder da: die App gleicht ohne Antippen ab.
  mobile.stop()
  await run(`update(true)`)
  // Der automatische Abgleich bleibt unsichtbar: kein Hinweis, nur der interne Zustand „offline“.
  await until(`offline===true`, 'Verbindung als getrennt erkannt')
  assert.equal(await run(`document.querySelector('#status').hidden || !document.querySelector('#status').textContent.includes('nicht erreichbar')`), true)
  store.workspace.add(null, { title: 'Neu vom Mac', detail: '', date: day, kind: 'task', category: 'university' }, 'ui')
  await mobile.update(['tasks', 'travel', 'shop', 'money', 'projects', 'jobs'], async () => ({}))
  mobile.start()
  await run(`document.querySelector('[data-tab=start]').click()`)
  await until(`document.querySelector('#view').innerText.includes('Neu vom Mac')`, 'automatisch abgeglichen nach Wiederverbindung')
})
