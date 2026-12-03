// iPhone-Zugriff: verschlüsselter Stand in einem eigenen Ordner und ein zweiter, sehr kleiner Server.
// Dieser Server kennt keine LifePilot-Schnittstellen. Er liefert die leere App und die verschlüsselte Datei und nimmt ausschließlich
// die in mobile-sync.ts aufgezählten Änderungen an Einkauf, Vorrat, Rezepten und Häkchen an. Er hört nur auf 127.0.0.1 und wird nach außen
// höchstens über das eigene Tailnet weitergereicht.
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { Problem } from './settings.ts'
import type { Store } from './store.ts'
import { clothingOrders, orderItemPhoto } from './clothing-orders.ts'
import { areas, buildSnapshot, lockKey, openSnapshot, sealSnapshot, type Area, type Extras, type Lock } from './mobile-snapshot.ts'
import { applyPhoneOps, phoneOps, writableAreas, type SyncMemory } from './mobile-sync.ts'

type Config = { key: string, host: string, areas: Area[], updated: string, incomplete: string[], lock?: { areas: Area[], salt: string, key: string } }
export type MobileStatus = { enabled: boolean, serving: boolean, host: string, areas: Area[], updated: string, incomplete: string[], locked: Area[] }

const files: Record<string, [string, string]> = { '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/app.css': ['app.css', 'text/css; charset=utf-8'],
  '/sw.js': ['sw.js', 'text/javascript; charset=utf-8'], '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'], '/icon.svg': ['icon.svg', 'image/svg+xml'], '/icon.png': ['icon.png', 'image/png'] }
const policy = "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; base-uri 'none'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"

export function phoneHost(value: unknown) {
  const host = typeof value === 'string' ? value.trim().toLowerCase().replace(/^https:\/\//u, '').replace(/\/+$/u, '') : ''
  if (host.length > 200 || !/^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net$/u.test(host)) throw new Problem(400, 'Trage die Tailscale-Adresse deines Macs ein. Sie endet auf .ts.net.')
  return host
}
export function phoneCode(value: unknown) {
  if (typeof value !== 'string' || value.length < 6 || value.length > 64) throw new Problem(400, 'Der Code braucht mindestens 6 Zeichen.')
  return value
}
export function phoneAreas(value: unknown): Area[] {
  if (!Array.isArray(value) || !value.length || value.some(area => !(areas as readonly string[]).includes(area))) throw new Problem(400, 'Wähle mindestens einen Bereich.')
  return areas.filter(area => value.includes(area))
}

const keyBytes = (key: string) => new Uint8Array(Buffer.from(key, 'base64url'))
const lockOf = (config: Config): Lock | undefined => config.lock?.areas.length
  ? { areas: config.lock.areas, salt: new Uint8Array(Buffer.from(config.lock.salt, 'base64')), key: new Uint8Array(Buffer.from(config.lock.key, 'base64')) } : undefined
// Schreibnachweis: lässt sich nur aus dem Schlüssel ableiten und liegt für das Handy im verschlüsselten Stand.
const writeToken = (key: string) => createHmac('sha256', Buffer.from(key, 'base64url')).update('lifepilot-phone-write').digest('base64url')

/** Verkleinert Produktbilder der Bestellungen für das Handy. Ohne sips (kein macOS) bleibt der Stand ohne Bilder. */
async function thumbnails(store: Store, folder: string) {
  const pictures: Record<string, string> = {}
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const work = mkdtempSync(join(folder, 'bilder-'))
  try {
    let size = 0
    for (const item of clothingOrders(store).flatMap(order => order.items).filter(item => item.hasPhoto).slice(0, 150)) {
      const photo = orderItemPhoto(store, item.id)
      if (!photo || size > 4_000_000) continue
      const from = join(work, 'in'), to = join(work, 'out.jpg')
      rmSync(to, { force: true }); writeFileSync(from, photo, { mode: 0o600 })
      const done = await new Promise<boolean>(resolve => execFile('/usr/bin/sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '65', '-Z', '260', from, '--out', to], { timeout: 15_000 }, error => resolve(!error)))
      if (!done || !existsSync(to)) continue
      const picture = 'data:image/jpeg;base64,' + readFileSync(to).toString('base64')
      size += picture.length; pictures[item.id] = picture
    }
  } finally { rmSync(work, { recursive: true, force: true }) }
  return pictures
}

async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) {
    size += (chunk as Buffer).length
    if (size > 131_072) throw new Problem(413, 'Zu viele Änderungen auf einmal.')
    chunks.push(chunk as Buffer)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) as { ops?: unknown } } catch { throw new Problem(400, 'Ungültige Änderungen.') }
}

