/**
 * R386 (playtest far-7, 2447 to 2492: "90 s of black empty mud without one thing on it ... Not dread: boredom"): the land beside the roads of the night across the island. What lies out there, each a
 * place one tells from every other (`WILD_PLACES`: what stops a body and an eye in it, which the rules, the net and the picture share), and where that land ends (`LAND_ENDS`). Metres, in the
 * place's own frame: its long side along X, its front +Z, its foot on 0. Every number a [guess] until a tool or a player has tried it.
 */
import type { LandCharacter, LandRun, WildPlace } from '../../contract/land.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

type End = 'crag' | 'wire' | 'deep'

/** Where the land beside a road ends (src/core/journey/landEnds.ts). */
export const LAND_ENDS = {
  /** Its grid; the land goes `off` from a road, `more` or less by so much, changing over some `every` metres; round what stands off the road (a hut, a shut gate's ground) by `round`. */
  grid: 4, /** So near what stands there its distance is taken as it is. */ true_: 24, off: 54, more: 15, every: 46, round: 9,
  /** So far inside the edge of the ground; and past a road's gate only within so far of its middle to either side (ROAD_LIES.beyond.noFence). */
  edge: 7, gate: 16,
  /** The rock between two arms that the paper runs together: so thick to each side, from where both are so far off. */
  wall: { half: 5, from: 13 },
  /** One length of it; no kind for less than so many metres together; wire by a gate, water where the river goes through. */
  every_: 4.2, least: 30, /** A closed line of it shorter than this is none. */ hole: 44, byGate: 46, byRiver: 20,
  /** The water: from the land's end to where it lets nobody on (493: over his chest, where till 2026-12-27 it was over his ankles), to the middle of its bed, and half its bed; and how much deeper that is than a stream's (LandWay.deep). */
  lake: { deep: 7.3, out: 13.5, half: 8.5, falls: 1.7 },
  /** What it ends at, by the country. */
  of: {
    water: [['deep', 0.66], ['wire', 1]], wood: [['wire', 0.5], ['crag', 1]], quarry: [['crag', 0.78], ['wire', 1]], heaps: [['crag', 0.55], ['wire', 1]], works: [['wire', 0.7], ['crag', 1]], garden: [['wire', 0.6], ['crag', 1]],
  } satisfies Readonly<Record<LandCharacter, readonly (readonly [End, number])[]>> as Readonly<Record<LandCharacter, readonly (readonly [End, number])[]>>,
  /** A length of it as it stands: how deep to each side and how high. */
  stand: (kind: End, id: string, a: Vec2, b: Vec2, more: number): LandRun => ({ id, kind, a, b, ...(kind === 'crag' ? { half: 1.3, top: 4.4 + 2.6 * more } : kind === 'wire' ? { half: 0.12, top: 1.9 } : { half: 0.2, top: 1 }) }),
} as const

/** What lies in it (src/core/journey/wildPlaces.ts). */
export const WILD = {
  /** So many a road that somebody made, no two of them nearer than `apart.made`; and between them the land's own, none nearer to another than `apart.each`; looked for every `step`. */
  made: 5, apart: { made: 78, each: 36 }, step: 9,
  /** The round each of the land's own takes. */
  natural: { teeth: 5, windfall: 5.4, mere: 9, thorn: 5.6, knoll: 7, left: 4.4 },
  /** They keep so far off the land's end, the road's middle and the river's. */
  clear: { end: 3.5, road: 9, river: 5 },
  /** So much is kept free round each, that one can go all the way about it with something on the other side. */
  round: 1.9,
  /** A ditch from one to the next: no longer and no shorter. */
  ditch: { most: 66, least: 14 },
  /** Over the open ground stands so great a share of what stands along the road's own verge (ROAD_LIES.over.share), from so far off the road on; and past the land's end, to be seen through its wire, so far. */
  thins: { from: 24, share: 0.2 }, beyond: 13,
} as const

/** A solid of a place: a line `a` to `b` so thick, or round; between which heights (absent: from the ground to the place's top); `through`: it stops a body and no eye. */
export type WildSolid = (
  | { readonly a: readonly [x: number, z: number]; readonly b: readonly [x: number, z: number]; readonly thick: number }
  | { readonly at: readonly [x: number, z: number]; readonly radius: number }
) & { readonly from?: number; readonly to?: number; readonly through?: true }

export interface WildBody {
  /** The round it takes on the ground, and how high it is. */
  readonly radius: number
  readonly top: number
  readonly solids: readonly WildSolid[]
  /** Where a lamp still burns on it, seen from far over the open country. */
  readonly lamp?: { readonly at: readonly [x: number, y: number, z: number]; readonly colour: number; readonly power: number; /** Its shape and beat from afar (signals.ts `by.`). */ readonly known: WildLamp }
}
/** The places on which one burns. */
export type WildLamp = 'head' | 'truck' | 'camp' | 'mast' | 'boat'

const wall = (ax: number, az: number, bx: number, bz: number, thick: number, more: { from?: number; to?: number; through?: true } = {}): WildSolid => ({ a: [ax, az], b: [bx, bz], thick, ...more })
/** The ring of a hollow trunk, open to its front. */
const RING = Array.from({ length: 9 }, (_, i) => ((i + 1) * 2 * Math.PI) / 10)

