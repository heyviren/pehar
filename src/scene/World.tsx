import { Canvas, useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useRef } from 'react'
import * as T from 'three'
import { WATCHES } from '../stay'
import { live, small, useStay } from '../state'
import { House } from './House'
import { Air, Grain } from './Air'
import { Land } from './Land'
import { Life } from './Life'
import { Sunlight } from './sunlight'
import { Rig } from './Rig'
import { Sky } from './Sky'
import { Water } from './Water'
/** Names hung in the room beside the thing itself. Touch the thing, or its name, to have it. */
function Spots() {
  const at = useStay(s => s.at), picks = useStay(s => s.picks), toggle = useStay(s => s.toggle), p = WATCHES[at - 1], el = useRef<Record<string, HTMLButtonElement | null>>({})
  useFrame(() => { const near = Math.max(0, 1 - Math.abs(live.s - at) * 7); for (const e of Object.values(el.current)) if (e) { e.style.opacity = String(near); e.style.pointerEvents = near > .6 ? 'auto' : 'none' } })
  if (small || !p) return null
  return <>{p.options.filter(o => o.spot).map(o => <Html key={o.id} position={o.spot} center zIndexRange={[4, 1]}><button ref={e => { el.current[o.id] = e }} tabIndex={-1} aria-hidden="true" className={'spot' + (picks[p.id] === o.id ? ' on' : '')} onClick={() => toggle(p.id, o.id)}><i /><span>{o.label}</span></button></Html>)}</>
}
/** Watches how long frames take, and eases off in steps until they are quick enough: fewer pixels, then less grass and no contact shadow, then no shafts. */
function Ease() {
  const m = useRef({ n: 0, t: 0, wait: 90 })
  useFrame((_, dt) => {
    const q = m.current, s = useStay.getState(); if (small || !s.ready || s.ease > 2 || (window as any).__full) return; if (q.wait-- > 0) return
    q.t += Math.min(dt, .2); if (++q.n < 50) return; if (q.t / q.n > 1 / 38) { const ease = s.ease + 1; useStay.setState({ ease }); q.wait = 60 } q.n = q.t = 0
  })
  return null
}
/** Draws only while it can be seen. */
export function World() {
  const covered = useStay(s => s.covered), ease = useStay(s => s.ease)
  return <Canvas className="world" frameloop={covered ? 'never' : 'always'} dpr={ease ? Math.min(devicePixelRatio, [1.6, 1.1, .9, .75][ease]) : [1, small ? 1.5 : 1.6]} gl={{ antialias: false, powerPreference: 'high-performance' }} camera={{ fov: 40, near: .3, far: 1400, position: [0, 2.2, 36] }} onCreated={({ gl }) => { gl.toneMapping = T.NoToneMapping; (window as any).gl3 = gl }} aria-hidden="true">
    <Ease /><Rig /><Sky /><Sunlight />
    <Suspense fallback={null}><House /><Land /><Water /><Life /><Spots /></Suspense>
    <EffectComposer multisampling={small ? 0 : 4} enableNormalPass={false}>{small || ease > 1 ? <></> : <N8AO halfRes aoRadius={1.1} distanceFalloff={.8} intensity={1.35} aoSamples={12} denoiseSamples={6} color="#1a0e0a" />}{small || ease > 2 ? <></> : <Air />}<Bloom mipmapBlur luminanceThreshold={1.25} luminanceSmoothing={.5} intensity={.6} radius={.72} /><ToneMapping mode={ToneMappingMode.AGX} /><HueSaturation saturation={.13} /><BrightnessContrast brightness={.03} contrast={.17} /><Vignette eskil={false} offset={.2} darkness={.45} /><Grain /></EffectComposer>
  </Canvas>
}
