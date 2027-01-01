// Pictures of the running site. node scripts/look.mjs <out dir> <width>x<height> <place ...>   A place is 0..8, 9 is the plan, 2.5 is halfway between. STILL=1 skips the walking, for slow machines. LITE=1 is the version slower computers get.
import { browser } from './browser.mjs'
import fs from 'node:fs'
const [, , out, size, ...at] = process.argv, [w, h] = size.split('x').map(Number), phone = w < 600; fs.mkdirSync(out, { recursive: true })
const b = await browser(), p = await b.newPage(), bad = new Set()
p.on('console', m => ['error', 'warn'].includes(m.type()) && bad.add(m.text().slice(0, 600))); p.on('pageerror', e => bad.add('PAGE ' + e.message.slice(0, 600))); p.on('response', r => r.status() > 399 && bad.add(r.status() + ' ' + r.url()))
if (process.env.STILL) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
if (!process.env.LITE) await p.evaluateOnNewDocument(() => { window.__full = true; Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }) })
await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone }); const t = Date.now(); await p.goto((process.env.URL ?? 'http://localhost:5210/') + (process.env.HASH ?? '#boat.starbed.diyas.fire.stars.early.bedtray.bath'), { waitUntil: 'domcontentloaded' })
await p.waitForFunction(() => document.querySelector('.veil.off') || !document.querySelector('.veil'), { timeout: 45000 }).catch(() => bad.add('NEVER READY')); console.log('ready', Date.now() - t, 'ms'); await new Promise(r => setTimeout(r, 1900))
for (const a of at) {
  const s = Number(a); await p.evaluate(s => { const e = [...document.querySelectorAll('[data-station]')]; if (s >= 9) return document.getElementById('day').scrollIntoView(); const i = Math.floor(s), f = s - i, t = f ? .5 + f * .5 : .15; scrollTo(0, e[i].offsetTop + e[i].offsetHeight * t) }, s)
  await new Promise(r => setTimeout(r, s >= 9 ? 2600 : 1700)); await p.screenshot({ path: `${out}/${a}.png` })
}
const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t > 1500 ? r(Math.round(n / 1.5)) : requestAnimationFrame(f) }; f() })); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
console.log('fps', fps, 'sideways', over, bad.size ? '\n' + [...bad].join('\n') : 'no errors'); await b.close()