export const WILD_PLACES: Readonly<Record<WildPlace, WildBody>> = {
  // A park's advertisement: the head of a laughing tyrannosaurus in fibreglass, blown off a roof, the tube behind one of its eyes still alight. One goes in at its neck and looks out between its teeth.
  head: { radius: 3.7, top: 3.2, solids: [wall(-2.9, -1.35, 1.9, -1.35, 0.4), wall(-2.9, 1.35, 1.9, 1.35, 0.4), wall(1.9, -1.35, 3.1, -0.6, 0.4), wall(1.9, 1.35, 3.1, 0.6, 0.4), wall(3.1, -0.5, 3.1, 0.5, 0.4, { to: 0.62 }), wall(3.1, -0.5, 3.1, 0.5, 0.4, { from: 1.3 }), wall(3.1, -0.5, 3.1, 0.5, 0.3, { through: true })], lamp: { at: [-0.78, 2.1, 1.75], colour: 0xffc27a, power: 1.5, known: 'head' } },
  // What one of them came to the island in: its end is torn out, from within.
  crate: { radius: 3.1, top: 3, solids: [wall(-2.45, -1.3, 2.5, -1.3, 0.3), wall(-2.45, 1.3, 2.2, 1.3, 0.3), wall(-2.45, -1.3, -2.45, 1.3, 0.3)] },
  // A lorry on its side, one of its lamps still burning into the mud.
  truck: { radius: 3.9, top: 2.4, solids: [wall(-2.35, -0.55, 2.35, -0.55, 1.1), wall(-2.35, 0.55, 2.35, 0.55, 1.1)], lamp: { at: [3.1, 0.8, 0.6], colour: 0xffd7a0, power: 3.2, known: 'truck' } },
  // The bones of a very large one that nobody ever had in a pen.
  bones: { radius: 6, top: 2.7, solids: [{ at: [5.1, 0], radius: 0.85, to: 1.35 }, wall(-3.4, -0.9, -3.4, 0.9, 0.9, { to: 1.7 }), wall(2.9, -1.3, 2.4, -0.4, 0.4, { to: 2 }), ...[-2.1, -1.2, -0.3, 0.6, 1.5].flatMap((x): WildSolid[] => [-1.35, 1.35].map((z) => ({ at: [x, z] as const, radius: 0.14, through: true as const })))] },
  // Where the survey slept: a tent with a lantern on its pole.
  camp: { radius: 3.6, top: 2, solids: [wall(-1.2, -0.55, 1.2, -0.55, 1.1), wall(-1.2, 0.55, 1.2, 0.55, 1.1), wall(2.6, 0.6, 3.1, 0.6, 0.6, { to: 0.8 })], lamp: { at: [-2.35, 2.5, 0], colour: 0xffc070, power: 3.4, known: 'camp' } },
  // Three rings of a great drain that was never laid, end to end: a room open at both ends.
  rings: { radius: 3.4, top: 2.55, solids: [wall(-2.55, -1.2, 2.55, -1.2, 0.36), wall(-2.55, 1.2, 2.55, 1.2, 0.36), wall(0.8, 1.95, 2.3, 1.95, 0.5)] },
  // The mast that carried the island's telephone, down across the land; the lamp at its head goes on winking.
  mast: { radius: 6, top: 2.6, solids: [wall(-5.3, -1.1, -5.3, 1.1, 0.5), wall(-4.9, 0, 3.4, 0, 1.1, { to: 1.25 }), { at: [3.7, 0], radius: 1, to: 1.9 }], lamp: { at: [5.7, 3.5, 0], colour: 0xff4a30, power: 2.6, known: 'mast' } },
  // The stump of a tree older than anything here, hollow, with room for one.
  hollow: { radius: 2.4, top: 6.8, solids: RING.slice(0, -1).map((a, i) => wall(1.5 * exact.sin(a), 1.5 * exact.cos(a), 1.5 * exact.sin(RING[i + 1]!), 1.5 * exact.cos(RING[i + 1]!), 0.6)) },
  // What is left of a house that stood here before the park did.
  house: { radius: 4.2, top: 5.6, solids: [wall(-2.9, -1.9, 3, -1.9, 0.5, { to: 2.3 }), wall(-2.9, -1.9, -2.9, 1.5, 0.5, { to: 1.6 }), wall(-2.75, -1.6, -2.35, -1.6, 1.3)] },
  // R437: the guests' shuttle over on its side across a road, its roof to whoever stands at the junction and four claws through that; one lamp burns into the mud.
  bus: { radius: 5.4, top: 2.4, solids: [wall(-2.95, -0.05, 2.95, -0.05, 2.5), wall(-2.4, -1.5, -2.4, -0.9, 1.3), wall(2.4, -1.5, 2.4, -0.9, 1.3)], lamp: { at: [4.24, 0.42, 0.5], colour: 0xffd7a0, power: 3.2, known: 'truck' } },
  // A length of the reserve's wire that something went through and dragged along, in a knot over the whole road.
  tangle: { radius: 5.4, top: 1.9, solids: [wall(-4.7, 0, 4.7, 0, 0.9, { to: 1.5, through: true })] },
  // A launch that the last storm set down far from any water.
  boat: { radius: 3.7, top: 1.95, solids: [wall(-2.5, 0, 2.1, 0, 1.9), wall(2.1, 0, 3.1, 0.1, 0.8)], lamp: { at: [-1.2, 3.9, 0.9], colour: 0xe8f0ff, power: 3, known: 'boat' } },
}
