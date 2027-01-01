import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame, Easing } from 'remotion'
import { clock, longDate, NAME, rupees } from '../../src/stay'
export const FPS = 30, INTRO = 78, EACH = 66, OUTRO = 120
export type Item = { id: string; at: number; line: string }
export type DayProps = { items: Item[]; sum: number; date: string; base?: string }
export const filmFrames = (n: number) => INTRO + n * EACH + OUTRO
const serif = '"Hedvig Letters Serif", Georgia, serif', sans = '"Hanken Grotesk Variable", system-ui, sans-serif', out = Easing.bezier(.16, 1, .3, 1), ends = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const
const SKY: [number, string][] = [[15, '#5f93b8'], [17.5, '#d99a6c'], [18.6, '#b9543f'], [20, '#2b2a55'], [24, '#10152f'], [28, '#141a3a'], [30, '#8c6a80'], [31.5, '#e8b48c'], [35, '#86aebf'], [39, '#5f93b8']]
const mix = (h: number) => { let i = 0; while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++; const t = Math.min(1, Math.max(0, (h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]))), c = (s: string) => [1, 3, 5].map(k => parseInt(s.slice(k, k + 2), 16)), a = c(SKY[i][1]), b = c(SKY[i + 1][1]); return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join()})` }
/** The hotel's own arch, opening until it is wider than the frame. */
const ARCH = 'M0 100V46C0 24 20 9 50 0C80 9 100 24 100 46V100Z'
function Arch({ open, children }: { open: number; children: React.ReactNode }) {
  const w = interpolate(open, [0, 1], [0, 3000]), h = w * 1.45, x = 540 - w / 2, y = interpolate(open, [0, 1], [1100, -1000]), m = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${ARCH}'/></svg>`)}")`
  if (open <= 0) return null
  return <AbsoluteFill style={open >= 1 ? undefined : { maskImage: m, WebkitMaskImage: m, maskSize: `${w}px ${h}px`, WebkitMaskSize: `${w}px ${h}px`, maskPosition: `${x}px ${y}px`, WebkitMaskPosition: `${x}px ${y}px`, maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat' }}>{children}</AbsoluteFill>
}
const Rise = ({ at, children, style }: { at: number; children: React.ReactNode; style?: React.CSSProperties }) => { const f = useCurrentFrame(), t = interpolate(f, [at, at + 24], [0, 1], { ...ends, easing: out }); return <div style={{ opacity: t, transform: `translateY(${(1 - t) * 46}px)`, ...style }}>{children}</div> }
function Scene({ it, i, n, src }: { it: Item; i: number; n: number; src: string }) {
  const f = useCurrentFrame(), open = interpolate(f, [0, 26], [0, 1], { ...ends, easing: Easing.inOut(Easing.cubic) }), z = interpolate(f, [0, EACH + 30], [1.16, 1.02])
  return <Arch open={open}><AbsoluteFill style={{ background: mix(it.at) }}><Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z}) translateX(${(i % 2 ? 1 : -1) * interpolate(f, [0, EACH], [14, -6])}px)` }} /></AbsoluteFill>
    <AbsoluteFill style={{ background: 'linear-gradient(transparent 48%, rgba(10,12,30,.82))' }} />
    <AbsoluteFill style={{ justifyContent: 'flex-end', padding: '0 76px 190px', color: '#fff3e6' }}><Rise at={14} style={{ fontFamily: serif, fontSize: 168, lineHeight: 1, letterSpacing: '-.03em' }}>{clock(it.at)}</Rise><Rise at={20} style={{ fontFamily: sans, fontSize: 50, fontWeight: 500, lineHeight: 1.2, marginTop: 20 }}>{it.line}</Rise></AbsoluteFill></Arch>
}
/** One sun crosses the foot of the whole film, from three to three. */
function Arc({ items }: { items: Item[] }) {
  const f = useCurrentFrame(), n = items.length, k = (f - INTRO) / EACH, i = Math.min(n - 1, Math.max(0, Math.floor(k))), a = items[i]?.at ?? 15, b = items[i + 1]?.at ?? 39, h = f < INTRO ? 15 : k >= n ? interpolate(f, [INTRO + n * EACH, INTRO + n * EACH + 50], [items[n - 1].at, 39], ends) : interpolate(k - i, [.55, 1], [a, b], { ...ends, easing: Easing.inOut(Easing.quad) }), x = 76 + (h - 15) / 24 * 928, night = h > 19 && h < 30
  return <svg viewBox="0 0 1080 1350" style={{ position: 'absolute', inset: 0, opacity: interpolate(f, [30, 50], [0, 1], ends) }}><path d="M76 1246H1004" stroke="#fff3e6" strokeOpacity=".35" strokeWidth="3" />{items.map(it => <circle key={it.id} cx={76 + (it.at - 15) / 24 * 928} cy="1246" r="7" fill={it.at <= h + .01 ? '#ffb45e' : '#fff3e6'} fillOpacity={it.at <= h + .01 ? 1 : .5} />)}<circle cx={x} cy="1246" r="21" fill={night ? '#dfe8ff' : '#ffb45e'} /><circle cx={x} cy="1246" r="38" fill={night ? '#dfe8ff' : '#ffb45e'} fillOpacity=".22" /></svg>
}
export const DayFilm: React.FC<DayProps> = ({ items, sum, date, base }) => {
  const f = useCurrentFrame(), src = (id: string) => base === undefined ? staticFile(`img/${id}.webp`) : `${base}${id}.webp`, n = items.length, pic = (id: string) => id === 'early' ? 'hero_morn' : id === 'late' ? 'wake' : id, end = INTRO + n * EACH
  return <AbsoluteFill style={{ background: '#1b2044', overflow: 'hidden' }}>
    <AbsoluteFill style={{ justifyContent: 'center', padding: '0 76px', color: '#fff3e6' }}><Rise at={4} style={{ fontFamily: serif, fontSize: 172, lineHeight: 1.04, letterSpacing: '-.035em' }}>Your day at {NAME.replaceAll(' ', '\u00a0')}</Rise><Rise at={14} style={{ fontFamily: sans, fontSize: 46, fontWeight: 500, marginTop: 34 }}>{longDate(date)}, from three to three</Rise></AbsoluteFill>
    {items.map((it, i) => <Sequence key={it.id} from={INTRO + i * EACH - 12} durationInFrames={EACH + 42}><Scene it={it} i={i} n={n} src={src(pic(it.id))} /></Sequence>)}
    <Sequence from={end - 12}><Close src={src('hero_noon')} n={n} sum={sum} /></Sequence>
    {f < end + 200 && <Arc items={items} />}
  </AbsoluteFill>
}
function Close({ src, n, sum }: { src: string; n: number; sum: number }) {
  const f = useCurrentFrame(), open = interpolate(f, [0, 28], [0, 1], { ...ends, easing: Easing.inOut(Easing.cubic) })
  return <Arch open={open}><AbsoluteFill style={{ background: '#5f93b8' }}><Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [0, 130], [1.02, 1.1])})` }} /></AbsoluteFill><AbsoluteFill style={{ background: 'linear-gradient(rgba(12,18,44,.66), rgba(12,18,44,.15) 46%, rgba(12,18,44,.7))' }} />
    <AbsoluteFill style={{ padding: '96px 76px', color: '#fff3e6' }}><Rise at={18} style={{ fontFamily: serif, fontSize: 132, lineHeight: 1, letterSpacing: '-.03em' }}>Three o’clock, again</Rise><Rise at={28} style={{ fontFamily: sans, fontSize: 48, fontWeight: 500, marginTop: 28 }}>{n} things kept, {rupees(sum)}</Rise></AbsoluteFill></Arch>
}
