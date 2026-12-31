import { type IncomingMessage,type ServerResponse } from 'node:http'
import { randomBytes,timingSafeEqual } from 'node:crypto'
import { acceptance,audit,cloudModel,nightbot,Problem } from './settings.ts'
import { type Channel } from './store.ts'
import { berlinInstant } from '../../agents/lifepilot/tools/validate.ts'
import type { TaskPatch,Step } from './workspace.ts'
import { bounded,isDate } from './values.ts'
import { isCategory } from './categories.ts'

export const sessionCookie = audit ? 'lifepilot_audit_session' : acceptance ? 'lifepilot_test_session' : nightbot ? 'lifepilot_nightbot_session' : 'lifepilot_session'
export type Session = { expires: number, principal: 'owner' | 'trinity-probe' }
export const tickets = new Map<string, Session>()
export const sessions = new Map<string, Session>()
export const token = () => randomBytes(32).toString('base64url')
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export let secret: Buffer
export let probeSecret: Buffer | undefined
export function reply(res: ServerResponse, status: number, payload: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}
export function prune(entries: Map<string, Session>) {
  for (const [key, entry] of entries) if (entry.expires <= Date.now()) entries.delete(key)
}
export function identity(req: IncomingMessage): { channel: Channel, principal: Session['principal'] } {
  const auth = req.headers.authorization
  if (auth?.startsWith('Bearer ')) {
    const provided = Buffer.from(auth.slice(7))
    if (!req.headers.origin) {
      if (provided.length === secret.length && timingSafeEqual(provided, secret)) return { channel: 'cli', principal: 'owner' }
      if (probeSecret && provided.length === probeSecret.length && timingSafeEqual(provided, probeSecret)) return { channel: 'cli', principal: 'trinity-probe' }
    }
    throw new Problem(401, 'CLI-Zugriff verweigert.')
  }
  const cookie = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(`${sessionCookie}=`))
  const id = cookie?.slice(sessionCookie.length + 1)
  const session = id ? sessions.get(id) : undefined
  if (session && session.expires > Date.now()) return { channel: 'ui', principal: session.principal }
  throw new Problem(401, 'Öffne LifePilot mit dem lokalen Adapter, um dich anzumelden.')
}
export async function body(req: IncomingMessage, expected: string[], maxBytes = 32_768): Promise<Record<string, unknown>> {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw new Problem(415, 'JSON erforderlich.')
  const chunks: Buffer[] = []
  let received = 0
  if (Number(req.headers['content-length'] ?? 0) > maxBytes) throw new Problem(413, 'Eingabe zu groß.')
  for await (const chunk of req) {
    received += chunk.length
    if (received > maxBytes) throw new Problem(413, 'Eingabe zu groß.')
    chunks.push(chunk)
  }
  let value: unknown
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new Problem(400, 'Ungültiges JSON.') }
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !expected.includes(key))) {
    throw new Problem(400, 'Ungültige Felder für diese Aktion.')
  }
  return value as Record<string, unknown>
}
export function field(value: unknown, limit: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || /[\u0000\u007f]/u.test(value)) {
    throw new Problem(400, `Text erforderlich, maximal ${limit} Zeichen.`)
  }
  return value.trim()
}
export function id(value: unknown) {
  if (typeof value !== 'string' || !uuidPattern.test(value)) throw new Problem(400, 'Ungültige ID.')
  return value
}
export function scope(value: unknown) {
  if (value === 'lifepilot' || value === 'owner' || (audit && value === 'trinity-probe')) return value
  throw new Problem(403, 'Dieser Memory-Bereich ist nicht freigegeben.')
}
export function expiration(value: unknown) {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) ||
    !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value || Date.parse(value) <= Date.now()) {
    throw new Problem(400, 'Ungültiges Ablaufdatum.')
  }
  return value
}
export function taskPatch(value: unknown): TaskPatch {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Problem(400, 'Ungültige Änderungen.')
  const allowed = ['title', 'detail', 'due_date', 'priority', 'status', 'related_id', 'steps', 'category', 'project_id']
  const fields = value as Record<string, unknown>
  if (Object.keys(fields).some(key => !allowed.includes(key))) throw new Problem(400, 'Unbekannte Änderung.')
  if ('title' in fields && !bounded(fields.title, 120)) throw new Problem(400, 'Gültiger Titel erforderlich.')
  if ('detail' in fields) fields.detail = taskDetail(fields.detail)
  if ('due_date' in fields && fields.due_date !== null && !isDate(fields.due_date)) throw new Problem(400, 'Ungültiges Datum.')
  if ('priority' in fields && (typeof fields.priority !== 'string' || !['low', 'normal', 'high'].includes(fields.priority))) throw new Problem(400, 'Ungültige Priorität.')
  if ('status' in fields && (typeof fields.status !== 'string' || !['open', 'done', 'archived'].includes(fields.status))) throw new Problem(400, 'Ungültiger Status.')
  if ('category' in fields && fields.category !== null && !isCategory(fields.category)) throw new Problem(400, 'Ungültige Kategorie.')
  if ('project_id' in fields && fields.project_id !== null) id(fields.project_id)
  if ('related_id' in fields && fields.related_id !== null) id(fields.related_id)
  if ('steps' in fields && (!Array.isArray(fields.steps) || fields.steps.length > 12 ||
    fields.steps.some((step: Step) => !step || Object.keys(step).length !== 2 || !bounded(step.title, 120) || typeof step.done !== 'boolean'))) {
    throw new Problem(400, 'Ungültige Teilaufgaben.')
  }
  return fields as TaskPatch
}
export function taskDetail(value: unknown) {
  return value === '' || value === undefined ? '' : field(value, 360)
}
export function confirmCodexImage(requested: boolean) {
  if (requested && !cloudModel) throw new Problem(423, 'Die Bildanalyse über Codex ist in diesem Profil gesperrt.')
  return requested
}
export function imageApproval(req: IncomingMessage) {
  const confirm = req.headers['x-lifepilot-confirm']
  confirmLocalChange(confirm === 'image' || confirm === 'codex-image')
  return confirmCodexImage(confirm === 'codex-image')
}
export function confirmLocalChange(confirm: unknown) {
  if (confirm !== true) throw new Problem(403, 'Bestätige genau diese lokale Änderung.')
}
export function localInstant(value: unknown) {
  try { return berlinInstant(field(value, 16)) }
  catch { throw new Problem(400, 'Ungültige oder mehrdeutige Ortszeit in Europe/Berlin.') }
}
export const setSecret = (value: typeof secret) => secret = value
export const setProbeSecret = (value: typeof probeSecret) => probeSecret = value

/** Eine Anfrage nach Anmeldung und Herkunftsprüfung in server.ts. */
export type Call = { req: IncomingMessage, res: ServerResponse, path: string, method: string | undefined, url: URL, client: Channel, principal: Session['principal'] }
/** Dieser Bereich ist nicht zuständig, der nächste ist dran. */
export const next = Symbol('next')
