import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import type { IncomingMessage } from 'node:http'
import { promisify } from 'node:util'
import { Problem } from '../runtime/settings.ts'
import { readDocument, recognizeDocument } from './application-ocr.ts'

const execute = promisify(execFile)
const clean = (value: string) => value.replace(/\r/gu, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/gu, '').replace(/\n{3,}/gu, '\n\n').trim()

/** Liest einen Lebenslauf (PDF, DOCX oder Text) vollständig lokal: PDF über PDFKit/Vision, DOCX über das macOS-Werkzeug textutil. */
export async function readCvFile(bytes: Buffer, name: string, limit = 4500): Promise<{ type: 'pdf' | 'docx' | 'txt', text: string }> {
  if (bytes.subarray(0, 5).toString('ascii') === '%PDF-') return { type: 'pdf', text: clean(await recognizeDocument(bytes, true, limit)) }
  if (bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) {
    if (!/\.docx$/iu.test(name)) throw new Problem(415, 'Verwende PDF, DOCX oder eine Textdatei.')
    const directory = await mkdtemp(join(tmpdir(), 'lifepilot-cv-'))
    try {
      const file = join(directory, 'cv.docx')
      await writeFile(file, bytes, { mode: 0o600 })
      const { stdout } = await execute('/usr/bin/textutil', ['-convert', 'txt', '-stdout', file], { timeout: 20_000, maxBuffer: 2_000_000, env: { PATH: '/usr/bin:/bin' } })
      return { type: 'docx', text: clean(stdout) }
    } catch { throw new Problem(422, 'Das DOCX konnte nicht gelesen werden. Speichere es neu oder lade ein PDF hoch.') }
    finally { await rm(directory, { recursive: true, force: true }).catch(() => {}) }
  }
  if (bytes.includes(0)) throw new Problem(415, 'Verwende PDF, DOCX oder eine Textdatei.')
  return { type: 'txt', text: clean(bytes.toString('utf8')) }
}
export async function uploadCv(req: IncomingMessage, name: string) {
  const bytes = await readDocument(req).catch(error => { throw error instanceof Problem && error.status === 413 ? new Problem(413, 'Der Lebenslauf darf höchstens 5 MB groß sein.') : error })
  const result = await readCvFile(bytes, name)
  if (!result.text) throw new Problem(422, 'Die Datei enthält keinen lesbaren Text. Verwende ein Text-PDF oder ein DOCX.')
  return result
}
/** DOCX aus Text über textutil (lokal). */
export async function textToDocx(text: string): Promise<Buffer> {
  const directory = await mkdtemp(join(tmpdir(), 'lifepilot-docx-'))
  try {
    const input = join(directory, 'text.txt'), output = join(directory, 'text.docx')
    await writeFile(input, text, { mode: 0o600 })
    await execute('/usr/bin/textutil', ['-convert', 'docx', '-inputencoding', 'UTF-8', '-font', 'Helvetica', '-fontsize', '11', '-output', output, input], { timeout: 20_000, env: { PATH: '/usr/bin:/bin' } })
    return await readFile(output)
  } catch { throw new Problem(500, 'Das DOCX konnte nicht erstellt werden. Nutze PDF oder Text.') }
  finally { await rm(directory, { recursive: true, force: true }).catch(() => {}) }
}
