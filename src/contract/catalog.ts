/**
 * The shapes of the static tables (notes/design/01-mechanics.md tables 3.2, 3.5 and 3.6). The rows
 * live in src/core/data/. Each row carries both of its meanings: what it does in the builder and
 * what it becomes in the breach. Catalogs are never saved with a park.
 */
import type { AssetName } from './asset-names.ts'
import type { FenceTier, PackSpecies, SpeciesId, ViewKind } from './park.ts'

export type Diet = 'herb' | 'pred'

/** What a loose animal of this species does on foot (table 3.5, "In the breach"). */
export type BreachRole =
  | { readonly kind: 'flock' }
  | { readonly kind: 'large'; readonly attack: 'tailSwing' | 'charge' | 'hunt' }
  /** R50: a large animal that ignores you, loud or quiet, and hurts only what blunders under it. */
  | { readonly kind: 'gentle' }
  | { readonly kind: 'fodder'; readonly packsWhenLoose: 1 | 2 }

export interface SpeciesSpec {
  readonly id: SpeciesId
  readonly name: string
  readonly asset: AssetName
  readonly builder: {
    /** The pen is a square this many cells a side (r9). */
    readonly side: 3 | 4 | 5
    readonly diet: Diet
    readonly awe: number
    readonly menace: number
    readonly priceM: number
    /** May stand in the seed act's demo pen (r4). */
    readonly starter: boolean
    /** Table 3.6's builder column, for the species card. */
    readonly meaning: string
  }
  readonly breach: {
    /** Against the fence tier (r68); also the rounds each animal of its pack takes (r81) and the cull (table 3.5). */
    readonly strength: 1 | 2 | 3
    readonly role: BreachRole
    /** Velociraptors get out on a tie (r68). */
    readonly getsOutOnTie: boolean
    /** World metres a second; for the triceratops, its charge. */
    readonly speedWorld: number
    readonly meaning: string
  }
}

/** A pack animal. The compy is not exhibited, so it has no builder meaning. */
export interface PackSpec {
  readonly id: PackSpecies
  readonly name: string
  readonly asset: AssetName
  readonly strength: 1 | 2 | 3
  readonly speedWorld: number
  readonly meaning: string
}

export type PartKind =
  | 'pen'
  | 'gate'
  | 'fence2'
  | 'fence3'
  | 'path'
  | 'glass'
  | 'platform'
  | 'deck'
  | 'station'
  | 'serviceRoad'
  | 'keeperTunnel'
  | 'bunker'
  | 'strongpoint'
  | 'lab'
  | 'visitorCenter'

/** How a part's price scales. `side` prices a pen by its side (3, 4 or 5). */
export type PartCost =
  | { readonly per: 'each'; readonly costM: number }
  | { readonly per: 'cell'; readonly costM: number }
  | { readonly per: 'fenceCell'; readonly costM: number }
  | { readonly per: 'side'; readonly costM: Readonly<Record<3 | 4 | 5, number>> }

export interface PartDef {
  readonly kind: PartKind
  readonly name: string
  readonly cost: PartCost
  readonly upkeepPerYearM: number
  /** Footprint in cells for things placed whole; null for parts laid by the cell or fixed to a pen. */
  readonly footprint: { readonly w: number; readonly h: number } | null
  readonly assets: readonly AssetName[]
  /** Table 3.6, shown in the builder's help. */
  readonly builderMeaning: string
  readonly breachMeaning: string
  /** The rules in section 2 that set this part's numbers and placement. */
  readonly rules: readonly number[]
}

/** Table 3.2, the fence columns. */
export interface FenceDef {
  readonly tier: FenceTier
  readonly name: string
  readonly asset: AssetName
  readonly visibility: number
  readonly fear: number
  /** Extra cost per fence cell (tier 1 comes with the pen). */
  readonly costPerFenceCellM: number
  /** Rule 68: the strength it holds, and the strength at which the seed decides. */
  readonly holds: number
  readonly ties: number
}

export interface ViewDef {
  readonly kind: ViewKind
  readonly part: PartKind
  /** Guests a day it serves (r31). */
  readonly capacity: number
}
