// The stay: eight watches of three hours, what each one offers, and how a day becomes a price.
// Every price here is a sample, in rupees, for two guests, taxes included.
/** The hotel. A tithi is a day in the Indian calendar. It is invented, and so is everything it offers.
 *  To rename it, change this, the <title> and two descriptions in index.html, and the end card in video/hyperframes/index.html. */
export const NAME = 'Tithi'
export type Option = { id: string; label: string; detail: string; price: number; at: number; line: string; spot?: [number, number, number] }
export type Watch = { id: string; hour: number; title: string; text: string; required?: string; options: Option[] }

/** `hour` and `at` count on past midnight: 27 is 3 am. Spots are where the choice sits in the 3D scene. */
export const WATCHES: Watch[] = [
  { id: 'arrive', hour: 15, title: 'How will you arrive?', text: 'Your day here has eight watches, three hours each. It starts when your feet touch the jetty.', required: 'road', options: [
    { id: 'boat', label: 'By boat', detail: 'Twenty minutes from town, under a canopy', price: 1800, at: 15, line: 'Arrive by boat', spot: [2.75, 1.35, 24.6] },
    { id: 'road', label: 'By road', detail: 'Lamps mark the way in', price: 0, at: 15, line: 'Arrive by road', spot: [-1.6, .75, .4] }] },
  { id: 'sleep', hour: 16.5, title: 'Where will you sleep?', text: 'The suite opens straight onto the water. Or sleep on the roof, as families here do in summer.', required: 'suite', options: [
    { id: 'suite', label: 'The lake suite', detail: 'Three arches, one very wide bed', price: 28000, at: 16.5, line: 'The lake suite', spot: [9.9, 1.25, -5.3] },
    { id: 'starbed', label: 'The roof bed', detail: 'Under a net and the stars. The suite is yours too', price: 34000, at: 16.5, line: 'The roof bed, with the suite' }] },
  { id: 'pool', hour: 18.6, title: 'The sun goes into the lake', text: 'For about ten minutes the water and the sky are the same colour.', options: [
    { id: 'diyas', label: 'Swim among lamps', detail: 'Forty-four diyas, lit by hand', price: 2400, at: 18.5, line: 'Swim among forty-four lamps', spot: [9.2, .45, 5.6] },
    { id: 'massage', label: 'Massage by the water', detail: 'Sixty minutes, warm sesame oil', price: 5200, at: 18, line: 'Massage by the water', spot: [2.6, .85, 7.05] }] },
  { id: 'dinner', hour: 20.75, title: 'Dinner is where the light is', text: 'The kitchen cooks over the same fire you sit beside.', options: [
    { id: 'fire', label: 'The table by the fire', detail: 'Seven small courses', price: 6400, at: 20.5, line: 'Dinner by the fire', spot: [-5.6, 1.35, 4.6] },
    { id: 'swing', label: 'Supper on the swing', detail: 'One brass thali, shared', price: 3800, at: 20.5, line: 'Supper on the swing', spot: [0, 1.25, -3.7] }] },
  { id: 'night', hour: 24, title: 'And nobody is tired yet', text: 'The lamps go low so the sky can do the work.', options: [
    { id: 'stars', label: 'An hour with the telescope', detail: 'With someone who knows the stories', price: 3000, at: 23.5, line: 'An hour with the telescope', spot: [12.6, 5.75, -2.2] },
    { id: 'nightboat', label: 'Drift on the lake', detail: 'No engine, one lamp', price: 4200, at: 23.5, line: 'Drift on the lake' }] },
  { id: 'wake', hour: 27, title: 'This watch is for nothing', text: 'Nobody will knock. Tell us only when you would like the morning to begin.', required: 'late', options: [
    { id: 'early', label: 'Wake me for the sunrise', detail: 'A bell, very softly, at six', price: 0, at: 30, line: 'Woken for the sunrise' },
    { id: 'late', label: 'Let me sleep', detail: 'The curtains stay closed', price: 0, at: 31, line: 'Sleep as long as you like' }] },
  { id: 'breakfast', hour: 31.25, title: 'Morning finds the east window', text: 'Bread from the wood oven, pomegranate from the garden, chai.', options: [
    { id: 'bedtray', label: 'Breakfast in bed', detail: 'Brought on a tray, then left alone', price: 1600, at: 31.25, line: 'Breakfast in bed', spot: [9.75, 1.15, -5.5] },
    { id: 'jetty', label: 'Breakfast on the jetty', detail: 'Cushions, a low table, your feet over the water', price: 1900, at: 31.25, line: 'Breakfast on the jetty' }] },
  { id: 'bath', hour: 35, title: 'One last slow thing', text: 'The bath house holds the cool of the night until noon.', options: [
    { id: 'bath', label: 'The flower bath', detail: 'Marigold, lamps, an hour alone', price: 3600, at: 35, line: 'The flower bath', spot: [-9.7, .55, -4.3] }] },
]
export type Picks = Record<string, string | null>
export const LEAVE = 39
export const emptyPicks = (): Picks => Object.fromEntries(WATCHES.map(p => [p.id, p.required ?? null]))
/** Choosing again takes it away, unless the stay cannot go without one (a way in, a bed). */
export const choose = (picks: Picks, watch: string, option: string): Picks => {
  const p = WATCHES.find(p => p.id === watch)
  if (!p?.options.some(o => o.id === option)) return picks
  return { ...picks, [watch]: picks[watch] === option ? p.required ?? null : option }
}
export const chosen = (picks: Picks) => WATCHES.flatMap(p => p.options.filter(o => o.id === picks[p.id]).map(o => ({ ...o, watch: p.id }))).sort((a, b) => a.at - b.at)
export const total = (picks: Picks) => chosen(picks).reduce((s, o) => s + o.price, 0)
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')
export const clock = (h: number) => { const m = Math.round(h * 60), H = Math.floor(m / 60) % 24, M = m % 60; return `${H % 12 || 12}${M ? ':' + String(M).padStart(2, '0') : ''} ${H < 12 ? 'am' : 'pm'}` }
/** A chosen date as YYYY-MM-DD, moved by whole days, without time zone surprises. */
export const addDays = (iso: string, n: number) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10) }
export const longDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
/** Shared links carry the day: #boat.starbed.diyas */
export const toHash = (picks: Picks) => '#' + chosen(picks).map(o => o.id).join('.')
export const fromHash = (hash: string): Picks => hash.replace(/^#/, '').split('.').reduce((s, id) => { const p = WATCHES.find(p => p.options.some(o => o.id === id)); return p ? { ...s, [p.id]: id } : s }, emptyPicks())
