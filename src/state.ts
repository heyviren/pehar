import { create } from 'zustand'
import { WATCHES, choose, emptyPicks, fromHash, toHash, type Picks } from './stay'
import { cue, soundOff, soundOn, soundState } from './sound'
type S = { sound: boolean; setSound: (on: boolean) => void; picks: Picks; at: number; ready: boolean; still: boolean; covered: boolean; leaving: boolean; ease: number; toggle: (p: string, o: string) => void; reset: () => void }
export const STATIONS = WATCHES.length + 1      // the cover, then eight watches
/** Moves every frame, so it lives outside React. hold stops the clock and view places the eye (eye, look, field of view), for photographs. s: 0 is the cover, 1..8 the watches. */
export const live = { s: 0, target: 0, hour: 14.4, w: [1, 0, 0, 0] as number[], lamp: 0, mx: 0, my: 0, hold: null as number | null, view: null as number[] | null }
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
export const small = Math.min(innerWidth, innerHeight) < 620 || (navigator.hardwareConcurrency ?? 8) < 5
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }
const save = (picks: Picks) => { history.replaceState(null, '', toHash(picks)); return { picks } }
export const useStay = create<S>(set => ({
  picks: location.hash.length > 1 ? fromHash(location.hash) : emptyPicks(), at: 0, ready: false, still: !webgl(), covered: false, leaving: false, ease: 0, sound: false,
  setSound: on => { on ? soundOn(where, () => useStay.getState().picks) : soundOff(); set({ sound: on }) },
  toggle: (p, o) => { const was = useStay.getState().picks, next = choose(was, p, o); if (next[p] === o && was[p] !== o) void cue(o); set(() => save(next)) }, reset: () => set(() => save(emptyPicks())),
}))
export const HOURS = [14.4, ...WATCHES.map(p => p.hour)]
export const hourAt = (s: number) => { const i = Math.min(HOURS.length - 2, Math.max(0, Math.floor(s))); return HOURS[i] + (HOURS[i + 1] - HOURS[i]) * Math.min(1, Math.max(0, s - i)) }
export const PIN = .5       // share of each section's height that holds still
export const goTo = (i: number) => { const el = document.querySelectorAll<HTMLElement>('[data-station]')[i]; if (el) scrollTo({ top: el.offsetTop + el.offsetHeight * PIN * .3, behavior: reduced ? 'auto' : 'smooth' }) }
/** Where the guest is, for the sound. */
const where = () => { const q = useStay.getState(), s = q.still ? live.target : live.s; return q.leaving ? { s: 9, hour: 38 } : { s, hour: hourAt(s) } }
;(window as any).__sound = soundState      // read by scripts/try.mjs
Object.assign(window, { __live: live, __stay: useStay })      // used by scripts/photos.mjs
