import test from 'node:test'
import assert from 'node:assert/strict'
import { latestMessage, meetingLink } from '../../../hub/runtime/mail-thread.ts'
import { parseInvite } from '../../../hub/runtime/ics.ts'
import { readMeetingMail } from '../../../hub/runtime/meeting-mail.ts'
import { inboxSuggestion } from '../../../hub/runtime/inbox.ts'
import { awaitsReply, replyPrompt } from '../../../hub/runtime/reply-mail.ts'

// Fiktive Mails (Max Mustermann, Musterhochschule).
const forwarded = { id: 'a1', from: 'Max Mustermann <max@uni.example>', subject: 'WG: Bachelorarbeit Anmeldung', text: [
  '________________________________', 'Von: Muster, Sabine', 'Gesendet: Dienstag, 1. Dezember 2026 08:13:46', 'An: Mustermann, Max', 'Betreff: AW: Bachelorarbeit Anmeldung', '',
  'Lieber Max,', '', 'gerne können Sie am 18.12. anmelden. Mein Vorschlag: Montag, 21.12. oder Mittwoch, 23.12.', '', '  * Wie sieht es bei Ihnen aus?', '', 'Viele Grüße', 'Sabine Muster', '',
  'Von: Mustermann, Max <max@uni.example>', 'Gesendet: Freitag, 27. November 2026 10:32', 'An: Muster, Sabine', 'Betreff: Bachelorarbeit Anmeldung', '',
  'Hallo Frau Muster,', 'wegen einiger Projektabgaben bin ich noch nicht so weit. Wäre ein Termin sinnvoll?'].join('\n') }

test('Aus Mail-Ketten zählt nur die neueste Nachricht', () => {
  const latest = latestMessage(forwarded.text)
  assert.match(latest, /^Lieber Max/u); assert.match(latest, /Wie sieht es bei Ihnen aus\?/u)
  assert.doesNotMatch(latest, /Projektabgaben|Gesendet|Betreff/u)
  assert.equal(latestMessage('Hi,\nklingt gut!\n\nAm Mo., 1. Dez. 2026 um 10:00 schrieb Max <max@example.org>:\n> alte Frage?'), 'Hi,\nklingt gut!')
  assert.equal(latestMessage('Thanks!\nOn Tue, Dec 1, 2026 at 4:05 PM Max wrote:\nold'), 'Thanks!')
  // Der zitierte eigene Text liefert keinen Fristvorschlag mehr.
  assert.equal(inboxSuggestion(forwarded), undefined)
})

test('Zahlungsdienste erzeugen keine Termin- oder Fristvorschläge', () => {
  assert.equal(inboxSuggestion({ from: 'service@paypal.example', subject: 'Sie zahlen Ihren Kauf innerhalb von 30 Tagen', text: 'Fällig am 30.12.2026' }), undefined)
  assert.equal(inboxSuggestion({ from: 'PayPal <service@paypal.de>', subject: 'Zahlung fällig', text: 'Fällig am 30.12.2026' }), undefined)
  assert.ok(inboxSuggestion({ from: 'Prof. Muster <muster@uni.example>', subject: 'Abgabe Hausarbeit', text: 'Abgabe bis 15.01.2027' }))
})

test('Teams-Einladung: Zeit aus dem Kalenderteil, Link klickbar, Zitate ignoriert', () => {
  const ics = ['BEGIN:VCALENDAR', 'METHOD:REQUEST', 'BEGIN:VEVENT', 'SUMMARY:Introduction call', 'DTSTART;TZID=Central Standard Time:20261203T100000',
    'DTEND;TZID=Central Standard Time:20261203T103000', 'LOCATION:Microsoft Teams Meeting', 'X-MICROSOFT-SKYPETEAMSMEETINGURL:https://teams.microsoft.com/l/meetup-join/19%3ameeting_x%40thread.v2/0', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const invite = parseInvite(ics)!
  assert.deepEqual([invite.date, invite.time, invite.end], ['2026-12-03', '17:00', '17:30'])
  const event = readMeetingMail({ subject: 'Introduction call Max', from: 'Muster, Anna <anna@firma.example>', at: '2026-12-01T21:07:20Z',
    text: 'Microsoft Teams meeting\nJoin: https://teams.microsoft.com/meet/123?p=abc\nMeeting ID: 271', invite })!
  assert.equal(event.date, '2026-12-03'); assert.equal(event.time, '17:00'); assert.equal(event.end, '17:30')
  assert.match(event.title, /Introduction call · Teams/u); assert.match(event.link ?? '', /^https:\/\/teams\.microsoft\.com\//u)
  assert.equal(readMeetingMail({ subject: 'x', from: 'a@firma.example', text: '', invite: { ...invite, cancelled: true } }), undefined)
  // Ohne Einladung: Uhrzeit nur aus zitiertem Kopf → kein falscher Termin.
  assert.equal(readMeetingMail({ subject: 'RE: International Internship', from: 'anna@firma.example', at: '2026-12-01T21:21:41Z',
    text: 'Hello Max,\nI just sent the invitation for Thursday.\n\nOn Tue, Dec 1, 2026 at 4:05 PM Max wrote:\nCall on Teams today at 4 pm?' }), undefined)
  assert.equal(meetingLink('Zoom: https://us02web.zoom.us/j/123456?pwd=x.'), 'https://us02web.zoom.us/j/123456?pwd=x')
})

test('Wartet auf Antwort: persönliche Frage ja, Newsletter und eigene Zitate nein; Vorschläge ohne Kontaktdaten', () => {
  const found = awaitsReply(forwarded)!
  assert.ok(found); assert.equal(found.sender, 'Muster, Sabine'); assert.doesNotMatch(found.excerpt, /Projektabgaben/u)
  assert.equal(awaitsReply({ id: 'n', from: 'newsletter@shop.example', subject: 'Angebote', text: 'Hallo,\nhaben Sie Lust auf Rabatte?' }), undefined)
  assert.equal(awaitsReply({ id: 'm', from: 'Anna <anna@firma.example>', subject: 'Info', text: 'Hallo Max,\nzur Info: das Büro ist morgen zu.\nGrüße' }), undefined)
  assert.ok(awaitsReply({ id: 'e', from: 'Anna <anna@firma.example>', subject: 'Call', text: 'Hello Max,\nare you available on Thursday at 5 pm CET? Please let me know.\nBest' }))
  const prompt = replyPrompt({ id: '1', mailId: 'x', subject: 'Termin', sender: 'Muster, Sabine', excerpt: 'Lieber Max, erreichbar unter 0171 1234567 oder sabine@uni.example. Wie sieht es aus?', receivedAt: null, suggestions: [] })
  assert.doesNotMatch(prompt, /0171 1234567|sabine@uni\.example/u)
})
