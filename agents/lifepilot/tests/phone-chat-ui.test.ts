// Pilot-Chat in der iPhone-App, im unsichtbaren Chrome mit nachgestellter Mac-Antwort. Ohne Chrome übersprungen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Mobile } from '../../../hub/runtime/mobile.ts'
import { Store } from '../../../hub/runtime/store.ts'
import type { PhoneRun } from '../../../hub/runtime/phone-chat.ts'

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const free = () => new Promise<number>(resolve => { const probe = createServer().listen(0, '127.0.0.1', () => { const { port } = probe.address() as { port: number }; probe.close(() => resolve(port)) }) })

test('Pilot-Chat am iPhone: Symbol oben rechts, senden, Antwort, Bestätigen, ohne Mac ausgegraut', { skip: !existsSync(chrome) && 'Chrome ist nicht installiert.', timeout: 90_000 }, async t => {
  const store = new Store(':memory:', 'private')
  const folder = mkdtempSync(join(tmpdir(), 'lp-chatui-')), port = await free(), debug = await free()
  const mobile = new Mobile(folder, new URL('../../../', import.meta.url).pathname, port, () => store)
  const id = '11111111-2222-4333-8444-555555555555', approval = '66666666-7777-4888-8999-aaaaaaaaaaaa'
  let state: PhoneRun = { id, state: 'running', turn: 0, at: new Date().toISOString(), busy: true, mac: '', action: null, range: false, error: '', questions: [], choices: [], approval: null,
    messages: [{ who: 'du', lines: ['Setz Milch auf die Einkaufsliste'] }] }
  const calls: string[] = []
  mobile.connect({ dictate: async () => ({ text: 'Setz Eier auf die Liste' }), chat: async request => {
    calls.push(request.op)
    if (request.op === 'send') { setTimeout(() => { state = { ...state, state: 'review', busy: false, messages: [...state.messages, { who: 'pilot', lines: ['Ich setze Milch auf die Einkaufsliste.'] }],
      approval: { id: approval, kind: 'adopt', question: 'Soll ich das übernehmen?', yes: 'Übernehmen', google: false } } }, 600); return { started: id, run: state } }
    if (request.op === 'decide') { state = { ...state, state: 'accepted', approval: null }; return { run: state } }
    return { runs: [state] }
  } })
  mobile.setup('mac.beispiel.ts.net')
  await mobile.update(['tasks', 'pilot'], async () => ({}))
  const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${join(folder, 'chrome')}`, '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--disable-audio-output', 'about:blank'], { stdio: 'ignore' })
  t.after(() => { browser.kill('SIGKILL'); mobile.disable(); rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) })
  let url = ''
  for (let i = 0; i < 50 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json() as { type: string, webSocketDebuggerUrl: string }[]).find(tab => tab.type === 'page')?.webSocketDebuggerUrl ?? '' } catch { await sleep(200) } }
  const ws = new WebSocket(url); await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }))
  let n = 0; const waiting = new Map<number, (value: any) => void>()
  ws.addEventListener('message', event => { const message = JSON.parse(String(event.data)); waiting.get(message.id)?.(message); waiting.delete(message.id) })
  const send = (method: string, params: object = {}) => new Promise<any>(resolve => { const k = ++n; waiting.set(k, resolve); ws.send(JSON.stringify({ id: k, method, params })) })
  const run = async (expression: string) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value
  const until = async (expression: string, label: string) => { for (let i = 0; i < 120; i++) { if (await run(expression)) return; await sleep(250) } throw new Error('Nicht erreicht: ' + label) }
  t.after(() => ws.close())
  // Bildschirmfotos nur auf Wunsch (LIFEPILOT_SHOTS=Ordner), etwa zur Sichtprüfung.
  const shot = async (name: string) => { if (!process.env.LIFEPILOT_SHOTS) return; await sleep(500); const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(process.env.LIFEPILOT_SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64')) }
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/#k=${mobile.pairing()}` })
  await until(`!!document.querySelector('#pilot') && !document.querySelector('#pilot').hidden`, 'Chat-Symbol sichtbar')
  // Oben rechts: links neben dem Zahnrad, das ganz rechts sitzt.
  const place = await run(`(()=>{const p=document.querySelector('#pilot').getBoundingClientRect(),g=document.querySelector('#gear').getBoundingClientRect();return {p:p.right,g:g.left,gr:g.right,top:p.top,w:innerWidth}})()`)
  assert.ok(place.p <= place.g && place.gr > place.w - 30 && place.top < 80, JSON.stringify(place))
  await run(`document.querySelector('#pilot').click()`)
  await until(`!document.querySelector('#chat').hidden && document.querySelector('#chat').innerText.includes('Was soll Pilot erledigen?')`, 'Chat offen')
  await shot('chat-start')
  await run(`(()=>{const f=document.querySelector('form[data-form=chat]');f.text.value='Setz Milch auf die Einkaufsliste';f.requestSubmit()})()`)
  await until(`document.querySelector('#chat').innerText.includes('Ich setze Milch auf die Einkaufsliste.')`, 'Antwort von Pilot')
  await until(`!!document.querySelector('[data-chat=approve]')`, 'Bestätigen-Knopf')
  await shot('chat-ok')
  await run(`document.querySelector('[data-chat=approve]').click()`)
  await until(`!document.querySelector('[data-chat=approve]')`, 'bestätigt')
  assert.ok(calls.includes('decide'))
  assert.equal(await run(`document.documentElement.scrollWidth <= innerWidth`), true)
  // Getippter Text und Tastatur bleiben, auch wenn der Chat sich aktualisiert (früher schloss er sich nach ein paar Sekunden).
  await run(`(()=>{const b=document.querySelector('#chat textarea');b.focus();b.value='Ich tippe noch';drawChat();drawChat();return 1})()`)
  await sleep(7000)
  assert.equal(await run(`!document.querySelector('#chat').hidden && document.querySelector('#chat textarea').value`), 'Ich tippe noch')
  assert.equal(await run(`document.activeElement === document.querySelector('#chat textarea')`), true)
  await run(`document.querySelector('#chat textarea').value=''`)
  // Sprachnachricht: Leiste mit Wellenform statt umbrechendem Platzhalter; Beenden stoppt sofort und setzt den erkannten Text ein.
  // Mikrofon im unsichtbaren Chrome: ein Ton aus dem Browser statt echter Aufnahme.
  await run(`navigator.mediaDevices.getUserMedia=async()=>{const c=new AudioContext();const o=c.createOscillator();const d=c.createMediaStreamDestination();o.connect(d);o.start();return d.stream};1`)
  await send('Runtime.evaluate', { expression: `document.querySelector('.chat-tools [data-chat=mic]').click()`, userGesture: true, awaitPromise: true })
  await until(`!document.querySelector('#chat .rec').hidden && document.querySelector('#chat textarea').hidden`, 'Aufnahmeleiste')
  await sleep(1500)
  assert.match(await run(`document.querySelector('#chat .rec-label').textContent`), /^Aufnahme läuft · 0:0\d$/u)
  assert.equal(await run(`document.querySelectorAll('#chat .wave i').length`), 30)
  assert.equal(await run(`(()=>{const r=document.querySelector('#chat .rec').getBoundingClientRect();return r.height<70&&r.right<=innerWidth})()`), true)
  await shot('chat-recording')
  await send('Runtime.evaluate', { expression: `document.querySelector('#chat .rec [data-chat=mic]').click()`, userGesture: true })
  await until(`document.querySelector('#chat textarea').value === 'Setz Eier auf die Liste' && document.querySelector('#chat .rec').hidden`, 'Text nach dem Beenden')
  await run(`document.querySelector('#chat textarea').value=''`)
  // Verwerfen: nichts wird umgewandelt.
  await send('Runtime.evaluate', { expression: `document.querySelector('.chat-tools [data-chat=mic]').click()`, userGesture: true, awaitPromise: true })
  await until(`!document.querySelector('#chat .rec').hidden`, 'zweite Aufnahme')
  await run(`document.querySelector('[data-chat=rec-cancel]').click()`)
  await until(`document.querySelector('#chat .rec').hidden && !document.querySelector('#chat textarea').hidden`, 'verworfen')
  assert.equal(await run(`document.querySelector('#chat textarea').value`), '')
  // Anhang und Kamera wie am Mac.
  assert.equal(await run(`!!document.querySelector('[data-chat=file]') && !!document.querySelector('[data-chat=photo]')`), true)
  // Abgebrochener Auftrag (etwa Neustart am Mac): Hinweis und „Erneut senden“.
  state = { ...state, state: 'failed', error: 'Der Dienst wurde unterbrochen.', approval: null }
  await until(`!!document.querySelector('[data-chat=again]')`, 'Erneut senden')
  // Einstellungen: klar gegliedert, ohne „Bedienung“, nichts breiter als der Bildschirm.
  await run(`document.querySelector('[data-chat=close]').click()`)
  await run(`document.querySelector('#gear').click()`)
  await until(`document.querySelector('#view').innerText.includes('Verbindung zum Mac')`, 'Einstellungen')
  const text = await run(`document.querySelector('#view').innerText`)
  for (const part of ['Verbindung zum Mac', 'Mitteilungen', 'Darstellung & Start', 'Pilot-Chat', 'Sicherheit', 'Über']) assert.ok(text.includes(part), part)
  // Kategorien öffnen eine eigene Seite; Zurück führt zur Übersicht.
  await run(`document.querySelector('[data-go="settings:look"]').click()`)
  await until(`document.querySelector('#view').innerText.includes('Beim Öffnen') && !!document.querySelector('[data-pref=theme]')`, 'Darstellung')
  await run(`document.querySelector('#back').click()`)
  await until(`document.querySelector('#title').textContent === 'Einstellungen'`, 'zurück zur Übersicht')
  assert.equal(text.includes('Bedienung'), false)
  assert.equal(await run(`document.documentElement.scrollWidth <= innerWidth`), true)
  await shot('settings-1')
  await run(`document.querySelector('#view').scrollTop=2000`); await shot('settings-2')
  await run(`document.querySelector('[data-go="settings:look"]').click()`)
  await run(`document.querySelector('[data-pref=size][data-value=large]').click()`)
  assert.equal(await run(`document.documentElement.dataset.size`), 'large')
  await run(`document.querySelector('[data-pref=size][data-value=normal]').click()`)
  await run(`document.querySelector('#back').click()`)
  // Ohne Mac: Chat ausgegraut mit Hinweis.
  mobile.stop()
  await run(`document.querySelector('[data-chat=close]').click()`)
  await run(`document.querySelector('#pilot').click()`)
  await until(`document.querySelector('#chat').innerText.includes('Mac nicht erreichbar') && document.querySelector('#chat textarea').disabled`, 'ausgegraut ohne Mac')
  await shot('chat-away')
})
