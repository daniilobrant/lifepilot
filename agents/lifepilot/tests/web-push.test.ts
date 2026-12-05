import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDecipheriv, createECDH, createHmac, createPublicKey, verify } from 'node:crypto'
import { encryptPush, pushKeys, pushSubscription, sendPush, vapidHeader } from '../../../hub/runtime/web-push.ts'

const raw = (value: string) => Buffer.from(value, 'base64url')
// Testwerte aus RFC 8291, Anhang A.
const rfc = { asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', uaPrivate: 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94',
  // Öffentliche Beispielwerte aus dem Standard, keine echten Schlüssel.
  uaPublic: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg', salt: 'DGv6ra1nlYgDCS1FRnbzlw', // gitleaks:allow
  plaintext: 'V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24', cek: 'oIhVW04MRdy2XN9CiKLxTg', nonce: '4h_95klXJ5E_qnoN' }

test('Web-Push-Verschlüsselung entspricht den Testwerten aus RFC 8291', () => {
  const result = encryptPush(raw(rfc.plaintext), { p256dh: rfc.uaPublic, auth: rfc.auth }, raw(rfc.salt), raw(rfc.asPrivate))
  assert.equal(result.cek.toString('base64url'), rfc.cek)
  assert.equal(result.nonce.toString('base64url'), rfc.nonce)
  assert.ok(result.body.toString('base64url').startsWith('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml'))
  assert.equal(result.body.length, 86 + raw(rfc.plaintext).length + 1 + 16)
})

test('Das iPhone kann die Mitteilung entschlüsseln (Gegenrichtung wie im Browser)', () => {
  const ua = createECDH('prime256v1'); ua.generateKeys()
  const auth = Buffer.alloc(16, 7)
  const { body } = encryptPush(Buffer.from('{"title":"Morgen fällig","body":"Hausarbeit"}'), { p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') })
  const salt = body.subarray(0, 16), asPublic = body.subarray(21, 86), data = body.subarray(86)
  const hmac = (key: Buffer, value: Buffer) => createHmac('sha256', key).update(value).digest()
  const ikm = hmac(hmac(auth, ua.computeSecret(asPublic)), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic, Buffer.from([1])]))
  const prk = hmac(salt, ikm)
  const decipher = createDecipheriv('aes-128-gcm', hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12))
  decipher.setAuthTag(data.subarray(-16))
  const plain = Buffer.concat([decipher.update(data.subarray(0, -16)), decipher.final()])
  assert.equal(plain.at(-1), 2)
  assert.deepEqual(JSON.parse(plain.subarray(0, -1).toString()), { title: 'Morgen fällig', body: 'Hausarbeit' })
})

test('VAPID-Token ist gültig signiert, Abos nur für Apples Push-Dienst', async () => {
  const keys = pushKeys(), endpoint = 'https://web.push.apple.com/QGuQyavXutnMH'
  const header = vapidHeader(endpoint, keys, Date.UTC(2026, 11, 5))
  const [, token, key] = /^vapid t=([^,]+), k=(.+)$/u.exec(header)!
  assert.equal(key, keys.publicKey)
  const [h, c, s] = token.split('.'), claims = JSON.parse(raw(c).toString())
  assert.equal(claims.aud, 'https://web.push.apple.com')
  const publicKey = raw(keys.publicKey)
  const pub = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: publicKey.subarray(1, 33).toString('base64url'), y: publicKey.subarray(33).toString('base64url') }, format: 'jwk' })
  assert.equal(verify('sha256', Buffer.from(h + '.' + c), { key: pub, dsaEncoding: 'ieee-p1363' }, raw(s)), true)
  const ua = createECDH('prime256v1'); ua.generateKeys()
  const valid = { endpoint, p256dh: ua.getPublicKey().toString('base64url'), auth: Buffer.alloc(16, 1).toString('base64url') }
  assert.deepEqual(pushSubscription(valid), valid)
  for (const bad of ['https://evil.example.com/push', 'http://web.push.apple.com/x', 'https://web.push.apple.com.evil.com/x', 'https://user@web.push.apple.com/x', 'https://web.push.apple.com:8443/x'])
    assert.throws(() => pushSubscription({ ...valid, endpoint: bad }), { status: 400 }, bad)
  assert.throws(() => pushSubscription({ ...valid, auth: 'kurz' }), { status: 400 })
  // Senden: richtige Kopfzeilen, abgelaufenes Abo wird erkannt.
  const seen: { url: string, headers: Record<string, string> }[] = []
  const fake = (async (url: string, init: RequestInit) => { seen.push({ url, headers: init.headers as Record<string, string> }); return new Response(null, { status: seen.length === 1 ? 201 : 410 }) }) as unknown as typeof fetch
  assert.equal(await sendPush(valid, keys, { title: 'Test', body: 'Hallo' }, fake), 'sent')
  assert.equal(await sendPush(valid, keys, { title: 'Test', body: 'Hallo' }, fake), 'gone')
  assert.equal(seen[0].headers['content-encoding'], 'aes128gcm')
  assert.match(seen[0].headers.authorization, /^vapid t=/u)
})
