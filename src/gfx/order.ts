/**
 * The order in which what is not seen through is drawn. three's own goes by material and then from near to far, and one material here is two or three of the card's programs: for a thing by itself, for
 * one drawn in many places at once, and for such with a colour each. Near and far mixed these, and every change of program sends all the look's values to the card again: 307 changes in one picture of the
 * landing from above (2026-12-29). By program first, then near to far as ever.
 */
import type { InstancedMesh, Material, Object3D } from 'three'

export interface Drawn {
  readonly id: number
  readonly object: Object3D
  readonly material: Material
  readonly groupOrder: number
  readonly renderOrder: number
  readonly z: number
}

/** three numbers its materials, and its types do not say so. */
const numberOf = (m: Material): number => (m as Material & { readonly id: number }).id
/** Which of a material's programs draws it. */
const programOf = (o: Object3D): number => ((o as InstancedMesh).isInstancedMesh ? ((o as InstancedMesh).instanceColor ? 2 : 1) : 0)

export const byProgram = (a: Drawn, b: Drawn): number =>
  a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || numberOf(a.material) - numberOf(b.material) || programOf(a.object) - programOf(b.object) || a.z - b.z || a.id - b.id
