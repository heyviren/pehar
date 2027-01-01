import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import PLAN from '../plan.json'
import { live, small } from '../state'
import { U } from './materials'
import { SKY, SKYFN } from './Sky'
const quad = (a: number, b: number, c: number, d: number, n = 1) => new T.PlaneGeometry(b - a, d - c, n, n).translate((a + b) / 2, (c + d) / 2, 0)      // in the plane's own axes: x right, y away from the lake
const LAKE = () => mergeGeometries([quad(-900, 900, -900, -10.2), quad(-900, -16.8, -10.2, -6), quad(16.8, 900, -10.2, -6)])
const POOLS = () => mergeGeometries([quad(PLAN.pool[0], PLAN.pool[1], PLAN.pool[2], PLAN.pool[3]), quad(PLAN.bath[0], PLAN.bath[1], PLAN.bath[2], PLAN.bath[3])])
const FS = `uniform sampler2D tDiffuse; uniform float uTime,uPool,uFlat; varying vec4 vU; varying vec3 vW; ${SKYFN}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float ht(vec2 p){float t=uTime; return ns(p*vec2(.5,1.3)+t*vec2(.16,.3))*.55+ns(p*vec2(1.3,2.9)-t*vec2(.2,.34))*.28+ns(p*vec2(3.1,5.7)+t*vec2(.3,-.5))*.12;}
void main(){ vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); float amp=mix(1.,.16,uPool); vec2 p=vW.xz*mix(1.,1.4,uPool); float e=.06; float h0=ht(p); vec2 g=vec2(ht(p+vec2(e,0.))-h0,ht(p+vec2(0.,e))-h0)/e*amp;
 float fade=1./(1.+dist*.018); vec3 N=normalize(vec3(-g.x*.11*fade,1.,-g.y*.11*fade)); float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
 vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 c=sky(R);
 ${small ? '' : 'vec2 uv=vU.xy/vU.w; uv+=vec2(-g.x*.05,-abs(g.y)*.085)*fade; vec4 r=texture2D(tDiffuse,clamp(uv,.002,.998)); c=mix(r.rgb,c,.16+.2*fade*(1.-uPool)*uS.x);'}
 float s=max(dot(R,uSun),0.); vec3 sc=vec3(1.,.9,.75)*uS.x+vec3(1.,.42,.16)*uS.y*1.6+vec3(.5,.65,1.)*uS.z*.05+vec3(1.,.65,.38)*uS.w; c+=sc*(pow(s,900.)*26.+pow(s,90.)*.5);
 vec3 deep=mix(vec3(.006,.022,.026)*(uS.x*1.+uS.y*.5+uS.z*.05+uS.w*.9),uHaze*.35,smoothstep(30.,400.,dist)); 
 if(uPool>.5){ gl_FragColor=vec4(mix(vec3(.02,.15,.16)*(uS.x+uS.y*.5+uS.z*.08+uS.w*.7),c,clamp(F*1.3+.1,0.,1.)),clamp(F*1.3+.3,0.,1.)); return; }
 c=mix(deep,c,clamp(F*1.12+.07,0.,1.)); gl_FragColor=vec4(mix(c,uHaze*1.1,smoothstep(160.,760.,dist)),1.); }`
function make(geo: T.BufferGeometry, y: number, pool: number, res: number) {
  const shader = { name: 'Water', uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }', fragmentShader: FS }
  let m: T.Mesh
  if (small) m = new T.Mesh(geo, new T.ShaderMaterial({ ...shader, uniforms: { tDiffuse: { value: null }, textureMatrix: { value: new T.Matrix4() } } }))
  else m = new Reflector(geo, { textureWidth: res, textureHeight: res / 2, clipBias: .002, multisample: 0, shader })
  const mat = m.material as T.ShaderMaterial; Object.assign(mat.uniforms, SKY, { uTime: U.uTime, uPool: { value: pool }, uFlat: { value: 0 } }); mat.transparent = pool > 0; m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = pool ? 3 : 1
  return m
}
export function Water() {
  const lake = useMemo(() => make(LAKE(), -.62, 0, 1280), []), pools = useMemo(() => make(POOLS(), -.05, 1, 1024), [])
  // the pool needs its own mirror only when someone is beside it
  useFrame(() => { const s = live.s; lake.visible = !(s > 7.75 && s < 8.3); pools.visible = s > .6 && s < 4.4 || s > 7.2 })
  return <><primitive object={lake} /><primitive object={pools} /></>
}
