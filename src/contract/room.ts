/**
 * The keepers' halls of the night and the pens about them (R228, R234 to R236, R465; notes/design/round-11/rooms.md, round-13/night-rules.md). A hall lies below ground, behind one door in the wall of his tunnel at a yard (`HallWay`); in it is the
 * sensor the gate waits for. Each pen of its zone has a night of its own (`PenNight`): what is in it, how its fence stands, and the gate or the round door one goes in and out by. Laid by the one night alone
 * (src/core/breach/zones.ts); every number is in src/core/data/room.ts.
 */
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import type { NightThen } from './breach.ts'
import type { ActorId, PackId, PenId, RelayId, SiteCell, Tick } from './ids.ts'
import type { PackSpecies } from './park.ts'
import type { Joke } from './houses.ts'
import type { SoundName } from './view.ts'
import type { Kind } from '../core/data/areas.ts'
import type { Dress } from '../core/data/dresses.ts'
import type { LaterId } from '../core/data/laterHalls.ts'
import type { HallWork } from '../core/data/halls.ts'
import type { HallOwn, Silence } from '../core/data/silences.ts'
import type { Happens } from '../core/data/tunnelHappens.ts'
import type { RideHappens } from '../core/data/trolley.ts'
import type { WayBelow } from '../core/data/waysIn.ts'

// ---------------------------------------------------------------- the level (laid by layZones, never by the generator)

/** How the night holds a pen of the zone (09 rule 10). */
export type PenHold =
  /** Its own hunters lie asleep in it, near the hatch; what they hear wakes them (KEEPER_EARS). */
  | 'asleep'
  /** A pair of the park's hunters at a kill inside, heads down; they see you late. */
  | 'feeding'
  /** A pen's animals lead the others (the owner's): its own pair walks its fence on a round (09 rule 3). */
  | 'held'
  /** Its animals are out: nothing inside, its keeper's gate bent outward where they left (09 section 2, pen 2). */
  | 'out'
  /** Its own animal, as today's night leaves it (a flock that runs from you). */
  | 'kept'

/**
 * A way down to a hall: its door above, the foot of the stair behind that, below, and the passage from there to the hall. One goes in by the door and comes out by it.
 */
export interface HallWay {
  /** A name of its own, which is no pen's: while he is below `PlayerState.underground` holds that of the way he came by. */
  readonly id: PenId
  /** The door above: the middle of the doorway, the yaw one looks who goes in by it, and where one stands before it. */
  readonly door: { readonly at: Vec2; readonly facing: number; readonly before: Vec2 }
  /** The foot of its stair, below (world x, z). */
  readonly at: Vec2
  /** Where the passage meets the hall's wall, below; it runs straight from here to `at`. */
  readonly mouth: Vec2
  /** The passage turns a right angle here on its way from the mouth to the foot. Absent: it runs straight. */
  readonly bend?: Vec2
  /** R402: it is the area's own way down to its hall, and this is which (src/core/data/waysIn.ts). Absent: the door in his tunnel, in a yard's house or at the mast. */
  readonly own?: WayBelow
}

/** A zone's room and everything it adds to the level. */
export interface RoomLevel {
  /** The zone: the quarter of the site it is, in world metres. */
  readonly zone: Bounds
  /** The room, underground: its floor's middle (world x, z) and its half sizes along x and z (axis aligned). Lit and safe. */
  readonly room: { readonly at: Vec2; readonly half: Vec2 }
  /** The mast over the room (09 rule 1): its foot on open ground above the room, and that cell (the map's ring). */
  readonly mast: { readonly at: Vec2; readonly cell: SiteCell }
  /** Where you stand to hold the lever (inside the room, before its panel), and the way the panel faces. */
  readonly lever: { readonly at: Vec2; readonly facing: number }
  /** The ways down to it: its own first, where it has one. */
  readonly ways: readonly HallWay[]
  /**
   * R354, on the journey: the kind of area whose keepers' hall it is, which is all that says what the hall is (src/core/data/halls.ts); the landing's is the room as every park has it.
   * Absent: a night of one park, whose rooms are as they were.
   */
  readonly hall?: Kind
  /**
   * R448, R449: he has been in a hall of that kind tonight, or the kind has none: this is a small room (src/core/data/laterHalls.ts), nearer the gate and with fewer pens, and none he has been in while there is one left: his
   * night may lead through twenty zones, and seven or eight minutes of the same thing each time is what nobody wants. Absent: the kind's whole hall, or a night of one park.
   */
  readonly plan?: LaterId
  /** R448, of the keepers' own things on the journey: their dress, one that no other room he has been in tonight has worn while there is one left (view/roomDress.ts). Absent: by the animals over it alone. */
  readonly wears?: Dress
  /** R371, on the journey: what it does to him to see to its sensor by its place in his night (src/core/data/silences.ts). Absent: the first, or a night of one park. */
  readonly silence?: Silence
}

