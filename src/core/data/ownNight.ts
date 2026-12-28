/**
 * Every number of what the player built for pleasure as he meets it at night (R287, R294; docs/design/round-13/night-uses.md):
 * his scenery (src/core/breach/ownScenery.ts) and his gondolas (src/core/breach/cableways.ts, ride.ts). Metres and seconds; each a [guess]
 * tried by playing, unless it is measured from the art's own meshes (src/assets/looks/brochure/garden/hand.ts).
 */
import { FOOTPRINTS } from './footprints.ts'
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
/**
 * 466 (playtest far-10, 2026-12-27, 1103 to 1109: backed into one and stood in it for two seconds, "screen full of dark planes"; 1141): the tall narrow trees (their first look) stand three to a spot, leaves to the ground, and each is as broad at a
 * man's height as it is drawn. The shrubs round them are as high as he is crouched, so that he looks over them.
 */
export const OWN_CYPRESS: readonly OwnSolid[] = [...([[-1.45, 0.3], [1.45, -0.3], [0, 0.1]] as const).map((at): OwnSolid => ({ at, radius: 0.85, from: 0, to: 7 })), { at: [0, 0], half: [2.5, 2.5], from: 0, to: 1.3, soft: true }]
export const OWN_SOLIDS: Readonly<Record<Exclude<SceneryKind, 'hedge' | 'wall'>, readonly OwnSolid[]>> = {
  // Beds one walks into and lies down among.
  flowers: [{ at: [0, 0], half: [2.8, 2.8], from: 0, to: 0.95, soft: true }],
  // Trunks, and shrubs to the ground one creeps in among.
  trees: [{ at: [-1.4, 0.4], radius: 0.4, from: 0, to: 7 }, { at: [1.4, -0.4], radius: 0.4, from: 0, to: 7 }, { at: [0, 0], half: [2.5, 2.5], from: 0, to: 1.3, soft: true }],
  bench: [
    { at: [0, 0], half: [1.75, 0.5], from: 0, to: 0.72, open: true }, { at: [0, -0.6], half: [1.75, 0.12], from: 0.9, to: 1.48 },
    { at: [-2.35, -0.3], half: [0.55, 0.6], from: 0, to: 1.7 }, { at: [2.35, -0.3], half: [0.55, 0.6], from: 0, to: 1.7 },
  ],
  lamp: [{ at: [0, 0], radius: 0.3, from: 0, to: 6, open: true }],
  // R439: one walks between its legs, and under its bar; its seats give way.
  swing: ([[-2.55, -0.65], [-2.55, 0.65], [2.55, -0.65], [2.55, 0.65]] as const).map((at): OwnSolid => ({ at, half: [0.16, 0.5], from: 0, to: 3.3, open: true })),
  seesaw: [{ at: [0, 0], half: [2.4, 0.32], from: 0, to: 1, open: true }],
  sandpit: [{ at: [-0.05, -0.55], half: [1.25, 0.5], from: 0, to: 1.62 }, { at: [1.5, -0.55], half: [0.45, 0.2], from: 1.1, to: 2.9, open: true }],
  // One goes in at either end, behind the counter.
  stall: [
    { at: [0, 1.15], half: [2.3, 0.65], from: 0, to: 1.75 }, { at: [0, -1.5], half: [2.25, 0.2], from: 0, to: 3.6 },
    { at: [-2.15, 1.6], radius: 0.14, from: 0, to: 3.6, open: true }, { at: [2.15, 1.6], radius: 0.14, from: 0, to: 3.6, open: true },
  ],
  fountain: [{ at: [0, 0], radius: 5, from: 0, to: 1.1 }, { at: [0, 0], radius: 0.7, from: 1.1, to: 5 }],
  arch: [{ at: [-5.2, 0], half: [0.75, 0.85], from: 0, to: 4 }, { at: [5.2, 0], half: [0.75, 0.85], from: 0, to: 4 }],
  topiary: [{ at: [0, 0], half: [2.6, 2.6], from: 0, to: 0.76 }, { at: [0, 0], half: [0.95, 2.6], from: 0.76, to: 5 }],
  statue: [{ at: [0, 0], half: [3.4, 3.4], from: 0, to: 0.95 }, { at: [0, 0], half: [3.1, 3.1], from: 0.95, to: 3.2 }],
  stone: [{ at: [0, -0.15], half: [2.4, 1.05], from: 0, to: 2.4 }],
  roof: [[-10.8, -10.8], [10.8, -10.8], [-10.8, 10.8], [10.8, 10.8]].map(([x, z]) => ({ at: [x!, z!] as const, radius: 0.45, from: 0, to: 5.7, open: true as const })),
  rack: [{ at: [0, 0], half: [2.7, 1], from: 0, to: 1.1 }, { at: [0, 0], half: [2.5, 0.8], from: 1.1, to: 3.3, open: true }],
  // The boulders round its water.
  pool: FOOTPRINTS['garden.pool']!.map(([x0, x1, z0, z1]) => ({ at: [(x0 + x1) / 2, (z0 + z1) / 2] as const, half: [(x1 - x0) / 2, (z1 - z0) / 2] as const, from: 0, to: 0.9, open: true as const })),
  shade: [{ at: [0, 0], radius: 0.55, from: 0, to: 6 }],
  post: [{ at: [0, 0], radius: 0.95, from: 0, to: 4 }],
  // What he built for those with something of their own to do (data/folk.ts).
  easel: [{ at: [0, 0], half: [2.3, 2.1], from: 0, to: 0.8 }, { at: [0, -2.05], half: [2.3, 0.1], from: 0.8, to: 3 }],
  telescope: [{ at: [0, 0], half: [2.3, 2.3], from: 0, to: 1.4 }, { at: [0, 0], radius: 0.5, from: 1.4, to: 3.4, open: true }],
  bandstand: [{ at: [0, 0], radius: 5, from: 0, to: 1 }],
  kites: [{ at: [-4.4, -4.4], radius: 0.15, from: 0, to: 5.2, open: true }],
  phone: [{ at: [0, -0.7], half: [0.75, 0.08], from: 0, to: 2.8 }, { at: [-0.7, 0], half: [0.08, 0.7], from: 0, to: 2.8 }, { at: [0.7, 0], half: [0.08, 0.7], from: 0, to: 2.8 }],
  tap: [{ at: [-1.95, 0], half: [0.8, 2.3], from: 0, to: 0.55 }, { at: [1.95, 0], half: [0.8, 2.3], from: 0, to: 0.55 }],
  shelter: [{ at: [0, -1.5], half: [2.25, 0.1], from: 0, to: 2.3 }],
  cycles: [{ at: [0, 0], half: [2, 0.35], from: 0, to: 0.9, open: true }],
  fireplace: [{ at: [0, 0], radius: 1.1, from: 0, to: 0.4, open: true }],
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

/**
 * R294, his gondola at night. The heights are the night's own: by day it hangs over houses drawn far over life size (LINE.headM);
 * walked under, a cabin is as high as this, and higher where it would brush what stands below it.
 */
export const CABLE = {
  /** A cabin's floor at a station (its deck), at a low tower and at a high one; and how far a tower is raised at most to clear what he put under it. */
  floorM: { station: 5.2, low: 8, high: 13, /** R402: the wheel over the shaft of the high land's hall. */ shaft: 5.2 },
  raiseM: 6,
  /** A cabin's floor under its cable; the two cables' distance from the line's middle; how far the longest span hangs, by the square of its length in squares over LINE.reach. */
  hangM: 3.1,
  gaugeM: 2.3,
  sagM: 1.6,
  /** What a cabin keeps over a roof, a statue, a tree. */
  clearM: 0.5,
  /** And over the ground, banks and all, wherever a tower can lift it. */
  overGroundM: 4,
  /** No tree of the land's stands nearer the line's middle than this: its crown is 4.2 m wide. */
  treesM: 7.8,
  /** A station: half its deck, how thick it is, its rail; its stair, half its width and its run; how near the cable an opening for it is left. */
  deck: { half: 6, thick: 0.35, rail: 1.1, gap: 1.75 },
  stair: { half: 1.15, run: 7.8 },
  /** A tower's board: half its width across the cable's way and along it, and how far out along it. */
  board: { across: 0.75, along: 0.55, out: 1 },
  /** The foot of a tower and its pole, metres round. */
  mast: { foot: 0.95, pole: 0.35 },
  /** Level ground about a tower's foot. */
  levelM: 4.5,
} as const

/** R294: a cabin, half its width and its length, its side (which hides who crouches behind it), its roof, and the door in its outer side. */
export const CABIN = { half: { x: 1.05, z: 1.45 }, side: 1.04, roof: 2.4, wall: 0.08, door: 0.8, /** 628: the sill in its door, over its floor: he steps over it. */ sill: 0.12 } as const

/**
 * R294: how a cabin swings from its cable, by what it does: how far across the way it goes, radians, and how often; `hold`: it was stopped in its swing, and that dies down; `board` (629): its door open, he has just stepped in, and so does that.
 * One table for the cabin's own piece and for whatever is worked in it (R402): breach/cabin.ts `swayOf`.
 */
export const CABIN_SWAYS = { on: [0.028, 1.7], open: [0.014, 1.5], board: [0.05, 1.9], dead: [0.02, 0.83], hold: [0.075, 1.12] } as const satisfies Readonly<Record<string, readonly [much: number, often: number]>>

/** R294: how it runs. Seconds and metres a second. */
export const CABLE_RUNS = {
  /** The lever is a job's own (JOB.pullSeconds, LEVER_FIGHTS): it sticks twice, 3.8 s in all, and takes both hands. Then the horn. */
  hornSeconds: 1.7,
  /** An empty cabin comes quicker than a walk; with him in it, it goes at one. */
  comes: 3.6,
  carries: 2.4,
  /** How quickly it gathers way and slows, metres a second a second. */
  gathers: 1.1,
  /** It waits this long for somebody to step in; goes this long after he has; stands at a station he may stay aboard past; and the motor runs on after he is out. */
  boards: 18,
  leaves: 1.4,
  stands: 7,
  runsOn: 2.5,
  /** Once a night, on a ride past at least so many spans or on any after the first, it dies so far from a tower, for so long. */
  dies: { spans: 3, offMetres: [9, 13] as readonly [number, number], seconds: [24, 38] as readonly [number, number] },
} as const

/** R294: hands and feet: a ladder's metres a second, the cable's hand over hand, and how near a ladder's foot he takes it. */
export const CLIMBS = { up: 1.15, down: 1.5, along: 0.85, reach: 1.7 } as const

/** R294: a fall of this many metres hurts. */
export const FALL_HURTS = 3.9

/** R294: how far off the motor and a cabin's hum are heard by an animal, the horn, and a cabin that only stands there with the motor on. */
export const CABLE_HEARD = { hum: 45, horn: 80, waits: 26 } as const

/**
 * R294: what goes along below. The nearest calm pair that hears the motor walks along on the ground, one of the two on each side of the cabin and quick
 * enough to keep up; it calls every so often, stands still when the cabin does, and waits by the stair where it comes in. Seen in it, he is
 * waited for longer, and a second pair goes to the stair.
 */
export const FOLLOWS = {
  besideMetres: 5, rankMetres: 6, pace: { near: 2.6, far: 4.4, farMetres: 12 }, stopsMetres: 2.5, callSeconds: 6.5,
  waitsMetres: 7.5, waitSeconds: 32, sawSeconds: 55, secondMetres: 11,
} as const

/**
 * R326, his coaster at night (src/core/breach/coasters.ts). Its plan is the day's to the metre; its heights are a night's, for by day it passes over houses
 * and pens drawn far over life size: `high` of the day's and `over` metres more. The day's pieces are drawn at `art` of their size, which is a person's.
 */
export const COASTER_STANDS = {
  high: 0.7,
  over: 0.6,
  art: 0.5,
  /** The platform over the rails; along the track to each side of its middle; and out from the track's middle, from and to. */
  platform: { overRail: 0.3, half: 11, from: 1.6, to: 8.6, thick: 0.3, rail: 1.1 },
  stair: { half: 1.2, slope: 0.69 },
  /** Its legs: along the track, and out from it. */
  legs: { along: [-10.4, -3.5, 3.5, 10.4], out: [-1.7, 1.9, 8.1], radius: 0.24 },
  /** Where the brake stands, along the track and out from it: behind the head of the front car, so that he has that beside him as he pulls and sees it go. */
  brake: { along: 6.4, out: 2.35 },
  /** The one lamp that burns: between the brake and that head, so that it lights both. */
  lamp: { along: 7.9, out: 2.1, over: 2.7 },
  front: 8.5,
  /** From one car's middle to the next, and how long, wide and high one is. */
  car: { apart: 2.7, long: 2.4, wide: 1.5, high: 0.95 },
  /** R438: the room of whoever sits in the front one, an arm's length about his head with it: over the rails from and to, and to each side of their middle. */
  rider: { from: 0.35, to: 1.95, wide: 0.8 },
  /** The stair beside the first climb: how far out from the track its middle runs, half its width, its treads over the rails, its rail; and from how high over the ground it `clears` what stands under it, which reaches down to `deepest`. */
  walk: { out: 2.25, half: 0.8, overRail: 0.15, rail: 1.05, every: 3, clears: 3, deepest: -30 },
  /** The widened place at its head, and how far it goes on. */
  top: { half: 1.45, long: 3 },
  /** The first crest: a climb of so many metres that falls by so many after. */
  crest: { climbs: 3, falls: 1.5 },
  /** The feet of what holds it up: how wide each is round and how high it hides, the leg over it; and between those he set, one so often, by its look. */
  foot: { radius: 0.62, high: 1.1, leg: 0.17 },
  between: { timber: 8.7, steel: 24 },
  /** 634: with nothing under them for more than so many times that, the rails run on a girder: a joint so often, its depth at the most and at the least, and the room it leaves under it for whoever walks there. */
  girder: { over: 1.9, joint: 3, deep: 2.4, least: 0.5, room: 3.3 },
  /** A foot between two others stands only where so much is free round it, so that nothing is ever shut off by one. */
  clearM: 1.3,
  /** Level ground about a foot; and under rails lower than `low`, so that no bank comes up to them. */
  level: { foot: 4.2, keep: 2.4, low: 8.6, under: 4.4 },
  /** No tree of the land's within so many metres of rails lower than `treesTo`. */
  treesTo: 11,
} as const

/** R326: how its train runs: a share of the day's speed; how quickly it gathers way and is braked, metres a second a second; and the seconds until the next moves up behind it, and at what pace. */
export const COASTER_RUNS = {
  pace: 0.8,
  gathers: 1.4,
  brakes: 1.8,
  nextSeconds: 5,
  nextPace: 2.6,
  /** Home, its brake has no air: so long until it can be let off again. */
  fillSeconds: 170,
  /** Its lamps go out so long after it is home. */
  darkSeconds: 3,
} as const

/** R326: how far off the train is heard by an animal as it goes by; and how near him it `drowns` the noise he makes, and what it `leaves` of how far that carries. */
export const COASTER_HEARD = { train: 58, drowns: 24, leaves: 0.3 } as const

/**
 * R326: who goes with the train (animals/alongside.ts). One that ran beside it by day hears it farther off (`ran`), is before it at the place where it ran by day if it can
 * be, runs as fast as its kind can and keeps `aside` metres from the rails; what only heard it looks up for `looks` seconds and comes at `pace`. Home, each waits by the stair as below a cabin (FOLLOWS).
 */
export const ALONGSIDE = {
  ran: 95, aside: 4.5, ahead: 4, startsMetres: 24, rankMetres: 4.5, most: 3,
  /** A way is so many times as long as the straight line; and what only comes to see goes no farther than `roams` from where it lives. */
  detour: 1.35, roams: 75,
  looks: 1.8, pace: 3.2, callSeconds: 5, waitsMetres: 6.5, waitSeconds: 32, sawSeconds: 55, standSeconds: 11,
  /** Beside a train its eyes are on that: this share of their reach is left for him. */
  eyes: 0.5,
  /** A large animal in its pen goes to its fence for a train within so many metres of it. */
  penMetres: 34,
  /** The night's big one roars at the train from so near. */
  roars: 42,
  /**
   * R438, the train he rides himself, the loudest thing on the island. A free pair that hears it from as far as `heard` gets to the first place ahead of it, no more than `goes` off, where the rails run `low` to `high` over the ground, and
   * is under them as it comes; one within `after` with no such place goes after it. `clear`: metres of rail before the station and after it where none waits. Those within `station` of its stair as it leaves go no farther with it than its
   * far end, and stay there for the rest of the ride and `away` seconds longer; of the others one pair comes in with it: `comesIn` seconds before that the rest let it go. `asks`: ticks from one time a pair is asked to the next. `springs`: one that is so far ahead of his car and so far beside it, and it so far up over that, springs at it, once.
   */
  his: { most: 5, heard: 170, after: 95, goes: 130, low: 2.3, high: 6.6, step: 7, clear: 34, station: 100, away: 60, comesIn: 14, asks: 15, springs: { ahead: [2, 13], aside: 7.5, up: [1.6, 6.6] },
    /** Home, the first time tonight, the pair that came in with it goes up its stair, quickly for so long, and stands beside the front car and looks for him so many seconds (SEAT_NIGHT.stir: who sits still is not found); and is there `by` then or gives it up. */
    looks: { hurries: 7, stands: 15, by: 45 },
    /** The large one at the glass of its pen strikes at the pane before its nose: it begins so many `seconds` before its jaws are there (0.46: where they stand widest in its attack, animal.apex, from 0.25 on), so that the front car is then so many
     *  metres short of it (`ahead`), where he sees it without turning his head; up to so `late`, if it is no farther than `reach` from the middle of the glass; so hard (GLASS_NIGHT.holds: the pane is all cracks, and holds). */
    bites: { ahead: 8, seconds: 0.46, late: 6, reach: 12, hard: 3 } },
} as const

/**
 * R326: up on the first climb. Against the sky he is seen farther the higher he stands: `share` of an eye's reach from `from` metres over it on, rising to `most` at `to`. And he hears so much farther
 * (`hears`), and sees over the mist (`sees`, on what a tower gives), both at `to` and higher.
 */
export const ON_HIGH = { from: 6, to: 20, share: 1.4, most: 3, crouched: 0.62, hears: 2, sees: 1.3 } as const

/**
 * R351, his glass tunnel at night (src/core/breach/tunnels.ts), metres: half its breadth, from one rib to the next, how high it is, and what a gateway leaves over a head, which is too
 * low for a large one. `level`: ground kept level about its middle line and so far `before` its gateways. `gate`: half of what a gateway takes of the fence. `door`: what lives there keeps so far off its middle.
 */
export const GLASS_STANDS = { half: 3, rib: 3, high: 4.75, lintel: 2.75, level: 6.5, before: 5, gate: 3.3, pier: { off: 3.2, radius: 0.34 }, off: 5.5,
  /** The rails in one lie `low` on its floor and climb so much of what they do by day, and from `over` it on its vault goes up with them; down from where they run outside over so many metres `before` it, and nothing that holds them up stands so `near` its gateways; where they come in over that
   *  they stop a body from `under` them, `wide` across. */
  rails: { low: 0.25, climbs: 0.35, /* R438: 2.4 till 2026-12-27; a gateway's fanlight then hung a hand's breadth over whoever sits in the train. */ over: 1.7, /* and so many metres to each side of a rib */ thick: 1.8, before: 12, near: 4, under: 0.4, wide: 1.7 } } as const

/**
 * R351: what the glass takes. A pane `holds` so many points; from `stars` on it is starred, from `webs` on all of it is cracks, and from `gives` on it goes on breaking by itself, a point every
 * `creepSeconds`, and is heard to. One that walks through (PLAYER.walk) passes a pane about as it goes, one that runs has it hold behind him, and one that waits does not. `beside`: of a blow, what the panes next to it take.
 */
export const GLASS_NIGHT = {
  holds: 7, stars: 0.5, webs: 2.5, gives: 4, creepSeconds: 1.5, beside: 0.25,
  /** What lives there and sleeps is stirred so much a second by one who walks in glass through it, crouched half. */
  stirs: 0.3, crouched: 0.5,
  /** A pair of its own that is up and minds nothing looks up at one who goes through on his feet, asked so often. */
  looksSeconds: 4,
  /** What minds him goes to the pane he comes to: so many metres `ahead` of him as he goes, and to another once he is `past` it or it lies `far` off. */
  ahead: 9, past: 4.5, far: 16,
  /** How far off the glass each one's middle stands, so that its nose is at it (LONG); a large one that reaches in where a pane was; and at what one comes through there, metres a second. */
  stands: { velociraptor: 2, dilophosaurus: 2.75, tyrannosaurus: 5.2, triceratops: 3.7, stegosaurus: 3.6, diplodocus: 6, gallimimus: 2.2 }, abreast: 0.7, reaches: 2.7, comes: 5.5,
  /** Its blows by what it did there by day: points, seconds from one to the next, and of those the last ones it draws back in. `hard` 0: it only comes to look, as it did. */
  blows: {
    leaps: { hard: 1, every: 1.35, draws: 0.45 }, spits: { hard: 0.8, every: 1.7, draws: 0.5 }, bites: { hard: 3, every: 2.7, draws: 0.9 }, pushes: { hard: 2, every: 2.4, draws: 0.8 }, thumps: { hard: 2, every: 3, draws: 0.9 },
    stoops: { hard: 0, every: 9, draws: 0 }, hops: { hard: 0, every: 9, draws: 0 }, lands: { hard: 0, every: 9, draws: 0 }, gathers: { hard: 0, every: 9, draws: 0 },
  },
  /** A shot through one. */
  shot: 7,
  /** One that goes is heard as a shout is, by whatever is about. */
  heardCells: 1.6,
} as const
