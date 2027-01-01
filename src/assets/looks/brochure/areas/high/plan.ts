/** What there is of a zone to be drawn from high up, in the metres of its own site: said once by the game (game/areas/fromHigh.ts), for whoever draws it. */
import type { SpeciesId } from '../../../../../contract/park.ts'
import type { Kind, PieceKind } from '../../../../../core/data/areas.ts'
import type { P, V } from './cut.ts'

/** A house: what came with the zone, what he built, and the zoo's own. */
export type HighHouse = Exclude<PieceKind, 'strip' | 'rideYard' | 'jeepYard' | 'gorge' | 'nursery'> | 'gate' | 'yard' | 'station' | 'control' | 'shelter' | 'resort' | 'lampHouse'
export interface HighPlan {
  readonly kind: Kind
  /** Its number among those of its kind. */
  readonly nth: number
  /** Cells of the site in a row, and metres to a side of one; the sets below hold `x + z * wide`. */
  readonly wide: number
  readonly cell: number
  /** The ground that is his. */
  readonly ground: ReadonlySet<number>
  readonly water: ReadonlySet<number>
  readonly woods: ReadonlySet<number>
  readonly rocks: ReadonlySet<number>
  /** Where its fence is open: its halt, and its arches. */
  readonly gates: readonly P[]
  /** The guests' walks, each a straight piece from square to square. */
  readonly walks: readonly (readonly [P, P])[]
  /** The riders' way. */
  readonly ride: readonly P[]
  readonly pens: readonly { readonly x: number; readonly z: number; readonly side: number; /** Null: nobody lives in it. */ readonly who: SpeciesId | null; readonly ink: string; readonly hunts: boolean; /** Metres it is long as the day draws it from as near as this drawing begins. */ readonly long: number }[]
  /** The open ranges, and who runs there. */
  readonly fields: readonly { readonly cells: ReadonlySet<number>; readonly herds: readonly { readonly who: SpeciesId; readonly ink: string; readonly n: number }[] }[]
  /** By its middle, its size as it lies, and the page's side its front is to. */
  readonly houses: readonly { readonly what: HighHouse; readonly x: number; readonly z: number; readonly w: number; readonly d: number; readonly high: number; /** Which of its sort. */ readonly nth: number; readonly tin?: string }[]
  /** What lies flat and is no house: the runway, the ring of the stables, the jeeps' yard, the gorge, the young ones' yard. */
  readonly floors: readonly { readonly what: 'strip' | 'rideYard' | 'jeepYard' | 'gorge' | 'nursery'; readonly x: number; readonly z: number; readonly w: number; readonly d: number }[]
  readonly net: { readonly masts: readonly P[]; readonly flyers: number } | null
  /** Coasters and gondolas, along their rails and cables. */
  readonly tracks: readonly { readonly ink: string; readonly line: readonly V[] }[]
}