// ---------------------------------------------------------------- the rules' state (BreachState.room)

/** A room's own state. */
export interface RoomNight {
  /** Seconds he has been at the wires behind this hall's terminal (data/terminal.ts TERMINAL.seconds; until R447 the seconds its siren was wound, and so named in every save). */
  readonly lever: number
  /** The tick the wires came out: the sensor holds nothing any more, the ring is crossed. Absent: not yet. */
  readonly thrownAt?: Tick
  /** By pen (ZoneRoom.pens' order): the tick its gate or its door last swung (you went through it), or null. */
  readonly gates: readonly (Tick | null)[]
  /** The tick you last came into the room (it mended you). Absent: never. Below ground PlayerState.underground holds the way you came down by. */
  readonly enteredAt?: Tick
  /** R354: the thing done by hand in this hall and in no other (HALLS' `work`): how far it is held, 0 to 1, and when it was done. Absent: not touched. */
  readonly own?: {
    readonly share: number
    readonly done?: Tick
    /** 598: a bell is rung as often as one pulls: how often it has been, `done` the last time; and whether his hand has not let go of the rope since. */
    readonly rung?: number
    readonly held?: true
  }
  /** R418: what this hall has of its own while he is at the wires (data/silences.ts BEHIND) goes, since then and from so much of it, 0 to 1 (breach/behindHim.ts). Absent: it has not been seen yet, nor are they out. */
  readonly behind?: { readonly at: Tick; readonly share: number }
}

// ---------------------------------------------------------------- the view (for look and actors)

/** What the frame carries of the rooms (`FirstPersonView.room`): the zone you are under, or the one whose room is nearest. */
export interface RoomView {
  /** Below ground: in a tunnel or the room. */
  readonly below: boolean
  /** In the room itself (lit; the rain is not drawn below). */
  readonly inRoom: boolean
  /** R354: it is an area's own hall, which has its own sound in place of every keepers' room's hum. */
  readonly own?: true
  /** In a tunnel with its door shut: the ground the room behind it takes, its glassed bay too, none of whose lamps reaches you. Absent: the door stands open, or you are not there. */
  readonly behindDoor?: Bounds
  /** How far the wires behind its terminal have come, 0 to 1, and whether they are out. */
  readonly lever: { readonly share: number; readonly thrown: boolean }
  /** R371: what of their current the lamps have left, 0 to 1 (breach/silences.ts). Absent: all of it. */
  readonly current?: number
  /** R447: how far his eyes are used to a terminal's glass, 0 to 1, so that he makes out less in the dark (data/terminal.ts `dark`). Absent: not at all. */
  readonly dazed?: number
  /** R371: the last sensor's quiet: nothing is heard of the place itself, below or above. */
  readonly still?: true
  /** R384: he stands on the trolley's board for the first time tonight: its keys are told once. Absent: not. */
  readonly pushes?: true
  /** How much lower than ROOM.floorDepthMetres its floor lies, under pens that are sunk (roomPlace.ts depthUnder). */
  readonly deeper: number
}

// ---------------------------------------------------------------- events (for sound)

