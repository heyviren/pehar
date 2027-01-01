import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as T from 'three'
import { live, small } from '../state'
import { SUNS } from './suns'
/** The house is baked; the garden is not. So once, at the start, the house is photographed from where each sun stands, and everything outside looks up in those four pictures whether it is in shade. */
export const SUNLIT = 2      // the layer of things that throw a shadow
const size = small ? 1024 : 2048
const shots = SUNS.map(() => { const t = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType), generateMipmaps: false }); t.depthTexture!.minFilter = t.depthTexture!.magFilter = T.NearestFilter; return t })
export const SUN = { uH: { value: new T.Vector4(1, 0, 0, 0) }, uSeen: { value: 0 }, sh0: { value: shots[0].depthTexture }, sh1: { value: shots[1].depthTexture }, sh2: { value: shots[2].depthTexture }, sh3: { value: shots[3].depthTexture }, uShade: { value: SUNS.map(() => new T.Matrix4()) } }
const v3 = (v: T.Vector3) => `vec3(${v.toArray().map(n => n.toFixed(5)).join()})`
export const SUNDIRS = `const vec3 D0=${v3(SUNS[0])},D1=${v3(SUNS[1])},D2=${v3(SUNS[2])},D3=${v3(SUNS[3])};`
/** inSun(i, p): is p in sunlight. lightAt(p, n, through): light on a surface; `through` lets some of it pass, as leaves do. */
export const SUNFN = `uniform vec4 uH; uniform float uSeen; uniform sampler2D sh0,sh1,sh2,sh3; uniform mat4 uShade[4]; ${SUNDIRS}
const vec3 C0=vec3(1.53,1.34,1.1),C1=vec3(1.9,.82,.3),C2=vec3(.016,.024,.04),C3=vec3(1.5,1.02,.6);
const vec3 A0=vec3(.27,.34,.44),A1=vec3(.27,.19,.25),A2=vec3(.007,.011,.022),A3=vec3(.3,.29,.34);
float tap(sampler2D t,vec3 c){ return step(c.z,texture2D(t,c.xy).r); }
float look(sampler2D t,mat4 m,vec3 p,float soft){ vec3 c=(m*vec4(p,1.)).xyz; if(uSeen<.5||min(c.x,c.y)<.002||max(c.x,c.y)>.998)return 1.; c.z-=.0012; if(soft<=0.)return tap(t,c);
  float e=soft/${size}.; return (tap(t,c+vec3(e,e*.4,0.))+tap(t,c+vec3(-e*.4,e,0.))+tap(t,c+vec3(-e,-e*.4,0.))+tap(t,c+vec3(e*.4,-e,0.)))*.25; }
vec3 lightAt(vec3 p,vec3 n,float through){ vec3 l=vec3(0.); float up=.62+.38*n.y,k;
  if(uH.x>.004){k=dot(n,D0); l+=uH.x*(C0*(max(k,0.)+through*max(-k,0.))*look(sh0,uShade[0],p,1.4)+A0*up);}
  if(uH.y>.004){k=dot(n,D1); l+=uH.y*(C1*(max(k,0.)+through*max(-k,0.))*look(sh1,uShade[1],p,1.4)+A1*up);}
  if(uH.z>.004){k=dot(n,D2); vec3 h=max(abs(p-vec3(0.,1.4,1.))-vec3(13.,1.,4.),0.); l+=uH.z*(C2*(max(k,0.)+through*max(-k,0.))*look(sh2,uShade[2],p,1.4)+A2*up+vec3(.34,.15,.05)*.4/(1.+dot(h,h)*.22));}
  if(uH.w>.004){k=dot(n,D3); l+=uH.w*(C3*(max(k,0.)+through*max(-k,0.))*look(sh3,uShade[3],p,1.4)+A3*up);}
  return l; }`
export function Sunlight() {
  const { gl, scene } = useThree(), left = useRef(3), flat = useMemo(() => new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }), [])
  useFrame(() => {
    SUN.uH.value.fromArray(live.w); if (!left.current || --left.current) return      // a few frames in, so every matrix is settled
    const c = new T.OrthographicCamera(-44, 44, 44, -44, 1, 170), was = scene.overrideMaterial, rt = gl.getRenderTarget(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); c.layers.set(SUNLIT); scene.overrideMaterial = flat
    SUNS.forEach((d, i) => { c.position.set(0, 2, -4).addScaledVector(d, 85); c.lookAt(0, 2, -4); c.updateMatrixWorld(); gl.setRenderTarget(shots[i]); gl.clear(); gl.render(scene, c); SUN.uShade.value[i].multiplyMatrices(bias, c.projectionMatrix).multiply(c.matrixWorldInverse) })
    gl.setRenderTarget(rt); scene.overrideMaterial = was; SUN.uSeen.value = 1
  }, -1)
  return null
}
