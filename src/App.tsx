import { lazy, Suspense, useEffect, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { clock, LEAVE, NAME, WATCHES, rupees, total } from './stay'
import { goTo, hourAt, live, PIN, reduced, STATIONS, useStay } from './state'
import { Day } from './ui/Day'
const World = lazy(() => import('./scene/World').then(m => ({ default: m.World })))
const START = 14.4

function useScroll() {
  useEffect(() => {
    const read = () => {
      const track = document.getElementById('track')!, els = track.children, y = scrollY
      let i = 0; while (i < els.length - 1 && y >= (els[i + 1] as HTMLElement).offsetTop) i++
      const el = els[i] as HTMLElement, f = (y - el.offsetTop) / el.offsetHeight, t = Math.min(1, Math.max(0, (f - PIN) / (1 - PIN)))
      live.target = i + t * t * (3 - 2 * t)
      document.documentElement.style.setProperty('--h', String((hourAt(live.target) - START) / (LEAVE - START)))
      const c = y > track.offsetTop + track.offsetHeight - 4; const l = y > track.offsetTop + track.offsetHeight - innerHeight * .55, q = useStay.getState(); if (c !== q.covered || l !== q.leaving) useStay.setState({ covered: c, leaving: l })
    }
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { live.mx = e.clientX / innerWidth * 2 - 1; live.my = e.clientY / innerHeight * 2 - 1 } }
    read(); live.s = live.target; addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); addEventListener('pointermove', move)
    return () => { removeEventListener('scroll', read); removeEventListener('resize', read); removeEventListener('pointermove', move) }
  }, [])
}
function Loading() {
  const { progress } = useProgress(), ready = useStay(s => s.ready), still = useStay(s => s.still), [gone, set] = useState(false)
  useEffect(() => { if (ready) { const t = setTimeout(() => set(true), 1600); return () => clearTimeout(t) } }, [ready])
  if (gone || still) return null
  return <div className={'veil' + (ready ? ' off' : '')}><img src="img/open_noon.webp" alt="" />{!reduced && <video src="film/opening.mp4" autoPlay muted loop playsInline />}<p role="status">{ready ? '' : `Opening the doors, ${Math.round(progress)}%`}</p></div>
}
/** For browsers without 3D: the same day, in photographs. */
function Stills() {
  const at = useStay(s => s.at), picks = useStay(s => s.picks), p = WATCHES[at - 1], src = p ? picks[p.id] && p.id !== 'wake' ? picks[p.id]! : ({ pool: 'pool', dinner: 'dinner', night: 'night', wake: 'night', breakfast: 'suite', bath: 'bath' } as any)[p.id] ?? 'open_noon' : 'open_noon'
  useEffect(() => { const t = setInterval(() => { const a = Math.min(STATIONS - 1, Math.round(live.target)); if (a !== useStay.getState().at) useStay.setState({ at: a }) }, 120); return () => clearInterval(t) }, [])
  return <img className="world" key={src} src={`img/${src}.webp`} alt="" />
}
function Sound() {
  const on = useStay(s => s.sound), set = useStay(s => s.setSound)
  return <button className="sound" aria-pressed={on} aria-label="Sound" onClick={() => set(!on)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />{on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}</svg><span aria-hidden="true">{on ? 'Sound on' : 'Sound off'}</span></button>
}
function Strip() {
  const at = useStay(s => s.at), picks = useStay(s => s.picks), covered = useStay(s => s.covered), leaving = useStay(s => s.leaving), sum = total(picks), [now, set] = useState('')
  useEffect(() => { const t = setInterval(() => set(clock(Math.round(hourAt(live.s) * 12) / 12)), 90); return () => clearInterval(t) }, [])
  const x = (h: number) => `${(h - START) / (LEAVE - START) * 100}%`
  return <>
    <header className={covered ? 'on-wall' : ''}><a href="#top" onClick={e => { e.preventDefault(); goTo(0) }}>{NAME}</a><div className="tools"><Sound /><a className="sum" href="#day" onClick={e => { e.preventDefault(); document.getElementById('day')!.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) }}><span>Your day</span> <b>{rupees(sum)}</b></a></div></header>
    <nav aria-label="Hours of the day" className={'strip' + (leaving || at === 0 ? ' away' : '')}><div className="bar"><div className="sun"><output>{now}</output></div>{WATCHES.map((p, i) => <button key={p.id} style={{ left: x(p.hour) }} className={(at === i + 1 ? 'here' : '') + (p.options.some(o => o.id === picks[p.id] && o.price) ? ' kept' : '')} aria-current={at === i + 1 ? 'step' : undefined} aria-label={`${clock(p.hour)}, ${p.title}`} onClick={() => goTo(i + 1)}><span>{clock(Math.round(p.hour))}</span></button>)}</div></nav>
  </>
}
function Choices({ i }: { i: number }) {
  const p = WATCHES[i], mine = useStay(s => s.picks[p.id]), toggle = useStay(s => s.toggle), here = useStay(s => s.at === i + 1)
  return <section data-station aria-labelledby={p.id}><div className={'pin' + (here ? ' here' : '')}><div className="words"><p className="time">{p.hour === 24 ? 'Midnight' : clock(p.hour)}</p><h2 id={p.id}>{p.title}</h2><p>{p.text}</p>
    <ul>{p.options.map(o => <li key={o.id}><button aria-pressed={mine === o.id} onClick={() => toggle(p.id, o.id)}><i aria-hidden="true" /><span><b>{o.label}</b><small>{o.detail}</small></span><em>{o.price ? rupees(o.price) : 'Included'}</em></button></li>)}</ul></div></div></section>
}
export function App() {
  useScroll(); const still = useStay(s => s.still), begun = useStay(s => s.at > 0)
  useEffect(() => { document.documentElement.classList.toggle('begun', begun) }, [begun])
  return <>
    {still ? <Stills /> : <Suspense fallback={null}><World /></Suspense>}<Loading /><div className="scrim" aria-hidden="true" /><Strip />
    <main id="top"><div id="track">
      <section data-station className="cover"><div className="pin here"><div><h1>{NAME}</h1><p>A lake hotel where your day is the booking. Move through twenty-four hours and keep what you like.</p><div className="ways"><button className="go" onClick={() => goTo(1)}>Arrive at 3 pm</button><button className="aloud" onClick={() => { useStay.getState().setSound(true); goTo(1) }}>Arrive with sound</button></div></div></div></section>
      {WATCHES.map((p, i) => <Choices key={p.id} i={i} />)}
    </div><Day /></main>
  </>
}
