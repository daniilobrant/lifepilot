import test from 'node:test'
import assert from 'node:assert/strict'
import { Store } from '../../../hub/runtime/store.ts'
import { localReply } from '../../../hub/runtime/chat-local.ts'
import { newsCard, newsStale, newsWish } from '../../../hub/runtime/chat-news.ts'
import { loadNews, refreshNews, saveNews } from '../../../hub/runtime/news.ts'
import type { NewsBriefing } from '../../../hub/runtime/news-types.ts'

const briefing = (created: string, headline = 'Neue Batterien laden schneller') => ({ created, location: '', overview: '', missing: [], categories: { wirtschaft: [], politik: [], aktien: [], regional: [], sport: [],
  technik: [{ headline, summary: 'Kurz.', details: 'Lang.', source: 'Beispielblatt', url: 'https://example.com/a', published: null }] } }) as unknown as NewsBriefing

test('News questions are told apart from mails, depot and orders', () => {
  for (const text of ['News aktualisieren', 'Ey, aktualisier mal die News', 'Hol mir die neuesten Nachrichten', 'Kannst du die News updaten?'.replace('updaten', 'aktualisieren')]) assert.equal(newsWish(text), 'refresh', text)
  for (const text of ['Aktuelle News?', 'Was sind die News?', 'was gibts neues an nachrichten', 'Zeig mir die News von heute', 'Was gibt es Neues in der Technik?']) assert.equal(newsWish(text), 'show', text)
  for (const text of ['Gibt es News zur Bahn?', 'Was gibt es Neues in der Politik?', 'Was ist heute in der Welt passiert?', 'Was ist so los da draußen?']) assert.equal(newsWish(text), 'ask', text)
  for (const text of ['Schreib Max eine Nachricht', 'Gibt es neue Nachrichten im Posteingang?', 'Gibt es News zu meinem Depot?', 'Was steht heute an?', 'Was gibt es Neues bei meinen Bewerbungen?', 'Trag morgen um 20 Uhr Nachrichten schauen ein', 'Öffne die News', 'Mach mir einen Plan für Sport']) assert.equal(newsWish(text), null, text)
})

test('An old briefing is refreshed first, one from today answers at once', async () => {
  const store = new Store(':memory:', 'private')
  try {
    assert.equal(newsStale(store), true)
    saveNews(store, briefing('2026-01-02T08:00:00.000Z'))
    assert.equal(newsStale(store), true); assert.equal(localReply({ store, text: 'Aktuelle News?' }), null, 'Erst neue Meldungen holen')
    assert.equal(await refreshNews(store, '', async () => briefing(new Date().toISOString(), 'Frische Meldung')), '')
    assert.equal(newsStale(store), false); assert.equal(loadNews(store)!.categories.technik[0]!.headline, 'Frische Meldung')
    const answer = localReply({ store, text: 'Aktuelle News?' })!
    assert.deepEqual(answer.local.lines, ['Technik: Frische Meldung · Beispielblatt']); assert.match(answer.result.summary!, /^Stand heute, \d{2}:\d{2} Uhr\.$/u)
    assert.equal(await refreshNews(store, '', async () => { throw Error('Kontingent aufgebraucht.') }), 'Kontingent aufgebraucht.')
    assert.match(newsCard(store, 'News aktualisieren', 'Kontingent aufgebraucht.').result.summary!, /^Das Aktualisieren hat nicht geklappt\. Kontingent aufgebraucht\. Stand heute/u)
    assert.equal(loadNews(store)!.categories.technik[0]!.headline, 'Frische Meldung', 'Alte Meldungen bleiben')
  } finally { store.db.close() }
})
