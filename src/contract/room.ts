/**
 * Prototype 1 of docs/design/09-zones-and-screens.md (section 14 step 7; R188 (2)): one zone's room behind the map's night,
 * built beside today's night behind one switch, `BreachLevel.room`, which the test door's `&room=1` lays (with `&way=map`)
 * and nothing else (`withRoom`, src/core/breach/room.ts). Absent, every night is as it was.
 *
 * What it is, in the level: one quarter of the site is the zone (09 section 4: "A test park is four quarters, each room
 * under its pens' middle"). Each of its pens has a fence that stands whole, its big gate shut, a keeper's gate in it that
 * opens from either side, and a round steel hatch inside it; a tunnel runs from each hatch's ladder to the room under the
 * zone's middle, over which a mast stands. One pen is held: its own pair walks its fence on a round. One is out: its
 * animals are out and its keeper's gate stands bent outward. The rest keep their own animal as today's night has it.
 *
 * What it leaves out of 09's rules (said again in docs/proof/room-1/README.md): the darts and the rack (rule 5, step 4 of
 * the brief), the flares, the sick animal behind glass, the watched exit (rule 7: nothing lies against a hatch because it
 * saw you go in; the window shows any animal that stands at the hatch), hearing a wheel or a gate (rule 3), the turn and
 * call before a holder comes (R182's call; today's warning and tell stand for it), the large animal's held pen where the
 * zone has none (compact's chosen quarter has none), jeeps, the zone's states set while underground (rule 10), restarting
 * in the last room reached (rule 8: a lost night begins again at the checkpoint), more than one zone.
 *
 * Every number named here lives in src/core/data/room.ts.
 */
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import type { PackId, PenId, SiteCell, Tick } from './ids.ts'

// ---------------------------------------------------------------- the level (laid by withRoom, never by the generator)

/** How the night holds a pen of the zone (09 rule 10, three of its states as this prototype lays them). */
export type PenHold =
  /** "The pen dinosaurs are the the dinosaur leaders." (his): its own pair walks its fence on a round (09 rule 3). */
  | 'held'
  /** Its animals are out: nothing inside, its keeper's gate bent outward where they left (09 section 2, pen 2). */
  | 'out'
  /** Its own animal, as today's night leaves it (a flock that runs from you). */
  | 'kept'

/** One pen of the zone: its keeper's gate, its hatch and the tunnel from the hatch's ladder to the room. */
export interface RoomHatch {
  readonly pen: PenId
  readonly hold: PenHold
  /** The hatch, world metres, in the pen near the fence nearest the room; underground, the ladder's foot under it. */
  readonly at: Vec2
  /** The way the hatch's wheel faces (as PlayerState.yaw: 0 faces north, -z): toward the room. */
  readonly facing: number
  /** Where the tunnel meets the room's wall, underground (world x, z); the tunnel runs straight from here to `at`. */
  readonly mouth: Vec2
  /**
   * The keeper's gate in the pen's fence, on the side nearest the hatch: its middle on the fence line, the yaw its face
   * looks out of the pen (as PlayerState.yaw), and the two points E puts you at, a step inside and a step outside.
   * His: "If somebody falls in they need to be able to get out." It opens from either side (09 rule 2).
   */
  readonly gate: { readonly at: Vec2; readonly facing: number; readonly inside: Vec2; readonly outside: Vec2 }
  /** A held pen's pair: its pack, the round it walks inside the fence (world points, walked in order) and the seconds of one round (09 rule 3). */
  readonly holder?: { readonly pack: PackId; readonly ring: readonly Vec2[]; readonly roundSeconds: number }
}