/** The room's events, sent only under it (BreachEvent). `at` world metres (on the surface for a hatch or a gate). */
export type RoomEvent =
  /** You went in at a way's door and down its stair, or came up it and out. */
  | { readonly kind: 'wentDown'; readonly way: number; readonly at: Vec2; /** 540: the first time tonight. */ readonly first?: true }
  | { readonly kind: 'cameUp'; readonly way: number; readonly at: Vec2 }
  /** A keeper's gate swung as you went through it (the clack). */
  | { readonly kind: 'keeperGate'; readonly pen: number; readonly at: Vec2; /** It is a round door, come to from below. */ readonly below?: true; /** One that stood open: he has shut it. */ readonly shuts?: true }
  /** Branch home/room-art: the pressure door at a tunnel's mouth started open before you, or came home behind you (roomDoors.ts). */
  | { readonly kind: 'roomDoor'; readonly way: number; readonly opens: boolean; readonly at: Vec2 }
  /** 545, R447: its plate goes in under his hand. */
  | { readonly kind: 'doorPlate'; readonly way: number; readonly at: Vec2 }
  /** 585: he has punched his card at the time clock, in or out. */
  | { readonly kind: 'punched'; readonly rack: 'down' | 'up'; readonly at: Vec2 }
  /** He has opened a door or a drawer of a hall's cupboard (breach/keeperChest.ts). */
  | { readonly kind: 'chest'; readonly what: 'door' | 'drawer'; readonly at: Vec2 }
  /** The bars in a yard's arch: they go up a hand under his (`share`), and are up; or he has gone through under them. */
  | { readonly kind: 'arch'; readonly n: number; readonly share: number; readonly at: Vec2 }
  /** An iron grate over his tunnel under something heavy: earth trickles; it groans, once; it has come down, on `him` who stood under it. */
  | { readonly kind: 'grateGives' | 'grateGroans'; readonly at: Vec2 }
  | { readonly kind: 'breaksIn'; readonly at: Vec2; readonly him: boolean }
  /** He climbs over the earth under a hole, out or down. */
  | { readonly kind: 'climbsHole'; readonly at: Vec2; readonly up: boolean }
  /** You came into the room: lit, safe; a hurt mends here (the mend's own event says so). */
  | { readonly kind: 'roomEntered' }

// ---------------------------------------------------------------- every zone's room (home/rooms, R234 to R236)

/**
 * The night's objective everywhere (notes/design/round-11/rooms.md): the park's pens in three to five zones, each with a
 * keeper room under its middle and in it the terminal of its sensor (R447). `BreachLevel.rooms` holds them, laid by src/core/breach/zones.ts.
 * A zone's sensor is a job of the night like any other: `BreachLevel.relays` holds one a zone (`LevelRelay.zone`), so
 * the map's rings, the town's gate, a lost night and the big one's errands read it as they read a sensor.
 */
export interface ZoneRoom extends RoomLevel {
  /** The zone's place in `BreachLevel.rooms`, and its job's id. */
  readonly job: RelayId
  /** The pens about it, each with its night, in the order of their numbers; after them the stalls of the area's heart. */
  readonly pens: readonly PenNight[]
}

