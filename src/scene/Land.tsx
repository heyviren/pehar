import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { live, small, useStay } from '../state'
import { height, LAKE, noise, path, random, shore } from './ground'
import { SKY, skyFn } from './Sky'
import { SUN, SUNFN, SUNLIT } from './sunlight'
/** Near things the lake's mirror can leave out. */
export const UNMIRRORED = 1
const few = (n: number) => Math.round(n * (small ? .3 : 1))
const uni = { ...SKY, ...SUN }
const AWAY = `vec3 away(vec3 c,vec3 p){ vec3 v=p-cameraPosition; float d=length(v); return mix(c,haze(v/d),(1.-exp(-d*.0013))*.93); }`, FAR = skyFn(3, false) + AWAY
const image = (f: string, srgb = false) => { const t = new T.TextureLoader().load(`tex/${f}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t }

// ---- the ground ------------------------------------------------------------
const axis = (a: number, b: number, inner: number, fine: number, coarse: number, keep: number[]) => { const v = new Set(keep); for (let x = a; x < b;) { v.add(+x.toFixed(3)); x += Math.abs(x) < inner ? fine : coarse } v.add(b); return [...v].sort((p, q) => p - q) }
function near() {
  const X = axis(-96, 96, 30, .7, 2.2, [-16.75, -16.45, 16.45, 16.75]), Z = axis(-96, 14, 32, .7, 2.2, [-8.2, -7.95]), p: number[] = [], f: number[] = []
  for (const z of Z) for (const x of X) p.push(x, height(x, z), z)
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const a = j * X.length + i, b = a + 1, c = a + X.length; f.push(a, c, b, b, c, c + 1) }
  return finish(p, f)
}
function far() {
  const A = small ? 220 : 460, R = small ? 40 : 84, p: number[] = [], f: number[] = []
  for (let j = 0; j <= R; j++) { const r = 84 * (880 / 84) ** (j / R); for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a); p.push(x, height(x, z) - (Math.max(Math.abs(x), -z) < 97 && z < 14 ? .9 : 0), z); if (j < R && i < A) { const q = j * (A + 1) + i; f.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1) } } }
  return finish(p, f)
}
function finish(p: number[], f: number[]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(f); g.computeVertexNormals(); return g }
const ground = () => new T.ShaderMaterial({
  uniforms: { ...uni, tD: { value: image('grass_d', true) }, tN: { value: image('grass_n') } }, vertexShader: 'varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tD,tN; varying vec3 vP,vN; ${SUNFN} ${FAR}
  void main(){ vec3 n=normalize(vN); float dist=length(vP-cameraPosition),big=fb(vP.xz*.06),mid=fb(vP.xz*.42),near=exp(-dist*.02);
   vec3 t=texture2D(tD,vP.xz*.34).rgb*.6+texture2D(tD,vP.xz*.091+.37).rgb*.4; float g=dot(t,vec3(.33));
   vec3 grass=mix(vec3(.11,.17,.035),vec3(.25,.24,.075),smoothstep(.3,.62,big+mid*.25))*(.35+g*2.4);
   vec3 earth=vec3(.4,.27,.165)*(.45+g*1.7);
   float pz=-vP.z,px=-3.4*smoothstep(9.,30.,pz)+9.*smoothstep(30.,80.,pz),way=(1.-smoothstep(1.,1.75,abs(vP.x-px)+(mid-.5)*1.3))*step(8.,pz)*(1.-smoothstep(70.,90.,pz));
   vec3 c=mix(grass,earth,max(way,smoothstep(.53,.68,mid*.55+(1.-big)*.5)*.55));
   float wet=1.-smoothstep(${(LAKE + .02).toFixed(2)},${(LAKE + .24).toFixed(2)},vP.y+(mid-.5)*.12); c=mix(c,vec3(.13,.095,.06)*(.5+g),wet);
   // further out: dry hills, dark with trees in the folds
   float hill=smoothstep(2.5,14.,vP.y); float w1=fb(vP.xz*.035),w2=fb(vP.xz*.19),w3=n1(vP.xz*.55);
   vec3 wood=mix(vec3(.028,.05,.018),vec3(.085,.105,.035),w2*.7+w3*.35),bare=mix(vec3(.2,.155,.085),vec3(.27,.2,.13),w2);
   float trees=smoothstep(.36,.56,w1+(w2-.5)*.45-vP.y*.0016+(1.-n.y)*.1); c=mix(c,mix(bare,wood,trees),hill); 
   vec2 e=vec2(.9,0.); float b0=w3+w2*2.; vec2 bump=vec2(n1((vP.xz+e)*.55)+fb((vP.xz+e)*.19)*2.-b0,n1((vP.xz+e.yx)*.55)+fb((vP.xz+e.yx)*.19)*2.-b0);
   vec3 q=texture2D(tN,vP.xz*.34).xyz*2.-1.; n=normalize(n+vec3(-bump.x,0.,-bump.y)*hill*.85+vec3(q.x,0.,-q.y)*.75*near*(1.-hill));
   float ao=mix(1.,.62+.38*w3,hill*trees); gl_FragColor=vec4(away(c*lightAt(vP,n,0.)*ao,vP),1.); }` })

