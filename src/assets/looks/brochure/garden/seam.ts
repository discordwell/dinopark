/**
 * The player's own scenery as things to draw (11 section 3, R299): what each piece is asked to be. Sizes are src/core/data/scenery.ts's: a spot is 6 m square, a piece
 * stands with its middle at the origin on the ground, its front to +Z.
 */
import type { Cut } from '../ink.ts'
import type { Gable } from '../corner/seam.ts'

/** Which sides a hedge or a wall goes on at. */
export interface Joins {
  readonly north: boolean
  readonly east: boolean
  readonly south: boolean
  readonly west: boolean
}

/** The six colours a player chooses from, in the palette's order. */
export const GARDEN_INKS = ['#fff5d5', '#ffb928', '#ed4034', '#ff6fa3', '#8f63d9', '#2ec4c7'] as const
/** The light a lamp gives and the colour of its glass, by the colour the player chose; null: the warm light every lamp has (cream and gold). */
export const lampLight = (ink: string): string | null => ({ '#ed4034': '#ff8d7e', '#ff6fa3': '#ffa3c6', '#8f63d9': '#bb96ff', '#2ec4c7': '#74f2ef' } as Readonly<Record<string, string>>)[ink] ?? null

export interface GardenHand {
  /** 2.4 m deep, 2.8 m high, out to 3 m on each side it joins: clipped, dense to the ground, its flowers in `ink`. */
  hedge(m: Cut, joins: Joins, ink: string): void
  /** 0.8 m deep, 4.6 m high, the same way: 0 boards, 1 a jungle, 2 beasts; painted on both sides, `ink` its ground. */
  wall(m: Cut, joins: Joins, look: number, ink: string): void
  /** A planted deck 24 m square, its underside at 5.6 m, on posts; a side that joins has no edge. */
  roof(m: Cut, joins: Joins): void
  /** A bed knee high, thick with flowers of `ink`; beds lie side by side as one field, a sill only on the sides that do not join. */
  flowers(m: Cut, joins: Joins, ink: string): void
  /** Trees that hide what is behind them, 5.4 m square and 9 m high, green to the ground: 0 poplars, 1 palms, 2 blossom, 3 copper. */
  trees(m: Cut, look: number): void
  bench(m: Cut, ink: string): void
  /** 6 to 7 m high; its glass is drawn by `lampGlass`, which shines at dusk. */
  lamp(m: Cut, ink: string): void
  lampGlass(m: Cut, ink: string): void
  /** 5 by 4 m, 4.6 m high, its counter to +Z: 0 ices, 1 balloons and toys, 2 drinks. `roof`: another awning than its own (R350). */
  stall(m: Cut, look: number, ink: string, roof?: ((g: Gable) => void) | null): void
  /** A basin 11 m across, 6 to 7 m high in all: 0 tiers, 1 a beast that spouts. */
  fountain(m: Cut, look: number, ink: string): void
  /** Over a walk 8 m wide that runs along Z: posts at x -5.2 and 5.2, clear up to 5.5 m, 8 to 9 m high: 0 bones, 1 flowers. */
  arch(m: Cut, look: number, ink: string): void
  /** The planter a beast cut from a hedge stands in, 5.6 by 5.6 m, its top at 0.8 m. */
  tub(m: Cut): void
  /** The colours of the leaves a beast is cut from, dark to light. */
  readonly leaves: readonly [string, string, string, string]
  /** What a statue stands on: 7 m square at its foot, its top at 3.2 m, a plate on each side for its name (lettered at y 1.75, z 3.35). 0 stone, 1 gold, 2 painted. */
  plinth(m: Cut, look: number): void
  /** In a pen: a feeding rack about 5 m, a pool 11 m across, a shade tree 11 m high with a crown 9 m across, a scratching post about 4 m high (0 a trunk, 1 a rock). */
  rack(m: Cut, ink: string): void
  pool(m: Cut, look: number): void
  shade(m: Cut, look: number): void
  post(m: Cut, look: number): void
}