/** One pen of a zone, and how it spends the night. */
export interface PenNight {
  readonly pen: PenId
  readonly hold: PenHold
  /** Its animal stands in a stall of the zone's house tonight, which is another entry by the same number and comes before this one: this pen is empty. */
  readonly vacant?: true
  /**
   * Inside an area's heart (contract/houses.ts HeartStall): the ground of the stall, the cold room or the cage it stands in, which is
   * where its animals are kept, in place of the pen's square. `pen` is then the pen its sleeper was brought in from, or an id of its own.
   */
  readonly stall?: Bounds
  /**
   * The way in and out of it for one on foot: the middle of its gate in the fence, or of the round door in the pen that a tunnel comes up at (`comesUp`); the yaw it looks out of the pen; and the two points E puts you at, a step inside and a
   * step outside, which for such a door is on the stair behind it.
   * It opens from either side, so that nobody who fell in is held there (the owner's; 09 rule 2).
   */
  readonly gate: { readonly at: Vec2; readonly facing: number; readonly inside: Vec2; readonly outside: Vec2 }
  /** It is the round door of a tunnel, inside the pen (land/place/below.ts). Absent: a gate in the fence. */
  readonly comesUp?: true
  /** Of a pen with a round door, which has no gate in its fence for anybody on foot: the small door in the leaf of its big gate, by which he goes in to the animal (the arches of the yards are down); where the animal is out it stands open. Absent: it is gone into by `gate`, or over a broken fence. */
  readonly front?: { readonly at: Vec2; readonly facing: number; readonly inside: Vec2; readonly outside: Vec2 }
  /** A held pen's pair: its pack, the round it walks inside the fence (world points, walked in order) and the seconds of one round (09 rule 3). */
  readonly holder?: { readonly pack: PackId; readonly ring: readonly Vec2[]; readonly roundSeconds: number }
  /**
   * The pen's fence: `whole` as built, its big gate shut and its keeper's gate in it; `broken`, down as today's night leaves
   * a large animal's that got out: walked into anywhere, no keeper's gate stands.
   */
  readonly fence: 'whole' | 'broken'
  /**
   * Where its animals sleep and are fed, past the keepers' gate: straw under a heat lamp on its own battery, as by
   * day, in every whole pen whatever its night: what is under it is seen from outside the fence. Absent: a broken pen's is down.
   */
  readonly bed?: Vec2
  /** What spends the night in it, for a pen held, asleep or feeding. Absent: nothing that minds you. */
  readonly keeps?: PenKept
  /** A stall of the heart: the animal whose stall it is, by its pen, whose name is on its door; `out`: tonight it is not in it (it leads the night, or is the night's big one). Absent: a pen's hatch, or nobody's stall. */
  readonly whose?: { readonly pen: PenId; readonly out: boolean }
}

/** The animals of a held, sleeping or feeding pen. `pack`: a pair of hunters; else the pen's own large animal (its actor's `pen`). */
export interface PenKept {
  readonly pack: PackId | null
  /** The round it walks inside its fence once awake (world points, in order), the seconds of one, its stops at the corners among them. */
  readonly ring: readonly Vec2[]
  /** Which of those are the middle of an iron grate of a tunnel under it: a pair goes on over them, a large one halts there for a moment, and at the others they stop (breach/overGrates.ts). Absent: none, or a night from before 2026-12-31. */
  readonly over?: readonly number[]
  /** Metres a second of it, where its animal is too slow for the pace of every other (PEN_WAYS): behind a round it cannot keep up with it cut across, and came by no grate. Absent: that pace. */
  readonly pace?: number
  readonly roundSeconds: number
  /** Where it lies, or eats. */
  readonly at: Vec2
}

/** A step you take through a gate, or in at a way's door and down its stair, or up it and out: the feet are its own until it ends (ROOM_MOVES' seconds). `n`: which of the zone's pens, or of its ways. */
export interface RoomMove {
  /** `climb`: over the earth under a hole in one of his tunnels, up or down; `n` is then its grate's place among the land's. */
  readonly kind: 'gate' | 'down' | 'up' | 'climb'
  readonly zone: number
  readonly n: number
  readonly since: Tick
  readonly from: Vec2
  readonly to: Vec2
  /** A gate: it is the small door in the pen's big one. */
  readonly front?: true
  /** How high his feet are where it begins and where it ends. Absent: he is below, or the night has no heights. */
  readonly feet?: readonly [from: number, to: number]
  /** 540, down: the first time tonight (data/room.ts FIRST_DOWN). */
  readonly first?: true
}

