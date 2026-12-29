/**
 * What is in the hand, among the washes on the ground (groundMarks.ts), which lie over whatever stands there: the red of what it has moved aside for lies under it, and where something stands
 * in its way one sees that through it. A hotel covered the nine squares of trees it was refused for, and the nearest place looked forbidden (36, 38, 39 of the strangers' pictures, 2026-12-29).
 */
import { Mesh, type Material, type Object3D } from 'three'

/** Of what is drawn see-through the lower is first; the other washes begin at 3. */
export const HELD_ORDER = { under: 2.5, held: 2.7 } as const
/** What is left of it where it is seen through. */
const GLASS = 0.35

const copyOf = (m: Material, clear: boolean): Material => {
  const out = m.clone()
  // A copy leaves out what the look has put into its shader.
  out.onBeforeCompile = m.onBeforeCompile
  out.customProgramCacheKey = m.customProgramCacheKey
  out.transparent = true
  if (clear) { out.opacity = m.opacity * GLASS; out.depthWrite = false }
  return out
}

/** Draws all under `root` in its place among the washes, `clear`: as glass. The way back gives each its own again; call it before anything of it is changed or let go. */
export function amongWashes(root: Object3D, clear: boolean): () => void {
  const was: { readonly mesh: Mesh; readonly own: Mesh['material']; readonly order: number }[] = [], copies = new Map<Material, Material>()
  const copy = (m: Material): Material => { let out = copies.get(m); if (!out) copies.set(m, (out = copyOf(m, clear))); return out }
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const mesh = o as Mesh, own = mesh.material
    was.push({ mesh, own, order: mesh.renderOrder })
    mesh.material = Array.isArray(own) ? own.map(copy) : copy(own)
    mesh.renderOrder = HELD_ORDER.held
  })
  return () => {
    for (const { mesh, own, order } of was) { mesh.material = own; mesh.renderOrder = order }
    for (const c of copies.values()) c.dispose()
  }
}
