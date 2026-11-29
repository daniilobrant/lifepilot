/*
 * Vorlage für Lebenslauf und Anschreiben (Struktur nach dem eigenen Lebenslauf der Person, Briefkopf nach dem Muster-Anschreiben).
 * Aus dem bearbeitbaren Text entstehen hier PDF und DOCX ohne Abhängigkeiten. Der Text selbst bleibt die Quelle.
 */
import { deflateRawSync } from 'node:zlib'
import { cvHeadings, type CvLang } from './job-cv.ts'

import type { JobContact } from './job-types.ts'
export type { JobContact }

/* ------------------------------------------------------------------ Text lesen */
export type CvItem = { period: string, head: string, sub: string, bullets: string[] }
export type CvKey = 'edu' | 'exp' | 'proj' | 'vol' | 'skills' | 'lang'
export type CvSection = { key: CvKey | 'other', title: string, items: CvItem[] }
const headingKeys: Record<string, CvKey> = {}
for (const lang of ['de', 'en'] as const) for (const [key, title] of Object.entries(cvHeadings[lang])) headingKeys[title.toLowerCase().replace(/\s+/gu, '')] = key as CvKey
const compact = (line: string) => line.toLowerCase().replace(/\s+/gu, '')

/** Liest den Lebenslauf-Text im festen Aufbau (gesperrte Überschriften, Zeitraum und Titel durch zwei Leerzeichen getrennt, Aufzählung mit •). */
export function parseCv(text: string, lang: CvLang): CvSection[] {
  const sections: CvSection[] = []
  let current: CvSection | null = null, item: CvItem | null = null
  for (const raw of text.replace(/\r/gu, '').split('\n')) {
    const line = raw.trimEnd()
    if (!line.trim()) { item = null; continue }
    if (compact(line) in headingKeys) {
      const key = headingKeys[compact(line)]
      current = { key, title: cvHeadings[lang][key], items: [] }; sections.push(current); item = null; continue
    }
    if (!current) { current = { key: 'other', title: '', items: [] }; sections.push(current) }
    const bullet = /^\s*[•\-*]\s+(.*)$/u.exec(line)
    if (bullet && item) { item.bullets.push(bullet[1].trim()); continue }
    if (item && !bullet && !item.sub && !item.bullets.length) { item.sub = line.trim(); continue }
    const split = /^(.{2,40}?)\s{2,}(\S.*)$/u.exec(line.trim())
    const withPeriod = split && /\d|heute|present|vsl|exp/iu.test(split[1])
    item = { period: withPeriod ? split![1].trim() : '', head: withPeriod ? split![2].trim() : (bullet ? bullet[1] : line.trim()), sub: '', bullets: [] }
    current.items.push(item)
  }
  return sections
}
export const cityOf = (address: string) => (address.split(',').pop() ?? '').replace(/\d+/gu, '').trim()
const paragraphs = (text: string) => text.replace(/\r/gu, '').split(/\n\s*\n/u).map(part => part.split('\n').map(line => line.trim()).join('\n').trim()).filter(Boolean)
export const dateText = (lang: CvLang, today: string) => {
  const [year, month, day] = today.split('-').map(Number)
  const de = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']
  const en = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return lang === 'de' ? `${day}. ${de[month - 1]} ${year}` : `${en[month - 1]} ${day}, ${year}`
}
export type LetterInput = { text: string, title: string, company: string, location: string, contact: JobContact, lang: CvLang, today: string }
const letterParts = (input: LetterInput) => {
  const { lang, contact } = input
  const subject = lang === 'de' ? `Bewerbung als ${input.title}` : `Application for ${input.title}`
  const place = cityOf(contact.address)
  const right = [subject, [input.company, input.location].filter(Boolean).join(', '), [place, dateText(lang, input.today)].filter(Boolean).join(', ')].filter(Boolean)
  const left = [contact.phone, contact.email, ...contact.address.split(/,\s*/u)].filter(Boolean)
  const body = paragraphs(input.text)
  if (contact.name && body.length && !body[body.length - 1].includes(contact.name)) body.push(contact.name)
  return { right, left, label: lang === 'de' ? 'Kontakt' : 'Contact', body, name: contact.name }
}