/** One zone's state: its room's (its `lever` the seconds he has been at the wires, its `thrownAt` the tick they came out) and what its pens' animals have heard. */
export interface ZoneNight extends RoomNight {
  /** By pen: how near waking a sleeping or feeding pen's animals are, 0 to 1; at 1 they are up for the night. */
  readonly stirred: readonly number[]
  /** By pen: since when its animals are up and walk their round (from the start where the pen is held). Null while they lie or eat, and for a pen nothing keeps. */
  readonly risen: readonly (Tick | null)[]
  /** By which of its pens he last came down to it, and which door has had its bolt home since he tore out the wires: the one he had come by. Absent: by none; none. */
  readonly cameBy?: number
  readonly shut?: number
  /** The tick he last told himself what it wants, having let go of the wires (`wires`, `letsGo`). */
  readonly bidAt?: Tick
  /** On the journey: the doors he has come to, by way: each went up by itself then, and has stayed up (breach/roomDoors.ts doorsLeft). Absent: none. */
  readonly left?: readonly number[]
  /** 585: his own card at the time clock: punched last then, and the rack it goes to (breach/timeClock.ts). Absent: he has none. */
  readonly card?: { readonly at: Tick; readonly rack: 'down' | 'up' }
  /** What he has opened of the hall's cupboard (breach/keeperChest.ts), when, and the cartridges that were in it. Absent: nothing. */
  readonly opened?: readonly { readonly which: number; readonly at: Tick; readonly rounds?: number }[]
}

/**
 * R266: what you say to yourself the first time you meet it: a hunter that has not seen you, a room's terminal (src/core/breach/firstTimes.ts). R348, `eye`: a man says
 * how a gun is held, or you have held it so already and nobody need.
 * Not among them, and not to be put back: what he said at a way down till 2027-01-01 ("There. A door. That is the way down."). The owner, 2026-12-31: he need not point a door out: that is made to fit the testers, who missed doors hidden behind the wall.
 * A night kept from before may still name it (`hatch`) among what he has said.
 */
export type FirstTime = 'low' | 'room' | 'eye' | 'roll'

/** R354: something that happens in one of a hall's tunnels: which, how far along it from its door, whether he set out from the door (`out`) or from the ladder; when he came to it, and when it was over by him. */
export interface TunnelThing {
  /** Which of the hall's ways. */
  readonly way: number
  /** `stands`: nothing happens; one of the keepers' own things stands there (`piece`, keeper.along's number), each once in a night as well. */
  readonly what: Happens | 'stands'
  readonly piece?: number
  readonly metres: number
  readonly out: boolean
  readonly since?: Tick
  readonly over?: Tick
}

/** What he has met in the tunnels tonight: what happened, and which of the keepers' things stood there. */
export interface MetBelow {
  readonly met: readonly Happens[]
  readonly stood: readonly number[]
  /** R384: what has happened on his rides, each kind once in a night. Absent: nothing. */
  readonly rode?: readonly RideHappens[]
  /** R384: the trolley's keys have been told him. */
  readonly pushes?: true
}

/** R384: a keepers' trolley on its rails in the tunnel under `pen` (src/core/breach/trolley.ts). */
export interface TrolleyNight {
  readonly pen: PenId
  /** Its middle, metres along the tunnel from the hall's door; metres a second along `way`; the way its bar is set for, 1 toward the ladder; and how far it has rolled in all. */
  readonly metres: number
  readonly pace: number
  readonly way: 1 | -1
  readonly rolled: number
  /** The tick its bar began to go over to the other end. Absent: it did not, or has long. */
  readonly swings?: Tick
  /** R415: he has ridden one tonight, and this one goes faster. */
  readonly again?: true
  /** It shrieks on the rails, braked or in the corner. */
  readonly shrieks?: true
  /** What happens on this ride, where along the tunnel, since when, and when it was over (what lay on the rails is out of the way). */
  readonly happens?: { readonly what: RideHappens; readonly metres: number; readonly since?: Tick; readonly over?: Tick }
}

/** R435: the dinner of the large hunter that is out (src/core/data/dinner.ts), from when he first had his hands on it. */
export interface DinnerNight {
  readonly pen: PenId
  /** Its middle, metres along the tunnel from the hall's door; metres a second; and how far it has rolled in all. */
  readonly metres: number
  readonly pace: number
  readonly rolled: number
  /** Since when he has hold of its bar. Absent: he has not. */
  readonly held?: Tick
  /** On the lift: the seconds its lever has been held; and the tick it went up. */
  readonly pull?: number
  readonly sent?: Tick
  /** The seconds she has been eating of it; and the tick she had done. */
  readonly ate?: number
  readonly eaten?: Tick
}

