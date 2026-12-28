/**
 * R385: the foot of the large one that comes down on him. Its legs are the day's (bull.ts), three pieces to a leg, each drawn once for either
 * side; here one of them goes out over him and down, bent at the knee as it has to be.
 */
import * as T from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import type { OverView } from '../../contract/view.ts'
import { joint } from './limbs.ts'

/** Which of the two; where under its ankle the sole is. */
const FOOT = { which: 0, sole: new T.Vector3(0, -0.66, 0.5) } as const

const [hip, knee, ankle, to, bent, was, now, sole] = Array.from({ length: 8 }, () => new T.Vector3()) as [T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3]
const m = new T.Matrix4()
const turn = new T.Matrix4()
const q = new T.Quaternion()

/** Turns a piece about its own joint, from the way it ran to the way it runs, and puts the joint at `at`. */
function swing(piece: T.InstancedMesh, from: T.Vector3, way: T.Vector3, at: T.Vector3): void {
  piece.getMatrixAt(FOOT.which, m)
  q.setFromUnitVectors(from.normalize(), way.normalize())
  m.setPosition(0, 0, 0).premultiply(turn.makeRotationFromQuaternion(q)).setPosition(at)
  piece.setMatrixAt(FOOT.which, m)
  piece.instanceMatrix.needsUpdate = true
}

export function footDown(instance: AssetInstance, foot: NonNullable<OverView['foot']>): void {
  const { root } = instance, legs: T.InstancedMesh[] = []
  root.traverse((o) => void ((o as T.InstancedMesh).isInstancedMesh && legs.push(o as T.InstancedMesh)))
  const [thigh, calf, paw] = legs
  if (thigh === undefined || calf === undefined || paw === undefined) return
  root.updateMatrixWorld(true)
  thigh.getMatrixAt(FOOT.which, m); hip.setFromMatrixPosition(m)
  calf.getMatrixAt(FOOT.which, m); knee.setFromMatrixPosition(m)
  paw.getMatrixAt(FOOT.which, m); ankle.setFromMatrixPosition(m)
  // Where the sole is now, in the world; from there out over him and down.
  sole.copy(FOOT.sole).applyMatrix4(m).applyMatrix4(paw.matrixWorld)
  to.set((foot.at.x - sole.x) * foot.out, foot.up + (foot.at.y - sole.y) * foot.out, (foot.at.z - sole.z) * foot.out)
  to.add(now.copy(ankle).applyMatrix4(paw.matrixWorld)).applyMatrix4(turn.copy(paw.matrixWorld).invert())
  // No leg is longer than it is.
  const reach = hip.distanceTo(knee) + knee.distanceTo(ankle), far = was.copy(to).sub(hip)
  if (far.length() > reach * 0.995) to.copy(hip).addScaledVector(far.normalize(), reach * 0.995)
  joint(hip, to, hip.distanceTo(knee), knee.distanceTo(ankle), new T.Vector3(0, 0, 1), bent)
  const [a, b, c] = [knee.clone().sub(hip), bent.clone().sub(hip), ankle.clone().sub(knee)]
  swing(thigh, a, b, hip)
  swing(calf, c, now.copy(to).sub(bent), bent)
  // Its toes hang while it is up, and it comes down flat.
  paw.getMatrixAt(FOOT.which, m)
  m.setPosition(0, 0, 0).premultiply(turn.makeRotationX(0.45 * Math.min(1, foot.up))).setPosition(to)
  paw.setMatrixAt(FOOT.which, m)
  paw.instanceMatrix.needsUpdate = true
}
