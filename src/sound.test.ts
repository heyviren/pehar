import test from 'node:test'
import assert from 'node:assert/strict'
import { BEDS, mix } from './sound.ts'
const loud = (m: Record<string, number>) => Object.entries(m).sort((a, b) => b[1] - a[1])[0][0]
test('each place is led by its own sound', () => { assert.equal(loud(mix(1, 15)), 'lake'); assert.equal(loud(mix(4, 20.75)), 'fire'); assert.equal(loud(mix(5, 24)), 'crickets'); assert.equal(loud(mix(8, 35)), 'drips') })
test('crickets never sing at noon and birds never at midnight', () => { assert.equal(mix(1, 15).crickets, 0); assert.equal(mix(5, 24).birds, 0) })
test('walls quieten the lake', () => assert.ok(mix(2, 16.5).lake < mix(1, 15).lake / 2))
test('no level is ever wild', () => { for (let s = 0; s <= 9; s += .05) { const m = mix(s, 14.4 + s * 2.7); for (const b of BEDS) assert.ok(m[b] >= 0 && m[b] <= 1, `${b} ${m[b]} at ${s}`) } })