// ---- leaves, drawn once ------------------------------------------------------
/** A clump of leaves (or papery flowers) on a clear square. Grey, so each plant brings its own colour. */
function clump(kind: 'leaf' | 'petal' | 'fine') {
  const s = 512, c = document.createElement('canvas'), r = random(kind.length * 77), g = c.getContext('2d')!; c.width = c.height = s
  const n = { leaf: 150, petal: 120, fine: 330 }[kind], L = { leaf: 62, petal: 50, fine: 34 }[kind], W = { leaf: .34, petal: .62, fine: .32 }[kind]
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt(r()) * s * .4 * (.75 + .25 * r()), a = r() * 6.283, k = i / n, v = Math.round(70 + 150 * k + 35 * r()), l = L * (.65 + .5 * r()); g.save(); g.translate(s / 2 + Math.cos(a) * q, s / 2 + Math.sin(a) * q); g.rotate(a + (r() - .5) * 2.2)
    const f = g.createLinearGradient(0, 0, l, 0); f.addColorStop(0, `rgb(${v * .62},${v * .62},${v * .62})`); f.addColorStop(1, `rgb(${v},${v},${v})`); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -l * W, l, 0); g.quadraticCurveTo(l * .45, l * W, 0, 0); g.fill(); g.strokeStyle = `rgba(${v * .5},${v * .5},${v * .5},.6)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore()
  }
  // colour runs on under the clear parts, so edges do not go black as the picture shrinks
  const d = g.getImageData(0, 0, s, s); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 110; d.data[i + 3] = 1 } g.putImageData(d, 0, 0)
  const t = new T.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = false; return t
}
const art: Record<string, T.Texture> = {}, clumpOf = (k: 'leaf' | 'petal' | 'fine') => art[k] ??= clump(k)
type Card = { p: T.Vector3; n: T.Vector3; s: number; tint: [number, number, number]; flower?: boolean }
/** Cards facing every way, lit as though they were the round thing they make up. */
function cards(list: Card[], seed = 3) {
  const r = random(seed), P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], F: number[] = [], q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3()
  list.forEach((c, i) => { q.setFromEuler(e.set((r() - .5) * 2.4, r() * 6.283, (r() - .5) * 2.4)); for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) { v.set(x * c.s, y * c.s, 0).applyQuaternion(q); P.push(c.p.x + v.x, c.p.y + v.y, c.p.z + v.z); v.multiplyScalar(1.1 / c.s).add(c.n).normalize(); N.push(v.x, v.y, v.z); U.push(x + .5, y + .5); C.push(...c.tint, c.flower ? 1 : 0) } F.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3) })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('tint', new T.Float32BufferAttribute(C, 4)); g.setIndex(F); return g
}
export const foliage = (sway = .03, kind: 'leaf' | 'fine' = 'leaf') => new T.ShaderMaterial({
  uniforms: { ...uni, tL: { value: clumpOf(kind) }, tP: { value: clumpOf('petal') }, uSway: { value: sway } }, side: T.DoubleSide, alphaToCoverage: !small,
  vertexShader: `attribute vec4 tint; uniform float uTime,uSway; varying vec3 vP,vN,vL; varying vec2 vU; varying vec4 vT;
   void main(){ vU=uv; vT=tint; vec4 p=vec4(position,1.); vec3 n=normal; 
   #ifdef USE_INSTANCING
   p=instanceMatrix*p; n=normalize(mat3(instanceMatrix)*n); float k=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.2)))*43758.5); vT.rgb*=.75+.5*k; vT.r*=.85+.4*fract(k*7.3);
   #endif
   p=modelMatrix*p; float t=uTime*1.3+p.x*.35+p.z*.27; p.xyz+=vec3(sin(t)+.5*sin(t*2.7+p.y),.35*sin(t*1.7+p.x*2.),cos(t*.8))*uSway*min(1.,max(0.,position.y+.4)); vP=p.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `uniform sampler2D tL,tP; varying vec3 vP,vN; varying vec2 vU; varying vec4 vT; ${SUNFN} ${FAR}
   void main(){ vec4 t=vT.a>.5?texture2D(tP,vU):texture2D(tL,vU); float a=(t.a-.42)/max(fwidth(t.a),.0001)+.5; ${small ? 'if(t.a<.42)discard;' : 'if(a<.06)discard;'}
   vec3 n=normalize(vN); vec3 c=vT.rgb*(.25+1.35*t.r*t.r); c=mix(c,dot(c,vec3(.3,.5,.2))*vec3(.9,1.,.92),uS.z*.72); /* eyes lose colour in the dark */ vec3 l=lightAt(vP+n*.12,n,.55); vec3 v=normalize(vP-cameraPosition); l+=(C0*uH.x+C1*uH.y+C3*uH.w)*pow(max(dot(v,uSun),0.),5.)*.5*t.r;
   gl_FragColor=vec4(away(c*l,vP),${small ? '1.' : 'clamp(a,0.,1.)'}); }` })
