import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { LIFE } from '../../../core/data/look.ts'
import { instance, type Cut, PI, tau, tile, type Press, type V } from './ink.ts'
import { refresh } from './batches.ts'

export const sides = [-1, 1]
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export function ease(t: number) {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

// Solve two links drawn down local -Y. Both the walkers and the theropods
// push a bent knee ahead of a foot fixed to the ground during stance.
export function knee(
  upper: T.Object3D,
  lower: T.Object3D,
  foot: T.Object3D,
  a: number,
  b: number,
  reach: number,
  drop: number,
  pitch: number,
  upperZ = 0,
  lowerZ = 0,
) {
  lower.position.set(0, -a, upperZ)
  foot.position.set(0, -b, lowerZ)
  const hipOffset = Math.atan2(upperZ, a), kneeOffset = Math.atan2(lowerZ, b)
  a = Math.hypot(a, upperZ)
  b = Math.hypot(b, lowerZ)
  const d = Math.min(a + b, Math.max(Math.abs(a - b) + 0.0001, Math.hypot(reach, drop)))
  const line = Math.atan2(reach, drop)
  const angle = (l: number, r: number) => Math.acos(Math.min(1, (l * l + d * d - r * r) / (2 * l * d)))
  upper.rotation.x = hipOffset - line - angle(a, b)
  lower.rotation.x = kneeOffset - line + angle(b, a) - upper.rotation.x
  foot.rotation.x = pitch - upper.rotation.x - lower.rotation.x
}

const hash = (k: number) => {
  const x = Math.sin(k * 12.9898 + 4.1414) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Lane/actors round four, step 1 (LIFE): what keeps a standing animal from reading as a statue, as a pure
 * function of the clip's absolute seconds (the view offsets each actor's clock, so a pack does not move in
 * step). `look`: the head's turn, held and then snapped to the next, -1 to 1; `shift`: the weight going
 * from foot to foot, -1 to 1; `flick`: the tail's flick, -1 to 1, mostly 0; `feint`: a warning's thrust
 * at you, 0 to 1, mostly 0.
 */
export function life(t: number, slow = 1) {
  const s = t / slow
  const k = Math.floor(s / LIFE.lookSeconds)
  const into = s - k * LIFE.lookSeconds
  // One beat in three looks back ahead, so the head is not always away.
  const at = (i: number) => (hash(i) < 0.33 ? 0 : 2 * hash(i + 0.5) - 1)
  const look = at(k - 1) + (at(k) - at(k - 1)) * ease(into / LIFE.snapSeconds)
  const shift = 0.65 * Math.sin((tau * s) / LIFE.shiftSeconds) + 0.35 * Math.sin((tau * s) / (LIFE.shiftSeconds * 1.73))
  const f = (s / LIFE.flickSeconds) % 1
  const flick = f < 0.28 ? Math.sin((tau * f) / 0.28) * Math.sin((PI * f) / 0.28) : 0
  // A feint: out fast and back slower, once a beat, 0 to 1.
  const g = (s / LIFE.feintSeconds) % 1
  const feint = g < 0.08 ? ease(g / 0.08) : g < 0.3 ? 1 - ease((g - 0.08) / 0.22) : 0
  return { look, shift, flick, feint }
}

export function step(phase: number, stance: number) {
  const u = phase - Math.floor(phase)
  const swing = clamp((u - stance) / (1 - stance))
  const lift = Math.sin(PI * swing) ** 2
  return { forward: u < stance ? 1 - (2 * u) / stance : -Math.cos(PI * swing), lift, swing }
}

// The warning has two independent clocks. The hiss continues while
// stopped. Feet only take another step if the root actually travels.
interface Stride { metres: number; lift: number }
type Pose = (clip: string, seconds: number, stride?: Stride) => void
const poses = new WeakMap<AssetInstance, Pose>()

export function animalRig(root: T.Group, lengths: Record<string, number>, pose: Pose) {
  const rig = instance(root, lengths, pose)
  poses.set(rig, pose)
  return rig
}

/** Signed travel along +Z since warning began. At a stop hold metres
 * fixed and ease lift to zero, so the raised foot settles in place. */
export function poseShadow(asset: AssetInstance, seconds: number, metres: number, lift = 1) {
  const pose = poses.get(asset)
  if (pose) pose('warn', seconds, { metres, lift: clamp(lift) })
  else asset.setPose('warn', seconds)
}

export function shadowStep(stride: Stride, length: number, offset: number, contact = 0.6) {
  const foot = step(stride.metres / length + offset, contact)
  return { reach: length * contact * 0.5 * foot.forward, lift: foot.lift * stride.lift }
}

export function twins(press: Press, parent: T.Object3D, plates: Cut[]) {
  const meshes = plates.map((c) => {
    const mesh = new T.InstancedMesh(c.finish().geometry, press.stock, 2)
    parent.add(mesh)
    return mesh
  })
  const chains = sides.map(() => {
    const parts = plates.map(() => new T.Group())
    for (let i = 1; i < parts.length; i++) parts[i - 1]!.add(parts[i]!)
    return parts
  })
  return (pose: (side: number, chain: T.Group[]) => void) => {
    chains.forEach((parts, i) => {
      pose(sides[i]!, parts)
      parts[0]!.updateMatrixWorld(true)
      meshes.forEach((mesh, j) => mesh.setMatrixAt(i, parts[j]!.matrixWorld))
    })
    meshes.forEach(refresh)
  }
}

// During a fall the lowest point moves from boot to knee to chest.
// Take that support in rig space, independent of the game root and scale.
export function restOnFloor(rig: T.Group, released?: T.Object3D) {
  const matrix = new T.Matrix4()
  let floor = Infinity
  function visit(node: T.Object3D, parent: T.Matrix4) {
    if (node === released) return
    node.updateMatrix()
    const local = parent.clone().multiply(node.matrix)
    if (node instanceof T.Mesh) {
      const points = node.geometry.getAttribute('position')
      const count = node instanceof T.InstancedMesh ? node.count : 1
      for (let copy = 0; copy < count; copy++) {
        if (node instanceof T.InstancedMesh) {
          node.getMatrixAt(copy, matrix)
          matrix.premultiply(local)
        } else matrix.copy(local)
        const e = matrix.elements
        for (let i = 0; i < points.count; i++) {
          floor = Math.min(
            floor,
            e[1] * points.getX(i) + e[5] * points.getY(i) + e[9] * points.getZ(i) + e[13],
          )
        }
      }
    }
    for (const child of node.children) visit(child, local)
  }
  visit(rig, new T.Matrix4())
  rig.position.y -= floor
}

// Project a bend pole onto the plane perpendicular to the target. Supply scratch
// vectors so a walking herd does not allocate a new rig every frame.
export function solveJoint(
  joint: T.Vector3, from: T.Vector3, to: T.Vector3, a: number, b: number,
  pole: T.Vector3, direction: T.Vector3, maxAlong = Infinity,
) {
  const d = Math.max(1e-8, from.distanceTo(to))
  const along = Math.min(maxAlong, (a * a - b * b + d * d) / (2 * d))
  const out = Math.sqrt(Math.max(0, a * a - along * along))
  direction.subVectors(to, from).normalize()
  pole.addScaledVector(direction, -pole.dot(direction)).normalize()
  joint.copy(from).addScaledVector(direction, along).addScaledVector(pole, out)
}

// A flash of exposed colour in the open mouth and on raised plumes. Only
// rewrite these vertices on a change of state. Each animal owns its cuts.
export function warningDisplay(parts: T.Mesh[], head?: T.Mesh, quills = false, night = false) {
  function patch(mesh: T.Mesh, crown: boolean) {
    const { geometry } = mesh
    const paint = geometry.getAttribute('paint'), pos = geometry.getAttribute('position')
    const marks: { i: number; x: number; y: number; flare: number; rise: number; color: V }[] = []
    for (let i = 0; i < paint.count; i++) {
      if (paint.getW(i) !== tile.display) continue
      const x = pos.getX(i),
        y = pos.getY(i)
      // Quills sweep aft from the cheek. The two sails splay above the orbit.
      const sweep = Math.max(0, -pos.getZ(i))
      const flare =
        Math.sign(x) * (quills ? sweep * (night ? 1.83 : 1.21) : Math.max(0, y - 0.12) * (night ? 0.15 : 0.38))
      // A horizontal quill overlaps the eye at 18 m. Fan the outer
      // vanes above the brow, turning their pale undersides forward.
      const rise = quills
        ? sweep * Math.max(0, y * (night ? 2.1 : 4.4) - 0.34)
        : night
          ? Math.max(0, y - 0.16) * 0.55
          : 0
      marks.push({ i, x, y, flare, rise, color: [paint.getX(i), paint.getY(i), paint.getZ(i)] })
    }
    if (!marks.length) return
    // A packed draw reads only the first animal's geometry. Keep the
    // state on each source as well for the instance colour channel.
    mesh.userData.flushed = false
    return (warn: boolean, fan: number) => {
      mesh.userData.flushed = warn
      for (const { i, x, y, flare, rise, color } of marks) {
        paint.setW(i, warn ? tile.flushed : tile.display)
        if (crown) {
          // At the peak of the call and the rise, open the sails at the
          // brow and lift the quills from their roots behind the eye.
          const out = flare * (1 + (quills ? .08 : 2.9) * fan)
          const up = rise + fan * (quills ? Math.abs(flare) * .64 : rise * .23)
          pos.setXY(i, warn ? x + out : x, warn ? y + up : y)
          if (quills) {
            if (warn) paint.setXYZ(i, 1, 0.91, 0.72)
            else paint.setXYZ(i, ...color)
          }
        }
      }
      paint.needsUpdate = true
      if (crown) {
        pos.needsUpdate = true
        geometry.computeVertexNormals()
        geometry.boundingBox = geometry.boundingSphere = null
      }
    }
  }
  const patches = parts.map(part => patch(part, false))
  if (head) patches.push(patch(head, true))
  let raised = false, lastFan = 0
  return (warn: boolean, fan = 0) => {
    if (warn === raised && fan === lastFan) return
    raised = warn
    lastFan = fan
    for (const apply of patches) apply?.(warn, fan)
  }
}