/** R402: an area's own way down as this night has it (src/core/breach/wayIn.ts), from when he first set foot in it. */
export interface WayNight {
  /** Who sleeps along it, by its places (wayPlaces.ts waySpots): how far from sleep, 0 to 1; and since when it is up. */
  readonly stirs: readonly number[]
  readonly woke: readonly (Tick | null)[]
  /** Where along it he was a tick ago, metres from the hall's door, and which way he last went: 1 outward. */
  readonly was: number
  readonly goes: 1 | -1
  /** feed: who walks on the boards over him. `knows` 0 to 1; `does` since `since`; `spot` the hole it runs to or has its head in; `still` the seconds he has given it nothing; `here` the seconds it has been there. */
  readonly over?: { readonly actor: ActorId; readonly kind: PackSpecies; readonly metres: number; readonly goes: 1 | -1; readonly knows: number; readonly does: 'walks' | 'runs' | 'head' | 'gone'; readonly since: Tick; readonly spot?: number; readonly still: number; readonly here: number }
  /** When he was last bitten or thrown down in it. */
  readonly struck?: Tick
  /** nest: when she last stamped over him; and when one of the small ones set out after him, none having been woken. */
  readonly mother?: Tick
  readonly after?: Tick
}

/**
 * What the heavy ones have done tonight to one of the iron grates over his tunnels, by its square (breach/breaksIn.ts):
 * - `bears`: how much it has borne, 0 to 1, and who stands on it now, whose one coming is one tread. It shows it: earth under it, bars that sag.
 * - `gives`: since then earth trickles through it, and who stands on it has not moved from `from`.
 * - `broken`: it came down at that tick, and what is there is a hole for the rest of the night; `by`: who did it, till it has drawn back. Without: before the night began.
 */
export type GrateNight = { readonly cell: SiteCell } & (
  | { readonly is: 'bears'; readonly borne: number; readonly on?: Heavy }
  | { readonly is: 'gives'; readonly since: Tick; readonly by: Heavy; readonly from: Vec2; readonly facing: number }
  | { readonly is: 'broken'; readonly at: Tick; readonly by?: Heavy; readonly from?: Vec2; readonly facing?: number }
)
/** Who does it: a pen's large one, or the large one that goes about. */
export type Heavy = ActorId | 'headline'

