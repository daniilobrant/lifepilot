import './live.ts'
import { extendReminders } from './calendar-series.ts'
import { completeTripMedia } from './trip-media.ts'
import { dailyBackup } from './backups.ts'
import { createServer as createSocketServer } from 'node:net'
import { adapterToken,prepareAdapterSocket } from './local-adapter.ts'
import { createServer,type IncomingMessage,type ServerResponse } from 'node:http'
import { chmodSync,readFileSync,mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { acceptance,audit,cloudModel,data,host,nightbot,origin,port,Problem,root,secretPath,probeSecretPath,version } from './settings.ts'
import { Store } from './store.ts'
import { dateInBerlin } from './values.ts'
import { runStructuredCodex } from '../adapters/codex.ts'
import { mailSyncTimer,refreshAttentionFeed } from './service-mail.ts'
import { active,google,mobile,scanningInbox,setBackupFailed,setStopping,setStore,stopping,store, service } from './live.ts'
import { body,identity,next,prune,reply,sessionCookie,sessions,setProbeSecret,setSecret,tickets,token } from './http-input.ts'
import { homeRoutes } from './routes-home.ts'
import { planRoutes } from './routes-plan.ts'
import { travelRoutes } from './routes-travel.ts'
import { outfitRoutes } from './routes-outfits.ts'
import { careerRoutes } from './routes-career.ts'
import { mailRoutes } from './routes-mail.ts'
import { chatRoutes } from './routes-chat.ts'
import { work } from './service-chat.ts'
import { retryTripBlocks,runCalendarImport,sendBriefings } from './service-calendar.ts'
import { phoneExtras,sendNotifications } from './service-phone.ts'

const assets = new Map([
  ['/', { file: 'hub/ui/index.html', type: 'text/html; charset=utf-8' }],
  ['/app.css', { file: 'hub/ui/app.css', type: 'text/css; charset=utf-8' }],
  ['/app.js', { file: 'dist/app.js', type: 'text/javascript; charset=utf-8' }],
])
mailSyncTimer.unref()
async function route(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  if (req.headers.host !== host) throw new Problem(403, 'Host nicht erlaubt.')
  if (req.headers.origin && req.headers.origin !== origin) throw new Problem(403, 'Herkunft nicht erlaubt.')
  if (!req.url?.startsWith('/') || req.url.startsWith('//')) throw new Problem(400, 'Ungültiger Pfad.')
  const url = new URL(req.url, origin)
  const path = url.pathname
  const method = req.method
  if (method === 'GET' && path === '/oauth/google/callback') {
    if (acceptance) throw new Problem(403, 'Google ist nur im Hauptprofil verfügbar.')
    const linked = await google.complete(url.searchParams)
    res.writeHead(303, { Location: linked ? '/?view=google&google=linked' : '/?view=google&google=cancelled' })
    return res.end()
  }
  const asset = method === 'GET' ? assets.get(path) : undefined
  if (asset) {
    res.writeHead(200, { 'Content-Type': asset.type })
    res.end(readFileSync(join(root, asset.file)))
    return
  }
  if (method === 'POST' && path === '/api/session') {
    if (req.headers.origin !== origin) throw new Problem(403, 'Herkunft erforderlich.')
    const { ticket } = await body(req, ['ticket'])
    prune(tickets)
    prune(sessions)
    const claim = typeof ticket === 'string' ? tickets.get(ticket) : undefined
    if (!claim || typeof ticket !== 'string') throw new Problem(401, 'Anmeldelink abgelaufen.')
    tickets.delete(ticket)
    const session = token()
    sessions.set(session, { expires: Date.now() + 12 * 3600_000, principal: claim.principal })
    res.setHeader('Set-Cookie', `${sessionCookie}=${session}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=43200`)
    return reply(res, 200, { ok: true })
  }
  if (method === 'GET' && path === '/favicon.ico') { res.writeHead(204); res.end(); return }
  if (!path.startsWith('/api/')) throw new Problem(404, 'Seite nicht gefunden.')
  const { channel: client, principal } = identity(req)
  if (principal === 'trinity-probe' && !(method === 'GET' && path === '/api/memory') &&
      !(method === 'POST' && path === '/api/ticket' && client === 'cli')) {
    throw new Problem(403, 'Der Prüfhelfer hat nur Lesezugriff auf seinen Memory-Bereich.')
  }
  if (method !== 'GET' && (method !== 'POST' || (client === 'ui' && req.headers.origin !== origin))) {
    throw new Problem(403, 'Aktion nicht erlaubt.')
  }
  const call = { req, res, path, method, url, client, principal }
  if (await homeRoutes(call) !== next) return
  if (await planRoutes(call) !== next) return
  if (await travelRoutes(call) !== next) return
  if (await outfitRoutes(call) !== next) return
  if (await careerRoutes(call) !== next) return
  if (await mailRoutes(call) !== next) return
  if (await chatRoutes(call) !== next) return
  throw new Problem(404, 'Aktion nicht gefunden.')
}
const server = createServer({ requestTimeout: 10_000, headersTimeout: 5000, keepAliveTimeout: 1500 }, (req, res) => {
  void route(req, res).catch((error: unknown) => {
    if (res.headersSent) return res.destroy()
    const where=(req.method ?? '')+' '+(req.url ?? '').split('?')[0].replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/giu,':id').slice(0,80)
    // Fehlerprotokoll für die Fehlersuche: nur Zeit, Aktion, Status und die feste Hub-Meldung, keine Inhalte oder Kennungen.
    if (error instanceof Problem) {
      if (error.status>=500) console.warn(new Date().toISOString(),'Fehler',where,error.status,error.message.replace(/[\u0000-\u001f]/gu,' ').slice(0,160))
      return reply(res, error.status, { error: error.message })
    }
    console.error(new Date().toISOString(),'Interner Dienstfehler.', where, error instanceof Error ? error.name : '')
    reply(res, 500, { error: 'Der Hub konnte diese Aktion nicht abschließen.' })
  })
})
const adapter = createSocketServer(socket => { server.emit('connection', socket) })
adapter.once('error', () => { console.error('Lokaler Adapter nicht erreichbar.'); stop(); process.exitCode = 1 })
let interval: NodeJS.Timeout | undefined
/** Einmal am Tag sichern; nicht, während Pilot gerade arbeitet. */
function saveDay() {
  if (stopping || active) return
  try { dailyBackup(store.db, join(data, 'backups'), dateInBerlin()); setBackupFailed(false) }
  catch { setBackupFailed(true); console.error(new Date().toISOString(), 'Die tägliche Sicherung ist fehlgeschlagen.') }
}
function stop() {
  if (stopping) return
  setStopping(true)
  clearInterval(interval)
  mobile.stop()
  active?.controller.abort()
  if (adapter.listening) adapter.close()
  server.close(() => {
    store?.recover()
    store?.db.close()
  })
  server.closeIdleConnections()
}
server.once('error', () => {
  console.error('Der lokale Port ist belegt oder nicht erreichbar.')
  process.exitCode = 1
})
if (nightbot && !acceptance) {
  setInterval(()=>{
    if (!stopping && !scanningInbox && !store.db.prepare('SELECT 1 FROM gmail_categorization WHERE singleton=1').get() &&
      google.status().some(service=>service.service==='gmail-content' && service.connected)) {
      void refreshAttentionFeed().catch(()=>{})
    }
  },120_000).unref()
}
server.listen(port, '127.0.0.1', () => {
  try {
    mkdirSync(data, { recursive: true, mode: 0o700 })
    chmodSync(data, 0o700)
    setSecret(Buffer.from(adapterToken(secretPath, true)))
    if (audit) setProbeSecret(Buffer.from(adapterToken(probeSecretPath, true)))
    adapter.listen(prepareAdapterSocket())
    setStore(new Store())
    store.recover()
    let seriesDay=''
    let nextReminderCheck = 0
    interval = setInterval(() => {
      if (Date.now() >= nextReminderCheck) {
        nextReminderCheck = Date.now() + 5000
        try {
          const day=dateInBerlin()
          if(day!==seriesDay){extendReminders(store);seriesDay=day}
          store.workspace.tick()
        } catch { console.error('Erinnerungsprüfung unterbrochen.') }
      }
      void work().catch(() => console.error('Auftragsverarbeitung unterbrochen.'))
    }, 350)
    if (!acceptance && !audit) {
      setTimeout(saveDay, 45_000).unref()
      setInterval(saveDay, 10 * 60_000).unref()
    }
    try { mobile.start() } catch { console.error('Der iPhone-Zugriff konnte nicht starten.') }
    setInterval(() => void sendBriefings(), 30_000).unref()
    setInterval(() => void sendNotifications(), 60_000).unref()
    setInterval(() => void runCalendarImport(), 10 * 60_000).unref()
    if (!acceptance && !audit && !nightbot) {
      setTimeout(() => void retryTripBlocks(), 20_000).unref()
      setInterval(() => void retryTripBlocks(), 10 * 60_000).unref()
    }
    if (!acceptance && !audit) {
      // Bilder und Sehenswürdigkeiten für alle vorhandenen und neuen Reisen, ohne dass man sie öffnen muss.
      const pictures = (first = false) => { if (!stopping) void completeTripMedia(store, dateInBerlin(), cloudModel ? runStructuredCodex : undefined, { first }).catch(() => console.warn('Reisebilder konnten nicht vollständig geladen werden.')) }
      setTimeout(() => pictures(true), 15_000).unref()
      setInterval(() => pictures(), 10 * 60_000).unref()
    }
    // iPhone-Kopie automatisch aktuell halten (nicht im Test- oder Prüfprofil).
    if (!acceptance && !audit && !nightbot) setInterval(() => void mobile.auto(phoneExtras).catch(() => undefined), 30_000).unref()
    console.log(`LifePilot ${version} wartet lokal auf ${origin}`)
  } catch {
    console.error('LifePilot konnte seinen lokalen Datenspeicher nicht öffnen.')
    stop()
    process.exitCode = 1
  }
})
service.stop = stop
process.once('SIGTERM', stop)
process.once('SIGINT', stop)
