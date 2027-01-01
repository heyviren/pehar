import * as T from 'three'
import LIGHT from '../light.json'
import { live } from '../state'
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
  plaster: ['plaster', 2.4, [1.35, 1.12, 1.02], .92, .9], stone: ['stone', 3, [3.1, 2.8, 2.5], .72, .8], teak: ['teak', 1.6, [.72, .6, .5], .5, .6], deck: ['teak', 1.9, [.62, .6, .6], .7, .7], reed: ['reed', 3.4, [1.75, 1.35, 1], .95, 1], mosaic: ['mosaic', 1.2, [.8, 2.3, 2.4], .25, .4], grass: ['grass', 3, [1, 1, 1], 1, 1], linen: ['linen', .9, [2, 1.45, 1.05], .95, .7],
}
/** Light comes from the bake; the environment only adds reflections, dimmed where little light reaches. */
function lit(m: T.MeshStandardMaterial, mapped: boolean, show?: { value: number }) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uShow: show ?? { value: 1 } })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${mapped ? '#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec2 vL;' : 'attribute vec4 _day; attribute vec4 _dusk; attribute vec4 _night; attribute vec4 _morn; uniform vec4 uW; uniform vec4 uK; varying vec3 vB;'}\nvarying vec3 vP;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP=position;\n${mapped ? 'vL=uv1;' : 'vB=_day.rgb*_day.rgb*uK.x*uW.x+_dusk.rgb*_dusk.rgb*uK.y*uW.y+_night.rgb*_night.rgb*uK.z*uW.z+_morn.rgb*_morn.rgb*uK.w*uW.w;'}`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${mapped ? 'uniform sampler2D lDay,lDusk,lNight,lMorn; uniform vec4 uW,uK; varying vec2 vL; vec3 sq(sampler2D t){vec3 c=texture2D(t,vL).rgb; return c*c;}' : 'uniform vec4 uW,uK; varying vec3 vB;'}\nuniform vec3 uKey; uniform float uShow; varying vec3 vP; float hash3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(uShow<.999&&hash3(floor(vP*90.))>uShow) discard;`)
      .replace('#include <lights_fragment_maps>', `
        vec3 bk=${mapped ? 'sq(lDay)*uK.x*uW.x+sq(lDusk)*uK.y*uW.y+sq(lNight)*uK.z*uW.z+sq(lMorn)*uK.w*uW.w' : 'vB'};
        #ifdef USE_NORMALMAP_TANGENTSPACE
        bk*=max(.25,1.+.9*(dot(normal,uKey)-dot(nonPerturbedNormal,uKey)));
        #endif
        irradiance+=bk*PI;
        #if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
        float seen=clamp(dot(bk,vec3(.3,.6,.1))*1.6/max(dot(uW,uK),.001),0.,1.);
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*(.06+.94*seen);
        #endif`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif(uShow<.999) totalEmissiveRadiance+=vec3(1.,.45,.12)*2.*step(hash3(floor(vP*90.)),uShow)*smoothstep(uShow-.18,uShow,hash3(floor(vP*90.)));`)
  }
  m.customProgramCacheKey = () => (mapped ? 'map' : 'vert')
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
  m.vertexColors = false; cache.set(key, lit(m, mapped, show)); return m
}
export const SUNS = [[-.62, 40, .78], [-.93, 7, .37], [-.3, 35, .95], [.94, 15, .34]].map(([x, el, z]) => { const e = el * Math.PI / 180; return new T.Vector3(x, 0, z).normalize().multiplyScalar(Math.cos(e)).setY(Math.sin(e)) })
export const sunNow = new T.Vector3()
export function tick(t: number, view: T.Matrix4) {
  const w = live.w; U.uW.value.set(w[0], w[1], live.lamp, w[3]); U.uTime.value = t; sunNow.set(0, 0, 0); SUNS.forEach((s, i) => sunNow.addScaledVector(s, w[i])); sunNow.normalize(); U.uKey.value.copy(sunNow).transformDirection(view)
}