/** `BreachState.rooms`, present exactly when `BreachLevel.rooms` is. */
export interface RoomsNight {
  readonly zones: readonly ZoneNight[]
  readonly move?: RoomMove
  /** The gates in the arches of his yards (land.ts `LandBelow.mouths`, in their order): how far each is wound up, 0 as the alarm let it down, 1 up for the night. Absent: he has touched none. */
  readonly arches?: readonly number[]
  /** The iron grates over his tunnels that anything heavy has trodden on. Absent: none. */
  readonly grates?: readonly GrateNight[]
  /** The round doors of pens whose animal is out, that stood open till he shut them behind him. Absent: none. */
  readonly closed?: readonly PenId[]
  /** What you did this tick that the animals of a pen may hear, beside your steps: KEEPER_EARS' names. */
  readonly acts?: readonly { readonly what: 'gate' | 'arch'; readonly at: Vec2 }[]
  /** How far up each pressure door of the zone you are under is, 0 shut to 1 (roomDoors.ts). Absent: all shut, or you are not below. */
  readonly doors?: readonly number[]
  /** 545, R447: how far the plate his hand has in has filled, of each, 0 to 1; only then does it go up: 1, he has opened it. Absent: none is pushed but of those that are up. */
  readonly plates?: readonly number[]
  /** R354, on the journey: what happens and stands in this area's tunnels, what of it he has met tonight, and the tunnel he is in, or has only the open door of (`looks`). Absent: he has been in none. */
  readonly below?: MetBelow & { readonly things: readonly TunnelThing[]; readonly at?: number; readonly looks?: true }
  /** The same of his own tunnels (breach/hisWays.ts), `way` being one of their straight stretches: those he has come into. Absent: he was in none yet; what he has met is in `below`. */
  readonly his?: { readonly things: readonly TunnelThing[]; readonly been: readonly number[] }
  /** R384: the trolleys of this area's long tunnels, each from when he first saw it; and the one he is on: he is on its board from `since` on, and got on at `from`. Absent: none. */
  readonly trolleys?: readonly TrolleyNight[]
  /** R435: her dinner. Absent: he has not touched it. */
  readonly dinner?: DinnerNight
  readonly ride?: { readonly pen: PenId; readonly since: Tick; readonly from: number; /** 619: he goes round to its board first: from when, and by which places. Absent: he stood by it. */ readonly round?: { readonly at: Tick; readonly by: readonly Vec2[] } }
  /** R402: the area's own way down. Absent: it has none, or he has not been in it. */
  readonly way?: WayNight
  /** R402: he was let down into the hall he is in by the high land's cable, and came by none of its doors. Absent: he did. */
  readonly lift?: true
  /**
   * R447: his arm is behind the terminal of that zone's hall, since one press of E, and works on by itself (breach/terminal.ts). `his`: the last tick his mouse moved, from which on the look is his own for a while; `turns`: how
   * fast his head goes round by itself now, radians a second. Absent: it is not.
   */
  readonly arm?: { readonly zone: number; readonly since: Tick; readonly his?: Tick; readonly turns?: number }
  /** E, down still, has done something already: held on it opens no gate as well. */
  readonly spent?: true
  /** 540: he has been down a hall's stair tonight. Absent: not. */
  readonly went?: true
  /** The times you have come up out of a hall. Absent: never. */
  readonly outs?: number
  /** Of each hall, by its zone, which of its ways he came up by last. Absent: none yet. */
  readonly upBy?: Readonly<Record<number, number>>
  /** The first times that have been, in their order. Absent: none. */
  readonly first?: readonly FirstTime[]
  /** R415: the houses' jokes he has been near, by the mover that told each here; empty: another area's did. Absent: none yet. */
  readonly jokes?: Partial<Readonly<Record<Joke, string>>>
  /** R348: the rounds you have sent past an animal from the hip, and when the last went. Absent: none, or it is no matter any more. */
  readonly hip?: { readonly misses: number; readonly last: Tick }
  /** Where a lost night begins again: the last room reached, and the night as you came into it. Absent: at the checkpoint. */
  readonly last?: NightThen & { readonly zone: number }
}

