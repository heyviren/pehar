// Renders a HyperFrames page to a film without its own tools. node scripts/film.mjs <page.html> <out.mp4> [keep the sound of this film]
import { spawn } from 'node:child_process'
import path from 'node:path'
import { browser } from './browser.mjs'
const [, , page, out, sound] = process.argv, N = 3, b = await Promise.all(Array.from({ length: N }, browser))
const open = async b => { const p = (await b.pages())[0]; await p.goto('file://' + path.resolve(page), { waitUntil: 'load' }); const o = await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => { }))); const d = document.getElementById('root').dataset; return { w: +d.width, h: +d.height, s: +d.duration, fps: +d.fps } }); await p.setViewport({ width: o.w, height: o.h }); return [p, o] }
const tabs = await Promise.all(b.map(open))      // only the front tab of a browser paints, so each has its own
const o = tabs[0][1], total = Math.round(o.s * o.fps), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(o.fps), '-i', '-', ...(sound ? ['-i', sound, '-map', '0:v', '-map', '1:a?', '-c:a', 'copy', '-shortest'] : []), '-c:v', 'libx264', '-crf', '22', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] })
// each browser draws every third frame; they are written in order
for (let f = 0; f < total; f += N) for (const j of await Promise.all(tabs.slice(0, Math.min(N, total - f)).map(async ([p], i) => { await p.evaluate(t => { window.__timelines.root.seek(t, false) }, (f + i) / o.fps); return p.screenshot({ type: 'jpeg', quality: 94 }) }))) if (!ff.stdin.write(j)) await new Promise(r => ff.stdin.once('drain', r))
ff.stdin.end(); await new Promise(r => ff.on('close', r)); await Promise.all(b.map(x => x.close())); console.log(out, total, 'frames')
