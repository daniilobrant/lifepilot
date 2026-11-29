/* Einfacher PDF-Export für Anschreiben und Lebenslauf: A4, Helvetica, Latin-1 (Windows-1252), Zeilenumbruch nach echten Zeichenbreiten. Keine Abhängigkeiten. */
const widths = '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number)
const cp1252: Record<string, number> = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 }
const code = (char: string) => { const point = char.codePointAt(0)!; return cp1252[char] ?? (point >= 32 && point <= 255 ? point : point === 9 ? 32 : 63) }
const width = (char: string) => { const value = code(char); return value >= 32 && value <= 126 ? widths[value - 32] : value === 223 ? 611 : value === 128 ? 556 : value >= 192 && value <= 255 ? (value < 224 ? (/[ÄÖÜ]/u.test(char) ? 722 : 667) : 556) : 556 }

export function pdfDocument(text: string, title: string): Buffer {
  const size = 11, lead = 15, left = 62, right = 533, top = 790, bottom = 56, max = (right - left) * 1000 / size
  const lines: string[] = []
  for (const paragraph of text.replace(/\r/gu, '').split('\n')) {
    if (!paragraph.trim()) { lines.push(''); continue }
    let line = '', used = 0
    for (const word of paragraph.split(/(?<=\s)/u)) {
      const length = [...word].reduce((sum, char) => sum + width(char), 0)
      if (used + length > max && line.trim()) { lines.push(line.trimEnd()); line = ''; used = 0 }
      line += word; used += length
    }
    lines.push(line.trimEnd())
  }
  const perPage = Math.floor((top - bottom) / lead), pages: string[][] = []
  for (let index = 0; index < Math.max(1, lines.length); index += perPage) pages.push(lines.slice(index, index + perPage))
  const escape = (line: string) => Buffer.from([...line].map(code)).toString('latin1').replace(/([\\()])/gu, '\\$1')
  const objects: (Buffer | string)[] = []
  const add = (body: Buffer | string) => objects.push(body) 
  add('<< /Type /Catalog /Pages 2 0 R >>')
  add(`<< /Type /Pages /Kids [${pages.map((_, index) => `${4 + index * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`)
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  pages.forEach((page, index) => {
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`)
    const stream = Buffer.from(`BT /F1 ${size} Tf ${lead} TL ${left} ${top} Td ${page.map(line => `(${escape(line)}) Tj T*`).join(' ')} ET`, 'latin1')
    add(Buffer.concat([Buffer.from(`<< /Length ${stream.length} >>\nstream\n`), stream, Buffer.from('\nendstream')]))
  })
  const info = objects.length + 1
  add(`<< /Title (${escape(title.slice(0, 120))}) /Producer (LifePilot) >>`)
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
export const exportName = (company: string, title: string, part: 'anschreiben' | 'lebenslauf') =>
  (part + '-' + company + '-' + title).normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9]+/gu, '-').replace(/^-|-$/gu, '').slice(0, 70)
