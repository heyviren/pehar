import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import PLAN from '../plan.json'
import TREES from '../trees.json'
import { live, reduced, useStay } from '../state'
import { surface, tick, U } from './materials'
import { blossom } from './Land'
import { SUNLIT } from './sunlight'
const flameMat = (kind: 'lamp' | 'pick', on: { value: number }) => new T.ShaderMaterial({ uniforms: { uTime: U.uTime, uOn: on }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  vertexShader: 'uniform float uTime,uOn; varying float vF; void main(){ vec3 p=position; float s=dot(floor(p.xz*3.),vec2(1.7,9.2)); vF=.82+.18*sin(uTime*9.+s)*sin(uTime*5.3+s*2.); p.x+=sin(uTime*4.+s+p.y*30.)*.004; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
  fragmentShader: 'uniform float uOn; varying float vF; void main(){ gl_FragColor=vec4(vec3(5.,2.1,.62)*vF*uOn,1.); }' })
// when each choice is out: nobody lays breakfast at dusk
const OUT: Record<string, [number, number]> = { diyas: [2.3, 6.6], massage: [2.3, 5], fire: [2.6, 6.5], swing: [2.6, 6.5], stars: [3.6, 6.6], nightboat: [3.6, 6.5], bedtray: [6.3, 9], jetty: [6.3, 9], bath: [7, 9] }
type Group = { name: string; objs: T.Object3D[]; show: { value: number } }
export function House() {
  const shell = useGLTF('models/shell.glb', false, true), props = useGLTF('models/props.glb', false, true), { camera } = useThree(), lamp = useMemo(() => ({ value: 0 }), []), swing = useRef<T.Group>(null!)
  const built = useMemo(() => {
    const fixed: T.Object3D[] = [], sw: T.Object3D[] = [], picks: Record<string, Group> = {}, inst: T.Object3D[] = []
    shell.scene.traverse(o => { const m = o as T.Mesh; if (m.isMesh) { if ((m.material as T.Material).name === 'grass') { m.visible = false; return } m.material = surface(m.material as T.MeshStandardMaterial, true, 'shell'); m.layers.enable(SUNLIT) } })
    shell.scene.updateMatrixWorld(true); props.scene.updateMatrixWorld(true)
    const tree: [T.BufferGeometry, T.Material, T.Matrix4][] = []
    for (const top of [...props.scene.children]) {
      const g = top.name.split('__')[0], meshes: T.Mesh[] = []; top.traverse(o => { if ((o as T.Mesh).isMesh) meshes.push(o as T.Mesh) })
      const pick = g.startsWith('pick-') ? (picks[g.slice(5)] ??= { name: g.slice(5), objs: [], show: { value: 0 } }) : null
      for (const m of meshes) {
        if (/flame/.test(top.name) || g === 'glow') { m.material = flameMat(pick ? 'pick' : 'lamp', pick ? pick.show : lamp); m.renderOrder = 6 }
        else if (g === 'tree') tree.push([m.geometry, surface(m.material as T.MeshStandardMaterial, false, g), m.matrixWorld.clone()])
        else m.material = surface(m.material as T.MeshStandardMaterial, false, g, pick?.show)
      }
      if (g === 'tree') continue
      ;(pick ? pick.objs : g === 'swing' || g === 'pick-swing' ? sw : fixed).push(top)
    }
    const C = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), Ci = C.clone().invert()
    // the first tree is where it was exported; the others are moved from there. Compressed positions stay untouched.
    const first = C.clone().multiply(new T.Matrix4().fromArray(TREES[0])).multiply(Ci).invert()
    for (const [geo, mat, at] of tree) { const im = new T.InstancedMesh(geo, mat, TREES.length); TREES.forEach((a, i) => im.setMatrixAt(i, C.clone().multiply(new T.Matrix4().fromArray(a)).multiply(Ci).multiply(first).multiply(at))); im.frustumCulled = false; im.layers.enable(SUNLIT); inst.push(im); if (/leaves/.test(mat.name)) { inst[inst.length - 1] = blossom(geo, at, im) } }
    for (const o of [...fixed, ...sw]) o.traverse(q => { if ((q as T.Mesh).isMesh && !/flame|glow/.test(o.name)) q.layers.enable(SUNLIT) })
    return { fixed, sw, picks, inst }
  }, [shell, props, lamp])
  const chosen = useStay(s => s.picks), want = useMemo(() => new Set(Object.values(chosen)), [chosen])
  useEffect(() => { useStay.setState({ ready: true }) }, [])
  useFrame(({ clock }, dt) => {
    tick(clock.elapsedTime, camera.matrixWorldInverse); lamp.value = Math.min(1, live.lamp * 1.15)
    for (const k in built.picks) { const p = built.picks[k], o = OUT[k], to = want.has(k) && (!o || live.s > o[0] && live.s < o[1]) ? 1 : 0; p.show.value = reduced ? to : T.MathUtils.clamp(p.show.value + Math.sign(to - p.show.value) * Math.min(dt, .05) * 1.1, 0, 1); for (const q of p.objs) q.visible = p.show.value > .002 }
    swing.current.rotation.x = reduced ? 0 : Math.sin(clock.elapsedTime * .9) * .022
  })
  return <>
    <primitive object={shell.scene} />
    {built.fixed.map(o => <primitive key={o.uuid} object={o} />)}{built.inst.map(o => <primitive key={o.uuid} object={o} />)}
    {Object.values(built.picks).filter(p => p.name !== 'swing').flatMap(p => p.objs).map(o => <primitive key={o.uuid} object={o} />)}
    <group position={[0, 4.9, -3.75]}><group ref={swing}><group position={[0, -4.9, 3.75]}>{[...built.sw, ...(built.picks.swing?.objs.filter(o => /plate/.test(o.name)) ?? [])].map(o => <primitive key={o.uuid} object={o} />)}</group></group></group>
    {built.picks.swing?.objs.filter(o => !/plate/.test(o.name)).map(o => <primitive key={o.uuid} object={o} />)}
    <Fire />
  </>
}
/** The fire pit: crossed sheets of moving flame, and one real light so the circle flickers. */
function Fire() {
  const l = useRef<T.PointLight>(null!), g = useRef<T.Group>(null!), u = useMemo(() => ({ uTime: U.uTime, uOn: { value: 0 } }), [])
  const mats = useMemo(() => [0, 1, 2].map(i => new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uTime,uOn; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){ vec2 p=v; float t=uTime*1.5+${i}.*7.; float q=n(vec2(p.x*4.,p.y*3.-t*1.6))*.6+n(vec2(p.x*9.,p.y*6.-t*2.6))*.4; float x=(p.x-.5)*2.+(q-.5)*.7*p.y; float w=.62*(1.-p.y)*smoothstep(0.,.14,p.y); float a=(1.-smoothstep(w*.25,w+.001,abs(x)))*(1.-smoothstep(.2,.95,p.y+q*.38-.1)); gl_FragColor=vec4(mix(vec3(1.9,.34,.05),vec3(3.4,1.9,.62),a*(1.-p.y))*a*uOn*.85,1.); }` })), [u])
  useFrame(({ clock, camera }) => { const t = clock.elapsedTime, on = Math.min(1, live.w[2] * 1.3); u.uOn.value = on; g.current.visible = on > .01; l.current.intensity = on * (7 + 2.2 * Math.sin(t * 11) * Math.sin(t * 7.3) + Math.sin(t * 23)); g.current.rotation.y = Math.atan2(camera.position.x - PLAN.fire[0], camera.position.z + PLAN.fire[1]) })
  return <group position={[PLAN.fire[0], -.42, -PLAN.fire[1]]}><pointLight ref={l} position={[0, .75, 0]} color={[1, .48, .16]} distance={9} decay={1.6} />
    <group ref={g}>{[-.5, 0, .5].map((r, i) => <mesh key={i} rotation-y={r} position={[0, .62, 0]} renderOrder={7}><planeGeometry args={[1.15, 1.4]} /><primitive object={mats[i]} attach="material" /></mesh>)}</group></group>
}
