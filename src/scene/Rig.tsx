import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as T from 'three'
import { hourAt, live, reduced, STATIONS, useStay } from '../state'
import { weights } from '../hours'
import { UNMIRRORED } from './Land'
type V = [number, number, number]
// s, where the eye is, what it looks at, field of view. Whole numbers are where a watch holds still; the rest is the walk between.
const PATH: [number, V, V, number][] = [
  [0, [0, 2.3, 40], [0, 10.3, 0], 40], [1, [-1.0, 1.8, 31.2], [1.9, 2.0, 8], 48],
  [1.3, [0, 1.75, 14], [0, 1.9, -4], 50], [1.55, [-.4, 1.7, .6], [1.8, 1.5, -4], 56], [1.72, [1.6, 1.65, -2.7], [7, 1.4, -4], 58], [1.86, [5, 1.65, -3.1], [10, 1.1, -5], 58], [2, [5.9, 1.68, -2.0], [10.7, .85, -5.7], 56],
  [2.3, [6.5, 1.65, -.6], [9, 1, 6], 56], [2.55, [7.4, 1.6, 2], [6, 1, 8], 54], [3, [15.7, 1.5, 9.5], [1.5, 1.2, 2.7], 50],
  [3.45, [5, 2.5, 13.2], [-3, 1.4, 0], 50], [4, [-2.1, 1.55, 9.0], [-8.4, .85, 3.6], 50],
  [4.45, [2.5, 6.6, 12.5], [5, 4, 0], 50], [5, [14.9, 5.95, 1.5], [8.8, 4.75, -5.2], 52],
  [5.5, [14, 5.7, 1], [8.6, 7, -9], 54], [6, [13.2, 5.1, .9], [9.2, 11.2, -14], 64],
  [6.35, [9.7, 5.6, 4.5], [9.7, 3, -4], 52], [6.7, [9.75, 1.9, 3.4], [9.8, 1.2, -5], 50], [7, [7.3, 1.62, -1.7], [11.1, .72, -6.3], 54],
  [7.25, [5.9, 1.65, -3.0], [-2, 1.3, -3.4], 56], [7.5, [0, 1.65, -2.6], [-8, 1.2, -4], 56], [7.75, [-4.3, 1.62, -3.9], [-10, .9, -4.3], 58], [8, [-5.7, 1.6, -1.35], [-11, .35, -5.3], 60],
  [8.4, [-6.5, 1.8, 3], [-4, 1.8, 10], 54], [8.75, [-6, 2.2, 24], [0, 2, 6], 46], [9, [-12, 2.4, 40], [1, 3.2, 0], 36]]
const S = PATH.map(k => k[0]), D = PATH.map(k => [...k[1], ...k[2], k[3]])
/** Smooth through every point, and at rest at every whole number. */
const M = D.map((_, i) => Number.isInteger(S[i]) || !i || i === D.length - 1 ? D[i].map(() => 0) : D[i].map((_, j) => { const a = (D[i][j] - D[i - 1][j]) / (S[i] - S[i - 1]), b = (D[i + 1][j] - D[i][j]) / (S[i + 1] - S[i]); return a * b <= 0 ? 0 : 2 * a * b / (a + b) }))
export function pose(s: number, out: number[]) {
  let i = 0; while (i < S.length - 2 && s > S[i + 1]) i++
  const h = S[i + 1] - S[i], t = Math.min(1, Math.max(0, (s - S[i]) / h)), a = t * t * t, b = t * t, h1 = 2 * a - 3 * b + 1, h2 = a - 2 * b + t, h3 = -2 * a + 3 * b, h4 = a - b
  for (let j = 0; j < 7; j++) out[j] = h1 * D[i][j] + h2 * h * M[i][j] + h3 * D[i + 1][j] + h4 * h * M[i + 1][j]
  return out
}
// indoors the eye opens up, as it does in life
const EV: [number, number][] = [[0, .95], [1, .95], [1.5, 1.1], [2, 3.7], [2.5, 1.6], [3, 1.05], [3.6, 1.5], [4, 2.0], [5, 2.7], [6, 2.2], [6.6, 1.3], [7, 2.6], [7.5, 1.9], [8, 2.8], [8.45, 1.15], [9, .95]]
const ev = (s: number) => { let i = 0; while (i < EV.length - 2 && s > EV[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (s - EV[i][0]) / (EV[i + 1][0] - EV[i][0]))); return EV[i][1] + (EV[i + 1][1] - EV[i][1]) * t }
/** Lamps are lit indoors even by day. */
const room = (s: number) => Math.max(0, 1 - Math.abs(s - 2) * 2.6, 1 - Math.abs(s - 7.05) * 2.6, 1 - Math.abs(s - 7.95) * 2.6)
export function Rig() {
  const { camera, gl } = useThree(), p = useMemo(() => new Array(7).fill(0), []), look = useMemo(() => new T.Vector3(), []), m = useMemo(() => ({ x: 0, y: 0 }), [])
  useFrame((_, dt) => {
    camera.layers.enable(UNMIRRORED); const c = camera as T.PerspectiveCamera, k = reduced ? 1 : 1 - Math.exp(-Math.min(dt, .1) * 5)
    live.s += (live.target - live.s) * k; if (Math.abs(live.target - live.s) < .0004) live.s = live.target
    const s = live.s; live.hour = live.hold ?? hourAt(s); weights(live.hour, live.w); live.lamp = Math.max(live.w[2], .5 * room(s)); pose(s, p); if (live.view) live.view.forEach((v, i) => { p[i] = v }); m.x += (live.mx - m.x) * k * .5; m.y += (live.my - m.y) * k * .5
    const q = reduced ? 0 : 1
    c.position.set(p[0], p[1], p[2]); look.set(p[3] + (c.aspect < 1 ? 3.1 * Math.max(0, 1 - Math.abs(s - 1) * 3) : 0), p[4], p[5]); c.up.set(0, 1, 0); c.lookAt(look); c.rotateY(-m.x * .045 * q); c.rotateX(-m.y * .025 * q)
    const a = c.aspect, v = p[6] * Math.PI / 180, want = live.view ? v : a < 1.25 ? Math.min(1.36, 2 * Math.atan(Math.tan(v / 2) * Math.min(1.9, 1.25 / a))) : v; c.fov = want * 180 / Math.PI
    // the words sit on the left, so the picture leans right; on a phone they sit below, so it rises
    const W = innerWidth, H = innerHeight, t = Math.min(1, Math.max(0, s / .8)) * (1 - Math.min(1, Math.max(0, (s - 8.2) / .6)))
    if (live.view) c.clearViewOffset(); else if (a > 1.1) c.setViewOffset(W, H, -W * .13 * t, 0, W, H); else c.setViewOffset(W, H, 0, H * .17 * t, W, H)
    c.near = s > 1.4 && s < 8.5 ? .08 : .3; c.far = 1400; c.updateProjectionMatrix(); gl.toneMappingExposure = live.view?.[7] ?? ev(s)
    const at = Math.min(STATIONS - 1, Math.max(0, Math.round(s - .02))); if (useStay.getState().at !== at) useStay.setState({ at })
  }, -2)
  return null
}
