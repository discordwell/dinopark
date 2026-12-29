/**
 * R354, 2026-12-24 (a playtester on the island's night: the hall below ground was "a copy, small letdown", then "a third time the same"): what each area's
 * keepers' hall is. A hall is chosen by its area alone and laid with it (src/core/breach/zones.ts, `ZoneRoom.hall`); the landing's is the room every park has
 * (ROOM, FURNITURE), and so is every hall of a night on one park. One table: its plan, what stands in it and the one thing in it that is done by hand.
 *
 * A hall's own frame: the origin on its floor's middle, +Z toward the wall its terminal stands against, in which there is never a door; +X is to the LEFT of
 * whoever faces the terminal (an entity's local frame turned to face it). Metres and seconds. Every number a [guess] that may be turned.
 */
import type { SpeciesId } from '../../contract/park.ts'
import type { SoundName } from '../../contract/view.ts'
import type { Kind } from './areas.ts'
import type { FurnitureKind } from './roomArt.ts'
import { SCALE } from './silences.ts'

/** The areas whose hall is a room of its own: all but the landing, which has the keepers' room as it is drawn. The old woods and the town road have theirs since R370. */
export type HallId = Exclude<Kind, 'landing' | 'resort'>
/** In the order of the art's variants (src/assets/looks/brochure/halls). */
export const HALL_IDS: readonly HallId[] = ['hatchery', 'stables', 'high', 'safari', 'aviary', 'woods', 'townroad']

/** A box on the floor, by its middle, in the hall's frame. */
export interface HallBox {
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
}

/** A piece that stands against whichever wall has room for it (roomFurniture.ts): `own` its place among the hall's pieces in the art. */
export interface HallPiece {
  readonly own: number
  readonly wide: number
  readonly deep: number
  /** Near the terminal, near a tunnel's door, or as far from the terminal as it goes. */
  readonly by: 'lever' | 'mouth' | 'far'
}

/** What is done by hand in a hall and in no other. */
export type HallWork =
  /** The cord of the one brooding lamp that is out: the young one under it comes in to its warmth and is quiet, and so is what walks overhead. */
  | 'lamp'
  /** The feed's lever: it runs down every pipe, and what stands over the hatches goes to where it is fed. */
  | 'feed'
  /** The damper in the shaft: until it is shut the rain blows in and runs down behind the terminal, and whoever puts his hand there is bitten (R447; until then the wind turned a siren's crank). */
  | 'damper'
  /** The hoist: the rail runs, and what hung on it goes up through the trap; those that hunt overhead are at it, and at nothing else. */
  | 'hoist'
  /** The lamp on its swivel, turned to the bars: what hangs there lets go. */
  | 'beam'
  /** The flue of the smoke stove, opened: it goes up by every hatch, and what stands over them goes from it, up the wind to where it feeds. */
  | 'smoke'
  /** The rope of the shift's bell: it rings up over the hall, as at every shift's end, and those that hunt overhead come to see who does. In a later zone's room whatever rings, sounds or slams (`sounds`). */
  | 'bell'
  /** A later zone's room: the switch of a machine. While it runs, its din comes up by the hatches and covers what he does by them (breach/hallAt.ts `underDin`). */
  | 'drum'

export interface HallPlan {
  /** Half its length, toward the terminal, and half its width. */
  readonly half: { readonly long: number; readonly wide: number }
  /** A tunnel's middle comes in no nearer to a corner than this. */
  readonly corner: number
  /** The most pens it has a door for, the nearest first. Absent: HALL.pens. */
  readonly most?: number
  /** What stands free on its floor, or is built out from its walls, and stops a walk. */
  readonly solids: readonly HallBox[]
  /** Laid against its walls in this order, each where there is room. */
  readonly pieces: readonly HallPiece[]
  readonly work?: {
    readonly what: HallWork
    /** The middle of the thing on the floor, the way its front looks (radians from +Z toward +X), and the hand's place on it: over the floor, and out from its middle. */
    readonly at: { readonly x: number; readonly z: number }
    readonly turn: number
    readonly hand: { readonly high: number; readonly out: number }
    /** Held so long it is done; let go sooner it falls back. */
    readonly seconds: number
    /** What it sounds like as it is done, and what of it goes on, again every so many seconds, while it runs. Absent: as such a thing does in the first hall of its kind. */
    readonly sounds?: { readonly done: SoundName; readonly goes?: readonly [sound: SoundName, every: number] }
  }
  /** What of the keepers' furniture stands in it besides its board (a later zone's room, laterHalls.ts), each near what it stands near in every keepers' room. Absent: none. */
  readonly keeps?: readonly FurnitureKind[]
  /** The kind that is heard over it once the wires begin to give (HALL_OVER). Absent: whoever lives there (`OVER_OF`). */
  readonly over?: HallOver
}

