import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
test('verfolgte Dateien enthalten keine privaten Daten', () => {
  const run = spawnSync('node', ['scripts/privacy-check.mjs'], { encoding: 'utf8' })
  assert.equal(run.status, 0, run.stdout)
})
