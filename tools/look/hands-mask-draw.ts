// Loaded by tools/look/hands-mask.ts under Vite's module runner (the art gathers its assets with import.meta.glob).
// Look round twenty-two: the print's pixels (320 x 180, rows from the frame's top) the held pieces cover on the walk, the
// rifle at the ready and lowered (HANDS.drop), with the flare in the left hand: where a lead's arrow is "under the hands".
import * as T from 'three'
import { HANDS, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { getAsset } from '../../src/assets/registry.ts'

export const W = 320
export const H = 180

export function handsMask(pieces: readonly string[] = ['fp.rifle', 'fp.hands', 'fp.flare']): Uint8Array {
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const mask = new Uint8Array(W * H)
  const toPixel = (v: T.Vector3): [number, number] => {
    const p = v.clone().project(camera)
    return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H]
  }
  const edge = (p: [number, number], q: [number, number], x: number, y: number) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
  const fill = (a: T.Vector3, b: T.Vector3, c: T.Vector3) => {
    if (a.z > -NIGHT_PRINT.near || b.z > -NIGHT_PRINT.near || c.z > -NIGHT_PRINT.near) return
    const P = [toPixel(a), toPixel(b), toPixel(c)] as const
    const xs = P.map((p) => p[0])
    const ys = P.map((p) => p[1])
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.ceil(Math.max(...ys))); y++)
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.ceil(Math.max(...xs))); x++) {
        const s = [edge(P[0], P[1], x + 0.5, y + 0.5), edge(P[1], P[2], x + 0.5, y + 0.5), edge(P[2], P[0], x + 0.5, y + 0.5)]
        if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) mask[y * W + x] = 1
      }
  }
  for (const drop of [0, HANDS.drop])
    for (const t of [0, 0.15, 0.3, 0.45, 0.6])
      for (const name of pieces as readonly ('fp.rifle' | 'fp.hands' | 'fp.flare')[]) {
        const piece = getAsset(name, assetSpec(name).size, 0, 'breach')
        const hung = new T.Group().add(piece.root)
        hung.position.y = -drop
        hung.updateMatrixWorld(true)
        piece.setPose(name === 'fp.flare' ? 'idle' : 'walk', t)
        piece.root.updateMatrixWorld(true)
        piece.root.traverse((n) => {
          if (!(n instanceof T.Mesh)) return
          for (let q: T.Object3D | null = n; q; q = q.parent) if (!q.visible) return
          const pos = n.geometry.getAttribute('position')
          const index = n.geometry.index
          const m = n.matrixWorld
          const at = (i: number) => new T.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(m)
          const corners = index ? index.count : pos.count
          for (let i = 0; i < corners; i += 3) fill(at(i), at(i + 1), at(i + 2))
        })
        piece.dispose()
      }
  return mask
}