export class Mobile {
  private server: Server | undefined
  private busy = false
  private readonly folder: string
  private readonly app: string
  private readonly store: () => Store
  readonly port: number
  constructor(data: string, root: string, port: number, store: () => Store) { this.folder = join(data, 'mobile'); this.app = join(root, 'mobile', 'app'); this.port = port; this.store = store }

  private config(): Config | undefined {
    const path = join(this.folder, 'config.json')
    if (!existsSync(path)) return undefined
    return JSON.parse(readFileSync(path, 'utf8')) as Config
  }
  private write(name: string, content: string | Uint8Array) {
    mkdirSync(this.folder, { recursive: true, mode: 0o700 })
    const path = join(this.folder, name)
    rmSync(path + '.tmp', { force: true })
    writeFileSync(path + '.tmp', content, { mode: 0o600, flag: 'wx' })
    renameSync(path + '.tmp', path)
  }
  private required() {
    const config = this.config()
    if (!config) throw new Problem(409, 'Richte den iPhone-Zugriff zuerst ein.')
    return config
  }
  status(): MobileStatus {
    const config = this.config()
    return { enabled: Boolean(config), serving: Boolean(this.server?.listening), host: config?.host ?? '', areas: config?.areas ?? [...areas], updated: config?.updated ?? '', incomplete: config?.incomplete ?? [], locked: config?.lock?.areas ?? [] }
  }
  setup(host: unknown) {
    const target = phoneHost(host), old = this.config()
    rmSync(join(this.folder, 'data.bin'), { force: true })
    this.write('config.json', JSON.stringify({ key: old?.key ?? randomBytes(32).toString('base64url'), host: target, areas: old?.areas ?? [...areas], updated: '', incomplete: [], ...(old?.lock && { lock: old.lock }) } satisfies Config))
    this.start()
  }
  /**
   * Code-Sperre für einzelne Bereiche. Ohne Bereiche wird sie aufgehoben. Ein neuer Code ersetzt den alten; ohne neuen Code
   * gilt der bisherige weiter. Gespeichert wird nur der abgeleitete Schlüssel, nie der Code.
   */
  async setLock(selected: unknown, code: unknown) {
    const config = this.required()
    const chosen = Array.isArray(selected) && selected.length ? phoneAreas(selected) : []
    let lock: Config['lock']
    if (chosen.length) {
      if (code === undefined || code === '') {
        if (!config.lock) throw new Problem(400, 'Lege einen Code fest.')
        lock = { ...config.lock, areas: chosen }
      } else {
        const salt = new Uint8Array(randomBytes(16))
        lock = { areas: chosen, salt: Buffer.from(salt).toString('base64'), key: Buffer.from(await lockKey(phoneCode(code), salt)).toString('base64') }
      }
    }
    if (this.busy) throw new Problem(409, 'Eine Aktualisierung läuft bereits.')
    this.busy = true
    try {
      const file = join(this.folder, 'data.bin')
      const snapshot = existsSync(file) ? await openSnapshot(readFileSync(file), keyBytes(config.key), lockOf(config)).catch(() => null) : null
      const next: Config = { key: config.key, host: config.host, areas: config.areas, updated: config.updated, incomplete: config.incomplete, ...(lock && { lock }) }
      if (snapshot) this.write('data.bin', await sealSnapshot(snapshot, keyBytes(next.key), lockOf(next)))
      else rmSync(file, { force: true })
      this.write('config.json', JSON.stringify(next satisfies Config))
    } finally { this.busy = false }
  }
  /** Erzeugt den neuen Stand. `collect` holt, was nicht in der Datenbank liegt (Google-Kalender, wichtige Mails). */
  async update(selected: unknown, collect: (areas: Area[]) => Promise<Extras>) {
    const chosen = phoneAreas(selected)
    this.required()
    if (this.busy) throw new Problem(409, 'Eine Aktualisierung läuft bereits.')
    this.busy = true
    try {
      const extras = await collect(chosen)
      if (chosen.includes('orders')) extras.pictures = await thumbnails(this.store(), this.folder)
      const config = this.required()
      const snapshot = buildSnapshot(this.store(), chosen, new Date(), { ...extras, write: writeToken(config.key) })
      this.write('data.bin', await sealSnapshot(snapshot, keyBytes(config.key), lockOf(config)))
      // Nur die bekannten Felder zurückschreiben; Reste früherer Fassungen fallen dabei weg.
      this.write('config.json', JSON.stringify({ key: config.key, host: config.host, areas: chosen, updated: String(snapshot.created), incomplete: extras.incomplete ?? [], ...(config.lock && { lock: config.lock }) } satisfies Config))
    } finally { this.busy = false }
  }
  pairing() { return this.required().key }
  private async sync(req: IncomingMessage, config: Config) {
    const origin = req.headers.origin
    if (origin && ![`https://${config.host}`, `http://127.0.0.1:${this.port}`, `http://localhost:${this.port}`].includes(origin)) throw new Problem(403, 'Nicht erlaubt.')
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new Problem(415, 'Nicht erlaubt.')
    const given = Buffer.from(String(req.headers['x-lifepilot-write'] ?? '')), expected = Buffer.from(writeToken(config.key))
    if (!writableAreas.some(area => config.areas.includes(area)) || given.length !== expected.length || !timingSafeEqual(given, expected)) throw new Problem(403, 'Nicht erlaubt.')
    const ops = phoneOps((await readBody(req)).ops)
    if (this.busy) throw new Problem(409, 'Der Mac aktualisiert gerade. Versuche es gleich erneut.')
    this.busy = true
    try {
      const path = join(this.folder, 'sync.json')
      const memory = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as SyncMemory : { done: [], ids: {} }
      let result
      try { result = applyPhoneOps(this.store(), ops, memory, config.areas) } finally { this.write('sync.json', JSON.stringify(memory)) }
      // Nur die vom Handy veränderbaren Teile des vorhandenen Stands werden erneuert; alles andere bleibt, wie es zuletzt am Mac erzeugt wurde.
      const file = join(this.folder, 'data.bin')
      if (existsSync(file)) {
        const snapshot = await openSnapshot(readFileSync(file), keyBytes(config.key), lockOf(config))
        const changed = config.areas.filter(area => writableAreas.includes(area) || area === 'projects')
        const renewed = buildSnapshot(this.store(), changed)
        for (const area of changed) snapshot[area] = renewed[area]
        this.write('data.bin', await sealSnapshot(snapshot, keyBytes(config.key), lockOf(config)))
      }
      return result
    } finally { this.busy = false }
  }
  disable() {
    this.stop()
    rmSync(this.folder, { recursive: true, force: true })
  }
  start() {
    if (this.server || !this.config()) return
    const server = createServer({ requestTimeout: 10_000, headersTimeout: 5000, keepAliveTimeout: 1500 }, async (req, res) => {
      const send = (status: number, type: string, body: string | Uint8Array) => {
        res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'content-security-policy': policy, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); res.end(body)
      }
      try {
        const config = this.config()
        const host = (req.headers.host ?? '').toLowerCase()
        if (!config || ![`127.0.0.1:${this.port}`, `localhost:${this.port}`, config.host, `${config.host}:443`].includes(host)) return send(403, 'text/plain', 'Nicht erlaubt.')
        const path = (req.url ?? '/').split('?')[0]
        if (req.method === 'POST' && path === '/sync') return send(200, 'application/json', JSON.stringify(await this.sync(req, config)))
        if (req.method !== 'GET') return send(405, 'text/plain', 'Nicht erlaubt.')
        if (path === '/data.bin') {
          const file = join(this.folder, 'data.bin')
          return existsSync(file) ? send(200, 'application/octet-stream', readFileSync(file)) : send(404, 'text/plain', 'Noch kein Stand.')
        }
        const entry = Object.hasOwn(files, path) ? files[path] : undefined
        if (!entry) return send(404, 'text/plain', 'Nicht gefunden.')
        send(200, entry[1], readFileSync(join(this.app, entry[0])))
      } catch (error) { error instanceof Problem ? send(error.status, 'text/plain; charset=utf-8', error.message) : send(500, 'text/plain', 'Fehler.') }
    })
    server.once('error', () => { console.error('Der iPhone-Port ist belegt.'); this.server = undefined })
    server.listen(this.port, '127.0.0.1')
    this.server = server
  }
  stop() {
    this.server?.close()
    this.server?.closeAllConnections()
    this.server = undefined
  }
}
