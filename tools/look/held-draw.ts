// Loaded by tools/look/held.ts under Vite's module runner (the art gathers its assets with import.meta.glob).
// Look round eighteen: the held rifle and hands at a clip and time, drawn flat in their own paint on the print's grid
// (320 x 180, the night's lens; nothing of the night's light), with a z-buffer, scaled up 4 times. To place a held
// piece without a browser; the night's own frames are live.ts's.
import * as T from 'three'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { getAsset } from '../../src/assets/registry.ts'
import { png } from '../sound/png.ts'

export function heldPicture(clip: string, t: number, gun: 'fp.rifle' | 'fp.heavy'): Buffer {
const [W, H, S] = [320, 180, 4]
const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
camera.updateProjectionMatrix()
camera.updateMatrixWorld()
const rgb = new Uint8Array(W * H * 3).fill(18)
const depth = new Float32Array(W * H).fill(Infinity)
const toPixel = (v: T.Vector3): [number, number] => {
  const p = v.clone().project(camera)
  return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H]
}
const edge = (p: [number, number], q: [number, number], x: number, y: number) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
const light = new T.Vector3(0.3, 0.6, 0.75).normalize()
function fill(a: T.Vector3, b: T.Vector3, c: T.Vector3, colour: [number, number, number], glow: boolean) {
  if (a.z > -NIGHT_PRINT.near || b.z > -NIGHT_PRINT.near || c.z > -NIGHT_PRINT.near) return
  const n = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize()
  const shade = glow ? 1 : 0.35 + 0.65 * Math.abs(n.dot(light))
  const P = [toPixel(a), toPixel(b), toPixel(c)] as const
  const z = (a.z + b.z + c.z) / 3
  const xs = P.map((p) => p[0])
  const ys = P.map((p) => p[1])
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.ceil(Math.max(...ys))); y++)
    for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.ceil(Math.max(...xs))); x++) {
      const s = [edge(P[0], P[1], x + 0.5, y + 0.5), edge(P[1], P[2], x + 0.5, y + 0.5), edge(P[2], P[0], x + 0.5, y + 0.5)]
      if (!(s.every((v) => v >= 0) || s.every((v) => v <= 0))) continue
      const i = y * W + x
      if (-z >= depth[i]!) continue
      depth[i] = -z
      for (let k = 0; k < 3; k++) rgb[i * 3 + k] = Math.round(255 * Math.min(1, colour[k]! * shade))
    }
}
for (const name of [gun, 'fp.hands'] as const) {
  const piece = getAsset(name, assetSpec(name).size, name === 'fp.hands' && gun === 'fp.heavy' ? 1 : 0, 'breach')
  new T.Group().add(piece.root)
  piece.setPose(clip, t)
  piece.root.updateMatrixWorld(true)
  piece.root.traverse((n) => {
    if (!(n instanceof T.Mesh)) return
    for (let q: T.Object3D | null = n; q; q = q.parent) if (!q.visible) return
    const pos = n.geometry.getAttribute('position')
    const paint = n.geometry.getAttribute('paint')
    const index = n.geometry.index
    const m = n.matrixWorld
    const at = (i: number) => new T.Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i).applyMatrix4(m)
    const corners = index ? index.count : pos.count
    for (let i = 0; i < corners; i += 3) {
      const j = index ? index.getX(i) : i
      const colour: [number, number, number] = paint ? [paint.getX(j), paint.getY(j), paint.getZ(j)] : [0.6, 0.6, 0.6]
      fill(at(i), at(i + 1), at(i + 2), colour, paint ? paint.getW(j) === 60 : false)
    }
  })
  piece.dispose()
}
const big = new Uint8Array(W * S * H * S * 3)
for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) for (let k = 0; k < 3; k++) big[(y * W * S + x) * 3 + k] = rgb[(Math.floor(y / S) * W + Math.floor(x / S)) * 3 + k]!
return png({ width: W * S, height: H * S, rgb: big } as never)
}
