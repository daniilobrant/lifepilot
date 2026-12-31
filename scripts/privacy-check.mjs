// Prüft alle von Git verfolgten Dateien auf private Daten. Mit --fix werden absolute Nutzerpfade bereinigt.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
const fix = process.argv.includes('--fix')
const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean)
const blockedPath = /(^|\/)(user-data|\.env[^/]*|[^/]*\.(db|sqlite|sqlite3|pem|key|p12))$/u
const allowedMail = /@(users\.noreply\.github\.com|example\.(com|org|de)|hfu\.de|hfwu\.de|noreply\.github\.com|mustermann\.test)$/u
const privateProvider = /@(gmail|googlemail|icloud|me|outlook|hotmail|live|web|gmx|t-online|yahoo|proton|protonmail)\.[a-z]+$/u
const findings = []
for (const file of files) {
  if (blockedPath.test(file)) findings.push(`${file}: private Datei ist in Git`)
  if (/\.(png|jpe?g|webp|pdf|ico|woff2?|zip)$/u.test(file) || file === 'package-lock.json') continue
  let text; try { text = readFileSync(file, 'utf8') } catch { continue }
  let next = text
  for (const m of text.matchAll(/\/Users\/(?!Shared\b|you\b|name\b|user\b|<)[A-Za-z0-9_.-]+/gu)) {
    findings.push(`${file}: absoluter Nutzerpfad ${m[0]}`)
    next = next.replaceAll(m[0], '~')
  }
  for (const m of text.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu)) if ((privateProvider.test(m[0]) || (!file.includes('/tests/') && !/\.example$/u.test(m[0]) && !allowedMail.test(m[0]))) && !/\.(png|jpg|svg|css|js|ts)$/u.test(m[0])) findings.push(`${file}: E-Mail-Adresse ${m[0]}`)
  for (const m of text.matchAll(/(?<![\w.])\+49[\d ()/-]{8,}/gu)) if (!file.includes('/tests/')) findings.push(`${file}: Telefonnummer ${m[0]}`)
  if (fix && next !== text) writeFileSync(file, next)
}
if (findings.length) { console.log(findings.join('\n')); process.exit(fix ? 0 : 1) }
console.log('Keine privaten Daten in verfolgten Dateien gefunden.')
