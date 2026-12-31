import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { backupState, dailyBackup, surplus } from '../../../hub/runtime/backups.ts'
import { Store } from '../../../hub/runtime/store.ts'

test('Tagessicherung lässt sich als vollständiger Datenbestand wieder öffnen', () => {
  const folder = mkdtempSync(join(tmpdir(), 'lp-sicherung-'))
  const store = new Store(':memory:')
  try {
    store.workspace.add(null, { title: 'Probeaufgabe', detail: '', date: null, kind: 'task', category: 'leisure' }, 'ui')
    writeFileSync(join(folder, 'before-eigene.sqlite3'), 'bleibt')
    assert.deepEqual(backupState(folder), { last: '', ok: false })
    assert.equal(dailyBackup(store.db, folder, '2026-12-31'), true)
    assert.equal(dailyBackup(store.db, folder, '2026-12-31'), false)
    assert.deepEqual(backupState(folder), { last: '2026-12-31', ok: true })
    const restored = new Store(join(folder, 'auto-2026-12-31.sqlite3'))
    assert.equal(restored.workspace.list()[0].title, 'Probeaufgabe')
    restored.db.close()
    assert.ok(readdirSync(folder).includes('before-eigene.sqlite3'))
  } finally { store.db.close(); rmSync(folder, { recursive: true }) }
})
test('Aufräumen trifft nur alte Tageskopien', () => {
  const days = Array.from({ length: 60 }, (_, n) => `auto-${new Date(Date.UTC(2026, 11, 31) - n * 86_400_000).toISOString().slice(0, 10)}.sqlite3`)
  const drop = surplus([...days, 'before-x.sqlite3', '2026-01-01T00-00-00-000Z-a.sqlite3'])
  assert.equal(days.length - drop.length, 11)
  assert.ok(drop.every(name => name.startsWith('auto-')) && days.slice(0, 7).every(name => !drop.includes(name)))
})
