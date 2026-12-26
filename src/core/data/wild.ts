/**
 * R386 (playtest far-7, 2447 to 2492: "90 s of black empty mud without one thing on it ... Not dread: boredom"): the land beside the roads of the night across the island. What lies out there, each a
 * place one tells from every other (`WILD_PLACES`: what stops a body and an eye in it, which the rules, the net and the picture share), and where that land ends (`LAND_ENDS`). Metres, in the
 * place's own frame: its long side along X, its front +Z, its foot on 0. Every number a [guess] until a tool or a player has tried it.
 */
import type { WildPlace } from '../../contract/land.ts'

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
  readonly lamp?: { readonly at: readonly [x: number, y: number, z: number]; readonly colour: number; readonly power: number }
}

const wall = (ax: number, az: number, bx: number, bz: number, thick: number, more: { from?: number; to?: number; through?: true } = {}): WildSolid => ({ a: [ax, az], b: [bx, bz], thick, ...more })
/** The ring of a hollow trunk, open to its front. */
const RING = Array.from({ length: 9 }, (_, i) => ((i + 1) * 2 * Math.PI) / 10)

export const WILD_PLACES: Readonly<Record<WildPlace, WildBody>> = {
  // A park's advertisement: the head of a laughing tyrannosaurus in fibreglass, blown off a roof. One goes in at its neck and looks out between its teeth.
  head: { radius: 3.7, top: 3.2, solids: [wall(-2.9, -1.35, 1.9, -1.35, 0.4), wall(-2.9, 1.35, 1.9, 1.35, 0.4), wall(1.9, -1.35, 3.1, -0.6, 0.4), wall(1.9, 1.35, 3.1, 0.6, 0.4), wall(3.1, -0.5, 3.1, 0.5, 0.4, { to: 0.62 }), wall(3.1, -0.5, 3.1, 0.5, 0.4, { from: 1.3 }), wall(3.1, -0.5, 3.1, 0.5, 0.3, { through: true })] },
  // What one of them came to the island in: its end is torn out, from within.
  crate: { radius: 3.1, top: 3, solids: [wall(-2.45, -1.3, 2.5, -1.3, 0.3), wall(-2.45, 1.3, 2.2, 1.3, 0.3), wall(-2.45, -1.3, -2.45, 1.3, 0.3)] },
  // A lorry on its side, one of its lamps still burning into the mud.
  truck: { radius: 3.9, top: 2.4, solids: [wall(-2.35, -0.55, 2.35, -0.55, 1.1), wall(-2.35, 0.55, 2.35, 0.55, 1.1)], lamp: { at: [3.1, 0.8, 0.6], colour: 0xffd7a0, power: 3.2 } },
  // The bones of a very large one that nobody ever had in a pen.
  bones: { radius: 6, top: 2.7, solids: [{ at: [5.1, 0], radius: 0.85, to: 1.35 }, wall(-3.4, -0.9, -3.4, 0.9, 0.9, { to: 1.7 }), wall(2.9, -1.3, 2.4, -0.4, 0.4, { to: 2 }), ...[-2.1, -1.2, -0.3, 0.6, 1.5].flatMap((x): WildSolid[] => [-1.35, 1.35].map((z) => ({ at: [x, z] as const, radius: 0.14, through: true as const })))] },
  // Where the survey slept: a tent with a lantern on its pole.
  camp: { radius: 3.6, top: 2, solids: [wall(-1.2, -0.55, 1.2, -0.55, 1.1), wall(-1.2, 0.55, 1.2, 0.55, 1.1), wall(2.6, 0.6, 3.1, 0.6, 0.6, { to: 0.8 })], lamp: { at: [-2.35, 2.5, 0], colour: 0xffc070, power: 3.4 } },
  // Three rings of a great drain that was never laid, end to end: a room open at both ends.
  rings: { radius: 3.4, top: 2.55, solids: [wall(-2.55, -1.2, 2.55, -1.2, 0.36), wall(-2.55, 1.2, 2.55, 1.2, 0.36), wall(0.8, 1.95, 2.3, 1.95, 0.5)] },
  // The mast that carried the island's telephone, down across the land; the lamp at its head goes on winking.
  mast: { radius: 6, top: 2.6, solids: [wall(-5.3, -1.1, -5.3, 1.1, 0.5), wall(-4.9, 0, 3.4, 0, 1.1, { to: 1.25 }), { at: [3.7, 0], radius: 1, to: 1.9 }], lamp: { at: [5.7, 3.5, 0], colour: 0xff4a30, power: 2.6 } },
  // The stump of a tree older than anything here, hollow, with room for one.
  hollow: { radius: 2.4, top: 6.8, solids: RING.slice(0, -1).map((a, i) => wall(1.5 * Math.sin(a), 1.5 * Math.cos(a), 1.5 * Math.sin(RING[i + 1]!), 1.5 * Math.cos(RING[i + 1]!), 0.6)) },
  // What is left of a house that stood here before the park did.
  house: { radius: 4.2, top: 5.6, solids: [wall(-2.9, -1.9, 3, -1.9, 0.5, { to: 2.3 }), wall(-2.9, -1.9, -2.9, 1.5, 0.5, { to: 1.6 }), wall(-2.75, -1.6, -2.35, -1.6, 1.3)] },
  // A launch that the last storm set down far from any water.
  boat: { radius: 3.7, top: 1.95, solids: [wall(-2.5, 0, 2.1, 0, 1.9), wall(2.1, 0, 3.1, 0.1, 0.8)], lamp: { at: [-1.2, 3.9, 0.9], colour: 0xe8f0ff, power: 3 } },
}
