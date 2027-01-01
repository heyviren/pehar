import { Vector3 } from 'three'
/** Where the light comes from at each of the four baked hours: day, dusk, night, morning. */
export const SUNS = [[-.62, 40, .78], [-.93, 7, .37], [-.3, 35, .95], [.94, 15, .34]].map(([x, el, z]) => { const e = el * Math.PI / 180; return new Vector3(x, 0, z).normalize().multiplyScalar(Math.cos(e)).setY(Math.sin(e)) })