/** What gathers over a hall: big ones on their feet, one mother that walks to and fro, one that comes and stands and looks down, a pack, wings. */
export type HallOver = 'herd' | 'mother' | 'looks' | 'pack' | 'wings'
/** What each kind of animal sounds like from under it: a pack, a herd, or one large one alone. */
export const OVER_OF: Readonly<Record<SpeciesId, HallOver>> = { velociraptor: 'pack', dilophosaurus: 'pack', tyrannosaurus: 'mother', triceratops: 'herd', stegosaurus: 'herd', diplodocus: 'herd', gallimimus: 'herd' }

/** Boxes at each of `xs` by each of `zs`. */
const rows = (xs: readonly number[], zs: readonly number[], w: number, d: number): HallBox[] => zs.flatMap((z) => xs.map((x) => ({ x, z, w, d })))

/** The brooding tubs under their tent, and the one whose lamp is out. */
export const TUBS = { xs: [-3.9, -1.3, 1.3, 3.9], zs: [-3.6, 1.4], radius: 0.82, dark: { x: 3.9, z: 1.4 }, /** Where its young one sits till the lamp burns, and where it lies then. */ young: { hides: { x: 5.9, z: 3.1 }, lies: { x: 3.9, z: 1.4 } } } as const
/** The saddles on their trees down the middle of the feed hall. */
export const TREES = { zs: [-7.6, -4.2, -0.8, 2.6], w: 0.8, d: 2.1 } as const
/** The basin under the weather room's shaft, and how wide the shaft is. */
export const BASIN = { x: 0, z: -1.2, half: 1.5 } as const
/** The larder's rail: two rows of what hangs from it, and how much of each is taken up. */
export const LARDER = { xs: [-2.5, 2.5], zs: [-8.4, -6, -3.6, -1.2, 1.2, 3.6], w: 0.9, d: 0.9, /** Where they go up. */ trap: { x: 0, z: 5.6 } } as const
/** The net loft's racks, and the bars in the wall beside the terminal. */
export const NETS = { zs: [-7.4, -3.4, 0.6], w: 6.4, d: 0.9, bars: { from: 2.4, to: 7.2, low: 1.15, high: 3.1 } } as const

/** The trunk of the oldest tree, which goes down through the woodmen's room, and the benches of the room under the town road, a row to each side of the way through. */
export const TRUNK = { x: 0, z: -1.6, half: 1.7 } as const
export const BENCHES = { xs: [-2.3, 2.3], zs: [-7, -3.6, -0.2, 3.2], w: 0.9, d: 2.6 } as const
/** The town road's counter, freestanding, and room behind it: a tunnel's door may be in that wall, and with 1.4 m between them it was hidden by the counter (walked on 2026-12-25). */
export const COUNTER = { x: 0, z: -9.7, w: 3, d: 1.1 } as const

/** What an area's hall is; undefined: the keepers' room as it is drawn. */
export const hallOf = (area: Kind | undefined): HallPlan | undefined => (area === undefined ? undefined : (HALLS as Partial<Record<Kind, HallPlan>>)[area])

