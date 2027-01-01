import * as T from 'three'
import LIGHT from '../light.json'
import { live } from '../state'
import { SUNS } from './suns'
import { SUN, SUNFN } from './sunlight'
/** One set of uniforms feeds every surface: the four hours and how much of each is showing. */
const loader = new T.TextureLoader()
const map = (f: string) => { const t = loader.load(f); t.flipY = false; t.channel = 1; t.anisotropy = 4; return t }
export const U = {
  uW: { value: new T.Vector4(1, 0, 0, 0) }, uK: { value: new T.Vector4(LIGHT.day, LIGHT.dusk, LIGHT.night, LIGHT.morn) }, uKey: { value: new T.Vector3(0, 1, 0) }, uTime: { value: 0 },
  lDay: { value: map('light/day.webp') }, lDusk: { value: map('light/dusk.webp') }, lNight: { value: map('light/night.webp') }, lMorn: { value: map('light/morn.webp') },
}
const surf = new Map<string, T.Texture>()
const tex = (k: string, srgb: boolean, size: number) => { const id = k + size; if (!surf.has(id)) { const t = loader.load(`tex/${k}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.repeat.set(1 / size, 1 / size); surf.set(id, t) } return surf.get(id)! }
// name: texture, metres per repeat, tint, roughness, normal strength. The same values as the Blender materials.
const OURS: Record<string, [string | null, number, [number, number, number], number, number]> = {
  plaster: ['plaster', 2.4, [1.35, 1.12, 1.02], .92, .9], stone: ['stone', 3, [3.1, 2.8, 2.5], .72, .8], teak: ['teak', 1.6, [.72, .6, .5], .5, .6], deck: ['teak', 1.9, [.62, .6, .6], .7, .7], reed: ['reed', 3.4, [1.75, 1.35, 1], .95, 1], mosaic: ['mosaic', 1.2, [.8, 2.3, 2.4], .25, .4], grass: ['grass', 3, [1, 1, 1], 1, 1], linen: ['linen', .9, [3.1, 2.3, 1.72], .95, .5],
}
/** Years of weather on the walls: broad uneven lime wash, rain marks under the ledge, damp at the foot, and a dark green line where the lake has been. */
const AGE = `float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 o=vec2(0.,1.); return mix(mix(mix(hash3(i),hash3(i+o.yxx),f.x),mix(hash3(i+o.xyx),hash3(i+o.yyx),f.x),f.y),mix(mix(hash3(i+o.xxy),hash3(i+o.yxy),f.x),mix(hash3(i+o.xyy),hash3(i+1.),f.x),f.y),f.z); }
vec3 age(vec3 p,float k){ if(k<.5) return vec3(1.); float a=vn(p*.55)*.55+vn(p*1.7)*.3+vn(p*6.1)*.15;
  if(k<1.5){ vec3 c=mix(vec3(.9,.87,.85),vec3(1.16,1.15,1.14),smoothstep(.25,.72,a)); float run=vn(vec3(p.x*5.5,p.y*.35,p.z*5.5)); c*=1.-.2*smoothstep(.5,.85,run)*smoothstep(2.1,3.7,p.y)*step(p.y,3.8); c*=1.-.2*smoothstep(.5,0.,p.y+(a-.5)*.7)*step(-.05,p.y); return c; }
  if(k<2.5){ vec3 c=mix(vec3(.82,.81,.8),vec3(1.17,1.15,1.11),smoothstep(.28,.7,a)); float w=smoothstep(-.24,-.5,p.y+(a-.5)*.22); return mix(c,vec3(.3,.34,.22)*(.6+a),w*.85); }
  if(k>3.5){ return mix(vec3(.66,.64,.6),vec3(1.2,1.1,.96),smoothstep(.3,.7,a)); } return vec3(1.); }
float caustic(vec2 p){ float t=uTime*.55; p*=3.1; float s=0.; for(int i=0;i<3;i++){ float f=float(i)+1.; p+=vec2(sin(p.y*1.3+t*f*.7),cos(p.x*1.2-t*f*.6))*.55; s+=1.-abs(sin(p.x*.9+p.y*1.1+t*.4)); } s/=3.; return pow(s,3.5)*2.2-.35; }`
/** Light comes from the bake; the environment only adds reflections, dimmed where little light reaches. */
const KIND: Record<string, number> = { plaster: 1, stone: 2, mosaic: 3, reed: 4 }
function lit(m: T.MeshStandardMaterial, mapped: boolean, show?: { value: number }, sun = false) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, sun ? SUN : {}, { uShow: show ?? { value: 1 }, uKind: { value: mapped ? KIND[m.name] ?? 0 : /leaves|fern|branches|trunk/.test(m.name) ? 9 : 0 } })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${mapped ? '#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vL;' : 'attribute vec4 _day; attribute vec4 _dusk; attribute vec4 _night; attribute vec4 _morn; uniform vec4 uW; uniform vec4 uK; varying vec3 vB;'}\nvarying vec3 vP,vG;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP=position; vG=(modelMatrix*vec4(position,1.)).xyz;\n${mapped ? 'vL=uv1;' : 'vB=_day.rgb*_day.rgb*uK.x*uW.x+_dusk.rgb*_dusk.rgb*uK.y*uW.y+_night.rgb*_night.rgb*uK.z*uW.z+_morn.rgb*_morn.rgb*uK.w*uW.w;'}`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${mapped ? 'uniform sampler2D lDay,lDusk,lNight,lMorn; uniform vec4 uW,uK; varying vec2 vL; vec3 sq(sampler2D t){vec3 c=texture2D(t,vL).rgb; return c*c;}' : 'uniform vec4 uW,uK; varying vec3 vB;'}\nuniform vec3 uKey; uniform float uShow,uKind,uTime; varying vec3 vP,vG; ${sun ? SUNFN : ''} float hash3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
${AGE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${mapped ? 'diffuseColor.rgb*=age(vP,uKind);' : ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(uShow<.999&&hash3(floor(vP*90.))>uShow) discard;`)
      .replace('#include <lights_fragment_maps>', `
        vec3 bk=${mapped ? 'sq(lDay)*uK.x*uW.x+sq(lDusk)*uK.y*uW.y+sq(lNight)*uK.z*uW.z+sq(lMorn)*uK.w*uW.w' : 'vB'};
        #ifdef USE_NORMALMAP_TANGENTSPACE
        bk*=max(.25,1.+.9*(dot(normal,uKey)-dot(nonPerturbedNormal,uKey)));
        #endif
        ${sun ? 'bk=lightAt(vG,inverseTransformDirection(normal,viewMatrix),.6);' : ''}
        ${mapped ? 'if(uKind>1.5&&uKind<2.5&&vP.y<-.004&&vP.y>-.13) bk=max(bk,vec3(.3,.31,.33)*uW.x+vec3(.3,.18,.15)*uW.y+vec3(.03,.02,.015)*uW.z+vec3(.28,.26,.27)*uW.w); if(uKind>2.5&&uKind<3.5){ bk=max(bk,vec3(.2,.23,.25)*uW.x+vec3(.22,.14,.14)*uW.y+vec3(.03,.02,.015)*uW.z+vec3(.2,.2,.22)*uW.w); bk*=1.+1.5*caustic(vP.xz)*clamp(dot(bk,vec3(.5)),0.,1.); }' : 'if(uKind>8.5) bk*=1.7;'}
        irradiance+=bk*PI;
        #if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
        float seen=clamp(dot(bk,vec3(.3,.6,.1))*1.6/max(dot(uW,uK),.001),0.,1.);
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*(.06+.94*seen);
        #endif`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif(uShow<.999) totalEmissiveRadiance+=vec3(1.,.45,.12)*2.*step(hash3(floor(vP*90.)),uShow)*smoothstep(uShow-.18,uShow,hash3(floor(vP*90.)));`)
  }
  m.customProgramCacheKey = () => (mapped ? 'map' : sun ? 'sun' : 'vert')
  return m
}
const cache = new Map<string, T.Material>()
export function surface(src: T.MeshStandardMaterial, mapped: boolean, group: string, show?: { value: number }) {
  const key = `${src.name}|${mapped}|${show ? group : ''}`; if (cache.has(key)) return cache.get(key)!
  const o = OURS[src.name], m = o ? new T.MeshStandardMaterial({ name: src.name, roughness: o[3] }) : src.clone()
  if (o) { if (o[0]) { m.map = tex(o[0] + '_d', true, o[1]); m.normalMap = tex(o[0] + '_n', false, o[1]); m.normalScale.set(o[4], o[4]) } m.color.setRGB(...o[2]) }
  if (/leaves/.test(src.name)) { m.side = T.DoubleSide; m.color.setRGB(3.2, 3.3, 2.0); m.transparent = false; m.alphaTest = 0; m.roughness = .7 }
  if (/fern/.test(src.name)) { m.side = T.DoubleSide; m.transparent = false; m.alphaTest = .4; m.color.setRGB(1.3, 1.3, 1.1) }
  if (/glass/i.test(src.name)) { m.transparent = true; m.opacity = .18; m.depthWrite = false; m.roughness = .05 }
  if (src.name === 'net') { m.transparent = true; m.opacity = .24; m.side = T.DoubleSide; m.depthWrite = false }
  if (['linen', 'indigo', 'madder', 'rug', 'deck', 'teak'].includes(src.name)) m.side = T.DoubleSide
  if (src.name === 'brass') { m.metalness = .45; m.roughness = .34; m.color.setRGB(1.1, .68, .24) }       // part matt, so lamplight shows on it at night
  m.vertexColors = false; cache.set(key, lit(m, mapped, show, src.name === 'linen' && /boat/.test(group))); return m      // a boat's canopy is too coarse to bake, so its light is worked out live
}
export const sunNow = new T.Vector3()
export function tick(t: number, view: T.Matrix4) {
  const w = live.w; U.uW.value.set(w[0], w[1], live.lamp, w[3]); U.uTime.value = t; sunNow.set(0, 0, 0); SUNS.forEach((s, i) => sunNow.addScaledVector(s, w[i])); sunNow.normalize(); U.uKey.value.copy(sunNow).transformDirection(view)
}
