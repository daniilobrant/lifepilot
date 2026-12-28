import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { limitReached, limitText, modelChoice, modelFor, modelProvider, setAreaModel, setModelProvider } from '../../../hub/adapters/model-choice.ts'
import { chooseModels, models, recommended } from '../../../hub/runtime/model-areas.ts'

test('Each provider brings its own preselection and a single area can be changed', () => {
  const folder = mkdtempSync(join(tmpdir(), 'lifepilot-modelle-'))
  try {
    setModelProvider('claude', folder)
    assert.deepEqual(modelChoice(folder), { chat: 'sonnet', feed: 'sonnet', plan: 'opus', look: 'opus' })
    setAreaModel('chat', 'gpt-6.2-sol', folder)
    assert.deepEqual(modelFor('chat', folder), { model: 'gpt-6.2-sol', provider: 'codex' }); assert.equal(modelFor('feed', folder).provider, 'claude'); assert.equal(modelProvider(folder), 'claude')
    setAreaModel('chat', 'sonnet', folder); assert.deepEqual(modelChoice(folder), recommended.claude)
    setAreaModel('look', 'haiku', folder); setModelProvider('codex', folder)
    assert.deepEqual(modelChoice(folder), recommended.codex, 'Ein Wechsel setzt alle Bereiche auf die Vorauswahl')
    assert.throws(() => setAreaModel('chat', '--dangerously-skip-permissions', folder)); assert.throws(() => setAreaModel('__proto__', 'opus', folder)); assert.throws(() => setModelProvider('andere', folder))
  } finally { rmSync(folder, { recursive: true, force: true }) }
})

test('Recommendations stay with one provider and unknown stored values are ignored', () => {
  for (const provider of ['claude', 'codex'] as const) for (const model of Object.values(recommended[provider])) assert.equal(models[model].provider, provider)
  assert.deepEqual(chooseModels('claude', { chat: 'gibt-es-nicht', fremd: 'opus' }), recommended.claude)
})

test('Mail and news calls name their area, so they never fall back to another provider by accident', () => {
  for (const file of ['news.ts', 'depot-news.ts', 'mail-triage.ts']) assert.match(readFileSync(new URL('../../../hub/runtime/' + file, import.meta.url), 'utf8'), /area:\s?'feed'/u, file)
  const direct = readdirSync(new URL('../../../hub/adapters/', import.meta.url)).filter(file => /modelProvider\((?:folder)?\)/u.test(readFileSync(new URL('../../../hub/adapters/' + file, import.meta.url), 'utf8')))
  assert.deepEqual(direct, ['model-choice.ts'])
})

test('A used-up quota is named instead of blaming the login', () => {
  assert.ok(limitReached('You’ve hit your usage limit. Upgrade to Pro or try again at 3:40 PM.')); assert.ok(limitReached("You've hit your session limit · resets 3pm"))
  assert.ok(!limitReached('Please run /login')); assert.ok(!limitReached('invalid_json_schema'))
  assert.match(limitText('codex'), /bei ChatGPT .* Modell von Claude/u)
})
