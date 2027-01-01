import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { addDays, chosen, clock, longDate, rupees, total } from '../stay'
import { goTo, reduced, useStay } from '../state'
import { NAME, WATCHES } from '../stay'
import { cue } from '../sound'
const Film = lazy(() => import('./Film'))
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-') }
export function Day() {
  const picks = useStay(s => s.picks), reset = useStay(s => s.reset), list = useMemo(() => chosen(picks), [picks]), sum = total(picks), min = addDays(today(), 1)
  const [date, setDate] = useState(() => addDays(today(), 14)), [held, setHeld] = useState(false), [copied, setCopied] = useState(''), [near, setNear] = useState(false), ref = useRef<HTMLElement>(null), done = useRef<HTMLDivElement>(null)
  const ok = /^\d{4}-\d\d-\d\d$/.test(date) && date >= min
  useEffect(() => { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) setNear(true) }, { rootMargin: '60% 0px' }); io.observe(ref.current!); return () => io.disconnect() }, [])
  useEffect(() => setHeld(false), [picks, date]); useEffect(() => { if (held) done.current?.focus() }, [held])
  const share = async () => { try { await navigator.clipboard.writeText(location.href); setCopied('Link copied') } catch { setCopied('Copy the address at the top of your browser') } }
  return <section id="day" ref={ref} aria-labelledby="day-h"><div className="day-in">
    <div className="day-film">{near && <Suspense fallback={null}><Film list={list} sum={sum} date={ok ? date : addDays(today(), 14)} autoPlay={!reduced} /></Suspense>}</div>
    <div className="day-plan"><h2 id="day-h">This is the day you made</h2>
      <ol>{list.map(o => <li key={o.id}><time>{clock(o.at)}</time><span>{o.line}</span><em>{o.price ? rupees(o.price) : 'Included'}</em><button onClick={() => goTo(WATCHES.findIndex(p => p.id === o.watch) + 1)} aria-label={`Change: ${o.line}`}>Change</button></li>)}<li className="end"><time>3 pm</time><span>{picks.arrive === 'boat' ? 'The boat takes you back' : 'The road takes you home'}</span></li></ol>
      <p className="sumline"><span>For two guests, taxes included</span><b>{rupees(sum)}</b></p>
      {held ? <div className="held" ref={done} tabIndex={-1} role="status"><h3>{longDate(date)} is held</h3><p>Come at 3 pm. You leave at 3 pm on {longDate(addDays(date, 1))}. This is a demonstration: {NAME} is an invented hotel, and nothing was booked or charged.</p></div>
        : <form onSubmit={e => { e.preventDefault(); if (ok) { setHeld(true); void cue('bell') } }}><label htmlFor="date">Arrive on</label><input id="date" type="date" value={date} min={min} required onChange={e => setDate(e.target.value)} /><button className="go" disabled={!ok}>Reserve this day</button>{!ok && <p role="alert">Choose a date from {longDate(min)} onwards.</p>}</form>}
      <p className="more"><button onClick={share}>Share this day</button><button onClick={() => { reset(); goTo(1) }}>Start again</button><span role="status">{copied}</span></p></div>
  </div><footer><p>{NAME} is an invented hotel, made to show an idea. Prices are samples.</p><p>Models, materials and skies from Poly Haven (CC0).</p></footer></section>
}
