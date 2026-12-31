// Das Scriptable-Skript fürs Widget in einer nachgebauten Scriptable-Umgebung: alle Größen, offline mit letztem Stand, ohne Adresse.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../../../mobile/app/lifepilot-widget.js', import.meta.url), 'utf8')
const sample = { v: 1, day: '2026-12-06', updated: '14:05', incomplete: false, name: 'Max', hour: 14, weather: { min: 3, max: 8, rain: 40, now: 6 },
  leave: { at: '13:10', to: 'Sport', title: 'Spiel Musterverein', start: '13:45' },
  events: [{ start: '13:45', end: '16:00', title: 'Spiel Musterverein', now: false, category: 'leisure' }, { start: '21:30', end: '21:45', title: 'Vitamine nehmen', now: false, category: null }],
  allDay: ['Nikolaus'], deadlines: [{ title: 'Thema und Anforderungen sammeln', day: '2026-12-07', overdue: false, today: false }, { title: 'Steuer', day: '2026-12-05', overdue: true, today: false }],
  more: { deadlines: 3 }, tomorrow: { count: 2, first: { start: '08:00', title: 'Arbeit' }, wake: '07:05', events: [{ start: '08:00', end: '16:00', title: 'Arbeit', category: 'work' }] } }

async function run(options: { family: string, inWidget: boolean, keychain?: string, response?: { status: number, body: unknown } | 'offline', cache?: string, paste?: string, alertChoice?: number, update?: string }) {
  const texts: string[] = [], keychain = new Map<string, string>(options.keychain ? [['lifepilot-widget-url', options.keychain]] : [])
  const files = new Map<string, string>(options.cache ? [['/lib/lifepilot-widget.json', options.cache]] : [])
  let widget: any = null, presented = '', alerts = 0
  const disk = { libraryDirectory: () => '/lib', joinPath: (a: string, b: string) => a + '/' + b, fileExists: (p: string) => files.has(p),
    readString: (p: string) => files.get(p), writeString: (p: string, v: string) => files.set(p, v), remove: (p: string) => files.delete(p) }
  class Stack { children: unknown[] = []; spacing = 0; size: unknown; backgroundColor: unknown; cornerRadius = 0; url = ''; refreshAfterDate: unknown
    addStack() { const s = new Stack(); this.children.push(s); return s } addText(value: string) { texts.push(value); return { font: null, textColor: null, lineLimit: 0, minimumScaleFactor: 1 } }
    addImage() { return { imageSize: null, tintColor: null } } addSpacer() {} layoutVertically() {} centerAlignContent() {} topAlignContent() {} setPadding() {}
    async presentSmall() { presented = 'small' } async presentMedium() { presented = 'medium' } async presentLarge() { presented = 'large' } }
  const env = {
    ListWidget: Stack, Color: class { hex: string; static dynamic(a: unknown) { return a } constructor(hex: string) { this.hex = hex } }, Size: class { w: number; h: number; constructor(w: number, h: number) { this.w = w; this.h = h } },
    Font: Object.assign(class { name: string; constructor(name: string) { this.name = name } }, { systemFont: () => ({}), mediumSystemFont: () => ({}), semiboldSystemFont: () => ({}), semiboldMonospacedSystemFont: () => ({}) }),
    FileManager: { local: () => disk, iCloud: () => disk },
    SFSymbol: { named: () => ({ image: {} }) }, module: { filename: '/scripts/LifePilot.js' },
    Keychain: { contains: (k: string) => keychain.has(k), get: (k: string) => keychain.get(k), set: (k: string, v: string) => keychain.set(k, v), remove: (k: string) => keychain.delete(k) },
    Pasteboard: { paste: () => options.paste ?? '', copy: () => {} },
    Alert: class { title = ''; message = ''; addAction() {} addDestructiveAction() {} addCancelAction() {} async present() { alerts++; return options.alertChoice ?? 0 } },
    Request: class { timeoutInterval = 0; url: string; response: { statusCode: number } | null = null; constructor(url: string) { this.url = url }
      async loadString() { this.response = { statusCode: 200 }; return options.update ?? '' }
      async loadJSON() { if (options.response === 'offline' || !options.response) throw new Error('offline'); this.response = { statusCode: options.response.status }; return options.response.body } },
    config: { runsInWidget: options.inWidget, widgetFamily: options.inWidget ? options.family : undefined },
    Script: { setWidget: (w: unknown) => { widget = w }, complete: () => {} },
  }
  const body = new (Object.getPrototypeOf(async function () {}).constructor)(...Object.keys(env), source)
  await body(...Object.values(env))
  return { texts, widget, presented, keychain, files, alerts }
}
const url = 'https://mac.beispiel.ts.net/widget?t=abcdefghijklmnopqrstuvwxyz012345'

