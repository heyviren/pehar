// Photographs of the live scene, for the loading film, the day film and shared links. The site must be running.
// node scripts/photos.mjs [name ...]     Rooms (suite, wake, bedtray, bath) are still Blender photographs: blender/shots.py.
import sharp from 'sharp'
import { browser } from './browser.mjs'
// hour, where on the walk, eye, looks at, lens (36 mm film), choices, exposure. The same places as blender/shots.py, with its y as -z.
const at = (x, y, z) => [x, z, -y]
const SHOTS = {
  boat: [14.5, 1, at(.2, -31.6, 1.9), at(2.6, -12, .9), 30, 'boat'], road: [18.7, 2.5, at(-1.2, -6.6, 1.5), at(.3, 5, 2.5), 27, '', 1.5], starbed: [24, 5, at(13.9, .2, 5.7), at(9.2, 5.2, 5.1), 27, 'starbed'],
  diyas: [18.5, 3, at(15.2, -9.5, 1.5), at(4.5, -2.6, 1), 27, 'diyas'], pool: [18.5, 3, at(15.2, -9.5, 1.5), at(4.5, -2.6, 1), 27, ''], massage: [18.5, 3, at(5.2, -10.1, 1.5), at(.9, -4.6, .75), 30, 'massage'],
  fire: [21, 4, at(-3.4, -7.9, 1.7), at(-8.4, -3.3, .8), 28, 'fire'], swing: [21, 4, at(1.9, -.9, 1.5), at(-.25, 4.4, 1.35), 27, 'swing', 5.2], stars: [24, 5, at(15, .6, 5.2), at(11.2, 4.6, 5.9), 25, 'starbed.stars'],
  nightboat: [24, 5, at(-9.4, -25.6, 1.2), at(-4.2, -10, .9), 32, 'nightboat', 3.4], jetty: [31.4, 7, at(.9, -26.3, 1.5), at(-2.4, -30.6, .15), 30, 'jetty', 1],
}
const OF = { boat: 'arrive', starbed: 'sleep', diyas: 'pool', massage: 'pool', fire: 'dinner', swing: 'dinner', stars: 'night', nightboat: 'night', jetty: 'breakfast' }      // the watch each choice belongs to
for (const [k, h, p] of [['noon', 14.4, 'boat'], ['dusk', 18.5, 'boat.starbed'], ['night', 23.5, 'boat.starbed'], ['morn', 31.4, 'boat']]) { const ev = { night: 2.1, dusk: 1.1 }[k] ?? .95
  SHOTS['hero_' + k] = [h, .2, at(0, -35, 2.2), at(0, 0, 4.1), 27, p, ev, true]; SHOTS['open_' + k] = [h, .2, at(0, -40, 2.3), at(0, 0, 10.3), 27.8, p, ev, true] }
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS), b = await browser(), page = await b.newPage(); await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
// the scene is drawn only when a picture needs it, so this also works without a graphics card
await page.evaluateOnNewDocument(() => { window.__full = true; Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); const raf = requestAnimationFrame.bind(window), held = []; window.__run = on => { window.__held = !on; if (on) held.splice(0).forEach(f => raf(f)) }; window.requestAnimationFrame = f => window.__held ? held.push(f) : raf(f) })
await page.setViewport({ width: 700, height: 640 }); await page.goto(process.env.URL ?? 'http://localhost:5210/', { waitUntil: 'domcontentloaded' }); await page.addStyleTag({ content: '.scrim,header,nav,main,.veil,.spot,.pin *{visibility:hidden!important}' })
await page.waitForFunction(() => window.__stay?.getState().ready, { timeout: 120000 }); await new Promise(r => setTimeout(r, 6000)); await page.evaluate(() => window.__run(false))
for (const n of names) {
  const [hour, s, eye, look, lens, picks, ev, wide] = SHOTS[n], W = wide ? 2400 : 1080, H = 1350, fov = 2 * Math.atan(wide ? 18 / lens * H / W : 18 / lens) * 180 / Math.PI, t = Date.now()
  await page.setViewport({ width: W, height: H })
  await page.evaluate((v, hour, s, ids) => { const l = window.__live, q = window.__stay; q.getState().reset(); for (const id of ids) q.getState().toggle(...id); l.view = v; l.hold = hour; l.s = l.target = s; window.__run(true); return new Promise(r => { let n = 0; const f = () => ++n > 6 ? (window.__run(false), r()) : requestAnimationFrame(f); f() }) }, [...eye, ...look, fov, ...(ev ? [ev] : [])], hour, s, picks.split('.').filter(Boolean).map(p => [OF[p], p]))
  const png = Buffer.from(await page.screenshot()); await sharp(png).webp({ quality: 84, effort: 5 }).toFile(`public/img/${n}.webp`); await sharp(png).jpeg({ quality: 92 }).toFile(`video/hyperframes/assets/${n}.jpg`); console.log(n, Date.now() - t, 'ms')
}
await b.close()
