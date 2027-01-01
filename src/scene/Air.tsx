import { useFrame } from '@react-three/fiber'
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import { useMemo } from 'react'
import * as T from 'three'
import { live } from '../state'
import { SKY, skyFn } from './Sky'
import { SUN, SUNFN } from './sunlight'
/** What hangs in the air: dust that shows the sun coming through an arch, and mist lying on the lake in the morning. */
class AirEffect extends Effect {
  constructor() {
    super('Air', `uniform mat4 uBack; uniform vec3 uEye; uniform float uDust; ${SUNFN} ${skyFn(2, false)}
      float look1(int i,vec3 p){ return i==0?look(sh0,uShade[0],p,0.):i==1?look(sh1,uShade[1],p,0.):look(sh3,uShade[3],p,0.); }
      void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor){
        vec4 h=uBack*vec4(vec3(uv,depth)*2.-1.,1.); vec3 p=h.xyz/h.w,ray=p-uEye; float dist=length(ray); vec3 d=ray/dist,c=inputColor.rgb;
        // mist: thick at the water, gone by the height of the roof
        float thick=uH.w*.02+uH.y*.0035+uH.z*.0012,a=uEye.y+.62,k=d.y*min(dist,500.),f=exp(-.42*max(a,0.))*(abs(k)<.01?1.:(1.-exp(-.42*k))/(.42*k))*max(min(dist,500.)-14.,0.);
        float fog=(1.-exp(-thick*f))*(.6+.55*n1(p.xz*.035+uTime*.05)); c=mix(c,haze(d)*1.05,clamp(fog,0.,.85)*step(dist,850.));
        int i=uH.y>max(uH.x,uH.w)?1:uH.w>uH.x?2:0; vec3 s=i==0?D0:i==1?D1:D3,col=i==0?C0*.42*uH.x:i==1?C1*uH.y:C3*uH.w;
        if(uSeen>.5&&max(col.r,col.g)>.03){ float far=min(dist,26.),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.; for(int q=0;q<18;q++){ vec3 w=uEye+d*far*(float(q)+j)/18.; sum+=look1(i,w)*(.55+.9*n1(w.xy*1.1+w.z*.7+uTime*.06)); }
          float g=max(dot(d,s),0.); c+=col*sum/18.*far*uDust*(.35+2.2*g*g*g); }
        outputColor=vec4(c,inputColor.a); }`,
    { blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.DEPTH, uniforms: new Map(Object.entries({ ...SKY, ...SUN, uBack: { value: new T.Matrix4() }, uEye: { value: new T.Vector3() }, uDust: { value: 0 } }) as [string, T.Uniform][]) })
  }
}
export function Air() {
  const e = useMemo(() => new AirEffect(), [])
  // dust shows indoors, against the dark; outside the air is nearly clear
  useFrame(({ camera }) => { const u = e.uniforms, s = live.s, room = Math.max(0, 1 - Math.abs(s - 2) * 1.6, 1 - Math.abs(s - 7) * 1.6, 1 - Math.abs(s - 7.9) * 1.6); camera.updateMatrixWorld(); u.get('uBack')!.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.get('uEye')!.value.copy(camera.position); u.get('uDust')!.value = .001 + .0062 * Math.min(1, room * 1.5) }, -1)
  return <primitive object={e} dispose={null} />
}
/** The last touch: a breath of grain, which also stops the evening sky from breaking into bands. */
class GrainEffect extends Effect { constructor() { super('Grain', 'uniform float uTime; void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){ vec2 p=gl_FragCoord.xy+fract(uTime*7.)*91.; float n=fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))+fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-1.; o=vec4(i.rgb+n*.0055,i.a); }', { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['uTime', SKY.uTime as T.Uniform]]) }) } }
export const Grain = () => { const e = useMemo(() => new GrainEffect(), []); return <primitive object={e} dispose={null} /> }
