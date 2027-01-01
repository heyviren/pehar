import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as T from 'three'
import PLAN from '../plan.json'
import { live, reduced, small } from '../state'
import { random } from './ground'
import { U } from './materials'
const dots = (n: number, seed: number, place: (r: () => number, i: number) => [number, number, number]) => { const r = random(seed), p: number[] = [], k: number[] = []; for (let i = 0; i < n; i++) { p.push(...place(r, i)); k.push(r()) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('k', new T.Float32BufferAttribute(k, 1)); return g }
const speck = (on: { value: number }, move: string, size: string, color: string, glow: string) => new T.ShaderMaterial({ uniforms: { uTime: U.uTime, uOn: on, uPx: { value: innerHeight * Math.min(devicePixelRatio, 1.6) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: `attribute float k; uniform float uTime,uPx; varying float vK; void main(){ vec3 p=position; float t=uTime,a=k*6.283; ${move} vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(${size}*uPx/max(-m.z,.3),uPx*.34); vK=${glow}; }`,
  fragmentShader: `uniform float uOn; varying float vK; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(1.-d,0.); gl_FragColor=vec4(${color}*a*a*vK*uOn,1.); }` })
/** Small things that move: birds over the lake by day, fireflies by night, dust in the suite, and a halo round every lamp. */
export function Life() {
  const on = useMemo(() => ({ fly: { value: 0 }, dust: { value: 0 }, halo: { value: 0 }, bird: { value: 0 } }), [])
  const parts = useMemo(() => {
    const fly = new T.Points(dots(small ? 50 : 130, 3, r => { const s = r() < .5 ? -1 : 1; return r() < .6 ? [s * (17.5 + 16 * r()), .1 + 1.9 * r(), -9 + 15 * r()] : [(r() - .5) * 50, .2 + 2.4 * r(), -10 - 16 * r()] }), speck(on.fly, 'p+=vec3(sin(t*.5+a)*.8+sin(t*1.1+a*3.)*.3,sin(t*.7+a*2.)*.35,cos(t*.43+a)*.8);', '.07', 'vec3(1.3,1.5,.35)', 'pow(max(sin(t*(1.1+k)+a*5.),0.),3.)'))
    const dust = new T.Points(dots(small ? 90 : 320, 4, (r, i) => i % 2 ? [5 + 9.6 * r(), .2 + 3.1 * r(), -.8 - 6 * r()] : [-15 + 10 * r(), .2 + 3.1 * r(), -.8 - 6 * r()]), speck(on.dust, 'p+=vec3(sin(t*.16+a)*.35,sin(t*.11+a*2.)*.3,cos(t*.13+a)*.35);', '.011', 'vec3(1.,.82,.6)', '.35+.65*k'))
    const halo = new T.Points(dots(PLAN.lamps.length, 5, (_, i) => [PLAN.lamps[i][0], PLAN.lamps[i][2], -PLAN.lamps[i][1]]), speck(on.halo, 'k;', '.95', 'vec3(.34,.15,.045)', '.85+.15*sin(t*7.+a)*sin(t*3.1+a*2.)'))
    // a bird is two triangles; the wings beat in the shader
    const V: number[] = [], K: number[] = [], r = random(8); for (let i = 0; i < 17; i++) { const k = r(); for (const s of [-1, 1]) for (const [x, z, w] of [[0, -.16, 0], [0, .15, 0], [s * .62, .07, 1]]) { V.push(x, 0, z); K.push(k, w, i) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 3))
    const bird = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uTime: U.uTime, uOn: on.bird }, side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 k; uniform float uTime; void main(){ float t=uTime*.055,i=k.z,row=ceil(i*.5),side=mod(i,2.)*2.-1.; float a=t+step(11.,i)*2.1; vec3 o=vec3(cos(a)*78.,21.+4.*sin(a*2.)+step(11.,i)*6.,sin(a)*56.-46.),f=normalize(vec3(-sin(a)*78.,0.,cos(a)*56.)),s=vec3(f.z,0.,-f.x); o+=s*side*row*1.5-f*row*1.35+vec3(0.,sin(uTime*.9+i)*.3,0.); float beat=sin(uTime*(6.5+k.x*1.6)+i*1.7); vec3 p=o+s*position.x*(1.-.2*abs(beat))+vec3(0.,k.y*beat*.34,0.)-f*position.z; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float uOn; void main(){ gl_FragColor=vec4(vec3(.05,.05,.06),.8*uOn); }' }))
    for (const o of [fly, dust, halo, bird]) { o.frustumCulled = false; o.renderOrder = 8 } return { fly, dust, halo, bird }
  }, [on])
  useFrame(() => { const w = live.w, s = live.s, room = Math.max(0, 1 - Math.abs(s - 2) * 2, 1 - Math.abs(s - 7) * 2, 1 - Math.abs(s - 7.9) * 2)
    on.fly.value = w[2] ** 2 * 1.2; on.dust.value = room * (w[0] + w[1] + w[3]) * .5; on.halo.value = live.lamp; on.bird.value = reduced ? 0 : Math.min(1, w[0] * .9 + w[1] + w[3]) * (1 - w[2])
    parts.fly.visible = on.fly.value > .02; parts.dust.visible = on.dust.value > .01; parts.halo.visible = on.halo.value > .02; parts.bird.visible = on.bird.value > .05 })
  return <>{Object.values(parts).map(o => <primitive key={o.uuid} object={o} />)}</>
}
