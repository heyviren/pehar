import { Canvas, useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { Suspense, useRef } from 'react'
import * as T from 'three'
import { PEHARS } from '../stay'
import { live, small, useStay } from '../state'
import { House } from './House'
import { Rig } from './Rig'
import { Sky } from './Sky'
import { Water } from './Water'
/** Names hung in the room beside the thing itself. Touch the thing, or its name, to have it. */
function Spots() {
  const at = useStay(s => s.at), picks = useStay(s => s.picks), toggle = useStay(s => s.toggle), p = PEHARS[at - 1], el = useRef<Record<string, HTMLButtonElement | null>>({})
  useFrame(() => { const near = Math.max(0, 1 - Math.abs(live.s - at) * 7); for (const e of Object.values(el.current)) if (e) { e.style.opacity = String(near); e.style.pointerEvents = near > .6 ? 'auto' : 'none' } })
  if (small || !p) return null
  return <>{p.options.filter(o => o.spot).map(o => <Html key={o.id} position={o.spot} center zIndexRange={[4, 1]}><button ref={e => { el.current[o.id] = e }} tabIndex={-1} aria-hidden="true" className={'spot' + (picks[p.id] === o.id ? ' on' : '')} onClick={() => toggle(p.id, o.id)}><i /><span>{o.label}</span></button></Html>)}</>
}
/** Draws only while it can be seen. */
export function World() {
  const covered = useStay(s => s.covered)
  return <Canvas className="world" frameloop={covered ? 'never' : 'always'} dpr={[1, small ? 1.5 : 1.6]} gl={{ antialias: false, powerPreference: 'high-performance' }} camera={{ fov: 40, near: .3, far: 1400, position: [0, 2.2, 36] }} onCreated={({ gl }) => { gl.toneMapping = T.NoToneMapping; (window as any).gl3 = gl }} aria-hidden="true">
    <Rig /><Sky />
    <Suspense fallback={null}><House /><Water /><Spots /></Suspense>
    <EffectComposer multisampling={small ? 0 : 4} enableNormalPass={false}><Bloom mipmapBlur luminanceThreshold={1.3} luminanceSmoothing={.4} intensity={.55} radius={.7} /><ToneMapping mode={ToneMappingMode.AGX} /><HueSaturation saturation={.1} /><BrightnessContrast brightness={.045} contrast={.15} /><Vignette eskil={false} offset={.2} darkness={.4} /></EffectComposer>
  </Canvas>
}