/* ------------------------------------------------------------------ PDF */
const widths = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number)
const cp1252: Record<string, number> = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 }
const code = (char: string) => { const point = char.codePointAt(0)!; return cp1252[char] ?? (point >= 32 && point <= 255 ? point : point === 9 ? 32 : 63) }
type Font = 'T' | 'TB' | 'TI' | 'H' | 'HB'
const fontNames: Record<Font, string> = { T: 'Times-Roman', TB: 'Times-Bold', TI: 'Times-Italic', H: 'Helvetica', HB: 'Helvetica-Bold' }
const fontScale: Record<Font, number> = { T: 0.9, TB: 0.96, TI: 0.9, H: 1, HB: 1.06 }
const glyph = (char: string) => { const value = code(char); return value >= 32 && value <= 126 ? widths[value - 32] : value === 149 ? 350 : value === 150 || value === 151 ? 556 : value >= 192 && value <= 255 ? (value < 224 ? 667 : 556) : 556 }
const measure = (text: string, font: Font, size: number, track = 0) => [...text].reduce((sum, char) => sum + glyph(char) * size / 1000 * fontScale[font] + track, 0)
const wrap = (text: string, font: Font, size: number, max: number) => {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    const next = line ? line + ' ' + word : word
    if (line && measure(next, font, size) > max) { lines.push(line); line = word } else line = next
  }
  if (line) lines.push(line)
  return lines.length ? lines : ['']
}
const escapeText = (line: string) => Buffer.from([...line].map(code)).toString('latin1').replace(/([\\()])/gu, '\\$1')
class Sheet {
  ops: string[] = []
  y = 800
  text(font: Font, size: number, x: number, y: number, value: string, options: { gray?: number, track?: number, align?: 'left' | 'center' | 'right' } = {}) {
    const track = options.track ?? 0, width = measure(value, font, size, track)
    const left = options.align === 'center' ? x - width / 2 : options.align === 'right' ? x - width : x
    const key = ({ T: 'F1', TB: 'F2', TI: 'F3', H: 'F4', HB: 'F5' } as const)[font]
    this.ops.push(`BT /${key} ${size} Tf ${options.gray ?? 0} g ${track} Tc ${left.toFixed(2)} ${y.toFixed(2)} Td (${escapeText(value)}) Tj ET`)
  }
  rule(x1: number, x2: number, y: number, weight = 0.6, gray = 0.45) { this.ops.push(`${gray} G ${weight} w ${x1} ${y.toFixed(2)} m ${x2} ${y.toFixed(2)} l S`) }
}
function assemble(sheets: Sheet[], title: string): Buffer {
  const objects: (Buffer | string)[] = []
  const add = (body: Buffer | string) => objects.push(body)
  add('<< /Type /Catalog /Pages 2 0 R >>')
  add(`<< /Type /Pages /Kids [${sheets.map((_, index) => `${8 + index * 2} 0 R`).join(' ')}] /Count ${sheets.length} >>`)
  ;(['Times-Roman', 'Times-Bold', 'Times-Italic', 'Helvetica', 'Helvetica-Bold'] as const).forEach(name => add(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`))
  sheets.forEach((sheet, index) => {
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R /F5 7 0 R >> >> /Contents ${9 + index * 2} 0 R >>`)
    const stream = Buffer.from(sheet.ops.join('\n'), 'latin1')
    add(Buffer.concat([Buffer.from(`<< /Length ${stream.length} >>\nstream\n`), stream, Buffer.from('\nendstream')]))
  })
  const info = objects.length + 1
  add(`<< /Title (${escapeText(title.slice(0, 120))}) /Producer (LifePilot) >>`)
  const parts: Buffer[] = [Buffer.from('%PDF-1.4\n')], offsets: number[] = []
  let position = parts[0].length
  objects.forEach((body, index) => {
    const buffer = Buffer.concat([Buffer.from(`${index + 1} 0 obj\n`), Buffer.isBuffer(body) ? body : Buffer.from(body, 'latin1'), Buffer.from('\nendobj\n')])
    offsets.push(position); position += buffer.length; parts.push(buffer)
  })
  const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('')}`
  parts.push(Buffer.from(`${xref}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${position}\n%%EOF\n`))
  return Buffer.concat(parts)
}
const spaced = (value: string) => value.toUpperCase()

/** Lebenslauf als PDF: eine Seite, Serifenschrift; wird bei viel Inhalt schrittweise kleiner gesetzt, sonst zweite Seite. */
export function cvPdf(text: string, contact: JobContact, lang: CvLang, title: string): Buffer {
  const sections = parseCv(text, lang)
  for (const size of [10.5, 10, 9.5, 9]) {
    const sheets = layoutCv(sections, contact, size)
    if (sheets.length === 1 || size === 9) return assemble(sheets, title)
  }
  return assemble(layoutCv(sections, contact, 9), title)
}
function layoutCv(sections: CvSection[], contact: JobContact, size: number): Sheet[] {
  const left = 50, right = 545, dateWidth = 118, bodyX = left + dateWidth + 10, lead = size * 1.32, sheets: Sheet[] = []
  let sheet = new Sheet(); sheets.push(sheet)
  let y = 796
  const room = (need: number) => { if (y - need < 48) { sheet = new Sheet(); sheets.push(sheet); y = 796 } }
  sheet.text('TB', 22, 297.5, y - 8, contact.name || ' ', { align: 'center' }); y -= 32
  const contactLines = [[contact.address, contact.phone].filter(Boolean).join('  •  '), [contact.email, contact.linkedin].filter(Boolean).join('  •  ')].filter(Boolean)
  for (const line of contactLines) { sheet.text('T', size, 297.5, y - 4, line, { align: 'center' }); y -= lead }
  y -= 2; sheet.rule(left, right, y); y -= 8
  const half = sections.filter(section => section.key === 'skills' || section.key === 'lang')
  const main = sections.filter(section => !half.includes(section))
  const heading = (section: CvSection, x: number, at: number) => sheet.text('T', size + 0.5, x, at - 9, spaced(section.title), { track: 2.4 })
  for (const section of main) {
    room(40)
    if (!section.title) { y -= 0 } else { heading(section, left, y); y -= 22 }
    for (const item of section.items) {
      const headLines = wrap(item.head, 'TB', size, right - bodyX), subLines = item.sub ? wrap(item.sub, 'TI', size, right - bodyX) : []
      const bullets = item.bullets.map(bullet => wrap(bullet, 'T', size, right - bodyX - 14))
      room((headLines.length + subLines.length + bullets.flat().length) * lead + 6)
      if (item.period) sheet.text('T', size, left, y - size, item.period)
      headLines.forEach(line => { sheet.text('TB', size, bodyX, y - size, line); y -= lead })
      subLines.forEach(line => { sheet.text('TI', size, bodyX, y - size, line); y -= lead })
      bullets.forEach(lines => lines.forEach((line, index) => { if (!index) sheet.text('T', size, bodyX + 4, y - size, '•'); sheet.text('T', size, bodyX + 14, y - size, line); y -= lead }))
      y -= 5
    }
    y -= 3; sheet.rule(left, right, y); y -= 8
  }
  if (half.length) {
    const columns = half.map(section => ({ section, lines: section.items.flatMap(item => (item.head.includes(' · ') ? item.head.split(' · ') : section.key === 'skills' ? item.head.split(/,\s*/u) : [item.head])) }))
    const rows = Math.max(...columns.map(column => Math.min(column.lines.length, Math.max(3, Math.ceil(column.lines.length / 2)))), 1)
    room(34 + rows * lead)
    const top = y
    columns.forEach((column, index) => {
      const x = left + index * 250, perColumn = Math.max(3, Math.ceil(column.lines.length / 2))
      heading(column.section, x, top)
      column.lines.forEach((line, row) => sheet.text('T', size, x + (row >= perColumn ? 118 : 0), top - 28 - (row % perColumn) * lead, line))
    })
  }
  return sheets
}
/** Anschreiben als PDF im Briefkopf des Mustersanschreibens: Name zwischen grauen Balken, Kontakt links, Betreff rechts. */
export function letterPdf(input: LetterInput): Buffer {
  const parts = letterParts(input), sheet = new Sheet(), left = 56, right = 539, gray = 0.35
  sheet.ops.push('0.75 G 3.2 w 56 800 m 539 800 l S')
  sheet.text('H', 20, 297.5, 772, spaced(parts.name || ''), { align: 'center', gray, track: 7 })
  sheet.ops.push('0.75 G 3.2 w 56 756 m 539 756 l S')
  sheet.text('H', 9.5, left, 718, spaced(parts.label), { gray, track: 3.5 })
  let y = 696
  for (const line of parts.left) { sheet.text('H', 10, left, y, line, { gray }); y -= 15 }
  let ry = 696
  for (const line of parts.right) { for (const part of wrap(line, 'H', 10.5, 270)) { sheet.text('H', 10.5, right, ry, part, { align: 'right', gray }); ry -= 16 } }
  y = Math.min(y, ry) - 6
  sheet.rule(left, right, y, 1.4, 0.75); y -= 30
  const size = 10.5, lead = 14.2
  for (const paragraph of parts.body) {
    for (const row of paragraph.split('\n')) for (const line of wrap(row, 'H', size, right - left)) { sheet.text('H', size, left, y, line); y -= lead }
    y -= 9
  }
  return assemble([sheet], input.title)
}

/* ------------------------------------------------------------------ DOCX */
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (buffer: Buffer) => { let c = 0xffffffff; for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function zip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [], central: Buffer[] = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const raw = Buffer.from(content, 'utf8'), data = deflateRawSync(raw), nameBytes = Buffer.from(name), crc = crc32(raw)
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8)
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(nameBytes.length, 26)
    const entry = Buffer.alloc(46); entry.writeUInt32LE(0x02014b50, 0); entry.writeUInt16LE(20, 4); entry.writeUInt16LE(20, 6); entry.writeUInt16LE(0x0800, 8); entry.writeUInt16LE(8, 10)
    entry.writeUInt32LE(crc, 16); entry.writeUInt32LE(data.length, 20); entry.writeUInt32LE(raw.length, 24); entry.writeUInt16LE(nameBytes.length, 28); entry.writeUInt32LE(offset, 42)
    locals.push(local, nameBytes, data); central.push(entry, nameBytes)
    offset += 30 + nameBytes.length + data.length
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, directory, end])
}
const xml = (value: string) => value.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;')
type RunStyle = { b?: boolean, i?: boolean, size?: number, color?: string, track?: number, font: string }
const run = (value: string, style: RunStyle) => `<w:r><w:rPr><w:rFonts w:ascii="${style.font}" w:hAnsi="${style.font}" w:cs="${style.font}"/>${style.b ? '<w:b/>' : ''}${style.i ? '<w:i/>' : ''}${style.color ? `<w:color w:val="${style.color}"/>` : ''}${style.track ? `<w:spacing w:val="${style.track}"/>` : ''}<w:sz w:val="${Math.round((style.size ?? 10.5) * 2)}"/></w:rPr>${value.split('\t').map(part => `<w:t xml:space="preserve">${xml(part)}</w:t>`).join('<w:tab/>')}</w:r>`
type ParaOptions = { align?: 'left' | 'center' | 'right', left?: number, hanging?: number, tabs?: number[], before?: number, after?: number, top?: string, bottom?: string, line?: number, keep?: boolean }
const border = (side: 'top' | 'bottom', spec?: string) => spec ? `<w:${side} w:val="single" w:sz="${spec.split(':')[0]}" w:space="4" w:color="${spec.split(':')[1]}"/>` : ''
const para = (runs: string, o: ParaOptions = {}) => `<w:p><w:pPr>${o.keep ? '<w:keepNext/>' : ''}${o.top || o.bottom ? `<w:pBdr>${border('top', o.top)}${border('bottom', o.bottom)}</w:pBdr>` : ''}${o.tabs ? `<w:tabs>${o.tabs.map(tab => `<w:tab w:val="left" w:pos="${tab}"/>`).join('')}</w:tabs>` : ''}<w:spacing w:before="${o.before ?? 0}" w:after="${o.after ?? 0}" w:line="${o.line ?? 264}" w:lineRule="auto"/>${o.left || o.hanging ? `<w:ind w:left="${o.left ?? 0}"${o.hanging ? ` w:hanging="${o.hanging}"` : ''}/>` : ''}<w:jc w:val="${o.align === 'right' ? 'right' : o.align === 'center' ? 'center' : 'left'}"/></w:pPr>${runs}</w:p>`
const cell = (width: number, content: string) => `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/></w:tcPr>${content || para('')}</w:tc>`
const table = (cells: string[], widthsList: number[], bottom?: string) => `<w:tbl><w:tblPr><w:tblW w:w="${widthsList.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${bottom ? `<w:tblBorders><w:bottom w:val="single" w:sz="${bottom.split(':')[0]}" w:space="0" w:color="${bottom.split(':')[1]}"/></w:tblBorders>` : ''}</w:tblPr><w:tblGrid>${widthsList.map(item => `<w:gridCol w:w="${item}"/>`).join('')}</w:tblGrid><w:tr>${cells.map((content, index) => cell(widthsList[index], content)).join('')}</w:tr></w:tbl>`
const documentFile = (body: string, margins: { top: number, side: number }) => zip({
  '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${margins.top}" w:right="${margins.side}" w:bottom="${margins.top}" w:left="${margins.side}" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`,
})

