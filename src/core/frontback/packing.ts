/**
 * What goes with the player when he leaves the zoo (R329): one list, read by the notice, the strip, the last card and the
 * crates themselves (areas/zoo.ts), so that none of them can say another thing. An animal takes along what was made for it: how
 * its pen looks and the statues of it. Three fresh players left what they had painted and minded it most.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { drawingsLeft } from './coasterAct.ts'
import { crateOf } from './lineAct.ts'
import { SCENERY, type SceneryKind } from '../data/scenery.ts'
import { gardenOf } from './brought.ts'
import type { Ahead, Brought, Cast, FbPark, FbPen, FbPiece, Had, Moment, PenLook, Turn } from './park.ts'
import { castOf, cornerSpot, isKept, penAround, statueOf, sxOf, syOf } from './pieces.ts'

export interface Packed {
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  readonly coat: string | null
  /** The look he gave its pen; null while it is as pens come. */
  readonly look: PenLook | null
  /** Each statue of it, by its look (LOOK_NAME.statue), and by the moment it shows (pieces.ts castOf). */
  readonly casts: readonly Cast[]
  readonly had: readonly Had[]
  /** The colour of its crate (CRATE_WOODS). */
  readonly wood: number
  /** What stands in its pen for it, from the pen's low corner in spots: it goes along, and stands there again. */
  readonly own: readonly Furnished[]
}
/** A piece in a pen, by where in it it stands. */
export interface Furnished { readonly kind: SceneryKind; readonly dx: number; readonly dy: number; readonly turn: Turn; readonly look: number; readonly ink: number }
export interface Packing {
  readonly animals: readonly Packed[]
  /** The statues of those who are gone, and whatever else has his words on it (pieces.ts isKept): they come along by themselves, and wait in the Garden there. */
  readonly kept: readonly FbPiece[]
  /** The rest of his garden (R420): what stands in it crated, and cuttings of what grows. */
  readonly garden: readonly Brought[]
  /** What waits in a crate to be stood up again here (FbPark.crated), with the statues' animals as they are now. */
  readonly crated: readonly FbPiece[]
  /** The gondola whose cabins come along, by its name; null with none open. */
  readonly gondola: string | null
  /** The coasters that come along on paper (R325), by name; and those that come whole, taken apart. */
  readonly drawings: readonly string[]
  readonly shipped: readonly string[]
  /** Bought straight into a crate: they are in it already. */
  readonly ahead: readonly Ahead[]
}

/** Whether a pen looks other than as pens come. */
export const isDressed = (p: Pick<FbPen, 'look'>): boolean => p.look !== undefined && (p.look.fence > 0 || p.look.ground > 0 || p.look.plants > 0 || p.look.sign > 0 || p.look.walk !== undefined)

/** A piece as it is on the way to another ground: nobody's there yet, and what it shows happened elsewhere. */
function goesAlong({ of, plated: _, ...p }: FbPiece): FbPiece {
  if (!of) return { ...p, came: true }
  const { moment, ...who } = of, { at: _at, ...told } = moment ?? {}
  return { ...p, came: true, of: { ...who, pen: -1, ...(moment ? { moment: told as Moment } : {}) } }
}
const kept = new WeakMap<FbPark, Packing>()
export function packingOf(park: FbPark): Packing {
  let out = kept.get(park)
  if (!out) {
    out = {
      animals: park.pens.map((p) => ({
        pen: p.id, name: p.name, species: p.species, coat: p.coat ?? null, look: isDressed(p) ? p.look! : null,
        casts: [...(park.decor ?? []), ...(park.crated ?? [])].filter((d) => d.kind === 'statue' && d.of?.pen === p.id).map((d) => castOf(p, d)), had: p.had ?? [], wood: p.wood ?? 0,
        own: (park.decor ?? []).filter((d) => SCENERY[d.kind].place === 'pen' && penAround(park, d.spot)?.id === p.id).map((d) => ({ kind: d.kind, dx: sxOf(d.spot) - sxOf(cornerSpot(p.corner)), dy: syOf(d.spot) - syOf(cornerSpot(p.corner)), turn: d.turn, look: d.look, ink: d.ink })),
      })),
      kept: [...(park.decor ?? []), ...(park.crated ?? [])].filter((d) => isKept(d) && !(d.kind === 'statue' && park.pens.some((p) => p.id === d.of?.pen))).map(goesAlong),
      garden: gardenOf(park),
      crated: (park.crated ?? []).map((d) => { const of = statueOf(park, d); return of ? { ...d, of } : d }), gondola: crateOf(park)?.name ?? null,
      drawings: drawingsLeft(park).filter((d) => !d.shipped).map((d) => d.name), shipped: drawingsLeft(park).filter((d) => d.shipped).map((d) => d.name), ahead: park.ahead ?? [],
    }
    kept.set(park, out)
  }
  return out
}
