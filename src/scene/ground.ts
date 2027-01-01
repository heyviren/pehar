// The shape of the ground. Everything that stands on it asks here how high it is.
import { SUNS } from './suns'
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const random = (seed: number) => () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const hash = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }
export const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v }
const ridged = (x: number, y: number, oct = 6) => { let s = 0, a = .5, w = 1; for (let i = 0; i < oct; i++) { const n = (1 - Math.abs(noise(x, y) * 2 - 1)) ** 1.25 * w; s += n * a; w = Math.min(1, n * 1.5); a *= .52; const t = x * 1.6 + y * 1.2; y = -x * 1.2 + y * 1.6 + 7.3; x = t + 3.1 } return s }
export const LAKE = -.62
/** Where the land meets the lake, as z for a given x. The hotel stands on a low headland. */
export const shore = (x: number) => 5.1 + 1.2 * Math.sin(x * .11 + 1) + .7 * Math.sin(x * .31) - 62 * smooth(34, 160, Math.abs(x))
export const path = (z: number) => -3.4 * smooth(9, 30, -z) + 9 * smooth(30, 80, -z)
const low = (x: number, z: number) => { const a = Math.atan2(z, x), near = (i: number, w: number) => { const d = Math.atan2(Math.sin(a - Math.atan2(SUNS[i].z, SUNS[i].x)), Math.cos(a - Math.atan2(SUNS[i].z, SUNS[i].x))); return Math.exp(-((d / w) ** 2)) }; return 1 - .88 * near(1, .34) - .55 * near(3, .3) }
export function height(x: number, z: number) {
  if (Math.abs(x) < 16.6 && z > -8.05 && z < 10.2) return -3      // the terrace stands here
  const d = shore(x) - z, r = Math.hypot(x, z)
  let h = -2.6 + 2.24 * smooth(-5, 1.3, d)
  if (d > 0) h += (noise(x * .22, z * .22) - .5) * .12 * smooth(1, 8, d) + 3.4 * (noise(x * .03 + 9, z * .03) - .25) * smooth(30, 90, d) * smooth(34, 90, r)
  const m = smooth(170, 470, r + 70 * (noise(x * .008 + 4, z * .008) - .5))
  return h + m * (6 + ridged(x * .0042 + 11.3, z * .0042 + 2.7, 5) * 92) * low(x, z) * (z > 0 ? .8 : 1)
}
