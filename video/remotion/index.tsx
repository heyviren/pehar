import '@fontsource/hedvig-letters-serif/400.css'
import '@fontsource-variable/hanken-grotesk/wght.css'
import { Composition, registerRoot } from 'remotion'
import { chosen, emptyPicks, total } from '../../src/stay'
import { DayFilm, filmFrames, FPS } from './DayFilm'
const picks = { ...emptyPicks(), arrive: 'boat', sleep: 'starbed', pool: 'diyas', dinner: 'fire', night: 'stars', wake: 'early', breakfast: 'bedtray', bath: 'bath' }, items = chosen(picks).map(o => ({ id: o.id, at: o.at, line: o.line }))
registerRoot(() => <Composition id="Day" component={DayFilm} width={1080} height={1350} fps={FPS} durationInFrames={filmFrames(items.length)} defaultProps={{ items, sum: total(picks), date: '2027-01-15' }} />)
