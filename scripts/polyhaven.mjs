// Downloads the Poly Haven (CC0) sources into .cache/ph. Run: npm run assets. Files already there are skipped.
import fs from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
export const MODELS = ['stone_fire_pit', 'brass_diya_lantern', 'Lantern_01', 'brass_vase_03', 'brass_pot_01', 'brass_goblets', 'wicker_basket_01', 'planter_pot_clay', 'wooden_bowl_01', 'food_pomegranate_01', 'croissant', 'carved_wooden_plate', 'chinese_tea_table', 'vintage_suitcase', 'ornate_mirror_01', 'wooden_stool_01', 'jacaranda_tree', 'fern_02', 'shrub_02', 'rock_moss_set_01', 'throw_pillows_01', 'mid_century_lounge_chair', 'modern_arm_chair_01', 'round_wooden_table_01', 'side_table_01', 'pachira_aquatica_01']
export const TEX = ['patterned_clay_plaster', 'teak_veneer', 'wood_floor_deck', 'rough_linen', 'stone_pavers', 'red_sandstone_pavement', 'reed_roof_03', 'marble_mosaic_tiles', 'leafy_grass', 'quatrefoil_jacquard_fabric']
export const SKIES = ['qwantani_afternoon_puresky', 'industrial_sunset_02_puresky', 'qwantani_night_puresky', 'qwantani_sunrise_puresky']
const OUT = '.cache/ph', H = { headers: { 'User-Agent': 'site-asset-fetcher' } }
const info = async id => (await fetch('https://api.polyhaven.com/files/' + id, H)).json()
const jobs = []
const want = (url, to) => existsSync(to) || jobs.push([url, to])
await Promise.all([
  ...MODELS.map(async id => { const g = (await info(id)).gltf['1k'].gltf; want(g.url, `${OUT}/models/${id}/${id}.gltf`); for (const [k, v] of Object.entries(g.include)) want(v.url, `${OUT}/models/${id}/${k}`) }),
  ...TEX.map(async id => { const f = await info(id); for (const [k, n] of [['Diffuse', 'd'], ['nor_gl', 'n'], ['Rough', 'r']]) want(f[k]['2k'].jpg.url, `${OUT}/tex/${id}_${n}.jpg`) }),
  ...SKIES.map(async id => { const f = await info(id); want(f.hdri['2k'].hdr.url, `${OUT}/sky/${id}.hdr`); want(f.tonemapped.url, `${OUT}/sky/${id}.jpg`) })])
let bytes = 0, bad = []
await Promise.all(Array.from({ length: 16 }, async () => {
  while (jobs.length) {
    const [url, to] = jobs.pop()
    try { const r = await fetch(url, H); if (!r.ok) throw new Error(r.status); const b = Buffer.from(await r.arrayBuffer()); await fs.mkdir(path.dirname(to), { recursive: true }); await fs.writeFile(to, b); bytes += b.length } catch (e) { bad.push(url + ' ' + e.message) }
  }
}))
console.log((bytes / 1e6).toFixed(0) + ' MB downloaded', bad.length ? 'FAILED ' + bad.join('\n') : 'all complete')
