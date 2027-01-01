import { Player, type PlayerRef } from '@remotion/player'
import { useEffect, useRef } from 'react'
import { DayFilm, filmFrames, FPS } from '../../video/remotion/DayFilm'
import type { Option } from '../stay'
export default function Film({ list, sum, date, autoPlay }: { list: Option[]; sum: number; date: string; autoPlay: boolean }) {
  const ref = useRef<PlayerRef>(null), box = useRef<HTMLDivElement>(null)
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (!ref.current) return; if (e.isIntersecting) { if (autoPlay) ref.current.play() } else ref.current.pause() }, { threshold: .25 }); io.observe(box.current!); return () => io.disconnect() }, [autoPlay])
  return <div ref={box}><Player ref={ref} component={DayFilm} inputProps={{ items: list.map(o => ({ id: o.id, at: o.at, line: o.line })), sum, date, base: 'img/' }} durationInFrames={filmFrames(list.length)} fps={FPS} compositionWidth={1080} compositionHeight={1350} style={{ width: '100%' }} loop controls acknowledgeRemotionLicense initialFrame={autoPlay ? 0 : 60} /></div>
}