/** The events of the night of rooms, beside RoomEvent's (whose `hatch` is then the hatch's place in its own zone, `zone` the zone's). */
export type RoomsEvent =
  /** R266: you met it for the first time tonight. */
  | { readonly kind: 'firstTime'; readonly what: FirstTime; /** R348: who of your men says it, on his radio. Absent: you. */ readonly by?: number }
  /** R389, 357: he knocks on the pipe the knocks came from. */
  | { readonly kind: 'pipeKnocked'; readonly at: Vec2; readonly by: number | null }
  /** 361: one of your men, by roster place, says on his radio that he is still there. */
  | { readonly kind: 'manHeard'; readonly by: number; /** He says it out loud, from where he stands: "Marsh, with you." */ readonly there?: true }
  /** R413: one of your men says on his radio what he has to say of an animal he looks after by day; `line` as TheirsNight.said has it, `of` the dead man whose it was, `call`: it has just been heard. */
  | { readonly kind: 'ofTheirs'; readonly line: string; readonly by: number; readonly of?: number; readonly call?: true }
  /** R389, 392: he takes a telephone that rings off its hook (breach/phone.ts). */
  | { readonly kind: 'phoneLifted'; readonly at: Vec2 }
  /** A sleeping pen's animal stirred at what it heard (a sigh, a head up and down again): the warning before it wakes. */
  | { readonly kind: 'stirs'; readonly actor: ActorId; readonly at: Vec2; readonly share: number }
  /** It woke; `kicks`: a large animal in a stall of a heart, which kicks its boards, and hunters come to see. */
  | { readonly kind: 'wakes'; readonly actor: ActorId; readonly at: Vec2; readonly kicks?: true }
  /**
   * R447, at a hall's terminal, there: his hand goes in behind it (`in`), feels about (`feels`), and the bundle `gives` for the `n`th time; the wet behind it bites him and his hand is out (`stings`); or he lets go before
   * they are out (`letsGo`; `bids`: and tells himself what it wants). `mast`: over the ground, where its horns bark as it gives. Out, it is `sensorOut`.
   */
  | { readonly kind: 'wires'; readonly what: 'in' | 'feels' | 'gives' | 'stings' | 'letsGo'; readonly zone: number; readonly n?: number; readonly at: Vec2; readonly mast: Vec2; readonly bids?: true }
  /** R354: the thing of a hall under his hand this tick, how far; and done. */
  | { readonly kind: 'hallHold'; readonly what: HallWork; readonly share: number; readonly at: Vec2 }
  | { readonly kind: 'hallDone'; readonly what: HallWork; readonly zone: number; readonly at: Vec2; /** What this one sounds like (HallPlan.work `sounds`). Absent: as such a thing does. */ readonly sound?: SoundName }
  /** R354: he has come to something that happens in a tunnel, there. */
  | { readonly kind: 'tunnel'; readonly what: Happens; readonly at: Vec2 }
  /** R384: the trolley: he takes its bar, or swings it over to him; steps off, or jumps; it is braked, bites in the corner, runs against its stop or what lies on the rails, or pushes that aside; and what happens on a ride begins. `hard`: 0 to 1. */
  | { readonly kind: 'trolley'; readonly what: 'takes' | 'swings' | 'leaves' | 'jumps' | 'brakes' | 'corner' | 'bangs' | 'strikes' | 'aside' | 'happens'; readonly of?: RideHappens; readonly at: Vec2; readonly hard: number }
  /** R435, her dinner: he takes its bar, or lets go; its wheel squeaks; it is on the lift (`docks`); the lever is home and it goes `up`; it is `there`, in her pen; she is at it (`eats`), and has done (`done`). */
  | { readonly kind: 'dinner'; readonly what: 'takes' | 'leaves' | 'squeaks' | 'docks' | 'up' | 'there' | 'eats' | 'done'; readonly at: Vec2 }
  /**
   * R402, in an area's own way down: one that sleeps lifts its head, wakes, throws him down with its wing, or goes over his back; the heap's mother stamps over him; a hunter comes on the boards, has its head in at a hole,
   * has his arm, or lets it be; a small one goes after him.
   */
  | { readonly kind: 'way'; readonly way: WayBelow; readonly what: 'lifts' | 'wakes' | 'wing' | 'passes' | 'mother' | 'comes' | 'head' | 'bites' | 'lets' | 'after'; readonly at: Vec2; readonly by?: PackSpecies }
  /** R371, R418: at the cliffs the lamps hang on the same wires, and begin to go. */
  | { readonly kind: 'lampsSink'; readonly at: Vec2 }
  /** R418: of what a hall has of its own while he is at the wires, there: it has come one step further of its `of`, or it goes (breach/behindHim.ts). `by`: the part of it that is beside the terminal. */
  | { readonly kind: 'behind'; readonly what: HallOwn; readonly step: number | 'goes'; readonly of: number; readonly at: Vec2; readonly by: Vec2 }
  /** R371: the bolt of the door he came by goes home, its current gone with the wires. */
  | { readonly kind: 'doorBolts'; readonly zone: number; readonly n: number; /** `pen`: of a pen's round door; `way`: of the hall's own. */ readonly of: 'pen' | 'way'; readonly at: Vec2 }
  /** The wires are out, `done` of `needed`: at the terminal (`at`) and over the ground (`mast`) it is still; the town's gate has one less to hold it, at `gate`. */
  | { readonly kind: 'sensorOut'; readonly zone: number; readonly at: Vec2; readonly mast: Vec2; readonly gate: Vec2; readonly done: number; readonly needed: number }
  /** What saw you go in lies down at the door, or gives it up. */
  | { readonly kind: 'watches'; readonly actor: ActorId; readonly at: Vec2 }
