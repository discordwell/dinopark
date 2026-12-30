/** Where a riding trail begins and where it ends, from the moment it is in the hand (2026-12-29: whoever was told of a red arch looked for it, with a notice lying over it): a ring round each arch, the first till the trail has begun; and the trail there is, pale, till the new one is closed. */
import { Color, Mesh, type Material, type Object3D } from 'three'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { ringsOn } from '../builder/rings.ts'
import { mid } from './areaEntities.ts'

/** `shut`: with the stretch in his hand no way would be left to it. */
export const gateRings = (at: readonly { readonly x: number; readonly z: number; readonly shut?: boolean }[]): ReturnType<typeof ringsOn> => ringsOn(at.map(({ x, z, shut }) => ({ x, z, colour: shut ? '#ed4034' : '#ffb928', opacity: 0.95, out: 17, broad: 4 })))

/** Whether this place, in the zone's metres, is on the trail as it is drawn: it swings wide of its squares, and a click on its edge was a click on nothing, twice (2026-12-29). */
export function byTrail(line: readonly number[] | null | undefined, at: { readonly x: number; readonly z: number } | null): boolean {
  if (!line || !at) return false
  return line.some((c, i) => {
    const a = mid(c), b = mid(line[i + 1] ?? c), dx = b.x - a.x, dz = b.z - a.z, long = dx * dx + dz * dz
    const k = long === 0 ? 0 : Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / long))
    return Math.hypot(at.x - a.x - dx * k, at.z - a.z - dz * k) < M * 1.1
  })
}

const pales = new WeakMap<Material, Material>()
const paleOf = (m: Material): Material => {
  let pale = pales.get(m)
  if (!pale) {
    pale = Object.assign(m.clone(), { transparent: true, opacity: 0.42, depthWrite: false })
    if ('color' in pale && pale.color instanceof Color) pale.color.multiplyScalar(1.8)
    pales.set(m, pale)
  }
  return pale
}
/** What stands under this root, seen through, and a little lower than the new one. */
export function paled(root: Object3D): void {
  root.position.y -= 0.05
  root.traverse((o) => { if (o instanceof Mesh) o.material = Array.isArray(o.material) ? o.material.map(paleOf) : paleOf(o.material) })
}
