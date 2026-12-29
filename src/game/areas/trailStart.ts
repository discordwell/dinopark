/** Where a riding trail begins, from the moment it is in the hand (2026-12-29: whoever was told of a red arch looked for it, with a notice lying over it): a ring round the arch; and the trail there is, pale, till the new one is closed. */
import { Color, Mesh, type Material, type Object3D } from 'three'
import { ringsOn } from '../builder/rings.ts'

export const startRing = (x: number, z: number): ReturnType<typeof ringsOn> => ringsOn([{ x, z, colour: '#ffb928', opacity: 0.95, out: 17, broad: 4 }])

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
