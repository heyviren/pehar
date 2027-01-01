import test from 'node:test'
import assert from 'node:assert/strict'
import { WATCHES, addDays, choose, chosen, clock, emptyPicks, fromHash, rupees, toHash, total } from './stay.ts'
import { weights } from './hours.ts'
test('a fresh stay has a way in and a bed', () => { assert.deepEqual(chosen(emptyPicks()).map(o => o.id), ['road', 'suite', 'late']); assert.equal(total(emptyPicks()), 28000) })
test('choosing adds, choosing again removes', () => { let p = choose(emptyPicks(), 'pool', 'diyas'); assert.equal(total(p), 30400); p = choose(p, 'pool', 'massage'); assert.equal(total(p), 33200); p = choose(p, 'pool', 'massage'); assert.equal(total(p), 28000) })
test('the bed cannot be removed, only changed', () => { let p = choose(emptyPicks(), 'sleep', 'suite'); assert.equal(p.sleep, 'suite'); p = choose(p, 'sleep', 'starbed'); assert.equal(total(p), 34000); p = choose(p, 'sleep', 'starbed'); assert.equal(p.sleep, 'suite') })
test('unknown choices are ignored', () => { assert.deepEqual(choose(emptyPicks(), 'pool', 'bath'), emptyPicks()); assert.deepEqual(choose(emptyPicks(), 'x', 'y'), emptyPicks()); assert.deepEqual(fromHash('#<b>.__proto__.'), emptyPicks()) })
test('a day survives being shared', () => { let p = emptyPicks(); for (const q of WATCHES) p = { ...p, [q.id]: q.options[0].id }; assert.deepEqual(fromHash(toHash(p)), p); assert.deepEqual(fromHash(toHash(emptyPicks())), emptyPicks()) })
test('the plan runs in time order', () => { let p = emptyPicks(); for (const q of WATCHES) p = { ...p, [q.id]: q.options.at(-1)!.id }; const t = chosen(p).map(o => o.at); assert.deepEqual(t, [...t].sort((a, b) => a - b)) })
test('clock', () => { assert.deepEqual([15, 16.5, 24, 27, 31.25, 36, 39].map(clock), ['3 pm', '4:30 pm', '12 am', '3 am', '7:15 am', '12 pm', '3 pm']); assert.equal(clock(23.9999), '12 am') })
test('rupees group the Indian way', () => assert.equal(rupees(128000), '₹1,28,000'))
test('dates cross months and years', () => { assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2028-02-28', 1), '2028-02-29') })
test('there is always light', () => { for (let h = 14; h <= 40; h += .1) { const s = weights(h).reduce((a, b) => a + b); assert.ok(s > .95 && s < 1.6, `${h}: ${s}`) } })
