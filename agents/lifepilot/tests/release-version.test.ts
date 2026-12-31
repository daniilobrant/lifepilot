import { fileURLToPath } from 'node:url'
import { phoneScript } from '../../../hub/runtime/mobile.ts'
// Pilot-Aufträge tragen die App-Version; der Worker nimmt nur Aufträge an, deren Version zum Agentenprofil passt.
// Stimmen beide nicht überein, scheitert jeder Chat mit „Der Vorgang passt nicht zum freigegebenen Chatprofil“.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { version } from '../../../hub/runtime/settings.ts'

test('Agentenprofil, Hub und package.json haben dieselbe Version', () => {
  const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'))
  const pkg = JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8'))
  assert.equal(manifest.version, version, 'agents/lifepilot/manifest.json „version“ mit hub/runtime/settings.ts angleichen')
  assert.equal(manifest.hub, version, 'agents/lifepilot/manifest.json „hub“ mit hub/runtime/settings.ts angleichen')
  assert.equal(pkg.version, version)
  // Weichen App- und Zwischenspeicher-Nummer ab, lädt sich die iPhone-App bei jeder Rückkehr neu.
  const app = phoneScript(fileURLToPath(new URL('../../../mobile/app', import.meta.url))).toString('utf8'), worker = readFileSync(new URL('../../../mobile/app/sw.js', import.meta.url), 'utf8')
  assert.equal(/APP_VERSION='([^']+)'/u.exec(app)?.[1], `${version} · App ${/lifepilot-mobile-v(\d+)/u.exec(worker)?.[1]}`)
})