/** Lebenslauf als DOCX: Zeitraum und Inhalt über Tabstopp, Überschriften mit Linie; alles bleibt in Word frei bearbeitbar. */
export function cvDocx(text: string, contact: JobContact, lang: CvLang): Buffer {
  const font = 'Times New Roman', sections = parseCv(text, lang), tab = 2400
  const base: RunStyle = { font, size: 10.5 }
  const contactLines = [[contact.address, contact.phone].filter(Boolean).join('  •  '), [contact.email, contact.linkedin].filter(Boolean).join('  •  ')].filter(Boolean)
  let body = para(run(contact.name || ' ', { ...base, b: true, size: 22 }), { align: 'center', after: 80 })
  contactLines.forEach((line, index) => { body += para(run(line, base), { align: 'center', bottom: index === contactLines.length - 1 ? '6:808080' : undefined, after: index === contactLines.length - 1 ? 120 : 0 }) })
  const half = sections.filter(section => section.key === 'skills' || section.key === 'lang'), main = sections.filter(section => !half.includes(section))
  const heading = (section: CvSection, top: boolean) => para(run(spaced(section.title), { ...base, track: 50 }), { before: top ? 140 : 0, after: 100, top: top ? '6:808080' : undefined, keep: true })
  main.forEach((section, sectionIndex) => {
    if (section.title) body += heading(section, sectionIndex > 0)
    for (const item of section.items) {
      body += para((item.period ? run(item.period, base) : '') + '<w:r><w:tab/></w:r>' + run(item.head, { ...base, b: true }), { tabs: [tab], left: tab, hanging: tab, keep: Boolean(item.sub || item.bullets.length) })
      if (item.sub) body += para(run(item.sub, { ...base, i: true }), { left: tab })
      for (const bullet of item.bullets) body += para(run('•\t' + bullet, base), { tabs: [tab + 280], left: tab + 280, hanging: 280 })
      body += para('', { after: 40, line: 160 })
    }
  })
  if (half.length) {
    const cellBody = (section: CvSection) => {
      const lines = section.items.flatMap(item => item.head.includes(' · ') ? item.head.split(' · ') : section.key === 'skills' ? item.head.split(/,\s*/u) : [item.head])
      return heading(section, false) + lines.map(line => para(run(line, base))).join('')
    }
    body += para('', { top: '6:808080', line: 120 }) + table(half.map(cellBody), half.length === 1 ? [9000] : [4500, 4500])
  }
  return documentFile(body, { top: 850, side: 1020 })
}

