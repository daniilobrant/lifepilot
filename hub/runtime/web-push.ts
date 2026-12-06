// Mitteilungen ans iPhone über Web Push (RFC 8030/8291/8292), ohne fremde Bibliothek.
// Der Inhalt wird Ende-zu-Ende verschlüsselt: Apples Push-Dienst sieht nur Zeitpunkt und Größe, nie den Text.
import { createECDH, createHmac, createCipheriv, createPrivateKey, randomBytes, sign } from 'node:crypto'
import { Problem } from './settings.ts'

export type PushKeys = { publicKey: string, privateKey: string }
export type PushSubscription = { endpoint: string, p256dh: string, auth: string }

const b64 = (value: Buffer | Uint8Array) => Buffer.from(value).toString('base64url')
const raw = (value: string) => Buffer.from(value, 'base64url')
const hmac = (key: Buffer, data: Buffer) => createHmac('sha256', key).update(data).digest()

/** Neues VAPID-Schlüsselpaar (P-256). Der private Schlüssel bleibt auf dem Mac. */
export function pushKeys(): PushKeys {
  const ecdh = createECDH('prime256v1')
  ecdh.generateKeys()
  return { publicKey: b64(ecdh.getPublicKey()), privateKey: b64(ecdh.getPrivateKey()) }
}

/** Nur Apples Push-Dienst ist erlaubt; sonst könnte ein manipuliertes Abo den Mac beliebige Adressen ansprechen lassen. */
export function pushSubscription(value: unknown): PushSubscription {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const endpoint = typeof input.endpoint === 'string' ? input.endpoint : ''
  let host = ''
  try { const url = new URL(endpoint); host = url.protocol === 'https:' && !url.username && !url.password && !url.port ? url.hostname : '' } catch { host = '' }
  const p256dh = typeof input.p256dh === 'string' ? input.p256dh : '', auth = typeof input.auth === 'string' ? input.auth : ''
  if (endpoint.length > 600 || !/^(?:[a-z0-9-]+\.)*push\.apple\.com$/u.test(host)) throw new Problem(400, 'Mitteilungen sind nur über Apples Push-Dienst möglich.')
  if (raw(p256dh).length !== 65 || raw(p256dh)[0] !== 4 || raw(auth).length !== 16) throw new Problem(400, 'Ungültiges Mitteilungs-Abo.')
  // Der Schlüssel muss ein Punkt auf der Kurve P-256 sein, sonst scheitert später jede Mitteilung.
  try { const check = createECDH('prime256v1'); check.generateKeys(); check.computeSecret(raw(p256dh)) } catch { throw new Problem(400, 'Ungültiges Mitteilungs-Abo.') }
  return { endpoint, p256dh, auth }
}

/** Inhaltsverschlüsselung aes128gcm nach RFC 8291. `salt` und `serverKey` nur für Tests vorgeben. */
export function encryptPush(payload: Buffer, subscription: { p256dh: string, auth: string }, salt = randomBytes(16), serverKey?: Buffer) {
  const ecdh = createECDH('prime256v1')
  if (serverKey) ecdh.setPrivateKey(serverKey); else ecdh.generateKeys()
  const uaPublic = raw(subscription.p256dh), asPublic = ecdh.getPublicKey()
  const secret = ecdh.computeSecret(uaPublic)
  const prkKey = hmac(raw(subscription.auth), secret)
  const ikm = hmac(prkKey, Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic, Buffer.from([1])]))
  const prk = hmac(salt, ikm)
  const cek = hmac(prk, Buffer.concat([Buffer.from('Content-Encoding: aes128gcm\0'), Buffer.from([1])])).subarray(0, 16)
  const nonce = hmac(prk, Buffer.concat([Buffer.from('Content-Encoding: nonce\0'), Buffer.from([1])])).subarray(0, 12)
  const cipher = createCipheriv('aes-128-gcm', cek, nonce)
  const body = Buffer.concat([cipher.update(Buffer.concat([payload, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()])
  const size = Buffer.alloc(4); size.writeUInt32BE(4096)
  return { body: Buffer.concat([salt, size, Buffer.from([asPublic.length]), asPublic, body]), cek, nonce }
}

/** VAPID-Anmeldung (RFC 8292): kurzlebiges, mit dem eigenen Schlüssel signiertes Token für genau diesen Push-Dienst. */
export function vapidHeader(endpoint: string, keys: PushKeys, now = Date.now()) {
  const publicKey = raw(keys.publicKey)
  const key = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: keys.privateKey, x: b64(publicKey.subarray(1, 33)), y: b64(publicKey.subarray(33, 65)) }, format: 'jwk' })
  const header = b64(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = b64(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: 'mailto:lifepilot@example.com' })))
  const signature = sign('sha256', Buffer.from(header + '.' + claims), { key, dsaEncoding: 'ieee-p1363' })
  return `vapid t=${header}.${claims}.${b64(signature)}, k=${keys.publicKey}`
}

/** Sendet eine Mitteilung. Gibt `gone` zurück, wenn das Abo nicht mehr gilt (etwa App gelöscht). */
/** Welche Seite der iPhone-App eine Mitteilung beim Antippen öffnet. */
export type PushOpen = 'chat' | 'reminders' | 'tasks' | 'orders' | 'inbox' | 'calendar'
export async function sendPush(subscription: PushSubscription, keys: PushKeys, message: { title: string, body: string, open?: PushOpen }, send: typeof fetch = fetch) {
  const payload = Buffer.from(JSON.stringify({ title: message.title.slice(0, 80), body: message.body.slice(0, 300), ...(message.open && { open: message.open }) }))
  const { body } = encryptPush(payload, subscription)
  const response = await send(subscription.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000), body,
    headers: { authorization: vapidHeader(subscription.endpoint, keys), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '43200', urgency: 'normal' } })
  if (response.status === 404 || response.status === 410) return 'gone' as const
  if (!response.ok) throw new Problem(502, 'Apples Push-Dienst hat die Mitteilung nicht angenommen (' + response.status + ').')
  return 'sent' as const
}
