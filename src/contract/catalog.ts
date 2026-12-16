/**
 * The shapes of the two static tables, the species and the parts. The rows live in
 * src/core/data/species.ts and src/core/data/parts.ts with every number from section 3 of
 * docs/design/01-mechanics.md. Each row carries both of its meanings: what it does in the builder
 * and what it becomes in the breach.
 */
import type { AssetName } from './asset-names.ts'
import type { BuildingKind, FenceTier, PackSpecies, SpeciesId, ViewingKind } from './park.ts'

export type Diet = 'herbivore' | 'predator'

/** What a loose animal of this species is on foot. */
export type BreachRole =
  | { readonly kind: 'flock' }
  | { readonly kind: 'large'; readonly behaviour: 'slow' | 'charges' | 'hunts' }
  | { readonly kind: 'fodder'; readonly packs: number; readonly packSpecies: PackSpecies }

export type Quirk = 'clever' | 'starter'

export interface SpeciesSpec {
  readonly id: SpeciesId
  readonly label: string
  readonly asset: AssetName
  readonly builder: {
    /** The pen is a square of this many cells a side. */
    readonly penSide: number
    readonly diet: Diet
    /** Sets a moment's thrill. */
    readonly awe: number
    /** Sets a moment's fear and the multiple when this is the headline. */
    readonly menace: number
    readonly priceM: number
    readonly quirks: readonly Quirk[]
    /** One sentence for the builder's species card. */
    readonly meaning: string
  }
  readonly breach: {
    /** Against the fence tier: decides who is loose, and sets a pack's cost in rounds. */
    readonly strength: number
    readonly role: BreachRole
    /** One sentence for the roll call and the map legend. */
    readonly meaning: string
  }
}

/** A pack species that is not exhibited (the lab's compys) still needs a breach row. */
export interface PackSpec {
  readonly id: PackSpecies
  readonly label: string
  readonly asset: AssetName
  readonly strength: number
  readonly meaning: string
}

export type PartId =
  | 'pen'
  | 'fence2'
  | 'fence3'
  | 'path'
  | 'glass'
  | 'platform'
  | 'deck'
  | 'station'
  | 'keeperTunnel'
  | 'bunker'
  | 'strongpoint'
  | 'lab'
  | 'visitorCenter'

/** How a part's price scales. */
export type PartCost =
  | { readonly per: 'each'; readonly costM: number }
  | { readonly per: 'cell'; readonly costM: number }
  | { readonly per: 'fenceCell'; readonly costM: number }
  | { readonly per: 'penSide'; readonly costM: Readonly<Record<number, number>> }

export interface PartSpec {
  readonly id: PartId
  readonly label: string
  readonly cost: PartCost
  /** Yearly upkeep in millions, if any (rule: operating cost). */
  readonly upkeepM: number
  /** Footprint in cells for buildings; null for parts laid by the cell or fixed to a pen. */
  readonly footprint: { readonly w: number; readonly h: number } | null
  readonly assets: readonly AssetName[]
  /** The rule that makes a placement legal, in the manual's words. */
  readonly placement: string
  readonly builderMeaning: string
  readonly breachMeaning: string
  /** Rule numbers in docs/design/01-mechanics.md that this part's numbers come from. */
  readonly rules: readonly string[]
}

/** The three fence tiers' factors (table 3.2). */
export interface FenceSpec {
  readonly tier: FenceTier
  readonly label: string
  readonly asset: AssetName
  readonly visibility: number
  readonly fear: number
  /** Extra cost per fence cell over tier 1 (included with the pen). */
  readonly costPerFenceCellM: number
  /** The strength this tier holds in the breach, and the strength at which the seed decides. */
  readonly holds: number
  readonly ties: number
}

export interface ViewingSpec {
  readonly kind: ViewingKind
  readonly part: PartId
  /** Guests a day this moment can serve (capacity). */
  readonly capacity: number
}

export type { BuildingKind }
