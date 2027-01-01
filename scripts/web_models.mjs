// Packs the Blender exports for the web: small textures, light stored in bytes, meshopt compression.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, weld, meshopt, textureCompress } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import fs from 'node:fs'
await MeshoptEncoder.ready; await MeshoptDecoder.ready
import { Logger } from '@gltf-transform/core'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const OURS = new Set(['plaster', 'stone', 'teak', 'deck', 'reed', 'mosaic', 'grass', 'linen'])
await Promise.all(['shell', 'props'].map(async n => {
  const doc = (await io.read(`.cache/bake/${n}.glb`)).setLogger(new Logger(Logger.Verbosity.ERROR)), root = doc.getRoot(); let tris = 0
  for (const node of root.listNodes()) for (const p of node.getMesh()?.listPrimitives() ?? []) {
    const m = p.getMaterial()?.getName() ?? '', flame = /flame/.test(node.getName()); tris += (p.getIndices()?.getCount() ?? 0) / 3
    for (const s of p.listSemantics()) {
      const a = p.getAttribute(s)
      if (/^_/.test(s)) {
        if (!/^_(day|dusk|night|morn)$/i.test(s) || flame || n === 'shell') { p.setAttribute(s, null); continue }
        const c = a.getCount(), out = new Uint8Array(c * 4), e = []
        for (let i = 0; i < c; i++) { a.getElement(i, e); for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(Math.min(1, Math.max(0, e[k])) * 127) * 2; out[i * 4 + 3] = 255 }      // coarser steps pack far better and are not visible
        p.setAttribute(s, doc.createAccessor().setType('VEC4').setArray(out).setNormalized(true))
      } else if (s === 'TANGENT' || s.startsWith('COLOR') || (n === 'props' && s === 'TEXCOORD_1') || (flame && s !== 'POSITION')) p.setAttribute(s, null)
    }
    if (n === 'shell' || OURS.has(m)) { const mat = p.getMaterial(); for (const k of ['BaseColor', 'Normal', 'MetallicRoughness', 'Occlusion', 'Emissive']) mat?.[`set${k}Texture`](null) }
  }
  await doc.transform(prune({ keepAttributes: true }), dedup(), weld(), ...(n === 'props' ? [textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 78, resize: [512, 512] })] : []), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: n === 'shell' ? 16 : 15, quantizeTexcoord: 14, quantizeNormal: 8, quantizeGeneric: 8 }))
  await io.write(`public/models/${n}.glb`, doc); console.log(n, (fs.statSync(`public/models/${n}.glb`).size / 1e6).toFixed(1) + ' MB', Math.round(tris) + ' tris', root.listTextures().length + ' textures')
}))
