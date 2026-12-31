import { gzipSync } from 'node:zlib'
// iPhone-Zugriff: verschlüsselter Stand in einem eigenen Ordner und ein zweiter, sehr kleiner Server.
// Dieser Server kennt keine LifePilot-Schnittstellen. Er liefert die leere App und die verschlüsselten Dateien und nimmt ausschließlich
// die in mobile-sync.ts aufgezählten Änderungen an. Auf Wunsch beantwortet er dazu eine einzige Klartextfrage für Siri-Kurzbefehle
// („Wann muss ich los?“), nur mit eigenem Schlüssel. Er hört nur auf 127.0.0.1 und wird nach außen höchstens über das eigene Tailnet weitergereicht.
import { trip, trips } from './trips.ts'
import { travelPicture, tripMedia } from './trip-media.ts'
import type { PictureCredit } from './trip-extra-types.ts'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { readdirSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { Problem } from './settings.ts'
import type { Store } from './store.ts'
import { clothingOrders, orderItemPhoto } from './clothing-orders.ts'
import { originalPhoto, outfitPhoto } from './outfits.ts'
import { garmentSvg } from './garment-shapes.ts'
import { phoneOutfitRequest, type PhoneFound, type PhoneLook, type PhoneOutfitRequest } from './mobile-outfit.ts'
import { fragranceList, fragrancePhoto } from './wardrobe-extras.ts'
import { optIn } from './mobile-areas.ts'
import { areas, buildSnapshot, lockKey, openSnapshot, phoneAppointments, phonePieces, lockedParts, seal, sealSnapshot, unseal, type Area, type Extras, type Lock, type PhoneAsk, type ReadyLook } from './mobile-snapshot.ts'
import { applyPhoneOps, phoneOps, resolveConflict, writableAreas, type SyncHooks, type SyncMemory } from './mobile-sync.ts'
import { pushKeys, pushSubscription, sendPush, type PushKeys, type PushOpen, type PushSubscription } from './web-push.ts'
import { phoneChatRequest, type PhoneChatRequest } from './phone-chat.ts'
import { inQuiet, mergeNotify, notifyCatalog, notifyOn, waitsInQuiet, type NotifyKind, type NotifyPrefs } from './notify-prefs.ts'

type Config = { key: string, host: string, areas: Area[], updated: string, incomplete: string[], lock?: { areas: Area[], salt: string, key: string },
  /** Automatisch aktualisieren (Standard an) und Siri-Kurzbefehl (Standard aus). */
  auto?: boolean, shortcut?: boolean,
  /** Widget für den Home-Bildschirm (Scriptable, Standard aus): eigene, nur lesende Adresse mit eigenem Schlüssel. */
  widget?: boolean,
  /** Mitteilungen ans iPhone (Standard aus): eigenes VAPID-Schlüsselpaar und das Abo des iPhones. */
  push?: { keys: PushKeys, subscription?: PushSubscription, enabled: boolean },
  /** Welche Mitteilungsarten kommen, Ruhezeit (am iPhone und am Mac einstellbar). */
  notify?: NotifyPrefs }
export type MobileStatus = { enabled: boolean, serving: boolean, host: string, areas: Area[], updated: string, incomplete: string[], locked: Area[],
  auto: boolean, shortcut: boolean, widget: boolean, push: { enabled: boolean, connected: boolean }, notify: NotifyPrefs | null, notifyCatalog: ReturnType<typeof notifyCatalog>, conflicts: { id: string, at: string, title: string, phone: string, mac: string }[] }
/** Was der Mac dem iPhone-Server zuliefert: Aufträge an Pilot anlegen, ihren Stand lesen und die Siri-Antwort formulieren. */
export type ReceiptScan = { cents: number | null, date: string | null, rows: string[] }
export type MobileHooks = { ask?: (text: string) => string, answers?: (asks: NonNullable<SyncMemory['asks']>) => PhoneAsk[], speak?: () => Promise<string>,
  widget?: () => Promise<unknown>,
  /** Kassenbon-Foto lokal auswerten (Texterkennung auf dem Mac, ohne Cloud). */
  receipt?: (photo: Buffer) => Promise<ReceiptScan>,
  /** Sprachnachricht für den Pilot-Chat lokal auf dem Mac in Text umwandeln (Apple-Spracherkennung, ohne Cloud). */
  dictate?: (audio: Buffer) => Promise<{ text: string }>
  /** Ortssuche für Termine (Name, Adresse, Google-Maps-Link), über denselben Weg wie in der Planung am Mac. */
  places?: (query: string) => Promise<{ label: string, detail: string, lat: number, lon: number }[]>,
  /** Foto eines Kleidungsstücks lokal am Mac freistellen und erkennen (ohne Modell). `token` nur, wenn kein Mensch im Bild ist. */
  garment?: (photo: Buffer) => Promise<{ draft: Record<string, string>, photo?: Buffer, token?: string, person: boolean }>,
  /** Mehrere Teile auf einem Foto erkennen (mit Modell, nur nach Zustimmung am iPhone). */
  pieces?: (photo: Buffer) => Promise<{ token: string, photo: Buffer, draft: Record<string, string>, clean: boolean }[]>,
  /** Outfit des Tages und ob die Bild-KI bereitsteht. */
  dayLook?: () => Promise<PhoneLook | undefined>, /** Vorbereitete Looks für unterwegs ohne Verbindung. */ readyLooks?: () => Promise<ReadyLook[]>, voted?: () => void, paint?: () => boolean,
  /** Das zuvor freigestellte Foto einmalig abholen. */
  garmentPhoto?: (token: string) => { photo: Uint8Array, origin: 'own' | 'web', original?: Uint8Array } | undefined,
  /** Outfit-Bereich: Looks zusammenstellen, Produkte und Düfte suchen. */
  outfit?: (request: PhoneOutfitRequest) => Promise<{ looks?: PhoneLook[], found?: PhoneFound[] }>,
  /** Einen gezeigten Vorschlag oder Dufttreffer übernehmen (nur solange er am Mac noch vorliegt). */
  saveLook?: SyncHooks['saveLook'], saveScent?: (token: string) => void,
  attach?: (file: Buffer, kind: 'doc' | 'photo') => Promise<{ text: string }>,
  /** Pilot-Chat vom iPhone; `own` sind die Aufträge, die das iPhone selbst begonnen hat. */
  chat?: (request: PhoneChatRequest, own: string[], shared: string[]) => Promise<{ started?: string } & Record<string, unknown>> }
const fresh = (config: Config, next: Partial<Config>): Config => ({ ...((config as { v?: number }).v && { v: (config as { v?: number }).v }), key: config.key, host: config.host, areas: config.areas, updated: config.updated, incomplete: config.incomplete,
  ...(config.lock && { lock: config.lock }), ...(config.auto === false && { auto: false }), ...(config.shortcut && { shortcut: true }), ...(config.widget && { widget: true }), ...(config.push && { push: config.push }), ...(config.notify && { notify: config.notify }), ...next })

const files: Record<string, [string, string]> = { '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/app.css': ['app.css', 'text/css; charset=utf-8'],
  '/sw.js': ['sw.js', 'text/javascript; charset=utf-8'], '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'], '/icon.svg': ['icon.svg', 'image/svg+xml'], '/icon.png': ['icon.png', 'image/png'],
  // Skript fürs Widget in Scriptable: ohne Schlüssel, als Text zum Kopieren (wird nie als Skript der App geladen).
  '/lifepilot-widget.js': ['lifepilot-widget.js', 'text/plain; charset=utf-8'] }
