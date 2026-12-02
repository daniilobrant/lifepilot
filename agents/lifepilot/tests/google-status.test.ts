import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { GoogleConnector, googleScopes } from '../../../hub/connectors/google.ts'

const origin = 'http://127.0.0.1:45137'
const credentials = { installed: { client_id: 'fixture.apps.googleusercontent.com', client_secret: 'fixture-client-secret' } }

test('Google-Status zeigt Anmeldedatum und markiert nur eine abgelehnte Anmeldung als abgelaufen', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'lifepilot-google-status-'))
  let answer: 'ok' | 'offline' | 'rejected' = 'ok'
  let calls = 0
  const mock: typeof fetch = async () => {
    calls++
    if (answer === 'offline') throw new Error('kein Netz')
    if (answer === 'rejected') return Response.json({ error: 'invalid_grant' }, { status: 400 })
    return Response.json({ token_type: 'Bearer', expires_in: 3600, access_token: 'access', refresh_token: 'refresh', scope: googleScopes.calendar })
  }
  const grantFile = join(temp, 'google', 'calendar-grant.json')
  const calendar = () => connector.status().find(entry => entry.service === 'calendar')!
  const outdate = () => writeFileSync(grantFile, JSON.stringify({ ...JSON.parse(readFileSync(grantFile, 'utf8')), expiresAt: 0 }))
  const connector = new GoogleConnector(temp, origin, mock)
  const signIn = async () => {
    const state = new URL(connector.begin('calendar').url).searchParams.get('state')!
    await connector.complete(new URLSearchParams({ state, code: 'code' }))
  }
  try {
    connector.configure('calendar', credentials)
    await signIn()
    const since = calendar().since
    assert.ok(since && !calendar().expired)

    await connector.check()
    assert.equal(calls, 1, 'gültiges Kurzzeit-Token braucht keinen Abruf')

    outdate()
    await connector.check()
    assert.equal(calendar().since, since, 'Erneuern ändert das Anmeldedatum nicht')

    outdate(); answer = 'offline'
    await connector.check()
    assert.ok(!calendar().expired, 'Netzfehler gelten nicht als abgelaufen')

    answer = 'rejected'
    await connector.check()
    assert.equal(calendar().expired, true)
    assert.equal(calendar().connected, true)
    const before = calls
    await connector.check()
    assert.equal(calls, before, 'abgelaufene Anmeldung wird nicht erneut abgefragt')
    assert.doesNotMatch(JSON.stringify(connector.status()), /refresh|access|secret/u)

    answer = 'ok'
    await signIn()
    assert.ok(!calendar().expired)
  } finally { rmSync(temp, { recursive: true, force: true }) }
})
