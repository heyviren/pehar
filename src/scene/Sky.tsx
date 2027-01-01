import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import OFF from '../sky.json'
import { live, small } from '../state'
import { sunNow } from './materials'
const load = (h: string) => { const t = new T.TextureLoader().load(`light/sky_${h}.webp`); t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t }
export const SKY = { sD: { value: load('day') }, sK: { value: load('dusk') }, sN: { value: load('night') }, sM: { value: load('morn') }, uO: { value: new T.Vector4(OFF.day, OFF.dusk, OFF.night, OFF.morn) }, uS: { value: new T.Vector4(1, 0, 0, 0) }, uSun: { value: new T.Vector3(0, 1, 0) }, uHaze: { value: new T.Color() } }
/** Shared by the dome and the water. */
export const SKYFN = `uniform sampler2D sD,sK,sN,sM; uniform vec4 uO,uS; uniform vec3 uSun,uHaze;
vec3 dc(sampler2D t,vec2 u){vec3 v=texture2D(t,u).rgb; v=pow(v,vec3(2.2)); return v/max(1.-v,.02);}
vec3 sky(vec3 d){ float u=atan(d.z,d.x)*.15915494+.5; float y=1.-acos(clamp(d.y,.004,1.))*.63661977; y=(y*512.+8.)/520.;
 vec3 c=vec3(0.); if(uS.x>.001)c+=dc(sD,vec2(u+uO.x,y))*vec3(1.05,1.15,1.3)*uS.x; if(uS.y>.001)c+=dc(sK,vec2(u+uO.y,y))*vec3(.98,.6,.46)*uS.y; if(uS.z>.001)c+=dc(sN,vec2(u+uO.z,y))*vec3(.02,.036,.085)*uS.z; if(uS.w>.001)c+=dc(sM,vec2(u+uO.w,y))*.9*uS.w;
 return c; }`
const VS = 'varying vec3 vD; void main(){ vD=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }'
const HAZE = [new T.Color(.19, .24, .28), new T.Color(.2, .12, .13), new T.Color(.003, .006, .016), new T.Color(.34, .28, .24)]
function ridge(dist: number, h: number, seed: number) {
  const n = 240, p: number[] = [], f: number[] = [], r = (() => { let s = seed * 9301; return () => (s = (s * 9301 + 49297) % 233280) / 233280 })(), k = [1, 2, 4, 8, 17, 31].map(q => [Math.round((2 + r() * 3) * q), r() * 6, 1 / q ** .85])
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, e = k.reduce((s, [q, o, w]) => s + Math.sin(a * q + o) * w, 0) / 2.2, y = Math.max(h * (.55 + .45 * e), h * .08); p.push(dist * Math.cos(a), -2, dist * Math.sin(a), dist * Math.cos(a), y, dist * Math.sin(a)); if (i < n) f.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(f); return g
}
const HILLS = [[210, 26, 3, .5], [390, 62, 5, .74], [640, 105, 9, .9]] as const
/** Stars turn about a pole above the lake. In the eighth watch of the clock, 1 to 5 am, each one draws its own arc. */
function Stars() {
  const g = useMemo(() => {
    const N = small ? 1100 : 2600, K = 14, p: number[] = [], t: number[] = [], b: number[] = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < N; i++) { const z = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - z * z), mag = .25 + r() ** 5 * 2.2; for (let k = 0; k < K; k++) for (const e of [k, k + 1]) { p.push(q * Math.cos(a), q * Math.sin(a), z); t.push(e / K); b.push(mag) } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('t', new T.Float32BufferAttribute(t, 1)); g.setAttribute('b', new T.Float32BufferAttribute(b, 1)); return g }, [])
  const u = useMemo(() => ({ uT: { value: 0 }, uLen: { value: 0 }, uA: { value: 0 } }), [])
  useFrame(() => { const h = live.hour, k = T.MathUtils.smoothstep(h, 25, 26.6) * (1 - T.MathUtils.smoothstep(h, 28, 29.6)); u.uT.value = (h - 20) * .1; u.uLen.value = .0022 + k * .62; u.uA.value = live.w[2] ** 3 * (1.9 - k * .9) })
  const mat = useMemo(() => new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float t,b; uniform float uT,uLen; varying float vA; void main(){ float a=uT-t*uLen; vec3 q=vec3(position.x*cos(a)-position.y*sin(a),position.x*sin(a)+position.y*cos(a),position.z);
      const float e=.42; q=vec3(q.x,q.y*cos(e)-q.z*sin(e),q.y*sin(e)+q.z*cos(e)); vA=b*(1.-t*.75)*smoothstep(.02,.28,q.y); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q*400.,1.); gl_Position.z=gl_Position.w*.99998; }`, fragmentShader: 'uniform float uA; varying float vA; void main(){ gl_FragColor=vec4(vec3(.82,.9,1.)*vA*uA,1.); }' }), [u])
  return <lineSegments geometry={g} material={mat} frustumCulled={false} renderOrder={-5} />
}
export function Sky() {
  const { gl, scene } = useThree(), last = useRef([9, 9, 9, 9]), rt = useRef<T.WebGLRenderTarget>(null)
  const dome = useMemo(() => new T.ShaderMaterial({ uniforms: SKY, vertexShader: VS, side: T.BackSide, depthWrite: false, fragmentShader: `varying vec3 vD; ${SKYFN} void main(){ vec3 d=normalize(vD); gl_FragColor=vec4(sky(vec3(d.x,abs(d.y),d.z)),1.); }` }), [])
  const tools = useMemo(() => { const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), dome)); return { s, p: new T.PMREMGenerator(gl) } }, [gl, dome])
  const hills = useMemo(() => HILLS.map(([d, h, s, f]) => ({ g: ridge(d, h, s), m: new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...SKY, f: { value: f } }, vertexShader: 'varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float y; uniform float f; uniform vec3 uHaze; void main(){ gl_FragColor=vec4(mix(uHaze*vec3(.28,.36,.38),uHaze*1.35,f*mix(1.15,.8,clamp(y/60.,0.,1.))),1.); }` }) })), [])
  useFrame(() => {
    const w = live.w, s = w[0] + w[1] + w[2] * (1 - w[1]) + w[3]; SKY.uS.value.set(w[0] / s, w[1] / s, w[2] * (1 - w[1]) / s, w[3] / s); SKY.uSun.value.copy(sunNow); const h = SKY.uHaze.value.setRGB(0, 0, 0), q = SKY.uS.value.toArray(); HAZE.forEach((c, i) => { h.r += c.r * q[i]; h.g += c.g * q[i]; h.b += c.b * q[i] })
    if (q.some((v, i) => Math.abs(v - last.current[i]) > .07) && [SKY.sD, SKY.sK, SKY.sN, SKY.sM].every((t, i) => q[i] < .001 || t.value.image)) { const n = tools.p.fromScene(tools.s, 0, .1, 100, { size: 128 }); scene.environment = n.texture; rt.current?.dispose(); rt.current = n; last.current = q }
  })
  return <><mesh material={dome} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[900, 48, 24]} /></mesh>{hills.map((h, i) => <mesh key={i} geometry={h.g} material={h.m} frustumCulled={false} renderOrder={-4 - i} />)}<Stars /></>
}