const LEAF: [number, number, number][] = [[.085, .17, .025], [.13, .215, .035], [.07, .14, .03], [.18, .23, .045]], BLOOM: [number, number, number][] = [[.78, .05, .27], [.86, .1, .36], [.66, .03, .3]]
function crown(n: number, size: number, rx: number, ry: number, y: number, seed: number, petals = 0) {
  const r = random(seed), out: Card[] = []
  for (let i = 0; i < n; i++) { const a = r() * 6.283, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), d = .55 + .45 * r() ** .5, lump = 1 + .28 * Math.sin(a * 3 + seed) * q, n_ = new T.Vector3(q * Math.cos(a), z, q * Math.sin(a)), b = r() < petals, c = b ? BLOOM[i % 3] : LEAF[i % 4], k = (.55 + .45 * d) * (.72 + .28 * (z * .5 + .5)); out.push({ p: new T.Vector3(n_.x * rx * d * lump, y + z * ry * d, n_.z * rx * d * lump), n: n_, s: size * (.75 + .5 * r()), tint: [c[0] * k, c[1] * k, c[2] * k], flower: b }) }
  return out
}
const Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), E = new T.Euler()
/** Puts one shape in many places. accept says how big it is there, or 0 for not there. */
function spread(g: T.BufferGeometry, m: T.Material, n: number, seed: number, place: (r: () => number) => [number, number], accept: (x: number, z: number, h: number, r: () => number) => number, sink = .03, flat = false) {
  const r = random(seed), at: T.Matrix4[] = []; for (let i = 0; i < n * 14 && at.length < n; i++) { const [x, z] = place(r), h = flat ? LAKE : height(x, z), s = accept(x, z, h, r); if (s > 0) at.push(new T.Matrix4().compose(new T.Vector3(x, h - sink * s, z), Q.setFromEuler(E.set(flat ? 0 : (r() - .5) * .16, r() * 6.283, flat ? 0 : (r() - .5) * .16)), new T.Vector3(s, s * (flat ? 1 : .82 + .4 * r()), s))) }
  const im = new T.InstancedMesh(g, m, at.length); at.forEach((a, i) => im.setMatrixAt(i, a)); im.frustumCulled = false; return im
}

