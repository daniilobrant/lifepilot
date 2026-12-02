import assert from 'node:assert/strict'
import test from 'node:test'
import { readSlotMail } from '../../../hub/runtime/slot-mail.ts'
import { decideInbox, inboxWindows, listInbox, scanTicketEvents } from '../../../hub/runtime/inbox.ts'
import { inboxWithLectureTargets } from '../../../hub/runtime/university-calendar.ts'
import { readInboxFeed } from '../../../hub/runtime/refresh-inbox.ts'
import { Store } from '../../../hub/runtime/store.ts'

const mail = {
  id: 'liste', from: 'st00000000@stud.hfwu.de', at: '2030-12-02T12:19:00Z', truncated: false, dates: [],
  subject: 'WG: [HfWU neo] [100-100: Data Science und KI (4 SWS) ] Feedback morgen',
  text: `________________________________
Von: "Prof. Dr. Beispiel"
Gesendet: Montag, 2. Dezember 2030 13:19:01
An: Mustermann, Max
Betreff: [HfWU neo] [100-100: Data Science und KI (4 SWS) ] Feedback morgen

Hi zusammen,

Morgen kommt Ihr ja nur des Feedback wegens vorbei. Daher meine Bitte seid ca. 20 Min vor Beginn des Termins da:

Anna - 11:00
Max - 11:30
Marija - 11:45

Hg,
Alex`,
}

test('Terminliste: nur die eigene Zeile, Vorlauf und Ende bis zum nächsten Platz', () => {
  const event = readSlotMail(mail)
  assert.equal(event?.date, '2030-12-03')
  assert.equal(event?.time, '11:10')
  assert.equal(event?.end, '11:45')
  assert.equal(event?.title, 'Feedback · Data Science und KI')
  assert.doesNotMatch(JSON.stringify(event), /Anna|Marija/u)
  assert.equal(readSlotMail({ ...mail, text: mail.text.replace('Max - 11:30\n', '') }), undefined)
  assert.equal(readSlotMail({ ...mail, mailingList: true } as never), undefined)
})

test('Terminvorschlag kennt die reguläre Vorlesung und meldet die Überschneidung vor dem Eintragen', async () => {
  const store = new Store(':memory:')
  try {
    const lecture = store.workspace.add(null, { title: 'KI & Data Science Vorlesung', kind: 'appointment', category: 'university', detail: '', date: '2030-12-03' }, 'ui')
    store.workspace.addSchedule(lecture.id, 'slot', '2030-12-03T08:45:00.000Z', '2030-12-03T12:00:00.000Z', 'ui')
    assert.equal(scanTicketEvents(store, [mail], 'konto', '2030-12-02'), 1)
    const [proposal] = await inboxWithLectureTargets(store, undefined)
    assert.equal(proposal.lecture?.title, 'KI & Data Science Vorlesung')
    const windows = inboxWindows(store, proposal.id)
    assert.equal(windows.length, 1)
    const asked = store.calendarConfirmations.check('k', windows, undefined)
    assert.equal(asked?.conflicts[0]?.title, 'KI & Data Science Vorlesung')
    assert.throws(() => decideInbox(store, proposal.id, 'accept', 'ui'), /überschneidet/u)
    assert.equal(store.calendarConfirmations.check('k', windows, asked?.token), undefined)
    assert.equal(decideInbox(store, proposal.id, 'accept', 'ui', undefined, true).state, 'accepted')
    assert.equal(listInbox(store)[0].state, 'accepted')
  } finally { store.db.close() }
})

test('Wichtige Nachrichten: Menschen mit Anzeigenamen bleiben dabei', async () => {
  const feed = await readInboxFeed({ recentInbox: async () => ({ account: 'a', next: null, mails: [
    mail, { id: 'p', from: 'Prof. Weber <weber@hfwu.de>', subject: 'Feedback zu deiner Präsentation', text: 'Hallo Max, hier mein Feedback zur Präsentation.', at: '2030-12-01T10:00:00Z', truncated: false, dates: [] },
  ] }) } as never, false)
  assert.deepEqual(feed.messages.filter(item => item.important && item.person).map(item => item.id).sort(), ['liste', 'p'])
  const listed = feed.messages.find(item => item.id === 'liste')
  assert.equal(listed?.course, 'Data Science und KI')
  assert.equal(listed?.subject, 'Feedback morgen')
})
