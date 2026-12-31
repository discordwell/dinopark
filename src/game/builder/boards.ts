/** The boards that stand over the plan, where each is drawn on the page: a pen's sign, a tower's roof badge, the sale board. For whatever points at one. */
import { Box3, Matrix4, Vector3, type BufferGeometry, type Camera, type Material, type Mesh, type Object3D } from 'three'
import { seatedFace } from '../../assets/looks/brochure/index.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { canvasBox } from '../../gfx/canvasBox.ts'
import type { Stage } from '../../gfx/stage.ts'

/** How wide the badge for what a pen lacks is at the right end of its board, in heights of the board. */
export const BADGE = 0.82
export interface DrawnBoard {
  /** The board's asset: a gate's board, the land for sale's (R148), or a tower, whose roof badge it is. */
  readonly asset: string
  readonly x: number
  readonly z: number
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** A board's face in its own frame: every vertex but the straps' feet, which hang down to the ground as it is lifted. */
const faces = new WeakMap<BufferGeometry, Box3>()
function faceBox(g: BufferGeometry): Box3 {
  let box = faces.get(g)
  if (box) return box
  box = new Box3()
  const p = g.getAttribute('position'), v = new Vector3()
  for (let i = 0; i < p.count; i++) if (p.getY(i) >= PLAN_LOOK.boardFeetBelow) box.expandByPoint(v.fromBufferAttribute(p, i))
  faces.set(g, box)
  return box
}

export function boardsOnPage(drawn: readonly Object3D[], stage: Stage, camera: Camera): DrawnBoard[] {
  // The board's own draw hook, run once here and undone, gives the matrix it is drawn with this frame.
  const rect = canvasBox(stage.renderer.domElement)
  const out: DrawnBoard[] = []
  for (const o of drawn) {
    // A board drawn as a group (the sale board, a tower) is measured by the face spaceSigns seats, or its first mesh with a draw hook.
    let mesh = seatedFace(o) ?? (o as Mesh)
    if (!mesh.isMesh) o.traverse((c) => { if (!mesh.isMesh && (c as Mesh).isMesh && Object.hasOwn(c, 'onBeforeRender')) mesh = c as Mesh })
    if (!mesh.isMesh || !o.parent) continue
    const at = o.getWorldPosition(new Vector3())
    const saved = mesh.matrixWorld.clone()
    mesh.onBeforeRender(stage.renderer, stage.scene, camera, mesh.geometry, mesh.material as Material, null as never)
    const world = new Matrix4().copy(mesh.matrixWorld)
    mesh.matrixWorld.copy(saved)
    const box = faceBox(mesh.geometry)
    if (box.isEmpty()) continue
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
    const v = new Vector3()
    for (let k = 0; k < 8; k++) {
      v.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).applyMatrix4(world).project(camera)
      const x = rect.left + ((v.x + 1) / 2) * rect.width, y = rect.top + ((1 - v.y) / 2) * rect.height
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y)
    }
    out.push({ asset: o.name, x: at.x, z: at.z, left: l, top: t, width: r - l, height: b - t })
  }
  return out
}
