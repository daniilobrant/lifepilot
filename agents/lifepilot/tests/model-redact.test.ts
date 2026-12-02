import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scrubSecrets, maskContact } from '../../../hub/runtime/model-redact.ts'

test('scrubSecrets entfernt Tokens, IBAN und Kartennummern', () => {
  const out = scrubSecrets('Authorization: Bearer abcdefghijklmnop1234567890 IBAN DE89 3704 0044 0532 0130 00 Karte 4111 1111 1111 1111 ' + 'tok' + 'en=geheim12345678 ya' + '29.a0AfH6SMBxxxxxxxxxxxxxxxxxxxx')
  assert.doesNotMatch(out, /abcdefghijklmnop|3704|4111|geheim12345678|ya29\.a0/)
})
test('scrubSecrets lässt normale Texte und Datumsangaben stehen', () => {
  const text = 'Treffen am 12.03.2026 um 14:30, Rechnung 20260312 über 49,90 Euro.'
  assert.equal(scrubSecrets(text), text)
})
test('maskContact maskiert Mail, Telefon, Adresse', () => {
  const out = maskContact('max@example.com, +49 170 1234567, 07123 456789, Musterstraße 12, 70173 Stuttgart')
  assert.doesNotMatch(out, /max@|1234567|456789|Musterstraße/)
  assert.match(maskContact('prof@hfu.de', { keepEmailDomain: true }), /@hfu\.de/)
})
test('maskContact lässt Daten und Zeiten unberührt', () => {
  const text = 'Frist 2026-12-01, 12.03.2026 14:30 Uhr, Zeitraum 03/2024 - 09/2025'
  assert.equal(maskContact(text), text)
})

test('scrubSecrets entfernt Matrikelnummer und Geburtsdatum, lässt Noten und Credits stehen', () => {
  const out = scrubSecrets('Matrikelnummer: 1234567, Geburtsdatum: 03.04.2001, Statistik 6 ECTS Note 1,7, Mat.-Nr. 7654321')
  assert.doesNotMatch(out, /1234567|7654321|03\.04\.2001/)
  assert.match(out, /Statistik 6 ECTS Note 1,7/)
})
