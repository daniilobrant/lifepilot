import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { areas, buildSnapshot } from '../../../hub/runtime/mobile-snapshot.ts'
import { optIn } from '../../../hub/runtime/mobile-areas.ts'
import { applyPhoneOps, type SyncMemory } from '../../../hub/runtime/mobile-sync.ts'
import { Store } from '../../../hub/runtime/store.ts'
import { loadUni, saveUni } from '../../../hub/runtime/uni.ts'
import { emptyUniCalc, gradeTrend, type UniModule } from '../../../hub/runtime/uni-calc.ts'

const course = (id: string, semester: number, grade: number | null, more: Partial<UniModule> = {}): UniModule =>
  ({ id, name: 'Kurs ' + id, ects: 5, group: 'g1', semester, grade, graded: true, elective: false, planned: null, replaced: false, average: false, passed: false, ...more })
const plan = () => ({ ...emptyUniCalc(), university: 'GEHEIM-HOCHSCHULE', program: 'GEHEIM-STUDIENGANG', regulation: 'GEHEIM-ORDNUNG', notes: ['GEHEIM-NOTIZ'], startTerm: 'WS 2024',
  modules: [course('a', 1, 2), course('b', 2, 1), course('c', 2, null, { planned: 3.3 }), course('d', 3, null, { graded: false, passed: true })] })
const memory = (): SyncMemory => ({ done: [], ids: {} })

test('Notenverlauf: Schnitt je Semester und gesamt, Semester ohne Note fehlen', () => {
  assert.deepEqual(gradeTrend(plan()).map(p => [p.semester, p.average, p.total]), [[1, 2, 2], [2, 1, 1.5]])
})

test('Unirechner am iPhone: anfangs aus, nur Kurse und Noten, keine Angaben zur Hochschule', () => {
  assert.ok(optIn.includes('uni'))
  const store = new Store(':memory:', 'private')
  saveUni(store, plan(), 0)
  assert.equal('uni' in buildSnapshot(store, areas.filter(area => !optIn.includes(area)), new Date()), false)
  const { uni } = buildSnapshot(store, ['uni'], new Date())
  assert.doesNotMatch(JSON.stringify(uni), /GEHEIM|planned|3,3/u)
  assert.deepEqual(uni.semesters[0].courses[0], { id: 'a', edit: true, name: 'Kurs a', ects: 5, grade: '2,0', passed: false })
  assert.equal(uni.semesters[2].courses[0].edit, false)
})

test('Note vom iPhone: eintragen, Widerspruch vormerken, ohne Freigabe ablehnen', () => {
  const store = new Store(':memory:', 'private'), grade = (id: string) => loadUni(store).data.modules.find(m => m.id === id)?.grade
  saveUni(store, plan(), 0)
  const op = (id: string, value: string, was: string) => ({ op: randomUUID(), type: 'uni.grade', id, grade: value, was })
  assert.equal(applyPhoneOps(store, [op('c', '1,7', '')], memory()).applied, 1)
  assert.equal(grade('c'), 1.7)
  const mem = memory(), clash = applyPhoneOps(store, [op('a', '3,0', '1,0')], mem)
  assert.equal(clash.conflicts, 1); assert.equal(mem.conflicts?.length, 1); assert.equal(grade('a'), 2)
  assert.equal(applyPhoneOps(store, [op('a', '9,9', '2,0'), op('d', '1,0', '')], memory()).skipped.length, 2)
  assert.equal(applyPhoneOps(store, [op('a', '1,0', '2,0')], memory(), ['shop']).applied, 0)
  assert.equal(grade('a'), 2)
})

test('Look ohne Verbindung: die Teile reisen mit und werden geprüft', () => {
  const store = new Store(':memory:', 'private'), seen: unknown[] = [], hooks = { saveLook: (...args: unknown[]) => { seen.push(args) } }
  const proposal = randomUUID(), pieces = [randomUUID(), randomUUID()]
  applyPhoneOps(store, [{ op: randomUUID(), type: 'look.save', proposal, pieces, occasion: 'Büro', style: 'Schlicht' }], memory(), undefined, hooks)
  applyPhoneOps(store, [{ op: randomUUID(), type: 'look.save', proposal }], memory(), undefined, hooks)
  assert.deepEqual(seen, [[proposal, { pieces, occasion: 'Büro', style: 'Schlicht' }], [proposal, undefined]])
  assert.equal(applyPhoneOps(store, [{ op: randomUUID(), type: 'look.save', proposal, pieces: ['../x', 1] }], memory(), undefined, hooks).applied, 0)
})

test('Abteilungen reisen mit, damit neue Artikel auch offline richtig stehen', () => {
  const { shop } = buildSnapshot(new Store(':memory:', 'private'), ['shop'], new Date())
  const of = (name: string) => Object.keys(shop.names).find(id => shop.names[id].some((entry: string[]) => entry[0] === name))
  assert.deepEqual(['bananen', 'milch', 'tiefkuhlpizza', 'zahnpasta'].map(of), ['produce', 'dairy', 'frozen', 'care'])
})
