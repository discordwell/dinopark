/**
 * Every number of what the player built for pleasure as he meets it at night (R287, R294; docs/design/round-13/night-uses.md):
 * his scenery (src/core/breach/ownScenery.ts) and his gondolas (src/core/breach/cable.ts). Metres and seconds; each a [guess]
 * tried by playing, unless it is measured from the art's own meshes (src/assets/looks/brochure/garden/hand.ts).
 */
import type { SceneryKind } from './scenery.ts'

/** A solid part of a piece in its own frame: its front along +z. `from`, `to`: heights over its ground. */
export interface OwnSolid {
  readonly at: readonly [number, number]
  /** A box by half its width and depth; or round. */
  readonly half?: readonly [number, number]
  readonly radius?: number
  readonly from: number
  readonly to: number
  /** It hides and is walked through (leaves, a bed). */
  readonly soft?: true
  /** It stops you and is seen through or over (a lattice, a rail). */
  readonly open?: true
}

/** The bodies of each piece as the art draws it [measured]. A hedge and a wall run by their joins (OWN_RUN). */
export const OWN_SOLIDS: Readonly<Record<Exclude<SceneryKind, 'hedge' | 'wall'>, readonly OwnSolid[]>> = {
  // Beds one walks into and lies down among.
  flowers: [{ at: [0, 0], half: [2.8, 2.8], from: 0, to: 0.95, soft: true }],
  // Trunks, and shrubs to the ground one creeps in among.
  trees: [{ at: [-1.4, 0.4], radius: 0.4, from: 0, to: 7 }, { at: [1.4, -0.4], radius: 0.4, from: 0, to: 7 }, { at: [0, 0], half: [2.5, 2.5], from: 0, to: 1.8, soft: true }],
  bench: [
    { at: [0, 0], half: [1.75, 0.5], from: 0, to: 0.72, open: true }, { at: [0, -0.6], half: [1.75, 0.12], from: 0.9, to: 1.48 },
    { at: [-2.35, -0.3], half: [0.55, 0.6], from: 0, to: 1.7 }, { at: [2.35, -0.3], half: [0.55, 0.6], from: 0, to: 1.7 },
  ],
  lamp: [{ at: [0, 0], radius: 0.3, from: 0, to: 6, open: true }],
  // One goes in at either end, behind the counter.
  stall: [
    { at: [0, 1.15], half: [2.3, 0.65], from: 0, to: 1.75 }, { at: [0, -1.5], half: [2.25, 0.2], from: 0, to: 3.6 },
    { at: [-2.15, 1.6], radius: 0.14, from: 0, to: 3.6, open: true }, { at: [2.15, 1.6], radius: 0.14, from: 0, to: 3.6, open: true },
  ],
  fountain: [{ at: [0, 0], radius: 5, from: 0, to: 1.1 }, { at: [0, 0], radius: 0.7, from: 1.1, to: 5 }],
  arch: [{ at: [-5.2, 0], half: [0.75, 0.85], from: 0, to: 4 }, { at: [5.2, 0], half: [0.75, 0.85], from: 0, to: 4 }],
  topiary: [{ at: [0, 0], half: [2.6, 2.6], from: 0, to: 0.76 }, { at: [0, 0], half: [0.95, 2.6], from: 0.76, to: 5 }],
  statue: [{ at: [0, 0], half: [3.4, 3.4], from: 0, to: 0.95 }, { at: [0, 0], half: [3.1, 3.1], from: 0.95, to: 3.2 }],
  roof: [[-10.8, -10.8], [10.8, -10.8], [-10.8, 10.8], [10.8, 10.8]].map(([x, z]) => ({ at: [x!, z!] as const, radius: 0.45, from: 0, to: 5.7, open: true as const })),
  rack: [{ at: [0, 0], half: [2.7, 1], from: 0, to: 1.1 }, { at: [0, 0], half: [2.5, 0.8], from: 1.1, to: 3.3, open: true }],
  pool: [],
  shade: [{ at: [0, 0], radius: 0.55, from: 0, to: 6 }],
  post: [{ at: [0, 0], radius: 0.95, from: 0, to: 4 }],
}
/** The second look of a scratching post is a boulder. */
export const OWN_BOULDER: readonly OwnSolid[] = [{ at: [0, 0], radius: 1.65, from: 0, to: 3.4 }]

/** What runs: half its depth, its height, and how much of each end is left standing when it is torn open. */
export const OWN_RUN = { hedge: { half: 1.2, tall: 2.8 }, wall: { half: 0.45, tall: 4.6 }, stubMetres: 1.3 } as const
/** Half a spot, metres: how far an arm of what runs reaches from its middle. */
export const HALF_SPOT = 3

/** How far round a piece's middle the night keeps the ground level, and how near nothing is dug: by its spots across. */
export const OWN_GROUND = { level: [4.3, 7.5, 0, 17], keep: [3, 6, 0, 12.5] } as const

/** A place of the night no piece of his stands on: what stood there lies in a heap. Metres round each. */
export const OWN_CLEAR = { hatch: 1.9, gate: 1.2, bed: 2, mast: 2.2, station: 4.2, radio: 2.4, gateTown: 4, checkpoint: 3, wreck: 3.5, relay: 1.6 } as const

/** Ground shut in by his hedges larger than this many square metres is opened. */
export const OWN_SHUTS = 24

/** A fountain whose water still runs: how many of them do, how near it covers what you do, and to how much of its reach. */
export const FOUNTAIN_COVERS = { share: 0.7, metres: 11, leaves: 0.25 } as const

/** Over the ground (src/core/breach/aloft.ts): farther than this he is out of what is done on it; and the share of its height an animal's jaws come up to. */
export const ALOFT = { metres: 3.2, jaws: 0.86 } as const