export const HALLS: Readonly<Record<HallId, HallPlan>> = {
  /** A tent of quilt and lamps in the middle of a dark room: tubs of eggs in the warm, and one that is cold. */
  hatchery: {
    half: { long: 11, wide: 11 },
    corner: 3,
    solids: rows(TUBS.xs, TUBS.zs, 1.5, 1.5),
    pieces: [{ own: 0, wide: 3.4, deep: 0.8, by: 'far' }, { own: 1, wide: 2.4, deep: 0.8, by: 'lever' }, { own: 2, wide: 2.2, deep: 1.7, by: 'mouth' }, { own: 3, wide: 3.4, deep: 0, by: 'far' }],
    work: { what: 'lamp', at: TUBS.dark, turn: 0, hand: { high: 1.62, out: 0.62 }, /** One tug, as a lamp's cord wants. */ seconds: 0.25 },
    over: 'mother',
  },
  /** Long and timbered, pipes as thick as a man down its walls, a row of saddles down its middle and one tree with none on it. */
  stables: {
    half: { long: 16, wide: 7 },
    corner: 3,
    solids: [...TREES.zs.map((z) => ({ x: 0, z, w: TREES.w, d: TREES.d })), SCALE.post, { x: 5.4, z: 14.9, w: 2.8, d: 2.2 }, { x: -5.4, z: 14.9, w: 2.8, d: 2.2 }],
    pieces: [{ own: 0, wide: 2.4, deep: 1.3, by: 'far' }, { own: 0, wide: 2.4, deep: 1.3, by: 'mouth' }, { own: 1, wide: 3.4, deep: 1.3, by: 'lever' }, { own: 2, wide: 2.2, deep: 1.5, by: 'mouth' }, { own: 1, wide: 3.4, deep: 1.3, by: 'far' }, { own: 3, wide: 3, deep: 0.6, by: 'mouth' }],
    work: { what: 'feed', at: { x: -2.9, z: 15.2 }, turn: Math.PI, hand: { high: 1.35, out: 0.55 }, seconds: 1.6 },
    over: 'herd',
  },
  /** Small and high under the rock, a shaft in the middle of it up to the sky, the rain coming down that into a basin; pipes the wind plays on. */
  high: {
    half: { long: 8.5, wide: 8.5 },
    corner: 4,
    most: 4,
    solids: [{ x: BASIN.x, z: BASIN.z, w: 2 * BASIN.half, d: 2 * BASIN.half }, ...rows([-7.4, 7.4], [-7.4, 7.4], 2.2, 2.2)],
    pieces: [{ own: 0, wide: 3, deep: 0.9, by: 'far' }, { own: 1, wide: 2.2, deep: 0.6, by: 'lever' }, { own: 2, wide: 2.2, deep: 1, by: 'mouth' }, { own: 3, wide: 2, deep: 0.9, by: 'far' }],
    work: { what: 'damper', at: { x: -3.2, z: 8 }, turn: Math.PI, hand: { high: 1.4, out: 0.5 }, seconds: 1.8 },
    over: 'looks',
  },
  /** White tile and cold tubes, and two rows of what hangs in muslin from a rail. */
  safari: {
    half: { long: 13, wide: 7.5 },
    corner: 3,
    // The last is the bundle that hangs by itself (data/unasked.ts `sack`).
    solids: [...rows(LARDER.xs, LARDER.zs, LARDER.w, LARDER.d), { x: 0, z: -11.2, w: 2.2, d: 1.2 }, { x: 4.9, z: 5.2, w: 0.5, d: 0.5 }],
    pieces: [{ own: 0, wide: 3, deep: 1, by: 'lever' }, { own: 1, wide: 3, deep: 1.1, by: 'far' }, { own: 2, wide: 2.6, deep: 0.8, by: 'mouth' }, { own: 3, wide: 3.4, deep: 0.5, by: 'far' }],
    work: { what: 'hoist', at: { x: -3.6, z: 12.3 }, turn: Math.PI, hand: { high: 1.35, out: 0.5 }, seconds: 1.8 },
    over: 'pack',
  },
  /** A loft in the cliff's own rock with nets on racks, and beside the terminal bars, and past them the gorge. */
  aviary: {
    half: { long: 12, wide: 8 },
    corner: 3,
    // 381 (playtest far-8, 2427): his head went through the bars beside a beak. He stops at arm's length of them, at the window to either side of the terminal.
    solids: [...NETS.zs.map((z, i) => ({ x: i % 2 === 0 ? -1.6 : 1.6, z, w: NETS.w, d: NETS.d })), ...[-1, 1].map((s) => ({ x: (s * (NETS.bars.from + NETS.bars.to)) / 2, z: 11.7, w: NETS.bars.to - NETS.bars.from + 0.3, d: 0.6 }))],
    pieces: [{ own: 0, wide: 2.4, deep: 1.1, by: 'lever' }, { own: 1, wide: 3, deep: 0.9, by: 'far' }, { own: 2, wide: 2.8, deep: 0.5, by: 'mouth' }, { own: 3, wide: 2.2, deep: 1, by: 'mouth' }],
    work: { what: 'beam', at: { x: -4.6, z: 9.6 }, turn: Math.PI, hand: { high: 1.32, out: 0.42 }, seconds: 1 },
    over: 'wings',
  },
  /** Dug out round the oldest tree of the woods: its trunk goes down through the middle of the room and its roots are the walls; a stove, bunks, and what woodmen keep dry. */
  woods: {
    half: { long: 10, wide: 9 },
    corner: 3,
    solids: [{ x: TRUNK.x, z: TRUNK.z, w: 2 * TRUNK.half, d: 2 * TRUNK.half }, { x: 5.2, z: 8.6, w: 2.6, d: 1.8 }],
    pieces: [{ own: 0, wide: 2.6, deep: 1.1, by: 'far' }, { own: 1, wide: 3.2, deep: 0.9, by: 'lever' }, { own: 2, wide: 2.4, deep: 1.2, by: 'mouth' }, { own: 3, wide: 3, deep: 0.5, by: 'far' }],
    work: { what: 'smoke', at: { x: -3.6, z: 8.9 }, turn: Math.PI, hand: { high: 1.4, out: 0.62 }, seconds: 1.5 },
    over: 'herd',
  },
  /** Where those who came to work by the road from the town changed and waited: benches, hooks with coats on them, a clock that stamps cards, and a bell for the shift. */
  townroad: {
    half: { long: 13, wide: 7 },
    corner: 3,
    solids: [...rows(BENCHES.xs, BENCHES.zs, BENCHES.w, BENCHES.d), COUNTER],
    pieces: [{ own: 0, wide: 3.4, deep: 0.6, by: 'far' }, { own: 1, wide: 2.4, deep: 0.6, by: 'lever' }, { own: 2, wide: 3, deep: 0.8, by: 'mouth' }, { own: 3, wide: 2.2, deep: 0.9, by: 'far' }],
    work: { what: 'bell', at: { x: -3.6, z: 12.2 }, turn: Math.PI, hand: { high: 1.45, out: 0.5 }, seconds: 0.8 },
    over: 'pack',
  },
}

