import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Store } from '../../../hub/runtime/store.ts'
import { changeTrip, previewTrip, removeSavedTrip, saveTrip, trip } from '../../../hub/runtime/trips.ts'
import { findTravelPictures, type TravelPicture } from '../../../hub/connectors/travel-pictures.ts'
import { completeTripMedia, loadTripMedia, missingPictures, travelPicture, tripMedia } from '../../../hub/runtime/trip-media.ts'
import { chatPhrases, savePhrases, tripPhrases } from '../../../hub/runtime/trip-phrases.ts'
import { addTripDocument, tripDocuments } from '../../../hub/runtime/trip-documents.ts'
import { readBookingMail, reservationsFromMarkup } from '../../../hub/runtime/booking-mail.ts'
import { openMailBookings, scanBookingMails } from '../../../hub/runtime/trip-mail.ts'
import { activitySymbol, emergencyNumber, splitActivity, tipFact, tipSymbol } from '../../../hub/runtime/trip-symbols.ts'
import { buildSnapshot } from '../../../hub/runtime/mobile-snapshot.ts'

const today = '2027-01-01'
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)])
function withStore(run: (store: Store, id: string) => void | Promise<void>) {
  return async () => {
    const folder = mkdtempSync(join(tmpdir(), 'lifepilot-extras-')), store = new Store(join(folder, 'memory.sqlite3'))
    try { await run(store, saveTrip(store, previewTrip({ destination: 'Lissabon, Portugal', departure: 'Musterstadt', start: '2027-05-06', end: '2027-05-10', people: 2, interests: '', transport: 'rail' }).id).id) }
    finally { store.db.close(); rmSync(folder, { recursive: true, force: true }) }
  }
}
const json = (value: unknown) => new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } })
const info = (name: string) => ({ title: 'File:' + name, imageinfo: [{ thumburl: 'https://thumb.wikimedia.org/' + name, descriptionurl: 'https://commons.wikimedia.org/wiki/File:' + name, mime: 'image/jpeg',
  extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Artist: { value: '<a href="x">Erika Muster</a>' } } }] })

test('Pictures come only from Wikimedia, near the destination, with author and licence', async () => {
  const asked: string[] = [], got = new Map<string, TravelPicture | null>()
  await findTravelPictures([
    { id: 'city', kind: 'city', name: 'Lissabon', place: 'Lissabon, Portugal', wiki: 'Lisbon' },
    { id: 'turm', kind: 'sight', name: 'Torre de Belém', place: 'Lissabon, Portugal', wiki: 'Belém Tower' },
    { id: 'fern', kind: 'sight', name: 'Alfama', place: 'Lissabon, Portugal', wiki: 'Alfama' }], AbortSignal.timeout(5000), (id, picture) => { got.set(id, picture) },
  (async (input: URL | string) => {
    const url = new URL(String(input)); asked.push(url.hostname)
    if (url.hostname === 'thumb.wikimedia.org') return new Response(jpeg)
    if (url.searchParams.get('prop') === 'imageinfo') return json({ query: { pages: url.searchParams.get('titles')!.split('|').map(name => info(name.replace('File:', ''))) } })
    if (url.searchParams.get('titles')) return json({ query: { pages: [{ title: 'Lisbon', pageimage: 'Stadt.jpg', coordinates: [{ lat: 38.7, lon: -9.1 }] }, { title: 'Belém Tower', pageimage: 'Turm.jpg', coordinates: [{ lat: 38.69, lon: -9.2 }] },
      { title: 'Alfama', pageimage: 'Anderswo.jpg', coordinates: [{ lat: 10, lon: 10 }] }] } })
    return json({ query: { pages: [] } })
  }) as unknown as typeof fetch, 0)
  assert.equal(got.get('turm')?.author, 'Erika Muster'); assert.equal(got.get('turm')?.license, 'CC BY 4.0')
  assert.ok(got.get('city')); assert.equal(got.get('fern'), null, 'gleichnamiger Ort am anderen Ende der Welt')
  assert.ok(asked.every(host => /(?:^|\.)(?:wikipedia|wikimedia)\.org$/u.test(host)))
})

