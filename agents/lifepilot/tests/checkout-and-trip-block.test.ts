import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { GoogleConnector, googleScopes } from '../../../hub/connectors/google.ts'
import { googleLifePilotCalendar, pendingTripBlocks, syncTripBlock } from '../../../hub/runtime/google-appointment.ts'
import { checkGrocery, checkout, groceryOverview, putGrocery, refreshLegacyGroceryCatalog } from '../../../hub/runtime/grocery.ts'
import { applyPhoneOps, type SyncMemory } from '../../../hub/runtime/mobile-sync.ts'
import { Problem } from '../../../hub/runtime/settings.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { previewTrip, saveTrip, trip } from '../../../hub/runtime/trips.ts'

/** Artikel mit einem Namensschlüssel aus einer älteren Version, wie er nach Änderungen am Katalog übrig bleibt. */
function oldItem(store: Store, name: string, key: string, quantity = '') {
  const { id } = putGrocery(store, 'shopping', { name: 'Platzhalter ' + key, quantity })
  store.db.prepare('UPDATE grocery_shopping SET key=?, data=json_set(data,\'$.name\',?) WHERE id=?').run(key, name, id)
  return id
}

test('Einkauf beenden leert den Wagen auch bei veralteten Namensschlüsseln, am Mac und vom iPhone', () => {
  for (const phone of [false, true]) {
    const store = new Store(':memory:', 'private'), memory: SyncMemory = { done: [], ids: {} }
    const ids = [oldItem(store, 'Jasminreis', 'jasminreis', '150 g'), oldItem(store, 'Basmatireis', 'basmatireis'), oldItem(store, 'Rote Paprika', 'rote paprika', '1 Stück')]
    const stays = putGrocery(store, 'shopping', { name: 'Kaffee' }).id
    if (phone) {
      const op = { op: 'aaaaaaa1', type: 'shop.checkout', ids }
      assert.deepEqual(applyPhoneOps(store, [op], memory).skipped, [])
      applyPhoneOps(store, [op], memory)
    } else { for (const id of ids) checkGrocery(store, id, true); store.transaction(() => checkout(store, ids)) }
    const left = groceryOverview(store)
    assert.deepEqual(left.shopping.map(item => item.id), [stays])
    assert.equal(left.stock.length, 2)
    assert.equal(left.stock.find(item => /reis/iu.test(item.name))?.quantity, '150 g')
  }
})

test('Veraltete Schlüssel werden beim Start angeglichen, Doppelte bleiben unverändert', () => {
  const store = new Store(':memory:', 'private')
  oldItem(store, 'Jasminreis', 'jasminreis'); oldItem(store, 'Basmatireis', 'basmatireis')
  refreshLegacyGroceryCatalog(store)
  assert.deepEqual(store.db.prepare('SELECT key FROM grocery_shopping ORDER BY rowid').all().map(row => row.key), ['reis', 'basmatireis'])
})

const savedTrip = (store: Store) => saveTrip(store, previewTrip({ departure: 'Freiburg', destination: 'Lissabon', start: '2027-02-10', end: '2027-02-13', people: 2, transport: 'open', luggage: 'open', brief: '' }).id).id

test('Reiseblock: ein Fehlschlag bleibt gemerkt, der nächste Versuch trägt genau einmal ein', async () => {
  const store = new Store(':memory:', 'private'), key = savedTrip(store)
  let calls = 0, fail = true
  const google = { syncTrip: async (id: string, title: string, start: string, end: string) => {
    calls++; if (fail) throw new Problem(502, 'aus'); return { calendar: 'c@x', event: 'e-' + id, title, start, end } } }
  assert.deepEqual(pendingTripBlocks(store, '2027-01-01'), [])
  await assert.rejects(syncTripBlock(store, google, key))
  assert.equal(trip(store, key).googleCalendar, 'pending')
  assert.deepEqual(pendingTripBlocks(store, '2027-01-01').map(item => item.destination), ['Lissabon'])
  assert.deepEqual(pendingTripBlocks(store, '2027-03-01'), [])
  fail = false
  await syncTripBlock(store, google, key); await syncTripBlock(store, google, key)
  assert.equal(calls, 2)
  assert.equal(trip(store, key).googleCalendar, 'saved')
  assert.deepEqual(pendingTripBlocks(store, '2027-01-01'), [])
})

test('Verlorene Kalender-Kennung: LifePilot findet den eigenen Kalender wieder und legt keinen zweiten an', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'lifepilot-block-')), store = new Store(':memory:', 'private'), key = savedTrip(store)
  let scope = '', creations = 0, inserts = 0, refuse = false, list: object[] = []
  const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })
  const connector = new GoogleConnector(temp, 'http://127.0.0.1:45137', (async (input: string | URL | Request, options?: RequestInit) => {
    const url = new URL(String(input)), post = options?.method === 'POST'
    if (url.hostname === 'oauth2.googleapis.com') return json({ scope, token_type: 'Bearer', expires_in: 3600, access_token: 'a', refresh_token: 'r' })
    if (url.pathname.endsWith('/calendarList')) return json({ items: list })
    if (url.pathname.endsWith('/calendars') && post) { creations++; return refuse ? json({}, 403) : json({}, 500) }
    if (url.pathname.endsWith('/calendars/fremd%40x')) return json({}, 404)
    if (url.pathname.endsWith('/calendars/eigen%40x')) return json({ id: 'eigen@x', summary: 'LifePilot' })
    assert.ok(url.pathname.endsWith('/calendars/eigen%40x/events')); inserts++
    return json(JSON.parse(String(options?.body)))
  }) as typeof fetch)
  try {
    for (const service of ['calendar', 'calendar-test'] as const) {
      scope = googleScopes[service]
      connector.configure(service, { installed: { client_id: 'fixture.apps.googleusercontent.com', client_secret: 'fixture-secret' } })
      await connector.complete(new URLSearchParams({ state: new URL(connector.begin(service).url).searchParams.get('state')!, code: 'fixture-code' }))
    }
    refuse = true
    await assert.rejects(syncTripBlock(store, connector, key), { status: 403 })
    assert.equal(googleLifePilotCalendar(store), '')
    refuse = false
    await assert.rejects(syncTripBlock(store, connector, key), { status: 502 })
    assert.equal(googleLifePilotCalendar(store), 'pending')
    await assert.rejects(syncTripBlock(store, connector, key), { status: 409 })
    list = [{ id: 'haupt@x', summary: 'LifePilot', primary: true }, { id: 'anders@x', summary: 'Anderer' }, { id: 'fremd@x', summary: 'LifePilot' }, { id: 'eigen@x', summary: 'LifePilot' }]
    await syncTripBlock(store, connector, key); await syncTripBlock(store, connector, key)
    assert.equal(googleLifePilotCalendar(store), 'eigen@x')
    assert.deepEqual([creations, inserts], [2, 1])
    assert.equal(trip(store, key).googleCalendar, 'saved')
    // Eine Anmeldung mit älterer Berechtigung gilt nicht als funktionierende Verbindung.
    const file = join(temp, 'google', 'calendar-grant.json'), reading = () => connector.status().find(item => item.service === 'calendar')
    assert.equal(reading()?.expired, undefined)
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), scope: 'https://www.googleapis.com/auth/calendar.events.owned.readonly' }))
    assert.equal(reading()?.expired, true)
  } finally { rmSync(temp, { recursive: true, force: true }) }
})
