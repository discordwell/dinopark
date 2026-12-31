// How far each length of an animal's leg is from the one it hangs on, in the world, as the night's look draws it (src/game/horror). A skin of its own is asked by its build, a leg of the
// day's (the tyrannosaur's) by how its pieces lay on each other when it was first stood.
import * as T from 'three'
import { BONE } from '../../src/game/horror/body.ts'
import { beastBones, lengths, type Beast } from '../../src/game/horror/beast.ts'
import { HORNED, LONGNECK, PLATED } from '../../src/game/horror/beasts.ts'
import { FRILL, PICKER, RAPTOR, RUNNER } from '../../src/game/horror/species.ts'

const HUNTERS = { 'animal.velociraptor': RAPTOR, 'animal.dilophosaurus': FRILL, 'animal.gallimimus': RUNNER, 'animal.compy': PICKER } as const
const BEASTS: Readonly<Record<string, Beast>> = { 'animal.stegosaurus': PLATED, 'animal.triceratops': HORNED, 'animal.diplodocus': LONGNECK }

/** One leg: metres in the world between the two ends that should meet, at its knee, its ankle and its foot, and how far they may be apart with no air to be seen between them (a third of its thickness). */
export interface LegGap { readonly leg: number; readonly knee: number; readonly ankle: number; readonly foot: number; readonly thick: number; /** Where the foot stands in the world. */ readonly at: T.Vector3 }

const [p, q] = [new T.Vector3(), new T.Vector3()], [a, b] = [new T.Matrix4(), new T.Matrix4()]
const apart = (m: T.Matrix4, x: T.Vector3Like, n: T.Matrix4, y: T.Vector3Like): number => p.copy(x).applyMatrix4(m).distanceTo(q.copy(y).applyMatrix4(n))
const O = new T.Vector3()

export function legGaps(asset: string, mesh: T.SkinnedMesh): LegGap[] {
  const bone = (i: number, out: T.Matrix4): T.Matrix4 => out.multiplyMatrices(mesh.matrixWorld, mesh.skeleton.bones[i]!.matrixWorld)
  const size = mesh.matrixWorld.getMaxScaleOnAxis()
  const hunter = HUNTERS[asset as keyof typeof HUNTERS]
  if (hunter !== undefined) {
    const { thigh, shin, meta, thick } = hunter.leg
    return [BONE.thighL, BONE.thighR].map((t, leg) => ({
      leg, thick: 0.35 * thick * size,
      knee: apart(bone(t, a), { x: 0, y: -thigh, z: 0 }, bone(t + 1, b), O), ankle: apart(bone(t + 1, a), { x: 0, y: -shin, z: 0 }, bone(t + 2, b), O), foot: apart(bone(t + 2, a), { x: 0, y: -meta, z: 0 }, bone(t + 3, b), O), at: new T.Vector3().setFromMatrixPosition(b),
    }))
  }
  const beast = BEASTS[asset]!, legs = beastBones(beast).legs
  return [0, 1, 2, 3].map((leg) => {
    const l = leg < 2 ? beast.rear : beast.front, { a: upper, b: lower, sole } = lengths(l), t = legs + 3 * leg
    return { leg, thick: 0.35 * l.width * size, knee: apart(bone(t, a), { x: 0, y: -upper, z: 0 }, bone(t + 1, b), O), ankle: 0, foot: apart(bone(t + 1, a), { x: 0, y: -lower, z: 0 }, bone(t + 2, b), { x: 0, y: sole, z: 0 }), at: new T.Vector3().setFromMatrixPosition(b) }
  })
}

/** The day's legs, three pieces to a leg drawn once for either side: where each hangs on the one before it is kept from its first frame. */
export function dayLegs(root: T.Object3D): () => LegGap[] {
  const pieces: T.InstancedMesh[] = []
  root.traverse((o) => void ((o as T.InstancedMesh).isInstancedMesh && pieces.push(o as T.InstancedMesh)))
  const at = (k: number, i: number, out: T.Matrix4): T.Matrix4 => { pieces[k]!.getMatrixAt(i, out); return out.premultiply(pieces[k]!.matrixWorld) }
  root.updateMatrixWorld(true)
  const rest = [0, 1].map((i) => [1, 2].map((k) => new T.Vector3().setFromMatrixPosition(at(k, i, a)).applyMatrix4(at(k - 1, i, b).invert())))
  return () => [0, 1].map((i) => {
    const size = root.matrixWorld.getMaxScaleOnAxis()
    return { leg: i, thick: 0.12 * size, knee: apart(at(0, i, a), rest[i]![0]!, at(1, i, b), O), ankle: apart(at(1, i, a), rest[i]![1]!, at(2, i, b), O), foot: 0, at: new T.Vector3().setFromMatrixPosition(b) }
  })
}