/** Das iPhone-Skript liegt in kleinen Teilen unter mobile/app/teile und geht in dieser Reihenfolge als eine Datei hinaus. */
export function phoneScript(app: string) {
  const parts = join(app, 'teile')
  return Buffer.concat(readdirSync(parts).filter(name => /^\d\d-[a-z-]+\.js$/u.test(name)).sort().map(name => readFileSync(join(parts, name))))
}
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
// Eigener Schlüssel nur für den Siri-Kurzbefehl; er erlaubt weder Lesen des Stands noch Schreiben.
const widgetToken = (key: string) => createHmac('sha256', Buffer.from(key, 'base64url')).update('lifepilot-phone-widget').digest('base64url').slice(0, 32)
const shortcutToken = (key: string) => createHmac('sha256', Buffer.from(key, 'base64url')).update('lifepilot-phone-shortcut').digest('base64url').slice(0, 32)
const tag = (bytes: Uint8Array) => '"' + createHash('sha256').update(bytes).digest('base64url').slice(0, 22) + '"'

/** Schon verkleinerte Bilder dieser Sitzung, damit nicht bei jeder Aktualisierung alles neu gerechnet wird. */
const shrunk = new Map<string, string>()
async function phonePicture(photo: Uint8Array, folder: string, size: number) {
  const key = size + ':' + createHash('sha256').update(photo).digest('hex'), known = shrunk.get(key)
  if (known) return known
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const work = mkdtempSync(join(folder, 'bilder-'))
  try {
    const from = join(work, 'in'), to = join(work, 'out.jpg')
    writeFileSync(from, photo, { mode: 0o600 })
    const done = await new Promise<boolean>(resolve => execFile('/usr/bin/sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '65', '-Z', String(size), from, '--out', to], { timeout: 15_000 }, error => resolve(!error)))
    if (!done || !existsSync(to)) return undefined
    const picture = 'data:image/jpeg;base64,' + readFileSync(to).toString('base64')
    if (shrunk.size >= 500) shrunk.delete(shrunk.keys().next().value!)
    shrunk.set(key, picture)
    return picture
  } finally { rmSync(work, { recursive: true, force: true }) }
}
/** Verkleinert Produktbilder der Bestellungen für das Handy. Ohne sips (kein macOS) bleibt der Stand ohne Bilder. */
async function thumbnails(store: Store, folder: string) {
  const pictures: Record<string, string> = {}
  let size = 0
  for (const item of clothingOrders(store).flatMap(order => order.items).filter(item => item.hasPhoto).slice(0, 150)) {
    // Dasselbe Bild wie am Mac: Produktfoto des Bestellpostens, sonst das Foto des daraus übernommenen Kleidungsstücks.
    const photo = orderItemPhoto(store, item.id) ?? (item.wardrobeId ? outfitPhoto(store, item.wardrobeId)?.photo : undefined)
    if (!photo || size > 4_000_000) continue
    const picture = await phonePicture(photo, folder, 260)
    if (!picture) continue
    size += picture.length; pictures[item.id] = picture
  }
  return pictures
}
/** Alle Einträge des Kleiderschranks mit Bild, samt Schlüssel in der Bilddatei. */
const pictured = (snapshot: Record<string, any>): [string, { picture: string }][] => { const { sorted = [], sales = [], scents = [] } = snapshot.outfits ?? {}
  return [...[...(snapshot.wardrobe ?? []), ...sorted, ...sales].map((item): [string, { picture: string }] => ['w-' + item.id, item]), ...scents.map((item: any): [string, { picture: string }] => ['s-' + item.id, item])] }
/** Bilder des freigegebenen Kleiderschranks; ohne sauberes Foto die gezeichnete Form in der Farbe des Teils. */
async function wardrobePictures(store: Store, folder: string) {
  const pictures: Record<string, string> = {}
  let size = 0
  for (const item of phonePieces(store)) {
    // Steht ein Teil zum Verkauf, zählt das echte Foto statt des gezeichneten Produktbilds.
    const photo = item.hasPhoto && size < 6_000_000 ? (item.saleState === 'selling' ? originalPhoto(store, item.id) : undefined)?.photo ?? outfitPhoto(store, item.id)?.photo : undefined
    const picture = photo && await phonePicture(photo, folder, 420)
    pictures['w-' + item.id] = picture || 'data:image/svg+xml;base64,' + Buffer.from(garmentSvg(item)).toString('base64')
    size += pictures['w-' + item.id].length
  }
  for (const scent of fragranceList(store)) {
    const photo = fragrancePhoto(store, scent.id)?.photo, picture = photo && await phonePicture(photo, folder, 300)
    if (picture) pictures['s-' + scent.id] = picture
  }
  return pictures
}

/** Stadt-, Sehenswürdigkeiten- und Essensbilder laufender und kommender Reisen, die nächste zuerst. */
async function tripPictures(store: Store, folder: string) {
  const pictures: Record<string, string> = {}, today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' })
  let size = 0
  for (const entry of trips(store).filter(row => row.end >= today).sort((a, b) => a.start.localeCompare(b.start))) {
    const media = tripMedia(store, trip(store, entry.id))
    for (const [credit, width] of [[media.city, 640], ...media.sights.map(sight => [sight.picture, 420]), ...Object.values(media.dishes).map(dish => [dish, 260])] as [PictureCredit | undefined, number][]) {
      const photo = credit && !pictures['t-' + credit.id] && size < 5_000_000 ? travelPicture(store, credit.id) : undefined
      const picture = photo && await phonePicture(photo, folder, width)
      if (picture) { pictures['t-' + credit!.id] = picture; size += picture.length }
    }
  }
  return pictures
}
/** Alle Reisebilder im Stand, samt Schlüssel in der Bilddatei. */
const travelled = (snapshot: Record<string, any>): { picture: string }[] => (snapshot.travel ?? []).flatMap((trip: any) => [trip, ...(trip.sights ?? []), ...(trip.tips ?? []).flatMap((tip: any) => tip.entries)]).filter((entry: any) => entry.picture)

/** JPEG vom iPhone lesen, mit fester Obergrenze. */
async function readPhoto(req: IncomingMessage) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req) { size += (chunk as Buffer).length; if (size > 4 * 1024 * 1024) throw new Problem(413, 'Das Foto ist zu groß.'); chunks.push(chunk as Buffer) }
  const photo = Buffer.concat(chunks)
  if (photo.length < 1000 || photo[0] !== 0xff || photo[1] !== 0xd8) throw new Problem(400, 'Das ist kein JPEG-Foto.')
  return photo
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
  private collecting = false
  private readonly folder: string
  private readonly app: string
  private readonly store: () => Store
  private hooks: MobileHooks = {}
  private built = { changes: -1, at: 0 }
  readonly port: number
  constructor(data: string, root: string, port: number, store: () => Store) { this.folder = join(data, 'mobile'); this.app = join(root, 'mobile', 'app'); this.port = port; this.store = store }
  connect(hooks: MobileHooks) { this.hooks = hooks }
  private memory(): SyncMemory {
    const path = join(this.folder, 'sync.json')
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as SyncMemory : { done: [], ids: {} }
  }
  private asks(): PhoneAsk[] { const list = this.memory().asks ?? []; return list.length && this.hooks.answers ? this.hooks.answers(list) : [] }
  private changes() { return Number(this.store().db.prepare('SELECT total_changes() AS n').get()?.n ?? 0) }

  private config(): Config | undefined {
    const path = join(this.folder, 'config.json')
    if (!existsSync(path)) return undefined
    const config = JSON.parse(readFileSync(path, 'utf8')) as Config & { v?: number }
    // Ab 1.7.3: Erinnerungen gehören zu Aufgaben, Profil und Planung sind am iPhone bearbeitbar (vom Nutzer gewünscht).
    if ((config.v ?? 1) < 2) {
      const extra: Area[] = [...(config.areas.includes('tasks') ? ['reminders' as const] : []), 'profile']
      const next = { ...config, areas: areas.filter(area => config.areas.includes(area) || extra.includes(area)), v: 2 }
      this.write('config.json', JSON.stringify(next))
      return this.config()
    }
    // Ab 1.7.12: Kleiderschrank am iPhone (vom Nutzer am 26. Dezember 2026 gewünscht), am Mac jederzeit abwählbar.
    if ((config.v ?? 1) < 3) {
      const next = { ...config, areas: areas.filter(area => config.areas.includes(area) || area === 'wardrobe'), v: 3 }
      this.write('config.json', JSON.stringify(next))
      return next
    }
    return config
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
    const conflicts = config ? (this.memory().conflicts ?? []).map(({ id, at, title, phone, mac }) => ({ id, at, title, phone, mac })) : []
    return { enabled: Boolean(config), serving: Boolean(this.server?.listening), host: config?.host ?? '', areas: config?.areas ?? areas.filter(area => !optIn.includes(area)), updated: config?.updated ?? '',
      incomplete: config?.incomplete ?? [], locked: config?.lock?.areas ?? [], auto: config?.auto !== false, shortcut: Boolean(config?.shortcut), widget: Boolean(config?.widget),
      push: { enabled: Boolean(config?.push?.enabled), connected: Boolean(config?.push?.enabled && config.push.subscription) }, notify: config?.notify ?? null, notifyCatalog: notifyCatalog(), conflicts }
  }
  setup(host: unknown) {
    const target = phoneHost(host), old = this.config()
    rmSync(join(this.folder, 'data.bin'), { force: true })
    // Aufträge an Pilot schicken Text an das Modell und sind deshalb nicht von selbst ausgewählt.
    const base: Config = { key: old?.key ?? randomBytes(32).toString('base64url'), host: target, areas: old?.areas ?? areas.filter(area => !optIn.includes(area)), updated: '', incomplete: [] }
    this.write('config.json', JSON.stringify(old ? fresh(old, { host: target, updated: '', incomplete: [] }) : base))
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
      const { lock: _old, ...rest } = fresh(config, {})
      const next: Config = { ...rest, ...(lock && { lock }) }
      if (snapshot) { await this.lockPictures(snapshot, next); this.write('data.bin', await sealSnapshot(snapshot, keyBytes(next.key), lockOf(next))) }
      else rmSync(file, { force: true })
      this.write('config.json', JSON.stringify(next satisfies Config))
    } finally { this.busy = false }
  }
  /** Erzeugt den neuen Stand. `collect` holt, was nicht in der Datenbank liegt (Google-Kalender, wichtige Mails). */
  async update(selected: unknown, collect: (areas: Area[]) => Promise<Extras>) {
    const chosen = phoneAreas(selected)
    this.required()
    if (this.busy || this.collecting) throw new Problem(409, 'Eine Aktualisierung läuft bereits.')
    // Externe Daten (Kalender, Mails) zuerst und ohne Sperre holen: das dauert, und Änderungen vom iPhone sollen solange nicht warten.
    this.collecting = true
    let extras: Extras, changes: number
    try { changes = this.changes(); extras = await collect(chosen) } finally { this.collecting = false }
    if (this.busy) throw new Problem(409, 'Eine Aktualisierung läuft bereits.')
    this.busy = true
    try {
      const config = this.required()
      // Bilder kommen in eine eigene Datei, die das iPhone nur bei Änderungen neu lädt. Ist ein Bereich per Code gesperrt,
      // bleiben seine Bilder im gesperrten Teil des Stands.
      const sources = { orders: thumbnails, wardrobe: wardrobePictures, travel: tripPictures }, separate: Area[] = [], open: Record<string, string> = {}
      for (const area of ['orders', 'wardrobe', 'travel'] as const) {
        if (!chosen.includes(area)) continue
        const pictures = await sources[area](this.store(), this.folder)
        extras.pictures = { ...extras.pictures, ...pictures }
        if (!config.lock?.areas.includes(area)) { separate.push(area); Object.assign(open, pictures) }
      }
      if (chosen.includes('pilot')) extras.asks = this.asks()
      if (chosen.includes('wardrobe')) Object.assign(extras, await this.outfitExtras())
      const snapshot = buildSnapshot(this.store(), chosen, new Date(), { ...extras, write: writeToken(config.key), separatePictures: separate, notify: config.notify ?? { kinds: {}, quiet: { on: false, from: '22:00', to: '07:00' } } })
      // Öffentlicher VAPID-Schlüssel, damit das iPhone Mitteilungen abonnieren kann (nur wenn am Mac eingeschaltet).
      if (config.push?.enabled) snapshot.push = { key: config.push.keys.publicKey, connected: Boolean(config.push.subscription) }
      // Widget-Adresse für die Einrichtung am iPhone (liegt nur im verschlüsselten Stand).
      if (config.widget) snapshot.widget = `https://${config.host}/widget?t=${widgetToken(config.key)}`
      this.write('data.bin', await sealSnapshot(snapshot, keyBytes(config.key), lockOf(config)))
      if (separate.length) await this.writePictures(open, config)
      else rmSync(join(this.folder, 'pictures.bin'), { force: true })
      // Nur die bekannten Felder zurückschreiben; Reste früherer Fassungen fallen dabei weg.
      this.write('config.json', JSON.stringify(fresh(config, { areas: chosen, updated: String(snapshot.created), incomplete: extras.incomplete ?? [] })))
      this.built = { changes, at: Date.now() }
    } finally { this.busy = false }
  }
  /** Nach einer Änderung am Kleiderschrank gleich die passenden Bilder mitschicken, statt auf die nächste Aktualisierung zu warten. */
  private async renewWardrobePictures(snapshot: Record<string, any>, config: Config) {
    const pictures = await wardrobePictures(this.store(), this.folder), locked = config.lock?.areas.includes('wardrobe')
    for (const [key, item] of pictured(snapshot)) item.picture = pictures[key] ? locked ? pictures[key] : 'pic:' + key : ''
    if (locked) return
    const file = join(this.folder, 'pictures.bin')
    const rest = existsSync(file) ? (await unseal(readFileSync(file), keyBytes(config.key))).pictures as Record<string, string> : {}
    await this.writePictures({ ...Object.fromEntries(Object.entries(rest).filter(([key]) => !/^[ws]-/u.test(key))), ...pictures }, config)
  }
  /** Bilder neu gesperrter Bereiche sofort aus der offenen Bilddatei in den gesperrten Teil verschieben. */
  private async lockPictures(snapshot: Record<string, any>, config: Config) {
    const file = join(this.folder, 'pictures.bin'), locked = config.lock?.areas ?? []
    if (!existsSync(file) || !locked.some(area => area === 'orders' || area === 'wardrobe' || area === 'travel')) return
    const pictures = (await unseal(readFileSync(file), keyBytes(config.key))).pictures as Record<string, string>
    const entries = [...(locked.includes('orders') ? ((snapshot.orders ?? []) as { items: { picture: string }[] }[]).flatMap(order => order.items) : []),
      ...(locked.includes('wardrobe') ? pictured(snapshot).map(([, item]) => item) : []), ...(locked.includes('travel') ? travelled(snapshot) : [])]
    const moved = new Set<string>()
    for (const entry of entries) if (entry.picture.startsWith('pic:')) { const key = entry.picture.slice(4); entry.picture = pictures[key] ?? ''; moved.add(key) }
    for (const key of moved) delete pictures[key]
    await this.writePictures(pictures, config)
  }
  /** Schreibt die Bilddatei nur neu, wenn sich die Bilder geändert haben, damit das iPhone sie nicht erneut lädt. */
  private async writePictures(pictures: Record<string, string>, config: Config) {
    const digest = createHash('sha256').update(JSON.stringify(pictures)).digest('hex'), marker = join(this.folder, 'pictures.sha')
    if (existsSync(marker) && readFileSync(marker, 'utf8') === digest && existsSync(join(this.folder, 'pictures.bin'))) return
    this.write('pictures.bin', await seal({ pictures }, keyBytes(config.key)))
    this.write('pictures.sha', digest)
  }
  /**
   * Automatisch aktualisieren: der Server ruft das regelmäßig auf. Neu erzeugt wird, wenn sich lokal etwas geändert hat
   * (frühestens 20 Sekunden nach der letzten Änderung) oder spätestens nach 15 Minuten für Kalender und News.
   */
  async auto(collect: (areas: Area[]) => Promise<Extras>, now = Date.now()) {
    const config = this.config()
    if (!config || config.auto === false || !config.updated || this.busy || this.collecting) return false
    const changes = this.changes()
    if (changes !== this.lastChange.value) this.lastChange = { value: changes, at: now }
    const pending = changes !== this.built.changes, quiet = now - this.lastChange.at >= 20_000
    if (!(pending && quiet) && now - this.built.at < 15 * 60_000) return false
    await this.update(config.areas, collect).catch(() => undefined)
    return true
  }
  private lastChange = { value: -1, at: 0 }
  setOptions(options: { auto?: unknown, shortcut?: unknown, widget?: unknown, push?: unknown }) {
    const config = this.required()
    // Ausschalten verwirft Schlüssel und Abo; beim erneuten Einschalten koppelt das iPhone neu.
    const push = options.push === true ? config.push?.enabled ? config.push : { keys: pushKeys(), enabled: true } : options.push === false ? undefined : config.push
    const { push: _old, ...rest } = config
    this.write('config.json', JSON.stringify(fresh(rest, {
      ...(typeof options.auto === 'boolean' && { auto: options.auto }), ...(typeof options.shortcut === 'boolean' && { shortcut: options.shortcut }), ...(typeof options.widget === 'boolean' && { widget: options.widget }), ...(push && { push }) })))
    // Ausdrücklich ausgeschaltete Optionen dürfen nicht über `fresh` zurückkommen.
    const saved = this.required()
    if (options.auto === true) delete saved.auto
    if (options.shortcut === false) delete saved.shortcut
    if (options.widget === false) delete saved.widget
    this.write('config.json', JSON.stringify(saved))
  }
  /** Mitteilungs-Schalter ändern (vom iPhone über die Synchronisierung oder am Mac). */
  setNotify(value: unknown) {
    const config = this.required()
    const notify = mergeNotify(config.notify, value)
    this.write('config.json', JSON.stringify({ ...config, notify }))
    return notify
  }
  /** Darf eine Mitteilung dieser Art jetzt raus? `wait` = in der Ruhezeit später nochmal versuchen. */
  allows(kind: NotifyKind, at = new Date()): 'yes' | 'no' | 'wait' {
    const config = this.config()
    if (!config?.push?.enabled || !config.push.subscription || !notifyOn(config.notify, kind)) return 'no'
    return waitsInQuiet(kind) && inQuiet(config.notify, at) ? 'wait' : 'yes'
  }
  /** Mitteilung ans iPhone, falls eingeschaltet, gekoppelt und die Art nicht abgeschaltet ist. Ein abgelaufenes Abo wird entfernt. */
  async push(message: { title: string, body: string, open?: PushOpen }, send: typeof fetch = fetch, kind?: NotifyKind) {
    const config = this.config()
    if (!config?.push?.enabled || !config.push.subscription) return false
    if (kind && !notifyOn(config.notify, kind)) return false
    const result = await sendPush(config.push.subscription, config.push.keys, message, send)
    if (result === 'gone') {
      const current = this.required()
      if (current.push) this.write('config.json', JSON.stringify({ ...current, push: { keys: current.push.keys, enabled: true } }))
      return false
    }
    return true
  }
  pushReady() { const config = this.config(); return Boolean(config?.push?.enabled && config.push.subscription) }
  /** Zuletzt am iPhone angesehene Aufträge: Wer gerade im Chat zuschaut, bekommt keine zusätzliche Mitteilung. */
  private chatSeen = new Map<string, number>()
  /** Mitteilung, wenn ein am iPhone begonnener Auftrag fertig ist. Nur der Stand, nie Inhalt der Antwort. */
  async notifyChat(id: string, state: 'answer' | 'question' | 'approval' | 'failed', now = Date.now(), send: typeof fetch = fetch) {
    const config = this.config()
    if (!config?.areas.includes('pilot') || !(this.memory().chats ?? []).includes(id) || now - (this.chatSeen.get(id) ?? 0) < 20_000) return false
    const body = { answer: 'Pilot hat geantwortet.', question: 'Pilot hat eine Rückfrage.', approval: 'Pilot wartet auf dein OK.', failed: 'Pilot konnte den Auftrag nicht abschließen.' }[state]
    return this.push({ title: 'Pilot', body, open: 'chat' }, send, 'pilot')
  }
  /** Adresse für den Siri-Kurzbefehl (nur in der Mac-Oberfläche sichtbar). */
  widgetUrl() {
    const config = this.required()
    if (!config.widget) throw new Problem(409, 'Schalte das Widget zuerst ein.')
    return `https://${config.host}/widget?t=${widgetToken(config.key)}`
  }
  shortcutUrl() {
    const config = this.required()
    if (!config.shortcut) throw new Problem(409, 'Schalte den Kurzbefehl zuerst ein.')
    return `https://${config.host}/siri?t=${shortcutToken(config.key)}`
  }
  resolve(id: unknown, choice: unknown) {
    const config = this.required()
    if (typeof id !== 'string' || (choice !== 'phone' && choice !== 'mac')) throw new Problem(400, 'Ungültige Entscheidung.')
    if (this.busy) throw new Problem(409, 'Eine Aktualisierung läuft bereits.')
    const memory = this.memory()
    resolveConflict(this.store(), memory, id, choice, config.areas)
    this.write('sync.json', JSON.stringify(memory))
  }
  pairing() { return this.required().key }
  /** Gemeinsame Prüfung für alles, was das iPhone an den Mac schickt: eigene Herkunft, Inhaltstyp und Schreibnachweis. */
  private allowed(req: IncomingMessage, config: Config, type: string) {
    const origin = req.headers.origin
    if (origin && ![`https://${config.host}`, `http://127.0.0.1:${this.port}`, `http://localhost:${this.port}`].includes(origin)) throw new Problem(403, 'Nicht erlaubt.')
    if (req.headers['content-type']?.split(';')[0] !== type) throw new Problem(415, 'Nicht erlaubt.')
    const given = Buffer.from(String(req.headers['x-lifepilot-write'] ?? '')), expected = Buffer.from(writeToken(config.key))
    if (!writableAreas.some(area => config.areas.includes(area)) || given.length !== expected.length || !timingSafeEqual(given, expected)) throw new Problem(403, 'Nicht erlaubt.')
  }
  /** Das iPhone meldet sein Mitteilungs-Abo (nur Apples Push-Dienst). */
  private async subscribe(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'application/json')
    if (!config.push?.enabled) throw new Problem(409, 'Mitteilungen sind am Mac ausgeschaltet.')
    const subscription = pushSubscription(await readBody(req))
    this.write('config.json', JSON.stringify({ ...this.required(), push: { ...config.push, subscription } }))
    return { ok: true }
  }
  /** Kassenbon-Foto: wird nur ausgewertet, nicht gespeichert. Gebucht wird erst, wenn du am iPhone bestätigst. */
  private async receipt(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'image/jpeg')
    if (!config.areas.includes('money')) throw new Problem(403, 'Finanzen sind nicht für das iPhone freigegeben.')
    if (!this.hooks.receipt) throw new Problem(423, 'Die Belegerkennung ist am Mac nicht verfügbar.')
    const photo = await readPhoto(req)
    const scan = await this.hooks.receipt(photo)
    const digest = createHash('sha256').update(photo).digest('hex').slice(0, 32)
    return { ...scan, operation: [digest.slice(0, 8), digest.slice(8, 12), digest.slice(12, 16), digest.slice(16, 20), digest.slice(20)].join('-') }
  }
  private cutting = false
  private async outfitExtras() {
    const soon = <T>(work: Promise<T> | undefined) => Promise.race([work?.catch(() => undefined), new Promise<undefined>(done => { setTimeout(() => done(undefined), 8000).unref() })])
    const [dayLook, ready] = await Promise.all([soon(this.hooks.dayLook?.()), soon(this.hooks.readyLooks?.())])
    return { dayLook, ready, paint: this.hooks.paint?.() === true }
  }
  /** Foto mit mehreren Teilen: am iPhone bestätigt, am Mac vom Modell gelesen, je Teil lokal ausgeschnitten. */
  private async pieces(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'image/jpeg')
    if (!config.areas.includes('wardrobe')) throw new Problem(403, 'Der Kleiderschrank ist nicht für das iPhone freigegeben.')
    if (!this.hooks.pieces || req.headers['x-lifepilot-consent'] !== 'model') throw new Problem(423, 'Die Erkennung mehrerer Teile ist gerade nicht verfügbar.')
    if (this.cutting) throw new Problem(409, 'Der Mac bearbeitet gerade noch ein Foto.')
    this.cutting = true
    try {
      const found = await this.hooks.pieces(await readPhoto(req))
      return { pieces: await Promise.all(found.map(async ({ photo, ...piece }) => ({ ...piece, picture: await phonePicture(photo, this.folder, 420) ?? '' }))) }
    } finally { this.cutting = false }
  }
  /** Foto eines Kleidungsstücks: wird am Mac lokal freigestellt und nur kurz im Arbeitsspeicher gehalten. Abgelegt wird erst nach Bestätigung am iPhone. */
  private async garment(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'image/jpeg')
    if (!config.areas.includes('wardrobe')) throw new Problem(403, 'Der Kleiderschrank ist nicht für das iPhone freigegeben.')
    if (!this.hooks.garment) throw new Problem(423, 'Das Freistellen ist am Mac gerade nicht verfügbar.')
    if (this.cutting) throw new Problem(409, 'Der Mac bearbeitet gerade noch ein Foto.')
    this.cutting = true
    try {
      const result = await this.hooks.garment(await readPhoto(req))
      const picture = result.photo && result.token ? await phonePicture(result.photo, this.folder, 420) : undefined
      return { draft: result.draft, person: result.person, ...(picture && { token: result.token, picture }) }
    } finally { this.cutting = false }
  }
  /** Outfit-Bereich: nur bei freigegebenem Kleiderschrank, eine Anfrage nach der anderen. Bilder gehen verkleinert ans iPhone. */
  private async outfit(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'application/json')
    if (!config.areas.includes('wardrobe')) throw new Problem(403, 'Der Kleiderschrank ist nicht für das iPhone freigegeben.')
    if (!this.hooks.outfit) throw new Problem(423, 'Der Outfit-Assistent ist am Mac gerade nicht verfügbar.')
    const request = phoneOutfitRequest(await readBody(req))
    if (request.op === 'looks' && request.trip && !config.areas.includes('travel')) throw new Problem(403, 'Der Urlaubsplaner ist nicht für das iPhone freigegeben.')
    if (this.cutting) throw new Problem(409, 'Der Mac arbeitet noch an deiner letzten Anfrage.')
    this.cutting = true
    try {
      const { looks, found } = await this.hooks.outfit(request).catch(error => { throw error instanceof Problem && error.message !== 'Die Bildersuche macht gerade eine Pause.' ? error
        : new Problem(503, request.op === 'looks' || request.op === 'swap' ? 'Der Mac konnte gerade keine Looks zusammenstellen. Versuche es gleich noch einmal.' : 'Die Bildersuche nimmt gerade keine Anfragen an. Versuche es in ein paar Minuten noch einmal, füge einen Link ein oder mach ein Foto.') })
      if (looks) return { looks: looks.slice(0, 6) }
      return { found: await Promise.all((found ?? []).slice(0, 10).map(async ({ photo, ...hit }) => ({ ...hit, picture: photo ? await phonePicture(photo, this.folder, 420) ?? '' : '' }))) }
    } finally { this.cutting = false }
  }
  /** Sprachnachricht (WAV, 16 kHz mono): nur mit freigegebenem Pilot-Chat; die Aufnahme wird nur umgewandelt, nicht gespeichert. */
  private async dictation(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'audio/wav')
    if (!config.areas.includes('pilot')) throw new Problem(403, 'Der Pilot-Chat ist am Mac nicht für das iPhone freigegeben.')
    if (!this.hooks.dictate) throw new Problem(423, 'Die Spracherkennung ist am Mac nicht verfügbar.')
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req) { size += (chunk as Buffer).length; if (size > 6 * 1024 * 1024) throw new Problem(413, 'Die Aufnahme ist zu lang.'); chunks.push(chunk as Buffer) }
    const audio = Buffer.concat(chunks)
    if (audio.length < 200 || audio.toString('ascii', 0, 4) !== 'RIFF' || audio.toString('ascii', 8, 12) !== 'WAVE') throw new Problem(415, 'Das ist keine WAV-Aufnahme.')
    return this.hooks.dictate(audio)
  }
  /** Anhang für den Pilot-Chat (PDF, JPEG, PNG bis 5 MB): wird am Mac nur gelesen, nicht gespeichert. */
  private async attachment(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'application/octet-stream')
    if (!config.areas.includes('pilot')) throw new Problem(403, 'Der Pilot-Chat ist am Mac nicht für das iPhone freigegeben.')
    if (!this.hooks.attach) throw new Problem(423, 'Anhänge sind am Mac gerade nicht verfügbar.')
    const kind = req.headers['x-lifepilot-kind'] === 'photo' ? 'photo' : 'doc'
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req) { size += (chunk as Buffer).length; if (size > 5 * 1024 * 1024) throw new Problem(413, 'Der Anhang ist zu groß (höchstens 5 MB).'); chunks.push(chunk as Buffer) }
    const file = Buffer.concat(chunks)
    const jpeg = file[0] === 0xff && file[1] === 0xd8, png = file.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')), pdf = file.subarray(0, 5).toString('ascii') === '%PDF-'
    if (!jpeg && !png && !(pdf && kind === 'doc')) throw new Problem(415, 'Wähle ein PDF, JPEG oder PNG.')
    return this.hooks.attach(file, kind)
  }
  /** Pilot-Chat: nur mit freigegebenem Bereich „Pilot“, nur eigene Aufträge des iPhones. */
  private async chat(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'application/json')
    if (!config.areas.includes('pilot')) throw new Problem(403, 'Der Pilot-Chat ist am Mac nicht für das iPhone freigegeben.')
    if (!this.hooks.chat) throw new Problem(423, 'Pilot ist am Mac gerade nicht verfügbar.')
    let request: PhoneChatRequest
    try { request = phoneChatRequest(await readBody(req)) } catch (error) { throw error instanceof Problem ? error : new Problem(400, 'Ungültige Chat-Anfrage.') }
    const memory = this.memory(), own = memory.chats ?? []
    if (request.op === 'view') for (const run of request.runs) this.chatSeen.set(run, Date.now())
    const answer = await this.hooks.chat(request, own, config.areas.filter(area => !config.lock?.areas.includes(area)))
    if (answer.started && !own.includes(answer.started)) { memory.chats = [...own, answer.started].slice(-30); this.write('sync.json', JSON.stringify(this.merge(memory))) }
    const { started: _started, ...rest } = answer
    return rest
  }
  /** Andere Felder von sync.json können sich inzwischen geändert haben; nur die Chatliste wird übernommen. */
  private merge(next: SyncMemory) { return { ...this.memory(), chats: next.chats } }
  private async sync(req: IncomingMessage, config: Config) {
    this.allowed(req, config, 'application/json')
    const ops = phoneOps((await readBody(req)).ops)
    // Läuft gerade das Schreiben des Stands, kurz warten statt abzulehnen (das dauert nur einen Augenblick).
    for (let waited = 0; this.busy && waited < 15_000; waited += 100) await new Promise(done => setTimeout(done, 100))
    if (this.busy) throw new Problem(409, 'Der Mac aktualisiert gerade. Versuche es gleich erneut.')
    this.busy = true
    try {
      const memory = this.memory()
      let result
      try { result = applyPhoneOps(this.store(), ops, memory, config.areas, { ask: this.hooks.ask, stock: config.areas.includes('shop'), notify: value => this.setNotify(value), garment: this.hooks.garmentPhoto, voted: this.hooks.voted, saveLook: this.hooks.saveLook, saveScent: this.hooks.saveScent }) } finally { this.write('sync.json', JSON.stringify(memory)) }
      // Nur die vom Handy veränderbaren Teile des vorhandenen Stands werden erneuert; alles andere bleibt, wie es zuletzt am Mac erzeugt wurde.
      // Der Kalender braucht Google-Daten und wird deshalb erst bei der nächsten (automatischen) Aktualisierung erneuert.
      const file = join(this.folder, 'data.bin')
      if (existsSync(file)) {
        const snapshot = await openSnapshot(readFileSync(file), keyBytes(config.key), lockOf(config))
        const changed = config.areas.filter(area => (writableAreas.includes(area) || area === 'projects') && area !== 'calendar')
        // Vorhandene Bilder(verweise) übernehmen; neue Fotos folgen mit der nächsten Aktualisierung.
        const pictures: Record<string, string> = {}
        for (const item of ((snapshot.orders ?? []) as { items: { id: string, picture: string }[] }[]).flatMap(order => order.items)) pictures[item.id] = item.picture
        for (const [key, item] of pictured(snapshot)) pictures[key] = item.picture
        if (changed.includes('travel')) {
          if (config.lock?.areas.includes('travel')) Object.assign(pictures, await tripPictures(this.store(), this.folder))
          else for (const { picture } of travelled(snapshot)) if (picture.startsWith('pic:')) pictures[picture.slice(4)] = picture
        }
        const renewed = buildSnapshot(this.store(), changed, new Date(), { pictures, asks: changed.includes('pilot') ? this.asks() : [], ...(changed.includes('wardrobe') && await this.outfitExtras()) })
        for (const area of changed) for (const part of lockedParts(area)) if (part in renewed || part === area) snapshot[part] = renewed[part]
        const notify = this.config()?.notify
        if (notify) snapshot.notify = { ...notify, catalog: notifyCatalog() }
        // Eigene Termine (neu, verschoben, umbenannt, abgeschlossen) sofort nachziehen; Google-Termine und Feiertage bleiben bis zur nächsten Aktualisierung.
        if (Array.isArray(snapshot.calendar) && config.areas.includes('calendar')) {
          const kept = (snapshot.calendar as { id?: string, day: string, start: string }[]).filter(entry => !entry.id)
          const day = String(snapshot.today), near = (by: number) => new Date(Date.parse(day + 'T12:00:00Z') + by * 86_400_000).toISOString().slice(0, 10), from = near(-14), until = near(90)
          snapshot.calendar = [...kept, ...phoneAppointments(this.store()).filter(entry => entry.day >= from && entry.day <= until)].sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start))
        }
        if (ops.some(op => /^(?:wardrobe|scent|sale)\./u.test(String(op.type))) && changed.includes('wardrobe')) await this.renewWardrobePictures(snapshot, config)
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
    const server = createServer({ requestTimeout: 30_000, headersTimeout: 5000, keepAliveTimeout: 1500 }, async (req, res) => {
      const send = (status: number, type: string, body: string | Uint8Array) => {
        res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'content-security-policy': policy, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); res.end(body)
      }
      try {
        const config = this.config()
        const host = (req.headers.host ?? '').toLowerCase()
        if (!config || ![`127.0.0.1:${this.port}`, `localhost:${this.port}`, config.host, `${config.host}:443`].includes(host)) return send(403, 'text/plain', 'Nicht erlaubt.')
        const path = (req.url ?? '/').split('?')[0]
        if (req.method === 'POST' && path === '/sync') return send(200, 'application/json', JSON.stringify(await this.sync(req, config)))
        if (req.method === 'POST' && path === '/chat') return send(200, 'application/json', JSON.stringify(await this.chat(req, config)))
        if (req.method === 'POST' && path === '/push-test') {
          // Testmitteilung vom iPhone aus: nur mit Schreibnachweis und eingeschalteten, gekoppelten Mitteilungen.
          this.allowed(req, config, 'application/json'); await readBody(req)
          if (!await this.push({ title: 'LifePilot', body: 'Mitteilungen vom Mac kommen an.' })) throw new Problem(409, 'Mitteilungen sind nicht gekoppelt.')
          return send(200, 'application/json', '{"ok":true}')
        }
        if (req.method === 'POST' && path === '/place-search') {
          // Ort zu einem Termin suchen: nur mit Schreibnachweis und freigegebenem Kalender; der Suchtext geht wie am Mac an die Ortssuche.
          this.allowed(req, config, 'application/json')
          if (!config.areas.includes('calendar')) throw new Problem(403, 'Der Kalender ist nicht für das iPhone freigegeben.')
          const query = ((await readBody(req)) as { query?: unknown }).query
          if (typeof query !== 'string' || !query.trim() || query.length > 500 || !this.hooks.places) throw new Problem(400, 'Gib einen Ort, eine Adresse oder einen Google-Maps-Link ein.')
          return send(200, 'application/json', JSON.stringify({ hits: (await this.hooks.places(query)).slice(0, 6) }))
        }
        if (req.method === 'POST' && path === '/push') return send(200, 'application/json', JSON.stringify(await this.subscribe(req, config)))
        if (req.method === 'POST' && path === '/dictation') return send(200, 'application/json', JSON.stringify(await this.dictation(req, config)))
        if (req.method === 'POST' && path === '/attachment') return send(200, 'application/json', JSON.stringify(await this.attachment(req, config)))
        if (req.method === 'POST' && path === '/receipt') return send(200, 'application/json', JSON.stringify(await this.receipt(req, config)))
        if (req.method === 'POST' && path === '/garment') return send(200, 'application/json', JSON.stringify(await this.garment(req, config)))
        if (req.method === 'POST' && path === '/pieces') return send(200, 'application/json', JSON.stringify(await this.pieces(req, config)))
        if (req.method === 'POST' && path === '/outfit') return send(200, 'application/json', JSON.stringify(await this.outfit(req, config)))
        if (req.method !== 'GET') return send(405, 'text/plain', 'Nicht erlaubt.')
        if (path === '/data.bin' || path === '/pictures.bin') {
          const file = join(this.folder, path.slice(1))
          if (!existsSync(file)) return send(404, 'text/plain', 'Noch kein Stand.')
          // Unveränderter Stand: das iPhone behält seine Kopie, statt alles erneut zu laden.
          const bytes = readFileSync(file), etag = tag(bytes)
          if (req.headers['if-none-match'] === etag) { res.writeHead(304, { etag, 'cache-control': 'no-cache' }); return res.end() }
          res.writeHead(200, { 'content-type': 'application/octet-stream', etag, 'cache-control': 'no-cache', 'content-security-policy': policy, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' })
          return res.end(bytes)
        }
        if (path === '/widget') {
          // Nur wenn am Mac eingeschaltet und mit dem eigenen Widget-Schlüssel; liefert nur Titel, Zeiten und Fristen von heute, nie Orte.
          const given = Buffer.from(new URL(req.url ?? '/', 'http://x').searchParams.get('t') ?? ''), expected = Buffer.from(widgetToken(config.key))
          if (!config.widget || !this.hooks.widget || given.length !== expected.length || !timingSafeEqual(given, expected)) return send(403, 'text/plain; charset=utf-8', 'Nicht erlaubt.')
          return send(200, 'application/json; charset=utf-8', JSON.stringify(await this.hooks.widget()))
        }
        if (path === '/siri') {
          // Nur wenn am Mac eingeschaltet und mit dem eigenen Kurzbefehl-Schlüssel; Antwort ist ein kurzer Satz ohne Orte.
          const given = Buffer.from(new URL(req.url ?? '/', 'http://x').searchParams.get('t') ?? ''), expected = Buffer.from(shortcutToken(config.key))
          if (!config.shortcut || !this.hooks.speak || given.length !== expected.length || !timingSafeEqual(given, expected)) return send(403, 'text/plain; charset=utf-8', 'Nicht erlaubt.')
          return send(200, 'text/plain; charset=utf-8', (await this.hooks.speak()).slice(0, 500))
        }
        const entry = Object.hasOwn(files, path) ? files[path] : undefined
        if (!entry) return send(404, 'text/plain', 'Nicht gefunden.')
        // App-Dateien: unverändert nur bestätigen, sonst gepackt senden. Das spart über das VPN rund zwei Drittel.
        const raw = path === '/app.js' ? phoneScript(this.app) : readFileSync(join(this.app, entry[0])), etag = tag(raw), zip = /\bgzip\b/u.test(String(req.headers['accept-encoding'] ?? '')) && !entry[1].startsWith('image/png')
        const head = { etag, vary: 'accept-encoding', 'cache-control': 'no-cache', 'content-security-policy': policy, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end() }
        res.writeHead(200, { ...head, 'content-type': entry[1], ...(zip && { 'content-encoding': 'gzip' }) }); res.end(zip ? gzipSync(raw) : raw)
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