// ---- grass -----------------------------------------------------------------
/** A tuft: a few curved blades from one root. */
function tuft(blades: number, tall: number, wide: number, lean: number, seed: number, heads = false) {
  const r = random(seed), P: number[] = [], K: number[] = [], F: number[] = [], S = 3
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.283, o = r() ** .5 * .16, h = tall * (.55 + .6 * r()), l = lean * (.4 + r()), w = wide * (.7 + .6 * r()), x = Math.cos(a) * o, z = Math.sin(a) * o, f = a + (r() - .5) * 2, t = f + 1.57, base = P.length / 3
    for (let i = 0; i <= S; i++) { const k = i / S, y = h * (k - .18 * l * k * k), d = l * h * k * k, hw = w * (heads && k > .74 ? 2.6 : 1 - k ** 2 * .96); for (const s of [-1, 1]) { P.push(x + Math.cos(f) * d + Math.cos(t) * hw * s, y, z + Math.sin(f) * d + Math.sin(t) * hw * s); K.push(k, heads && k > .74 ? 1 : 0) } if (i < S) { const q = base + i * 2; F.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 2)); g.setIndex(F); return g
}
const blades = () => new T.ShaderMaterial({
  uniforms: uni, side: T.DoubleSide, vertexShader: `attribute vec2 k; varying vec3 vC,vP; ${SUNFN} uniform float uTime;
   float q(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float q2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(q(i),q(i+vec2(1,0)),f.x),mix(q(i+vec2(0,1)),q(i+1.),f.x),f.y); }
   void main(){ vec3 o=instanceMatrix[3].xyz; vec4 p=instanceMatrix*vec4(position,1.); float gust=q2(o.xz*.16-uTime*vec2(.75,.3)),w=k.x*k.x*(p.y-o.y); p.xz+=vec2(.8,.4)*w*(gust*.9-.2+.12*sin(uTime*3.4+o.x*4.+o.z*3.)); p.y-=w*gust*.22; vP=p.xyz;
   float dry=smoothstep(.45,.8,q2(o.xz*.19+7.)*.8+q(o.xz)*.3); vec3 root=mix(vec3(.045,.075,.018),vec3(.13,.1,.04),dry),tip=mix(vec3(.24,.36,.075),vec3(.52,.43,.17),dry); vec3 c=mix(root,tip,k.x*.9+.1)*(.75+.5*q(o.zx)); c=mix(c,vec3(.3,.17,.08),k.y);
   vC=c*lightAt(p.xyz+vec3(0.,.1,0.),normalize(vec3(p.x-o.x,1.2,p.z-o.z)),.35)*(.55+.45*k.x); gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `varying vec3 vC,vP; ${skyFn(3) + AWAY} void main(){ gl_FragColor=vec4(away(vC,vP),1.); }` })

// ---- bougainvillea, over the edge of the roof and up the corners -------------------
function vines() {
  const r = random(21), out: Card[] = [], put = (x: number, y: number, z: number, n: T.Vector3, s: number, petals: number) => { const b = r() < petals, c = b ? BLOOM[Math.floor(r() * 3)] : LEAF[Math.floor(r() * 4)], k = .7 + .5 * r(); out.push({ p: new T.Vector3(x + (r() - .5) * .3, y + (r() - .5) * .3, z + r() * .16), n: n.clone().add(new T.Vector3((r() - .5) * .9, r() * .6, 0)).normalize(), s: s * (.7 + .6 * r()), tint: [c[0] * k, c[1] * k, c[2] * k], flower: b }) }, front = new T.Vector3(0, .35, 1)
  for (const [x0, x1, heart, drop] of [[-15.5, -10.9, -14.6, 1.5], [11.2, 15.5, 14.9, 1.25]] as const) {
    for (let x = x0; x < x1; x += .035) { const d = drop * Math.exp(-(((x - heart) / 1.5) ** 2)) + .28 * noise(x * 1.7, 3) + .12, fade = 1 - Math.abs(x - heart) / 5.2; if (r() > fade + .12) continue; const k = r() ** 1.4; put(x, 4.62 - k * d, .06 + .2 * (1 - k), front, .46, .62); if (r() < .5) put(x, 4.62 + r() * .2, -.1 - r() * .3, UP, .44, .5) }
    for (let y = 0; y < 4.5; y += .03) { const x = (x0 < 0 ? -15.42 : 15.42) + .16 * Math.sin(y * 2.1), w = .16 + .1 * y; put(x + (r() - .5) * w * (x0 < 0 ? 1.4 : -1.4), y, .05, front, .3 + .035 * y, .1 + .11 * y) }
  }
  return cards(out, 9)
}
// ---- on the water ---------------------------------------------------------------
function lilies() {
  const pad = new T.CircleGeometry(.24, 22, .2, 5.9).rotateX(-Math.PI / 2); const petal = (n: number, l: number, o: number) => Array.from({ length: n }, (_, i) => { const g = new T.SphereGeometry(l, 6, 5); g.scale(.3, .09, 1).translate(0, 0, l * .9).rotateX(-o).rotateY(i / n * 6.283); return g })
  const paint = (g: T.BufferGeometry, a: [number, number, number], b: [number, number, number]) => { const p = g.attributes.position, c: number[] = []; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.hypot(p.getX(i), p.getZ(i), p.getY(i)) / .24); c.push(...a.map((v, k) => v + (b[k] - v) * t)) } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g }
  return { pad: paint(pad, [.16, .24, .05], [.07, .15, .035]), flower: paint(mergeGeometries([...petal(9, .11, .35), ...petal(8, .1, .8), ...petal(5, .08, 1.2)]), [.95, .62, .3], [.9, .33, .5]) }
}
const afloat = () => new T.ShaderMaterial({ uniforms: uni, side: T.DoubleSide, vertexShader: 'attribute vec3 color; uniform float uTime; varying vec3 vP,vN,vC; void main(){ vec4 p=instanceMatrix*vec4(position,1.); p.y+=sin(uTime*.9+p.x*.8+p.z*.6)*.012+.028; vP=p.xyz; vN=normalize(mat3(instanceMatrix)*normal); vC=color*(.75+.5*fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*43758.5)); gl_Position=projectionMatrix*viewMatrix*p; }',
  fragmentShader: `varying vec3 vP,vN,vC; ${SUNFN} ${FAR} void main(){ vec3 n=normalize(vN); n*=sign(n.y+.001); vec3 v=normalize(cameraPosition-vP); vec3 c=vC*lightAt(vP,n,.4); c+=sky(reflect(-v,n),0.)*pow(1.-max(dot(n,v),0.),4.)*.3; gl_FragColor=vec4(away(c,vP),1.); }` })

/** The jacarandas came nearly bare. This gives each one a full crown, in flower, hung on the twigs it already has. */
export function blossom(leaves: T.BufferGeometry, at: T.Matrix4, like: T.InstancedMesh) {
  const p = leaves.attributes.position, r = random(61), box = new T.Box3(), v = new T.Vector3(), mid = new T.Vector3(), list: Card[] = []; for (let i = 0; i < p.count; i += 7) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(at)); box.getCenter(mid); mid.y = box.min.y + (box.max.y - box.min.y) * .3
  for (let i = 0; i < few(2600); i++) { v.fromBufferAttribute(p, Math.floor(r() * p.count)).applyMatrix4(at); const n = v.clone().sub(mid).normalize(), b = r() < .5, c: [number, number, number] = b ? [[.34, .22, .68], [.42, .29, .76], [.29, .18, .6]][i % 3] as [number, number, number] : LEAF[i % 4], k = .65 + .45 * r(); list.push({ p: v.clone(), n, s: .48 + .44 * r(), tint: [c[0] * k, c[1] * k, c[2] * k], flower: b && r() < .5 }) }
  const back = at.clone().invert(), g = cards(list, 62), im = new T.InstancedMesh(g, foliage(.05, 'fine'), like.count), m = new T.Matrix4(); for (let i = 0; i < like.count; i++) { like.getMatrixAt(i, m); im.setMatrixAt(i, m.multiply(back)) } im.frustumCulled = false; im.layers.enable(SUNLIT); return im
}
const wet = (x: number, z: number) => shore(x) - z
let grown: (T.Mesh | T.InstancedMesh)[] | undefined      // loading mounts the scene more than once; the land is made once
export function Land() {
  const all = useMemo(() => grown ??= (() => {
    const land = ground(), near_ = new T.Mesh(near(), land), far_ = new T.Mesh(far(), land), leaf = foliage(.035), still = foliage(.02, 'fine'), grass = blades(), float = afloat(), lily = lilies(); near_.frustumCulled = far_.frustumCulled = false
    const open = (x: number, z: number) => (Math.abs(x) > 17.15 || z < -8.7) && wet(x, z) > .5 && Math.abs(x - path(z)) > (z < -8 && Math.abs(x) < 16 ? 1.15 : 0)
    // thick beside the house, thinner as it goes
    const yard = (r: () => number): [number, number] => { const k = r(); return k < .36 ? [(17 + 26 * r() ** 1.5) * (r() < .5 ? -1 : 1), -9 + 14 * r()] : [(r() - .5) * 84, -8.6 - 40 * r() ** 1.5] }
    const lawn = spread(tuft(8, .3, .0095, .55, 4), grass, few(15000), 5, yard, (x, z, _, r) => open(x, z) && noise(x * .3, z * .3) * .8 + r() * .5 > .36 ? .62 + .75 * noise(x * .12 + 3, z * .12) : 0)
    const tall = spread(tuft(13, .95, .011, .62, 8), grass, few(900), 15, yard, (x, z, _, r) => open(x, z) && noise(x * .2 + 31, z * .2) > .62 ? .6 + .5 * r() : 0)
    const edge = (r: () => number): [number, number] => { const x = (17.3 + 42 * r() ** 1.3) * (r() < .5 ? -1 : 1); return [x, shore(x) + (r() - .5) * 2.6] }
    const reeds = spread(tuft(16, 1.75, .014, .3, 12), grass, few(900), 25, edge, (x, z, _, r) => noise(x * .28 + 5, z * .1) > .4 && Math.abs(wet(x, z)) < 1.2 ? .6 + .55 * r() : 0, .2), cattail = spread(tuft(4, 2.1, .013, .12, 13, true), grass, few(210), 26, edge, (x, z) => noise(x * .28 + 5, z * .1) > .5 && Math.abs(wet(x, z)) < .9 ? .85 : 0, .2)
    // bushes: against the house, round the trees, along the shore
    const bush = cards(crown(46, .62, .8, .58, .42, 5), 5), rose = cards(crown(46, .5, .8, .6, .5, 6, .5), 6)
    const beds = (r: () => number): [number, number] => r() < .5 ? [(17.4 + 3.2 * r()) * (r() < .5 ? -1 : 1), -8 + 12 * r()] : r() < .5 ? [(3 + 13 * r()) * (r() < .5 ? -1 : 1), -9 - 1.4 * r()] : [(r() - .5) * 90, -14 - 34 * r()]
    const bushes = spread(bush, leaf, few(190), 31, beds, (x, z, _, r) => open(x, z) && noise(x * .35, z * .35 + 8) > .44 ? .55 + .95 * r() : 0, .08), roses = spread(rose, leaf, few(44), 33, beds, (x, z, _, r) => open(x, z) && Math.abs(x) < 24 && z > -14 ? .55 + .6 * r() : 0, .06)
    // the wood behind, and on the hills across the water
    const trunk = new T.CylinderGeometry(.09, .17, 2.6, 6).translate(0, 1.2, 0), bark: number[] = []; for (let i = 0; i < trunk.attributes.position.count; i++) bark.push(.1, .07, .05, 0); trunk.setAttribute('tint', new T.Float32BufferAttribute(bark, 4)); { const u = trunk.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .5, .5) }
    const kinds = [mergeGeometries([cards([...crown(44, 1.9, 2.1, 1.5, 3.9, 2), ...crown(16, 1.5, 1.2, .8, 2.9, 7)], 2), trunk]), mergeGeometries([cards([...crown(34, 1.7, 1.45, 2.1, 4, 4), ...crown(14, 1.3, 1, .9, 5.6, 8)], 4), trunk])]
    const wood = (r: () => number): [number, number] => { const a = r() * 6.283, d = 44 + 330 * r() ** 1.55; return [Math.cos(a) * d, Math.sin(a) * d] }
    const trees = kinds.map((g, i) => spread(g, still, few(1100), 41 + i, wood, (x, z, h, r) => h > -.2 && wet(x, z) > 2 || h > .8 ? noise(x * .021 + i * 9, z * .021) + r() * .3 > .5 && Math.abs(x - path(z)) > 4 ? (.95 + .95 * r()) * (1 + Math.hypot(x, z) * .0011) : 0 : 0, .1))
    const coves = [[-9.6, 13.2, 4.2], [11.5, 14.6, 4.6], [-21, 9.5, 5], [23, 10, 5], [7.5, 21, 1.9]], cove = (r: () => number): [number, number] => { const c = coves[Math.floor(r() * coves.length)], a = r() * 6.283, d = c[2] * r() ** .65; return [c[0] + Math.cos(a) * d * 1.3, c[1] + Math.sin(a) * d * .6] }, taken: [number, number, number][] = []
    const apart = (gap: number, s: number) => (x: number, z: number) => { if (z < 11 && Math.abs(x) < 17.4 || Math.abs(x) < 1.9 || wet(x, z) > -.6 || Math.hypot(x - 2.75, z - 24.6) < 3.6 || taken.some(t => Math.hypot(t[0] - x, t[1] - z) < (gap + t[2]) * .24)) return 0; taken.push([x, z, gap]); return s * (.7 + .6 * noise(x * 9, z * 9)) }
    const flowers = spread(lily.flower, float, few(30), 51, cove, apart(.9, 1), 0, true), pads = spread(lily.pad, float, few(330), 52, cove, apart(1, 1), 0, true)
    const climb = new T.Mesh(vines(), leaf); climb.layers.enable(SUNLIT); climb.frustumCulled = false
    for (const m of [lawn, tall]) m.layers.set(UNMIRRORED)
    return [near_, far_, ...trees, bushes, roses, climb, reeds, cattail, lawn, tall, pads, flowers]
  })(), [])
  const indoors = useMemo(() => all.slice(-4), [all]), lawnful = useMemo(() => (indoors[0] as T.InstancedMesh).instanceMatrix.count, [indoors])
  useFrame(() => { const s = live.s; indoors[2].visible = indoors[3].visible = s < 4.6 || s > 6.4; (indoors[0] as T.InstancedMesh).count = Math.round(lawnful * (useStay.getState().ease > 1 ? .4 : 1)) })
  return <>{all.map(o => <primitive key={o.uuid} object={o} />)}</>
}
