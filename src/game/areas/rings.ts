/** Rings on the ground, seen through whatever stands there: where a riding trail begins, and the platforms a viewing tower could stand on. */
import { Group, Mesh, MeshBasicMaterial, RingGeometry, type Object3D } from 'three'

export interface Ring {
  /** Its middle, metres. */
  readonly x: number
  readonly z: number
  readonly colour: string
  readonly opacity: number
  /** Metres from its middle to its outer edge, and how broad it is. */
  readonly out: number
  readonly broad: number
}
const flat = new Map<string, RingGeometry>()
/** One shape for each size there is, kept for good. */
const shape = ({ out, broad }: Ring): RingGeometry => {
  const key = `${out}:${broad}`
  let g = flat.get(key)
  if (!g) flat.set(key, (g = new RingGeometry(out - broad, out, 40).rotateX(-Math.PI / 2)))
  return g
}
export function ringsOn(all: readonly Ring[]): { readonly root: Object3D; dispose(): void } {
  const root = new Group(), inks = new Map<string, MeshBasicMaterial>()
  for (const r of all) {
    const key = `${r.colour}${r.opacity}`
    let ink = inks.get(key)
    if (!ink) inks.set(key, (ink = new MeshBasicMaterial({ color: r.colour, transparent: true, opacity: r.opacity, depthTest: false, depthWrite: false })))
    const m = new Mesh(shape(r), ink)
    m.position.set(r.x, 1, r.z)
    m.renderOrder = 30
    root.add(m)
  }
  return { root, dispose() { for (const m of inks.values()) m.dispose() } }
}
