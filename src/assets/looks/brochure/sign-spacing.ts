import { Matrix4, OrthographicCamera, Vector3, type Mesh, type Object3D } from 'three'
import { atDraw } from './effects.ts'

// The gate board has two short mounting straps. A scene has full poles.
// Only extend the lower ends, leaving the faces and their pins rigid.
type Mount = {
  halfWidth: number
  top: number
  bottom: number
  gauge: number
  max: number
  lift: number
  tilted: boolean
  feet: [index: number, x: number][]
}
const tilt = -0.23
const pivotHeight = 0.46

function seatFeet(mesh: Mesh, mount: Mount) {
  const p = mesh.geometry.getAttribute('position')
  for (const [i, x] of mount.feet) {
    if (!mount.tilted) p.setY(i, -mount.lift)
    else {
      // Extend vertically in screen space. Leave the snapped strap
      // hanging and keep the surviving bolt on the post through a lift.
      p.setXY(i, x - mount.lift * Math.sin(tilt), -mount.lift * Math.cos(tilt))
    }
  }
  p.needsUpdate = true
}
const mounts = new WeakMap<Object3D, Mount>()
/** The face of a sign that `spaceSigns` seats: the sign itself, or the badge on a tower's roof; null when it has none. */
export const seatedFace = (root: Object3D): Mesh | null => ([root, ...root.children].find((o) => mounts.has(o)) as Mesh | undefined) ?? null
function scaleAt({ gauge, max }: Mount, h: number, height: number) {
  return Math.max(1, Math.min(max, (gauge * h * 900) / height))
}

export function planPrint(
  mesh: Mesh, halfWidth: number, supports: number, scene = false, tilted = false,
  face?: Pick<Mount, 'top' | 'bottom' | 'gauge' | 'max'>,
) {
  const p = mesh.geometry.getAttribute('position')
  const feet: Mount['feet'] = []
  for (let i = 0; i < supports; i++) if (Math.abs(p.getY(i)) < 0.001) feet.push([i, p.getX(i)])
  const mount: Mount = {
    halfWidth: tilted ? halfWidth + 0.65 : halfWidth,
    top: scene ? 13.85 : tilted ? 5.4 : 3.45,
    bottom: scene ? 6.9 : tilted ? -0.84 : 0,
    gauge: scene ? 0.019 : 0.026,
    max: scene ? 3.9 : tilted ? 5.48 : 4.65,
    ...face,
    lift: 0,
    tilted,
    feet,
  }
  mounts.set(mesh, mount)
  const base = new Vector3(),
    offset = new Matrix4()
  function hook(face: Mesh) {
    atDraw(face, (world, camera, renderer) => {
      if (!(camera instanceof OrthographicCamera)) return
      const h = (camera.top - camera.bottom) / (2 * camera.zoom)
      const height = renderer.domElement.clientHeight || renderer.domElement.height
      const scale = scaleAt(mount, h, height)
      base.setFromMatrixPosition(world)
      world.extractRotation(camera.matrixWorld).setPosition(base)
      world.multiply(offset.makeTranslation(0, mount.lift * scale, 15 + 3 * scale))
      world.multiply(offset.makeScale(scale, scale, 1))
      if (tilted) {
        world.multiply(offset.makeTranslation(0, pivotHeight, 0))
        world.multiply(offset.makeRotationZ(tilt))
      }
    })
    // The true bounds don't contain the enlarged face at a screen edge.
    face.frustumCulled = false
  }
  hook(mesh)
  for (const child of mesh.children) hook(child as Mesh)
}

/** Whether what a sign is of lies behind it for whoever looks at the plan: its gate is on his side of the pen. */
const inFront = (root: Object3D): boolean => root.name === 'prop.sign.gate' && Math.sin(root.rotation.y) + Math.cos(root.rotation.y) > 0.1

// The builder has one fixed projection. Its right/up distances in metres
// are independent of pan. Seat the lower faces first, then raise just the
// colliding plaque or cloth. Recompute from scratch, including on removal.
export function spaceSigns(roots: readonly Object3D[], halfHeight: number, cssHeight: number) {
  const gap = ((2 * halfHeight) / cssHeight) * 4
  const seated: { left: number; right: number; bottom: number; top: number }[] = []
  // The tower's badge is a child at roof height. Its galleries stay in world space.
  const signs = roots
    .flatMap(root => mounts.has(root) ? [root] : root.children)
    .flatMap((root) => {
      const m = mounts.get(root)
      if (!m) return []
      const { x, y, z } = root.getWorldPosition(new Vector3())
      const scale = scaleAt(m, halfHeight, cssHeight)
      const centre = (x - z) * Math.SQRT1_2,
        base = y * Math.sqrt(0.75) - (x + z) * Math.SQRT1_2 * 0.5
      const w = m.halfWidth * scale,
        // There it hangs from its gate down over the walk: up from it, it lay on whoever lives in the pen (the look from outside, 2026-12-31).
        drop = inFront(root) ? m.top * scale + gap : 0
      return [
        {
          root: root as Mesh,
          m,
          scale,
          left: centre - w,
          right: centre + w,
          drop,
          bottom: base + m.bottom * scale - drop,
          top: base + m.top * scale - drop,
        },
      ]
    })
    .sort((a, b) => a.bottom - b.bottom || a.left - b.left)
  for (const sign of signs) {
    const { root, m, scale, drop, left, right, bottom, top } = sign
    let raise = 0
    for (const other of seated) {
      if (left >= other.right + gap || right <= other.left - gap || top + raise + gap <= other.bottom)
        continue
      raise = Math.max(raise, other.top + gap - bottom)
    }
    seated.push({ left, right, bottom: bottom + raise, top: top + raise })
    seated.sort((a, b) => a.top - b.top)
    const lift = (raise - drop) / scale
    if (m.lift === lift) continue
    m.lift = lift
    seatFeet(root, m)
  }
}
