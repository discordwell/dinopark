/**
 * The island's state: one cash, one clock, nine areas of which the player's hold a site each (R251). A site is the
 * zoo's own park value (frontback/park.ts FbPark: pens, lanes, paths, buildings on 30 by 20 cells), so the zoo's acts,
 * stars, towers and night read an area as they read the zoo. What an area has that the zoo had not stands beside it:
 * its heart's pieces (data/areas.ts HEART, never stored), the resorts, the ranges with what lives on them, and the
 * stables' riding loop. Plain data; nothing that follows from it is stored (reading.ts works it out).
 */
import type { SpeciesId } from '../../contract/park.ts'
import { AREAS, type AreaId, type AreaSpec, type HeartId, type LetterId, type WishId } from '../data/areas.ts'
import type { HunterKind, PreyKind } from '../data/island.ts'
import type { FbPark, Turn } from '../frontback/park.ts'

/** A resort the player built, or the hotel that came with the landing. Its ground is in the site (`site.grounds`, same id). */
export interface Resort {
  readonly id: number
  readonly corner: number
  readonly side: number
  readonly turn: Turn
  /** It came with the heart: it stands where it stands. */
  readonly given: boolean
}

export interface Head<K> { readonly kind: K; readonly n: number }

/** Open range the player fenced. Its cells and its gate on the path are in the site (`site.grounds`, same id). */
export interface Range {
  readonly id: number
  readonly prey: Head<PreyKind> | null
  readonly pack: Head<HunterKind> | null
  /** Hunters above this many are shot (a hunted range), driven next door, or sold; null: off. */
  readonly keep: number | null
  /** Guests shoot in it (a range at the jeep yard's gate). */
  readonly hunted: boolean
}

/** Two pens of a kind that see each other, by id, and the days gone toward their next egg (hatchery.ts). */
export interface Courting { readonly a: number; readonly b: number; readonly days: number }
/** An egg under its lamp: whose it is (one parent gave its body's coat, the other its back's); the days it has lain. */
export interface Egg { readonly key: number; readonly species: SpeciesId; readonly coat?: string; readonly parents: readonly [string, string]; readonly days: number }
/** A young one in the nursery yard, and the days since it hatched. */
export interface Young { readonly key: number; readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly parents: readonly [string, string]; readonly days: number }
/** The hatchery's own state: what is laid, what grows, and what was sold within the year, by the days since. */
export interface Brood {
  readonly courting: readonly Courting[]
  readonly eggs: readonly Egg[]
  readonly young: readonly Young[]
  readonly sold: readonly { readonly species: SpeciesId; readonly days: number }[]
  /** How many raised here stand in another area. */
  readonly away: number
  readonly next: number
}
/** A pteranodon under the cliffs' net (R275): somebody, with a name and a coat, as a pen's animal is (R258). */
export interface Flyer { readonly id: number; readonly name: string; readonly coat?: string }
/** A deck guests watch the net from. Its ground is in the site (`site.grounds`, same id), its stairs behind it on the path. */
export interface Lookout { readonly id: number; readonly corner: number; readonly turn: Turn }
/** The cliffs' net: the squares its masts stand on, who flies in it, and where guests watch from. */
export interface Sky { readonly masts: readonly number[]; readonly flyers: readonly Flyer[]; readonly lookouts: readonly Lookout[] }

export interface Area {
  readonly id: HeartId
  readonly site: FbPark
  readonly resorts: readonly Resort[]
  readonly ranges: readonly Range[]
  /** The riding loop's cells in order, from the stables' out gate to its home gate; null: none drawn. */
  readonly ride: readonly number[] | null
  /** The cliffs' net; null: no such heart. */
  readonly sky: Sky | null
  /** The month it was bought in (0: from the landing). */
  readonly since: number
  /** Nests, lamps and the nursery yard: the hatchery's only. */
  readonly brood?: Brood
}

/** An animal of the zoo's in its crate by the plane, or one crated up on the island to be moved. */
export interface Crate {
  readonly key: number
  readonly species: SpeciesId
  readonly name: string
  readonly coat?: string
  /** The area whose road it stands beside in its crate; absent: by the plane. */
  readonly at?: HeartId
  /** The hatchery raised it. */
  readonly raised?: true
}

export interface LetterOutcome { readonly id: LetterId; readonly month: number; readonly how: 'met' | 'late' | 'missed' }

export interface Isle {
  readonly seed: number
  /** Days since the landing. */
  readonly day: number
  readonly cashM: number
  /** Owed to the bank (LOAN). */
  readonly loanM: number
  /** Guests in beds now: it moves each day toward the guests who would come (CLOCK.fill). */
  readonly guests: number
  readonly planes: number
  readonly areas: readonly Area[]
  readonly crates: readonly Crate[]
  readonly nextCrate: number
  readonly letter: { readonly open: number; readonly by: number; readonly late: boolean; readonly decided: readonly LetterOutcome[] }
  /** How many of each heart's wishes are done, in order (WISHES). */
  readonly wishes: Readonly<Partial<Record<HeartId, number>>>
  /** The money of the last whole months, the newest last, for the account ($M net, by month). */
  readonly months: readonly { readonly month: number; readonly takesM: number; readonly costsM: number }[]
  /** Money that has moved since the month began. */
  readonly sofar: { readonly takesM: number; readonly costsM: number }
}

/** Something that happened as the clock ran, for the screen to say where it happened. */
export type Happened =
  | { readonly kind: 'month'; readonly month: number; readonly netM: number }
  | { readonly kind: 'born'; readonly area: HeartId; readonly range: number; readonly n: number }
  | { readonly kind: 'starved'; readonly area: HeartId; readonly range: number; readonly n: number; readonly of: HunterKind }
  | { readonly kind: 'shot'; readonly area: HeartId; readonly range: number; readonly n: number; readonly paidM: number }
  | { readonly kind: 'moved'; readonly area: HeartId; readonly range: number; readonly to: number; readonly n: number }
  | { readonly kind: 'sold'; readonly area: HeartId; readonly range: number; readonly n: number; readonly paidM: number }
  | { readonly kind: 'out'; readonly area: HeartId; readonly pen: number; readonly name: string; readonly species: SpeciesId; readonly steps: number; readonly billM: number }
  | { readonly kind: 'letter'; readonly id: LetterId; readonly how: LetterOutcome['how'] | 'more'; readonly paidM: number }
  | { readonly kind: 'laid'; readonly area: HeartId; readonly species: SpeciesId; readonly parents: readonly [string, string] }
  | { readonly kind: 'hatched'; readonly area: HeartId; readonly key: number; readonly name: string; readonly species: SpeciesId; readonly coat?: string; readonly parents: readonly [string, string] }
  | { readonly kind: 'grown'; readonly area: HeartId; readonly key: number; readonly name: string; readonly species: SpeciesId }
  | { readonly kind: 'wish'; readonly heart: HeartId; readonly id: WishId; readonly paidM: number }

/** The cheapest piece of the island that is for sale and not ours. */
export const nextArea = (isle: Isle): AreaSpec | undefined => AREAS.filter((s) => s.priceM !== null && !areaOf(isle, s.id)).sort((a, b) => a.priceM! - b.priceM!)[0]

export const areaOf = (isle: Isle, id: AreaId): Area | undefined => isle.areas.find((a) => a.id === id)
export const withArea = (isle: Isle, area: Area): Isle => ({ ...isle, areas: isle.areas.map((a) => (a.id === area.id ? area : a)) })