test('A place without a title picture and dishes use the Commons category, and a busy search is not a missing picture', async () => {
  const got: string[] = []
  await assert.rejects(findTravelPictures([
    { id: 'city', kind: 'city', name: 'Lissabon', place: 'Lissabon', wiki: 'Lisbon', known: true },
    { id: 'platz', kind: 'sight', name: 'Musterplatz', place: 'Lissabon', wiki: 'Musterplatz' },
    { id: 'fern', kind: 'sight', name: 'Fernplatz', place: 'Lissabon', wiki: 'Fernplatz' },
    { id: 'halle', kind: 'sight', name: 'Musterhalle', place: 'Lissabon' },
    { id: 'offen', kind: 'sight', name: 'Ohne Stadt', place: 'Lissabon' },
    { id: 'essen', kind: 'food', name: 'Mustersuppe', place: 'Lissabon' }], AbortSignal.timeout(5000), (id, picture) => { got.push(id + ':' + picture?.title) },
  (async (input: URL | string) => { const url = new URL(String(input)), category = url.searchParams.get('cmtitle')?.replace('Category:', '')
    if (url.hostname === 'thumb.wikimedia.org') return new Response(jpeg)
    if (url.searchParams.get('generator')) return json({ error: { code: 'cirrussearch-too-busy-error' } })
    if (category) return json({ query: { categorymembers: ['Anderes.jpg', category + ' von der Brücke aus.jpg', category + ' 1.jpg', category + ' Karte.png', 'Musterhalle in Lisbon.jpg'].map(title => ({ title: 'File:' + title })) } })
    if (url.searchParams.get('prop') === 'imageinfo') return json({ query: { pages: url.searchParams.get('titles')!.split('|').map(name => info(name.replace('File:', ''))) } })
    return json({ query: { pages: [{ title: 'Lisbon', pageimage: 'Stadt.jpg', coordinates: [{ lat: 38.7, lon: -9.1 }] }, { title: 'Musterplatz', coordinates: [{ lat: 38.71, lon: -9.14 }] }, { title: 'Fernplatz', coordinates: [{ lat: 10, lon: 10 }] }] } })
  }) as unknown as typeof fetch, 0))
  assert.deepEqual(got.sort(), ['essen:Mustersuppe 1.jpg', 'halle:Musterhalle in Lisbon.jpg', 'platz:Musterplatz 1.jpg'])
})

test('Found pictures are delivered before slow searches and survive a failing search', async () => {
  const got: string[] = []
  await assert.rejects(findTravelPictures([{ id: 'turm', kind: 'sight', name: 'Torre', place: 'Lissabon', wiki: 'Torre' }, { id: 'offen', kind: 'sight', name: 'Unbekannt', place: 'Lissabon' }], AbortSignal.timeout(5000), id => { got.push(id) },
    (async (input: URL | string) => { const url = new URL(String(input))
      if (url.hostname === 'thumb.wikimedia.org') return new Response(jpeg)
      if (url.searchParams.get('generator')) return new Response('nein', { status: 500 })
      if (url.searchParams.get('prop') === 'imageinfo') return json({ query: { pages: [info('Turm.jpg')] } })
      return json({ query: { pages: [{ title: 'Torre', pageimage: 'Turm.jpg', coordinates: [{ lat: 38.69, lon: -9.2 }] }] } }) }) as unknown as typeof fetch, 0))
  assert.deepEqual(got, ['turm'])
})

test('Sights, dishes and pictures are stored per trip and vanish with it', withStore(async (store, id) => {
  const sights = ['Turm', 'Kloster', 'Burg', 'Markt', 'Park', 'Museum'].map((name, i) => ({ name: name + ' Muster', text: 'Kurzer Satz.', kind: 'Wahrzeichen', minutes: 60, area: 'Mitte', top: i < 2, wiki: name }))
  await loadTripMedia(store, id, (async (_prompt: string, _schema: unknown, _signal: unknown, read: (raw: unknown) => unknown) => ({ result: read({ city: 'Lisbon', sights, dishes: [] }) })) as never,
    { find: async (wishes, _signal, found) => { for (const wish of wishes) found(wish.id, { title: wish.name + '.jpg', page: 'https://commons.wikimedia.org/x', author: 'Erika Muster', license: 'CC BY 4.0', licenseUrl: '', photo: jpeg }) } })
  const media = tripMedia(store, trip(store, id))
  assert.equal(media.sights.length, 6); assert.ok(media.city); assert.ok(media.sights.every(sight => sight.picture?.author === 'Erika Muster'))
  assert.ok(travelPicture(store, media.city!.id))
  const key = 't-' + media.sights[0]!.picture!.id, phone = buildSnapshot(store, ['travel'], new Date('2027-01-01T10:00:00Z'), { pictures: { [key]: 'data:image/jpeg;base64,x' }, separatePictures: ['travel'] }) as { travel: { sights: { picture: string }[], credits: { author: string }[] }[] }
  assert.equal(phone.travel[0]!.sights[0]!.picture, 'pic:' + key); assert.equal(phone.travel[0]!.credits[0]!.author, 'Erika Muster')
  removeSavedTrip(store, id)
  assert.equal(store.db.prepare('SELECT count(*) n FROM trip_sights').get()!.n, 0)
}))