/** The zone's room and everything the prototype adds to the level (`BreachLevel.room`). */
export interface RoomLevel {
  /** The zone: the quarter of the site it is, in world metres. */
  readonly zone: Bounds
  /** The room, underground: its floor's middle (world x, z) and its half sizes along x and z (axis aligned). Lit and safe. */
  readonly room: { readonly at: Vec2; readonly half: Vec2 }
  /** The mast over the room (09 rule 1): its foot on open ground above the room, and that cell (the map's ring). */
  readonly mast: { readonly at: Vec2; readonly cell: SiteCell }
  /** Where you stand to hold the lever (inside the room, before its panel), and the way the panel faces. */
  readonly lever: { readonly at: Vec2; readonly facing: number }
  /** One a pen of the zone, in pen id order. */
  readonly hatches: readonly RoomHatch[]
}

// ---------------------------------------------------------------- the rules' state (BreachState.room)

/** A hatch as it stands: shut, open a hand's width (09 rule 2: "it opens a hand's width to listen"), since a tick. */
export interface HatchState {
  readonly state: 'shut' | 'ajar'
  readonly since: Tick
}

/** The room's own state, beside the rest of BreachState. Present exactly when `BreachLevel.room` is. */
export interface RoomNight {
  /** Per hatch (RoomLevel.hatches' order): seconds its wheel has been turned, to ROOM.wheelSeconds; it keeps its turn when let go. */
  readonly wheels: readonly number[]
  readonly hatches: readonly HatchState[]
  /** Seconds the lever has been held toward its throw (kept when let go). */
  readonly lever: number
  /** The tick the lever was thrown: the ring is crossed and the town's gate opens. Absent: not yet. */
  readonly thrownAt?: Tick
  /** Per keeper's gate: the tick it last swung (you went through it), or null. */
  readonly gates: readonly (Tick | null)[]
  /** The tick you last came into the room (it mended you). Absent: never. Below ground PlayerState.underground holds the pen of the hatch you came down by. */
  readonly enteredAt?: Tick
}

// ---------------------------------------------------------------- the view (for look and actors)

/**
 * What the frame carries under the room (`FirstPersonView.room`). The pieces are grey stand-ins until the art of
 * `art/rooms` is accepted (src/assets/room/standins.ts), each drawn by name so the swap is a change of asset name.
 */
export interface RoomView {
  /** Below ground: in a tunnel or the room. The camera's eye is ROOM.floorY under the ground. */
  readonly below: boolean
  /** In the room itself (lit; the rain is not drawn below). */
  readonly inRoom: boolean
  /** Each hatch: its turn 0 to 1, whether it stands a hand's width open, and whether an animal stands at it (its window's picture). */
  readonly hatches: readonly { readonly turn: number; readonly ajar: boolean; readonly watched: boolean }[]
  /** The lever's share held, 0 to 1, and whether it is thrown (its alarm light dead). */
  readonly lever: { readonly share: number; readonly thrown: boolean }
}

// ---------------------------------------------------------------- events (for sound)

/** The room's events, sent only under it (BreachEvent). `at` world metres (on the surface for a hatch or a gate). */
export type RoomEvent =
  /** The wheel turned this tick (the ratchet), its share. */
  | { readonly kind: 'wheel'; readonly hatch: number; readonly share: number; readonly at: Vec2 }
  /** The hatch opened a hand's width (from the pen, or from below at the ladder's top). */
  | { readonly kind: 'hatchAjar'; readonly hatch: number; readonly at: Vec2 }
  /** You went down its ladder, or came up it. */
  | { readonly kind: 'hatchDown'; readonly hatch: number; readonly at: Vec2 }
  | { readonly kind: 'hatchUp'; readonly hatch: number; readonly at: Vec2 }
  /** A keeper's gate swung as you went through it (the clack). */
  | { readonly kind: 'keeperGate'; readonly hatch: number; readonly at: Vec2 }
  /** You came into the room: lit, safe; a hurt mends here (the mend's own event says so). */
  | { readonly kind: 'roomEntered' }
  /** The lever held, its share; then thrown: the alarm light dies, the ring is crossed, the town's gate opens. */
  | { readonly kind: 'leverHold'; readonly share: number }
  | { readonly kind: 'leverThrown'; readonly at: Vec2 }