/** How the thing done by hand in a hall goes on after it is done, and what it changes, seconds. */
export const HALL_WORK = {
  /** How long what kept a hatch of the hall's pens is at its feed, or stays away. */
  keepsAway: 75,
  /** The feed runs so long; the hoist; the shaft's louvres fall shut; the lamp comes up; the wings are gone. */
  runs: { feed: 7, hoist: 9, damper: 1.2, lamp: 1.6, beam: 4, smoke: 8, bell: 6, drum: 90 },
  /** So near a hatch a machine that runs below covers what he does, but for such a share of how far it would be heard. */
  din: { metres: 24, leaves: 0.3 },
  /**
   * 598 (playtest far-11, 3111 to 3119: "wanted to ring the BELL a second time to call the heavy feet away from my door: it hangs there with rope and toggle, but gives nothing any more. A bell rings as often as you pull"):
   * the rope hangs still again after so many seconds, and one pulls anew. Of the pairs overhead that would come the first time so great a share comes each time after it, for they have learnt that there is nothing there.
   */
  again: { seconds: 0.9, comes: 0.5 },
  /** With the rain behind it the terminal spits, once in so many seconds, and is heard to so many metres. */
  wet: { every: 3.1, metres: 90 },
  /** Down to the ground over the hall's middle they are drawn from so far. */
  callsMetres: 96,
  /** The young one's cry, every so many seconds until its lamp burns, heard to so many metres. */
  cry: { every: 5.5, metres: 60 },
} as const

/** The young one's walk to its lamp: how long it takes, how far on its way it is up in the straw; and how near its middle anybody's comes. */
export const YOUNG_ONE = { walks: 3.4, up: 0.78, keeps: 0.66 } as const

/**
 * R389, 407 (breach/youngOne.ts): with somebody by it before its lamp burns. It minds whoever comes so near (`minds`) and turns to him, so fast; `near`: down as near as that and no quicker than `still` he quiets it; after
 * `dares` seconds of it, it comes as `close` as that; after `lies` it lies down. It goes after him to so far behind him (`after`), at `pace`, and no farther than `leash` from its place.
 */
export const YOUNG_COMPANY = { minds: 8, turns: 2.6, near: 2.4, still: 0.25, dares: 2.5, close: 1.05, lies: 13, after: 1.7, pace: 0.95, leash: 3.4 } as const

/** What the young one of the hatchery is, by the large one there is most of in its pens. */
export type Grown = 'stegosaurus' | 'triceratops' | 'diplodocus' | 'gallimimus'
export const YOUNG_OF: Readonly<Partial<Record<SpeciesId, Grown>>> = { stegosaurus: 'stegosaurus', triceratops: 'triceratops', diplodocus: 'diplodocus', gallimimus: 'gallimimus' }
