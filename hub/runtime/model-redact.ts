// Schutzschicht vor jedem Modellaufruf (Codex/Claude). Nur Verengung: es verlässt weniger, nie mehr.
// scrubSecrets läuft zentral in beiden Adaptern, maskContact zusätzlich dort, wo Lebenslauf- oder Mailtexte mitgehen.

const SECRET_PATTERNS: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/gu, '[Schlüssel entfernt]'],
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{16,}/gu, 'Bearer [Token entfernt]'],
  [/\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}/gu, '[Schlüssel entfernt]'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/gu, '[Token entfernt]'],
  [/\bAIza[0-9A-Za-z_-]{30,}/gu, '[Schlüssel entfernt]'],
  [/\bya29\.[0-9A-Za-z._-]{20,}/gu, '[Token entfernt]'],
  [/\b1\/\/[0-9A-Za-z_-]{30,}/gu, '[Token entfernt]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/gu, '[Token entfernt]'],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/gu, '[Schlüssel entfernt]'],
  [/\b(api[_-]?key|secret|token|passwort|password|client_secret|refresh_token)(["']?\s*[:=]\s*["']?)[^\s"',;]{8,}/giu, '$1$2[entfernt]'],
]

// Kennungen, die nie an ein Modell gehen: Matrikelnummer, Geburtsdatum, Steuer-ID, Sozialversicherungs- und Passnummer.
const IDENTIFIER_PATTERNS: [RegExp, string][] = [
  [/\b(matrikel(?:nummer|nr\.?)?|mat\.?[ -]?nr\.?|student(?:en)?[ -]?(?:id|nummer)|registration (?:no|number))\b[\s:.#-]{0,6}[A-Za-z]{0,3}\d{5,12}/giu, '$1: [entfernt]'],
  [/\b(geburtsdatum|geboren(?: am)?|date of birth|dob|born)\b[\s:.-]{0,4}\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/giu, '$1: [entfernt]'],
  [/\b(steuer-?id(?:entifikationsnummer)?|steuernummer|sozialversicherungsnummer|rentenversicherungsnummer|reisepass(?:nummer)?|personalausweis(?:nummer)?|passport (?:no|number))\b[\s:.#-]{0,6}[A-Za-z0-9 ]{6,20}/giu, '$1: [entfernt]'],
]

const IBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}(?:[ ]?[A-Z0-9]{1,4})?\b/gu
const CARD = /\b(?:\d[ -]?){13,19}\b/gu

function luhn(digits: string) {
  let sum = 0, alt = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (alt) { n *= 2; if (n > 9) n -= 9 }
    sum += n; alt = !alt
  }
  return sum % 10 === 0
}

/** Entfernt Zugangsdaten, Kennungen (Matrikelnummer, Geburtsdatum …), IBAN und Kartennummern aus jedem Text, der das Gerät verlässt. */
export function scrubSecrets(text: string): string {
  let out = text
  for (const [pattern, replacement] of SECRET_PATTERNS) out = out.replace(pattern, replacement)
  for (const [pattern, replacement] of IDENTIFIER_PATTERNS) out = out.replace(pattern, replacement)
  out = out.replace(IBAN, match => (match.replace(/\s/gu, '').length >= 15 ? '[IBAN entfernt]' : match))
  out = out.replace(CARD, match => {
    const digits = match.replace(/\D/gu, '')
    return digits.length >= 13 && digits.length <= 19 && luhn(digits) ? '[Kartennummer entfernt]' : match
  })
  return out
}

export interface MaskOptions { keepEmailDomain?: boolean }

/** Ersetzt Kontaktdaten (E-Mail, Telefon, Straße mit PLZ) durch Platzhalter. Daten wie Datumsangaben bleiben stehen. */
export function maskContact(text: string, options: MaskOptions = {}): string {
  let out = text
  out = out.replace(/[\w.+-]+@([\w-]+(?:\.[\w-]+)+)/gu, (_m, domain: string) => options.keepEmailDomain ? `[E-Mail]@${domain}` : '[E-Mail]')
  out = out.replace(/(?<![\w.])(?:\+|00)\d{1,3}[\s./-]?(?:\(?\d+\)?[\s./-]?){2,6}\d\b/gu, '[Telefon]')
  out = out.replace(/(?<![\w.:\d-])0\d{2,5}[\s/-]\d{3,}(?:[\s-]\d+)*(?![\d.:-])/gu, '[Telefon]')
  out = out.replace(/\b[A-ZÄÖÜ][\wäöüß.-]*(?:straße|str\.|weg|allee|platz|gasse|ring|damm)\s*\d{1,4}[a-z]?(?:,?\s*\d{5}\s+[A-ZÄÖÜ][\wäöüß-]+)?/gu, '[Adresse]')
  return out
}
