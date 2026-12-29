/** Where a riding trail begins, from the moment it is in the hand (2026-12-29: whoever was told of a red arch looked for it, with a notice lying over it): a ring round the arch; and the trail there is, pale, till the new one is closed. */
import { Mesh, MeshBasicMaterial, RingGeometry, type Material, type Object3D } from 'three'

/** The ring's inner and outer edge, metres. */
const RING = [13, 17] as const

export function startRing(x: number, z: number): { readonly root: Object3D; dispose(): void } {
  const geometry = new RingGeometry(...RING, 40).rotateX(-Math.PI / 2), material = new MeshBasicMaterial({ color: '#ffb928', transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }), root = new Mesh(geometry, material)
  root.position.set(x, 1, z)
  root.renderOrder = 30
  return { root, dispose() { geometry.dispose(); material.dispose() } }
}

const pales = new WeakMap<Material, Material>()
const paleOf = (m: Material): Material => {
  let pale = pales.get(m)
  if (!pale) { pale = m.clone(); pale.transparent = true; pale.opacity = 0.32; pale.depthWrite = false; pales.set(m, pale) }
  return pale
}
/** What stands under this root, seen through, and a little lower than the new one. */
export function paled(root: Object3D): void {
  root.position.y -= 0.05
  root.traverse((o) => { if (o instanceof Mesh) o.material = Array.isArray(o.material) ? o.material.map(paleOf) : paleOf(o.material) })
}
