import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import PLAN from '../plan.json'
import { live, small } from '../state'
import { U } from './materials'
import { SKY, skyFn } from './Sky'
import { LAKE } from './ground'
import { SUN, SUNFN } from './sunlight'
const quad = (a: number, b: number, c: number, d: number, n = 1) => new T.PlaneGeometry(b - a, d - c, n, n).translate((a + b) / 2, (c + d) / 2, 0)      // in the plane's own axes: x right, y away from the lake
// the lake goes all the way round; only the terrace, with its pools below the waterline, is cut out
const lakeShape = () => mergeGeometries([quad(-900, 900, -900, -10.2), quad(-900, -16.8, -10.2, 8.1), quad(16.8, 900, -10.2, 8.1), quad(-900, 900, 8.1, 900)])
const poolShape = () => mergeGeometries([quad(PLAN.pool[0], PLAN.pool[1], PLAN.pool[2], PLAN.pool[3]), quad(PLAN.bath[0], PLAN.bath[1], PLAN.bath[2], PLAN.bath[3])])
const FS = `uniform sampler2D tDiffuse; uniform float uPool; varying vec4 vU; varying vec3 vW; ${SUNFN} ${skyFn(3, false)}
// long slow swell, then wind, then the fine shiver on top
float ht(vec2 p){ float t=uTime; vec2 w=vec2(n1(p*.21+t*.05),n1(p*.21+9.-t*.04)); p+=w*1.6; return n1(p*vec2(.42,1.05)+t*vec2(.14,.27))*.6+n1(mat2(.87,.5,-.5,.87)*p*vec2(1.2,2.5)-t*vec2(.19,.31))*.27+n1(mat2(.8,-.6,.6,.8)*p*vec2(3.2,5.4)+t*vec2(.35,-.55))*.105+n1(p*vec2(8.1,12.3)-t*vec2(.8,.6))*.028; }
void main(){ vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); vec2 p=vW.xz*mix(1.,1.35,uPool); float e=.05+dist*.0012; float h0=ht(p); vec2 g=vec2(ht(p+vec2(e,0.))-h0,ht(p+vec2(0.,e))-h0)/e;
 float calm=mix(.55+.75*smoothstep(.35,.65,n1(vW.xz*.035+uTime*.012)),.15,uPool),fade=calm/(1.+dist*.014); vec3 N=normalize(vec3(-g.x*.13*fade,1.,-g.y*.13*fade)); float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
 vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 open=sky(R,${small ? '0.' : '.9'}),c=open;
 ${small ? '' : 'vec2 uv=vU.xy/vU.w; uv+=vec2(-g.x*.055,-abs(g.y)*.09)*fade; vec3 r=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb; c=mix(r,open,.05);'}
 float s=max(dot(R,uSun),0.),seen=uH.x+uH.y+uH.w>.05?1.:0.; vec3 sc=vec3(1.,.9,.75)*uS.x+vec3(1.,.42,.16)*uS.y*1.7+vec3(.5,.65,1.)*uS.z*.05+vec3(1.,.65,.38)*uS.w; c+=sc*(pow(s,1400.)*34.+pow(s,110.)*.4);
 vec3 L=lightAt(vec3(vW.x,vW.y+.02,vW.z),vec3(0.,1.,0.),0.);
 if(uPool>.5){ gl_FragColor=vec4(mix(vec3(.012,.1,.105)*L,c,clamp(F*1.25+.05,0.,1.)),clamp(F*1.3+.2,0.,1.)); return; }
 // the lake is green where light gets into it: on the near faces of waves, more when it comes from behind them
 vec3 deep=vec3(.008,.034,.032)*L+vec3(.01,.05,.042)*L*clamp(h0*1.5-.35,0.,1.)*max(V.y,.25);
 c=mix(deep,c,clamp(F*1.08+.05,0.,1.)); gl_FragColor=vec4(mix(c,haze(-V),(1.-exp(-dist*.0019))*.8),1.); }`
function make(geo: T.BufferGeometry, y: number, pool: number, res: number) {
  const shader = { name: 'Water', uniforms: { tDiffuse: { value: null }, color: { value: null }, textureMatrix: { value: null } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec3 vW; void main(){ vU=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }', fragmentShader: FS }
  let m: T.Mesh
  if (small) m = new T.Mesh(geo, new T.ShaderMaterial({ ...shader, uniforms: { tDiffuse: { value: null }, textureMatrix: { value: new T.Matrix4() } } }))
  else m = new Reflector(geo, { textureWidth: res, textureHeight: res / 2, clipBias: .002, multisample: 0, shader })
  const mat = m.material as T.ShaderMaterial; Object.assign(mat.uniforms, SKY, SUN, { uTime: U.uTime, uPool: { value: pool } }); mat.transparent = pool > 0; m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = pool ? 3 : 1
  return m
}
export function Water() {
  const lake = useMemo(() => make(lakeShape(), LAKE, 0, 1440), []), pools = useMemo(() => make(poolShape(), -.05, 1, 1024), [])
  // the pool needs its own mirror only when someone is beside it
  useFrame(() => { const s = live.s; pools.visible = s > .6 && s < 4.4 || s > 7.2 })
  return <><primitive object={lake} /><primitive object={pools} /></>
}
