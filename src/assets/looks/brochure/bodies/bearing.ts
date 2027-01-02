/**
 * Temper, in how an animal carries itself at rest and at a walk (notes/design/11 section 4). A gentle one stands square and
 * loose, its tail hanging and its head turned to look; a fierce one leans over its forefeet, holds its weapon level and its
 * tail off the ground. Added to a pose already set; the clips a warning or an attack is told by are left as they are.
 */
import type { Object3D } from 'three'
import type { SpeciesId } from '../../../../contract/park.ts'

/** Radians for one step toward fierce: positive lowers what is in front of its joint, and raises a tail. */
const LEANS: Record<SpeciesId, { readonly trunk: number; readonly neck: number; readonly head: number; readonly tail: number }> = {
  gallimimus: { trunk: -0.05, neck: -0.1, head: 0.13, tail: 0.13 },
  stegosaurus: { trunk: 0.03, neck: 0.05, head: 0.05, tail: 0.17 },
  triceratops: { trunk: 0.045, neck: 0.11, head: 0.05, tail: 0.14 },
  diplodocus: { trunk: 0, neck: -0.07, head: 0.05, tail: 0.05 },
  dilophosaurus: { trunk: 0.1, neck: 0, head: -0.05, tail: 0.13 },
  velociraptor: { trunk: 0.1, neck: 0, head: -0.05, tail: 0.13 },
  tyrannosaurus: { trunk: 0.09, neck: 0, head: -0.03, tail: 0.1 },
}

export function bearing(temper: number, kind: SpeciesId, { trunk, neck, head, tail }: { readonly trunk: Object3D; readonly neck?: Object3D; readonly head: Object3D; readonly tail: Object3D }, wave: number): void {
  const by = LEANS[kind]
  trunk.rotation.x += by.trunk * temper
  if (neck) neck.rotation.x += by.neck * temper
  head.rotation.x += (by.head - (neck ? 0 : by.trunk * 0.6)) * temper
  tail.rotation.x += (by.tail - by.trunk) * temper
  // The gentle one's tail swings slow and wide, the other's is held still.
  tail.rotation.y *= 1 - 0.3 * temper
  if (temper < 0) head.rotation.z += 0.06 * temper * wave
}
