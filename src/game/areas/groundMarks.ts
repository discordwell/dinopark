/** Washes on the ground of the area in view: where the thing in hand fits, where the planes or the guns are heard, what a stretch of fence would take in. */
import { Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'
import { mid } from './areaEntities.ts'
import { HELD_ORDER } from './heldLook.ts'
import { sxOf, syOf } from '../../core/frontback/pieces.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'

export interface Wash {
  readonly cells: readonly number[]
  readonly colour: string
  readonly opacity: number
  /** 0.9 of a cell apart; 1 joined. */
  readonly size?: number
  /** `cells` are the garden's spots, this many metres wide, sixteen to a cell (core/frontback/pieces.ts). */
  readonly metres?: number
  /** It lies under what is in the hand (heldLook.ts), and not over it as the others do. */
  readonly under?: true
}

export function createGroundMarks(parent: Group): { show(washes: readonly Wash[]): void; dispose(): void } {
  const plane = new PlaneGeometry(M, M).rotateX(-Math.PI / 2)
  let shown = ''
  let meshes: { mesh: InstancedMesh; material: MeshBasicMaterial }[] = []
  const clear = (): void => { for (const m of meshes) { m.mesh.removeFromParent(); m.mesh.dispose(); m.material.dispose() } meshes = [] }
  return {
    show(washes) {
      const key = washes.map((w) => `${w.colour}${w.opacity}${w.size ?? 0.92}${w.metres ?? ''}${w.under ? 'u' : ''}:${w.cells.length}:${w.cells.reduce((h, c) => (h * 31 + c) | 0, 7)}`).join('|')
      if (key === shown) return
      shown = key
      clear()
      const at = new Matrix4()
      washes.forEach((w, k) => {
        if (!w.cells.length) return
        const material = new MeshBasicMaterial({ color: new Color(w.colour), transparent: true, opacity: w.opacity, depthWrite: false, depthTest: false })
        const mesh = new InstancedMesh(plane, material, w.cells.length)
        const { metres } = w, s = (w.size ?? 0.92) * (metres ? metres / M : 1)
        w.cells.forEach((c, i) => { const p = metres ? { x: (sxOf(c) + 0.5) * metres, z: (syOf(c) + 0.5) * metres } : mid(c); at.makeScale(s, 1, s).setPosition(p.x, 0.3 + k * 0.02, p.z); mesh.setMatrixAt(i, at) })
        mesh.renderOrder = w.under ? HELD_ORDER.under : 3 + k * 0.1
        mesh.frustumCulled = false
        parent.add(mesh)
        meshes.push({ mesh, material })
      })
    },
    dispose() { clear(); plane.dispose() },
  }
}
