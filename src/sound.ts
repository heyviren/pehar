// What the hotel sounds like. Each bed is as loud as the hour and the place allow; each choice has one short real sound.
import { weights } from './hours.ts'
export type Bed = 'lake' | 'birds' | 'crickets' | 'fire' | 'trees' | 'drips'
export const BEDS: Bed[] = ['lake', 'birds', 'crickets', 'fire', 'trees', 'drips']
/** Every bed file is a 20 s loop with PAD seconds of itself before and after, so the seam never falls on a codec's edge. */
export const LOOP = 20, PAD = .5
const near = (s: number, at: number, r = .8) => { const t = Math.max(0, 1 - Math.abs(s - at) / r); return t * t * (3 - 2 * t) }
/** s: where the guest stands (0 the cover, 1..8 the watches, 9 the itinerary). hour: the clock there. */
export const mix = (s: number, hour: number, picks: Record<string, string | null> = {}): Record<Bed, number> => {
  const [day, dusk, night, morn] = weights(hour), indoors = Math.max(near(s, 2), near(s, 7) * .8, near(s, 8)), out = 1 - .72 * indoors, jetty = Math.max(near(s, 0, 1), near(s, 1, 1), near(s, 9) * .6)
  return {       // 9 is the itinerary, back at the water
    lake: (.34 + .5 * jetty + .2 * near(s, 3)) * out,
    birds: (day * .42 + dusk * .3 + morn * .85) * out,
    crickets: (night * .6 + dusk * .18) * out,
    fire: near(s, 4) * (picks.dinner === 'swing' ? .45 : .95) + near(s, 3, 1) * .1,
    trees: (near(s, 5) * .4 + near(s, 6) * .55 + day * .12) * out,
    drips: near(s, 8) * .8,
  }
}
const CUES = ['boat', 'road', 'suite', 'starbed', 'diyas', 'massage', 'fire', 'swing', 'stars', 'nightboat', 'early', 'late', 'bedtray', 'jetty', 'bath', 'bell']
type Live = { s: number; hour: number }
let ctx: AudioContext | null = null, master: GainNode, timer = 0, on = false
const gains = new Map<Bed, GainNode>(), cues = new Map<string, Promise<AudioBuffer | null>>()
const load = async (name: string) => { try { const r = await fetch(`sound/${name}.mp3`); return r.ok ? await ctx!.decodeAudioData(await r.arrayBuffer()) : null } catch { return null } }
const ease = (p: AudioParam, v: number, t: number) => p.setTargetAtTime(v, ctx!.currentTime, t)
async function start(bed: Bed) {
  const g = ctx!.createGain(); g.gain.value = 0; g.connect(master); gains.set(bed, g)
  const b = await load('bed-' + bed); if (!b) return
  const n = ctx!.createBufferSource(); n.buffer = b; n.loop = true; n.loopStart = PAD; n.loopEnd = PAD + LOOP; n.connect(g); n.start(0, PAD + Math.random() * LOOP)
}
/** Must be called from a click or a key: browsers keep a page silent until then. */
export function soundOn(now: () => Live, picks: () => Record<string, string | null>) {
  on = true
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); void Promise.all(BEDS.map(start)).then(() => CUES.forEach(c => cues.has(c) || cues.set(c, load(c)))) }
  if (!document.hidden) void ctx.resume()
  ease(master.gain, 1, .5); clearInterval(timer)
  timer = window.setInterval(() => { const { s, hour } = now(), m = mix(s, hour, picks()); gains.forEach((g, b) => ease(g.gain, m[b], .45)) }, 150)
}
export function soundOff() { on = false; clearInterval(timer); if (!ctx) return; ease(master.gain, 0, .12); setTimeout(() => { if (!on) void ctx!.suspend() }, 700) }
export async function cue(name: string) {
  if (!on || !ctx) return
  if (!cues.has(name)) cues.set(name, load(name))
  const b = await cues.get(name); if (!b || !on) return
  const n = ctx.createBufferSource(); n.buffer = b; n.connect(master); n.start()
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ctx && on) void (document.hidden ? ctx.suspend() : ctx.resume()) })
/** For checks: what is playing now. */
export const soundState = () => ({ on, state: ctx?.state ?? 'none', levels: Object.fromEntries([...gains].map(([b, g]) => [b, +g.gain.value.toFixed(3)])) })
