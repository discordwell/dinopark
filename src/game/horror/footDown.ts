/**
 * R385: the foot of the large one that comes down on him. Its legs are the day's (bull.ts), three pieces to a leg, each drawn once for either
 * side; here one of them is folded at the knee as high as the foot is up, and the whole animal stands so that the sole comes down on the place.
 */
import * as T from 'three'
import type { AssetInstance } from '../../contract/assets.ts'
import type { OverView } from '../../contract/view.ts'
import { joint } from './pose.ts'

/** Which of the two; how high it goes up, metres; where under its ankle the sole is. */
const FOOT = { which: 0, lift: 1.7, sole: new T.Vector3(0, -0.66, 0.5) } as const

const [hip, knee, ankle, up, bent, was, now, sole] = Array.from({ length: 8 }, () => new T.Vector3()) as [T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3, T.Vector3]
const m = new T.Matrix4()
const turn = new T.Matrix4()
const q = new T.Quaternion()

/** Turns a piece about its own joint, from the way it ran to the way it runs, and puts the joint at `at`. */
function swing(piece: T.InstancedMesh, from: T.Vector3, to: T.Vector3, at: T.Vector3): void {
  piece.getMatrixAt(FOOT.which, m)
  q.setFromUnitVectors(from.normalize(), to.normalize())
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
  // It stands so that this foot, down, is where he lies.
  sole.copy(FOOT.sole).applyMatrix4(m).applyMatrix4(paw.matrixWorld)
  root.position.x += foot.at.x - sole.x
  root.position.z += foot.at.z - sole.z
  root.updateMatrixWorld(true)
  if (foot.up <= 0) return
  const size = new T.Vector3().setFromMatrixScale(thigh.matrixWorld).y || 1
  up.copy(ankle)
  up.y += (FOOT.lift * foot.up) / size
  joint(hip, up, hip.distanceTo(knee), knee.distanceTo(ankle), new T.Vector3(0, 0, 1), bent)
  swing(thigh, was.copy(knee).sub(hip), now.copy(bent).sub(hip), hip)
  swing(calf, was.copy(ankle).sub(knee), now.copy(up).sub(bent), bent)
  // Its toes hang as it is up, and it comes down flat.
  paw.getMatrixAt(FOOT.which, m)
  m.setPosition(0, 0, 0).premultiply(turn.makeRotationX(0.55 * foot.up)).setPosition(up)
  paw.setMatrixAt(FOOT.which, m)
  paw.instanceMatrix.needsUpdate = true
}