test('Phrases keep one line each, chat answers reuse the format and duplicates stay out', withStore((store, id) => {
  const read = chatPhrases('Danke | Obrigado | [o-bri-GA-du]\nkaputt\nBitte | Por favor | pur fa-WOR')
  assert.deepEqual(read.map(entry => entry.original), ['Obrigado', 'Por favor']); assert.equal(read[0]!.pronunciation.includes('['), false)
  assert.equal(savePhrases(store, id, 'Übersetzt', read).length, 2); assert.equal(savePhrases(store, id, 'Übersetzt', read).length, 0)
  assert.equal(tripPhrases(store, id).length, 2)
}))

test('Documents accept only PDF and photos, stay with their booking and never reach the phone', withStore((store, id) => {
  const saved = changeTrip(store, id, trip(store, id).revision, { kind: 'booking', booking: { kind: 'stay', name: 'Hotel Muster', date: '2027-05-06', until: '2027-05-10', time: '15:00', location: 'Musterweg 1', reference: 'GEHEIM123', status: 'confirmed' } })
  const booking = saved.bookings[0]!.id
  assert.throws(() => addTripDocument(store, id, booking, 'böse.pdf', Buffer.from('<script>alert(1)</script>')))
  addTripDocument(store, id, booking, 'Beleg Muster.pdf', Buffer.from('%PDF-1.4 Muster'))
  assert.equal(tripDocuments(store, id).length, 1)
  const phone = JSON.stringify(buildSnapshot(store, ['travel'], new Date('2027-01-01T10:00:00Z'), {}))
  assert.equal(phone.includes('GEHEIM123'), false); assert.equal(phone.includes('Beleg Muster'), false); assert.ok(phone.includes('Hotel Muster'))
  changeTrip(store, id, trip(store, id).revision, { kind: 'booking-remove', item: booking })
  assert.equal(tripDocuments(store, id).length, 0)
}))

const stay = (reference: string, from = '6. Mai 2027', to = '10. Mai 2027') => ({ from: 'Buchung <noreply@booking.com>', subject: 'Ihre Buchung ist bestätigt: Hotel Muster',
  text: `Bestätigungsnummer: ${reference}\nAnreise Donnerstag, ${from} (15:00 - 22:00)\nAbreise Montag, ${to} (bis 11:00)\nLage\n1100-053 Lissabon, Portugal Rua Exemplo, 7\nTelefon +351 000` })
test('A lodging confirmation is read locally: dates, check-in, address and number', () => {
  const read = readBookingMail(stay('1234567890'))!.bookings[0]!
  assert.deepEqual([read.kind, read.name, read.date, read.until, read.time, read.location, read.reference], ['stay', 'Hotel Muster', '2027-05-06', '2027-05-10', '15:00', 'Rua Exemplo, 7, 1100-053 Lissabon, Portugal', '1234567890'])
  assert.equal(readBookingMail({ from: 'x@example.org', subject: 'Angebote für deinen Urlaub', text: 'Anreise 06.05.2027\nAbreise 10.05.2027' }), undefined)
})
test('Flights are read from Ryanair text and from schema.org markup', () => {
  const read = readBookingMail({ from: 'Ryanair <itinerary@ryanair.com>', subject: 'Ryanair Reisebestätigung', text: 'Reservierung: ABC123 Nach Lissabon FR1234 Musterstadt - Lissabon 06/05/2027 Abflugzeit - 13:20 Nach Musterstadt FR4321 Lissabon - Musterstadt 10/05/2027 Abflugzeit - 18:05' })!
  assert.deepEqual(read.bookings.map(entry => [entry.kind, entry.date, entry.time]), [['transport', '2027-05-06', '13:20'], ['transport', '2027-05-10', '18:05']])
  const [train] = reservationsFromMarkup(`<script type="application/ld+json">{"@type":"TrainReservation","reservationNumber":"XY12","reservationFor":{"trainNumber":"ICE 5","departureTime":"2027-05-06T08:15:00+02:00","departureStation":{"name":"Musterstadt Hbf"},"arrivalStation":{"name":"Beispiel Hbf"}}}</script>`)
  assert.deepEqual([train!.origin, train!.location, train!.time], ['Musterstadt Hbf', 'Beispiel Hbf', '08:15'])
})
test('Confirmed bookings land in the only matching trip once, others wait, cancellations count in any order', withStore((store, id) => {
  assert.deepEqual(scanBookingMails(store, [stay('1234567890')], 'konto', today), { found: 1, added: 1 })
  assert.deepEqual(scanBookingMails(store, [stay('1234567890')], 'konto', today), { found: 0, added: 0 })
  assert.equal(trip(store, id).bookings[0]!.source, 'mail')
  scanBookingMails(store, [stay('2222222222', '6. Juli 2027', '9. Juli 2027')], 'konto', today)
  assert.equal(openMailBookings(store, today).length, 1); assert.equal(trip(store, id).bookings.length, 1)
  const cancel = (reference: string) => ({ from: 'x@booking.com', subject: 'Ihre Buchung wurde storniert', text: 'Bestätigungsnummer: ' + reference })
  scanBookingMails(store, [cancel('1234567890')], 'konto', today)
  assert.equal(trip(store, id).bookings[0]!.status, 'cancelled')
  assert.equal(scanBookingMails(store, [cancel('3333333333'), stay('3333333333')], 'konto', today).added, 0, 'Neueste Mail zuerst')
}))