/** Anschreiben als DOCX mit dem Briefkopf des Musters; Name zwischen grauen Linien, Kontakt links, Betreff rechts. */
export function letterDocx(input: LetterInput): Buffer {
  const parts = letterParts(input), font = 'Arial', gray = '595959', base: RunStyle = { font, size: 10.5 }
  let body = para(run(spaced(parts.name || ' '), { font, size: 20, color: gray, track: 140 }), { align: 'center', top: '24:BFBFBF', bottom: '24:BFBFBF', before: 60, after: 400 })
  const leftCell = para(run(spaced(parts.label), { font, size: 9.5, color: gray, track: 70 }), { after: 120 }) + parts.left.map(line => para(run(line, { font, size: 10, color: gray }), { after: 40 })).join('')
  const rightCell = parts.right.map(line => para(run(line, { font, size: 10.5, color: gray }), { align: 'right', after: 100 })).join('')
  body += table([leftCell, rightCell], [3900, 5800], '12:BFBFBF') + para('', { after: 280 })
  for (const paragraph of parts.body) body += para(paragraph.split('\n').map((line, index) => (index ? '<w:r><w:br/></w:r>' : '') + run(line, base)).join(''), { after: 200, line: 288 })
  return documentFile(body, { top: 850, side: 1134 })
}
