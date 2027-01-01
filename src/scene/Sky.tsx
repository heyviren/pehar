import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import OFF from '../sky.json'
import { live, small } from '../state'
import { sunNow, U } from './materials'
import { SUNDIRS } from './sunlight'
const night = () => { const t = new T.TextureLoader().load('light/sky_night.webp'); t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t }
export const SKY = { sN: { value: night() }, uO: { value: OFF.night }, uS: { value: new T.Vector4(1, 0, 0, 0) }, uSun: { value: new T.Vector3(0, 1, 0) }, uTime: U.uTime }
/** The air itself, shared by the dome, the water, the hills and the trees.
 *  sky(d, clouds) is what you see looking along d. haze(d) is the colour distance turns into, looking that way. */
export const skyFn = (octaves: number, dirs = true) => `uniform sampler2D sN; uniform float uO,uTime; uniform vec4 uS; uniform vec3 uSun; ${dirs ? SUNDIRS : ''}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<${octaves};i++){s+=a*n1(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.7;a*=.5;}return s;}
vec3 air(vec3 d,vec3 sun,vec3 zen,vec3 mid,vec3 low,vec3 far,vec3 glow){ float y=max(d.y,0.),m=dot(d,sun),a=m*.5+.5; vec3 h=mix(far,low,a*a*a); vec3 c=mix(h,mid,1.-exp(-y*7.5)); c=mix(c,zen,1.-exp(-y*1.9)); m=max(m,0.); return c+glow*(pow(m,5.)*.16+pow(m,40.)*.3); }
vec3 dayAir(vec3 d){return air(d,D0,vec3(.045,.13,.37),vec3(.15,.31,.58),vec3(.5,.6,.68),vec3(.36,.49,.62),vec3(.7,.6,.42));}
vec3 duskAir(vec3 d){return air(d,D1,vec3(.085,.11,.27),vec3(.44,.25,.3),vec3(1.5,.58,.2),vec3(.36,.24,.33),vec3(1.9,.7,.22));}
vec3 mornAir(vec3 d){return air(d,D3,vec3(.13,.24,.45),vec3(.47,.48,.56),vec3(1.25,.8,.5),vec3(.5,.45,.5),vec3(1.5,.85,.42));}
vec3 haze(vec3 d){ d=normalize(vec3(d.x,.025,d.z)); vec3 c=uS.z*vec3(.0035,.0065,.0155); if(uS.x>.001)c+=dayAir(d)*.82*uS.x; if(uS.y>.001)c+=duskAir(d)*.72*uS.y; if(uS.w>.001)c+=mornAir(d)*.85*uS.w; return c; }
vec3 sky(vec3 d,float clouds){ d.y=max(d.y,.002); vec3 c=vec3(0.); float up=smoothstep(.015,.22,d.y);
 if(uS.x>.001)c+=dayAir(d)*uS.x; if(uS.y>.001)c+=duskAir(d)*uS.y; if(uS.w>.001)c+=mornAir(d)*uS.w;
 if(uS.z>.001){ float u=atan(d.z,d.x)*.15915494+.5,y=1.-acos(clamp(d.y,.004,1.))*.63661977; vec3 v=pow(texture2D(sN,vec2(u+uO,(y*512.+8.)/520.)).rgb,vec3(2.2)); c+=v/max(1.-v,.02)*vec3(.02,.036,.085)*uS.z; }
 float lit=uS.x+uS.y+uS.w; if(clouds>0.&&lit>.01){ vec2 p=d.xz/(d.y+.16)*1.15+uTime*vec2(.006,.003); vec2 w=vec2(fb(p*.7+5.),fb(p*.7+21.)); float n=fb(p+w*1.1),s=fb(p+w*1.1+normalize(uSun.xz)*.16);
  float k=smoothstep(.55,.82,n+uS.y*.05)*up*(1.-.9*smoothstep(.13,.34,d.y)*uS.x); float wisp=smoothstep(.42,.9,fb(vec2(p.x*.5+p.y*.34,p.y*2.1-p.x*1.3)*.8+w))*.34*up; float edge=clamp((n-s)*5.+.58,0.,1.),m=pow(max(dot(d,uSun),0.),7.);
  vec3 sun=vec3(1.18,1.12,1.04)*uS.x+vec3(1.75,.68,.34)*uS.y+vec3(1.5,1.02,.74)*uS.w,sh=vec3(.5,.58,.69)*uS.x+vec3(.31,.2,.29)*uS.y+vec3(.52,.48,.55)*uS.w; vec3 cc=mix(sh,sun,edge)*(1.+m*.7*(1.-k));
  c=mix(c,cc,k*.86*clouds*min(lit,1.)); c=mix(c,mix(sun,c,.3),wisp*clouds*(1.-k)*min(lit,1.)); }
 return c; }`
const VS = 'varying vec3 vD; void main(){ vD=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }'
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
  const dome = useMemo(() => new T.ShaderMaterial({ uniforms: SKY, vertexShader: VS, side: T.BackSide, depthWrite: false, fragmentShader: `varying vec3 vD; ${skyFn(small ? 4 : 6)} void main(){ vec3 d=normalize(vD); vec3 c=sky(vec3(d.x,abs(d.y),d.z),1.); float s=dot(d,uSun); c+=(vec3(1.,.92,.78)*uS.x*14.+vec3(1.,.5,.2)*uS.y*16.+vec3(1.,.72,.42)*uS.w*14.)*smoothstep(.99985,.99993,s); gl_FragColor=vec4(c,1.); }` }), [])
  const tools = useMemo(() => { const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(50, 32, 16), dome)); return { s, p: new T.PMREMGenerator(gl) } }, [gl, dome])
  useFrame(() => {
    const w = live.w, s = w[0] + w[1] + w[2] * (1 - w[1]) + w[3]; SKY.uS.value.set(w[0] / s, w[1] / s, w[2] * (1 - w[1]) / s, w[3] / s); SKY.uSun.value.copy(sunNow); const q = SKY.uS.value.toArray()
    if (q.some((v, i) => Math.abs(v - last.current[i]) > .07) && (q[2] < .001 || SKY.sN.value.image)) { const n = tools.p.fromScene(tools.s, 0, .1, 100, { size: 128 }); scene.environment = n.texture; rt.current?.dispose(); rt.current = n; last.current = q }
  })
  return <><mesh material={dome} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[900, 48, 24]} /></mesh><Stars /></>
}
