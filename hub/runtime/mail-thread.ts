/**
 * Mail-Ketten: Aus Antworten und Weiterleitungen nur die neueste Nachricht lesen.
 * Zitierte ältere Nachrichten (auch die eigenen) gehören nicht in Details, Termine oder Antwortvorschläge.
 */
const headerLine = /^\s*(?:von|from|gesendet|sent|an|to|cc|betreff|subject|datum|date)\s*:/iu
const quoteStart = [
  /^\s*-{2,}\s*(?:original message|ursprüngliche nachricht|weitergeleitete nachricht|forwarded message)\s*-{2,}\s*$/iu,
  /^\s*am\s.{4,120}schrieb.{0,120}:\s*$/iu,
  /^\s*on\s.{4,160}wrote:\s*$/iu,
  /^\s*_{10,}\s*$/u,
]

/** Liefert den Text der neuesten Nachricht ohne Kopfzeilen und ohne zitierte Vorgänger. */
export function latestMessage(text: string): string {
  const lines = text.replace(/\r/gu, '').split('\n')
  let start = 0
  // Kopfblock einer Weiterleitung oben überspringen („____“, „Von:“, „Gesendet:“, „An:“, „Betreff:“).
  for (let i = 0; i < Math.min(lines.length, 16); i++) {
    const line = lines[i].trim()
    if (!line || /^_{5,}$/u.test(line) || /^-{2,}.*-{2,}$/u.test(line) || headerLine.test(line)) { start = i + 1; continue }
    break
  }
  const body: string[] = []
  for (let i = start; i < lines.length; i++) {
    const line = lines[i]
    if (line.trimStart().startsWith('>')) break
    if (quoteStart.some(pattern => pattern.test(line))) break
    // Zitatkopf im Outlook-Stil: „Von: …“ gefolgt von „Gesendet:“/„Sent:“/„Datum:“ innerhalb der nächsten Zeilen.
    if (/^\s*(?:von|from)\s*:\s*\S/iu.test(line) && lines.slice(i + 1, i + 5).some(next => /^\s*(?:gesendet|sent|datum|date)\s*:/iu.test(next))) break
    body.push(line)
  }
  return body.join('\n').replace(/\n{3,}/gu, '\n\n').trim()
}

/** Beitritts-Link einer Online-Besprechung (Teams, Zoom, Google Meet, Webex). */
export function meetingLink(text: string): string | undefined {
  const patterns = [
    /https:\/\/teams\.microsoft\.com\/(?:l\/meetup-join|meet)\/[^\s<>"')\]]+/iu,
    /https:\/\/(?:[\w-]+\.)?zoom\.us\/(?:j|my|w)\/[^\s<>"')\]]+/iu,
    /https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/iu,
    /https:\/\/[\w-]+\.webex\.com\/[^\s<>"')\]]+/iu,
  ]
  for (const pattern of patterns) {
    const match = pattern.exec(text)?.[0]
    if (match && match.length <= 600) return match.replace(/[.,;]+$/u, '')
  }
  return undefined
}