test('Widget zeigt Termine, Fristen, Weg und Wetter in allen Größen', async () => {
  for (const family of ['small', 'medium', 'large']) {
    const out = await run({ family, inWidget: true, keychain: url, response: { status: 200, body: sample } })
    assert.ok(out.widget, family)
    assert.equal(out.widget.url, 'https://mac.beispiel.ts.net/')
    const all = out.texts.join(' | ')
    assert.match(all, /Guten Tag, Max/u); assert.match(all, /Los um 13:10/u); assert.match(all, /→ Sport · 13:45 Spiel Musterverein/u); assert.match(all, /Spiel Musterverein/u)
    if (family !== 'small') { assert.match(all, /Thema und Anforderungen/u); assert.match(all, /überfällig/u) }
    if (family === 'large') assert.match(all, /Ganztägig · Nikolaus/u)
    if (family === 'large') { assert.match(all, /Guten (?:Morgen|Tag|Abend|Nacht)/u); assert.match(all, /MORGEN · AUFSTEHEN 07:05/u) }
    assert.ok(out.files.has('/lib/lifepilot-widget.json'))
  }
})

test('Offline zeigt den letzten Stand mit Uhrzeit; ohne Adresse und bei abgeschaltetem Widget ein Hinweis', async () => {
  const offline = await run({ family: 'medium', inWidget: true, keychain: url, response: 'offline', cache: JSON.stringify(sample) })
  assert.match(offline.texts.join(' | '), /Stand 14:05/u)
  const none = await run({ family: 'medium', inWidget: true })
  assert.match(none.texts.join(' | '), /einmal in Scriptable starten/u)
  const denied = await run({ family: 'medium', inWidget: true, keychain: url, response: { status: 403, body: 'Nicht erlaubt.' } })
  assert.match(denied.texts.join(' | '), /ausgeschaltet oder neu gekoppelt/u)
})

test('Einrichtung: Adresse aus der Zwischenablage in den Schlüsselbund, falsche Inhalte werden nicht übernommen, Löschen geht', async () => {
  const setup = await run({ family: 'medium', inWidget: false, paste: url, response: { status: 200, body: sample } })
  assert.equal(setup.keychain.get('lifepilot-widget-url'), url); assert.equal(setup.presented, 'large')
  const wrong = await run({ family: 'medium', inWidget: false, paste: 'https://evil.example/irgendwas' })
  assert.equal(wrong.keychain.size, 0)
  const reset = await run({ family: 'medium', inWidget: false, keychain: url, alertChoice: 1 })
  assert.equal(reset.keychain.size, 0); assert.equal(reset.presented, '')
})

test('Neue Fassung vom Mac: nur LifePilot-Widget mit höherer Nummer und ohne Schlüssel wird übernommen', async () => {
  const newer = '// LifePilot-Widget v9\nKeychain'
  const out = await run({ family: 'large', inWidget: true, keychain: url, response: { status: 200, body: sample }, update: newer })
  assert.equal(out.files.get('/scripts/LifePilot.js'), newer)
  const evil = await run({ family: 'large', inWidget: true, keychain: url, response: { status: 200, body: sample }, update: '// LifePilot-Widget v9\nKeychain https://x/widget?t=abcdefghijklmnopqrstuvwxyz' })
  assert.equal(evil.files.has('/scripts/LifePilot.js'), false)
  const older = await run({ family: 'large', inWidget: true, keychain: url, response: { status: 200, body: sample }, update: '// LifePilot-Widget v1\nKeychain' })
  assert.equal(older.files.has('/scripts/LifePilot.js'), false)
})