test('Symbols: emergency number, facts and short day points', () => {
  assert.equal(emergencyNumber([{ topic: 'Sicherheit', content: { sections: [{ items: [{ title: 'Notruf 112' }] }] } }]), '112')
  assert.deepEqual(tipFact('Leitungswasser ist trinkbar'), { label: 'Leitungswasser', value: 'Trinkbar' })
  assert.equal(tipSymbol('Apps & Transport', 'Metro und Tram'), 'train'); assert.equal(activitySymbol('Abendessen in der Altstadt'), 'food')
  const [first, rest] = splitActivity('Spaziergang durch die Altstadt bis zum Ufer. Im Januar wird es früh dunkel, nutzt also das Tageslicht und nehmt einen Schirm mit, falls es regnet.')
  assert.equal(first, 'Spaziergang durch die Altstadt bis zum Ufer.'); assert.ok(rest.startsWith('Im Januar'))
})

test('Every saved trip gets its pictures without being opened, failed ones are tried again later', withStore(async (store, id) => {
  const other = saveTrip(store, previewTrip({ destination: 'Musterstadt', departure: 'Beispielort', start: '2027-06-06', end: '2027-06-08', people: 1, interests: '', transport: 'rail' }).id).id
  let fail = true, runs = 0
  const find: typeof findTravelPictures = async (wishes, _signal, found) => { runs++; for (const wish of wishes) if (!wish.known) found(wish.id, { title: wish.name + '.jpg', page: 'https://commons.wikimedia.org/x', author: 'Erika Muster', license: 'CC BY 4.0', licenseUrl: '', photo: jpeg }); if (fail) { store.db.exec('DELETE FROM travel_pictures'); throw new Error('beschäftigt') } }
  const now = Date.parse('2027-05-01T10:00:00Z'), sweep = (minutes: number, first = false) => completeTripMedia(store, '2027-05-20', undefined, { find, now: now + minutes * 60_000, first })
  await sweep(0, true); assert.equal(runs, 2)
  fail = false
  await sweep(5); assert.equal(runs, 2, 'nicht sofort erneut fragen')
  await sweep(11); assert.equal(runs, 4)
  for (const entry of [id, other]) { assert.ok(tripMedia(store, trip(store, entry)).city); assert.equal(missingPictures(store, trip(store, entry)).length, 0) }
  await sweep(60); assert.equal(runs, 4, 'fertig heißt fertig')
}))

test('A busy search does not stop the other pictures, and dishes are looked up in the local language', async () => {
  const got: string[] = [], hosts = new Set<string>()
  await assert.rejects(findTravelPictures(['Erstes Gericht', 'Zweites Gericht', 'Regionalsuppe'].map(name => ({ id: name, kind: 'food' as const, name, place: 'Lissabon, Portugal', local: 'pt' })), AbortSignal.timeout(5000), (id, picture) => { if (picture) got.push(id) },
    (async (input: URL | string) => { const url = new URL(String(input)), search = url.searchParams.get('gsrsearch') ?? ''; hosts.add(url.hostname)
      if (url.hostname === 'thumb.wikimedia.org') return new Response(jpeg)
      if (search.startsWith('Erstes')) return json({ error: { code: 'cirrussearch-too-busy-error' } })
      if (search) return json({ query: { pages: [{ title: 'Zweites Gericht', index: 1, pageimage: 'Zwei.jpg' }] } })
      if (url.searchParams.get('prop') === 'imageinfo') return json({ query: { pages: url.searchParams.get('titles')!.split('|').map(name => info(name.replace('File:', ''))) } })
      return json({ query: { pages: url.hostname.startsWith('pt.') ? [{ title: 'Regionalsuppe', pageimage: 'Suppe.jpg' }] : [] } }) }) as unknown as typeof fetch, 0))
  assert.deepEqual(got.sort(), ['Regionalsuppe', 'Zweites Gericht']); assert.ok(hosts.has('pt.wikipedia.org'))
})
