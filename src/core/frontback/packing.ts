/**
 * What goes with the player when he leaves the zoo (R329): one list, read by the notice, the strip, the last card and the
 * crates themselves (areas/zoo.ts), so that none of them can say another thing. An animal takes along what was made for it: how
 * its pen looks and the statues of it. Three fresh players left what they had painted and minded it most.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { drawingsLeft } from './coasterAct.ts'
import { crateOf } from './lineAct.ts'
import type { FbPark, FbPen, PenLook } from './park.ts'

export interface Packed {
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  readonly coat: string | null
  /** The look he gave its pen; null while it is as pens come. */
  readonly look: PenLook | null
  /** Each statue of it, by its look (LOOK_NAME.statue). */
  readonly casts: readonly number[]
}
export interface Packing {
  readonly animals: readonly Packed[]
  /** The gondola whose cabins come along, by its name; null with none open. */
  readonly gondola: string | null
  /** The coasters that come along on paper (R325), by name. */
  readonly drawings: readonly string[]
}

/** Whether a pen looks other than as pens come. */
export const isDressed = (p: Pick<FbPen, 'look'>): boolean => p.look !== undefined && (p.look.fence > 0 || p.look.ground > 0 || p.look.plants > 0 || p.look.sign > 0)

const kept = new WeakMap<FbPark, Packing>()
export function packingOf(park: FbPark): Packing {
  let out = kept.get(park)
  if (!out) {
    out = {
      animals: park.pens.map((p) => ({
        pen: p.id, name: p.name, species: p.species, coat: p.coat ?? null, look: isDressed(p) ? p.look! : null,
        casts: (park.decor ?? []).filter((d) => d.kind === 'statue' && d.of?.pen === p.id).map((d) => d.look),
      })),
      gondola: crateOf(park)?.name ?? null,
      drawings: drawingsLeft(park).map((d) => d.name),
    }
    kept.set(park, out)
  }
  return out
}
