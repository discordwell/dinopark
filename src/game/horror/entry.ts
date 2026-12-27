/**
 * R423: where a round goes into an animal as it is drawn, so that the picture shows it there and at no other place. The rules' body (src/core/breach/nightBody.ts) is the drawn one to within a hand; here the
 * skin itself is asked, posed as this frame has it: the first of its faces on the round's line, or, where the line goes by it by that hand, or by the tick it has moved on since, what of it is nearest.
 */
import * as T from 'three'

export interface Entry {
  /** In the world. */
  readonly at: T.Vector3
  /** On the hide as it was cut, before any bone turned it (hide.ts `wounds`). */
  readonly cut: T.Vector3
  readonly metres: number
}

const [ab, ac, across, to, up] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]

/** Where the line from `from` along `way` (a step of length 1) meets the triangle `a b c`: how far on, and the shares of `b` and `c` there; null: it does not. */
function meets(from: T.Vector3, way: T.Vector3, a: T.Vector3, b: T.Vector3, c: T.Vector3): readonly [number, number, number] | null {
  ab.subVectors(b, a)
  ac.subVectors(c, a)
  across.crossVectors(way, ac)
  const flat = ab.dot(across)
  if (Math.abs(flat) < 1e-12) return null
  to.subVectors(from, a)
  const v = to.dot(across) / flat
  if (v < 0 || v > 1) return null
  up.crossVectors(to, ab)
  const w = way.dot(up) / flat, metres = ac.dot(up) / flat
  return w < 0 || v + w > 1 || metres <= 0 ? null : [metres, v, w]
}

/** `mesh` with its bones and its place as they are drawn this frame. */
export function entryOf(mesh: T.Mesh, from: T.Vector3, way: T.Vector3): Entry {
  const { position } = mesh.geometry.attributes as { position: T.BufferAttribute }, index = mesh.geometry.index, skinned = mesh as T.SkinnedMesh
  const posed = Array.from({ length: position.count }, (_, i) => {
    const p = new T.Vector3().fromBufferAttribute(position, i)
    if (skinned.isSkinnedMesh) skinned.applyBoneTransform(i, p)
    return p.applyMatrix4(mesh.matrixWorld)
  })
  const cut = (i: number): T.Vector3 => new T.Vector3().fromBufferAttribute(position, i)
  let best: Entry | null = null
  for (let i = 0, n = index ? index.count : position.count; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => (index ? index.getX(i + j) : i + j)) as [number, number, number], hit = meets(from, way, posed[a]!, posed[b]!, posed[c]!)
    if (hit === null || (best !== null && hit[0] >= best.metres)) continue
    const [metres, v, w] = hit
    best = { metres, at: from.clone().addScaledVector(way, metres), cut: cut(a).multiplyScalar(1 - v - w).addScaledVector(cut(b), v).addScaledVector(cut(c), w) }
  }
  if (best !== null) return best
  let [near, least, metres] = [0, Infinity, 0]
  posed.forEach((p, i) => {
    const along = Math.max(0, to.subVectors(p, from).dot(way)), off = to.addScaledVector(way, -along).lengthSq()
    if (off < least) [near, least, metres] = [i, off, along]
  })
  return { metres, at: posed[near]!, cut: cut(near) }
}
