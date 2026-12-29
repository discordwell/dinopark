/**
 * The keeper rooms of the one night (R228, R234 to R236; docs/design/round-11/rooms.md, round-13/night-rules.md): the park's pens in
 * zones, each with a room under it that is reached by a hatch in one of its pens, and in it the sensor the town's gate waits
 * for. In the level (`BreachLevel.rooms`): each pen has a fence that stands whole with a keeper's gate in it that opens from
 * either side, or a broken one; a round steel hatch; and a tunnel from the hatch's ladder to the room. How a pen spends the
 * night is `PenHold`. Laid by the one night alone (src/core/breach/zones.ts); every number is in src/core/data/room.ts.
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
import type { LidSight } from '../core/data/lids.ts'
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
  /**
   * Inside an area's heart (contract/houses.ts HeartStall): the ground of the stall, the cold room or the cage it stands in, which is
   * where its animals are kept, in place of the pen's square. `pen` is then the pen its sleeper was brought in from, or an id of its own.
   */
  readonly stall?: Bounds
  /** The hatch, world metres, in the pen near the fence nearest the room; underground, the ladder's foot under it. */
  readonly at: Vec2
  /** The way the hatch's wheel faces (as PlayerState.yaw: 0 faces north, -z): toward the room. */
  readonly facing: number
  /** Where the tunnel meets the room's wall, underground (world x, z); the tunnel runs straight from here to `at`. */
  readonly mouth: Vec2
  /** home/rooms: the tunnel turns a right angle here on its way from the mouth to the ladder. Absent: it runs straight. */
  readonly bend?: Vec2
  /** R402: it is no hatch but the area's own way down to its hall, and this is which (src/core/data/waysIn.ts). Absent: a hatch, its ladder and its tunnel. */
  readonly own?: WayBelow
  /**
   * The keeper's gate in the pen's fence, on the side nearest the hatch: its middle on the fence line, the yaw its face
   * looks out of the pen (as PlayerState.yaw), and the two points E puts you at, a step inside and a step outside.
   * His: "If somebody falls in they need to be able to get out." It opens from either side (09 rule 2).
   */
  readonly gate: { readonly at: Vec2; readonly facing: number; readonly inside: Vec2; readonly outside: Vec2 }
  /** A held pen's pair: its pack, the round it walks inside the fence (world points, walked in order) and the seconds of one round (09 rule 3). */
  readonly holder?: { readonly pack: PackId; readonly ring: readonly Vec2[]; readonly roundSeconds: number }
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
  /** One a pen of the zone, in pen id order. */
  readonly hatches: readonly RoomHatch[]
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

/** A hatch as it stands: shut, open a hand's width (09 rule 2: "it opens a hand's width to listen"), since a tick. */
export interface HatchState {
  readonly state: 'shut' | 'ajar'
  readonly since: Tick
}

/** A room's own state. */
export interface RoomNight {
  /** Per hatch (RoomLevel.hatches' order): seconds its wheel has been turned, to ROOM.wheelSeconds; it keeps its turn when let go. */
  readonly wheels: readonly number[]
  readonly hatches: readonly HatchState[]
  /** Seconds he has been at the wires behind this hall's terminal (data/terminal.ts TERMINAL.seconds; until R447 the seconds its siren was wound, and so named in every save). */
  readonly lever: number
  /** The tick the wires came out: the sensor holds nothing any more, the ring is crossed. Absent: not yet. */
  readonly thrownAt?: Tick
  /** Per keeper's gate: the tick it last swung (you went through it), or null. */
  readonly gates: readonly (Tick | null)[]
  /** The tick you last came into the room (it mended you). Absent: never. Below ground PlayerState.underground holds the pen of the hatch you came down by. */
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
  /** Each hatch: its turn 0 to 1, whether it stands a hand's width open, and whether an animal stands at it (its window's picture). */
  readonly hatches: readonly { readonly turn: number; readonly ajar: boolean; readonly watched: boolean }[]
  /** How far the wires behind its terminal have come, 0 to 1, and whether they are out. */
  readonly lever: { readonly share: number; readonly thrown: boolean }
  /** home/rooms: where each of `hatches` stands (world x, z). */
  readonly at?: readonly { readonly x: number; readonly z: number }[]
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
  /** home/rooms: your eye is under a hatch's lid, a hand's width up: how far it still shuts the view, 1 to 0 as you climb out. Absent: not there. */
  readonly lid?: number
}

// ---------------------------------------------------------------- events (for sound)

/** The room's events, sent only under it (BreachEvent). `at` world metres (on the surface for a hatch or a gate). */
export type RoomEvent =
  /** The wheel turned this tick (the ratchet), its share. */
  | { readonly kind: 'wheel'; readonly hatch: number; readonly share: number; readonly at: Vec2 }
  /** The hatch opened a hand's width (from the pen, or from below at the ladder's top). */
  | { readonly kind: 'hatchAjar'; readonly hatch: number; readonly at: Vec2 }
  /** You went down its ladder, or came up it. */
  | { readonly kind: 'hatchDown'; readonly hatch: number; readonly at: Vec2; /** 540: the first time tonight. */ readonly first?: true }
  | { readonly kind: 'hatchUp'; readonly hatch: number; readonly at: Vec2 }
  /** A keeper's gate swung as you went through it (the clack). */
  | { readonly kind: 'keeperGate'; readonly hatch: number; readonly at: Vec2 }
  /** Branch home/room-art: the pressure door at a tunnel's mouth started open before you, or came home behind you (roomDoors.ts). */
  | { readonly kind: 'roomDoor'; readonly hatch: number; readonly opens: boolean; readonly at: Vec2 }
  /** 545, R447: its plate goes in under his hand. */
  | { readonly kind: 'doorPlate'; readonly hatch: number; readonly at: Vec2 }
  /** 585: he has punched his card at the time clock, in or out. */
  | { readonly kind: 'punched'; readonly rack: 'down' | 'up'; readonly at: Vec2 }
  /** He has opened a door or a drawer of a hall's cupboard (breach/keeperChest.ts). */
  | { readonly kind: 'chest'; readonly what: 'door' | 'drawer'; readonly at: Vec2 }
  /** You came into the room: lit, safe; a hurt mends here (the mend's own event says so). */
  | { readonly kind: 'roomEntered' }

// ---------------------------------------------------------------- every zone's room (home/rooms, R234 to R236)

/**
 * The night's objective everywhere (docs/design/round-11/rooms.md): the park's pens in three to five zones, each with a
 * keeper room under its middle and in it the terminal of its sensor (R447). `BreachLevel.rooms` holds them, laid by src/core/breach/zones.ts.
 * A zone's sensor is a job of the night like any other: `BreachLevel.relays` holds one a zone (`LevelRelay.zone`), so
 * the map's rings, the town's gate, a lost night and the big one's errands read it as they read a sensor.
 */
export interface ZoneRoom extends RoomLevel {
  /** The zone's place in `BreachLevel.rooms`, and its job's id. */
  readonly job: RelayId
  readonly hatches: readonly ZoneHatch[]
}

export interface ZoneHatch extends RoomHatch {
  /**
   * The pen's fence: `whole` as built, its big gate shut and its keeper's gate in it; `broken`, down as today's night leaves
   * a large animal's that got out: walked into anywhere, no keeper's gate stands.
   */
  readonly fence: 'whole' | 'broken'
  /**
   * Where its animals sleep and are fed, past the hatch from the keeper's gate: straw under a heat lamp on its own battery, as by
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
  readonly roundSeconds: number
  /** Where it lies, or eats. */
  readonly at: Vec2
}

/** A step you take through a gate or on a ladder: the hands and feet are its own until it ends (ROOM_MOVES' seconds). */
export interface RoomMove {
  readonly kind: 'gate' | 'down' | 'up' | 'peek' | 'back'
  readonly zone: number
  readonly hatch: number
  readonly since: Tick
  readonly from: Vec2
  readonly to: Vec2
  /** 540, down: the first time tonight, hand under hand (data/room.ts FIRST_DOWN). */
  readonly first?: true
}

/** One zone's state: its room's (its `lever` the seconds he has been at the wires, its `thrownAt` the tick they came out) and what its pens' animals have heard. */
export interface ZoneNight extends RoomNight {
  /** Per hatch: how near waking a sleeping or feeding pen's animals are, 0 to 1; at 1 they are up for the night. */
  readonly stirred: readonly number[]
  /** Per hatch: since when its animals are up and walk their round (from the start where the pen is held). Null while they lie or eat, and for a pen nothing keeps. */
  readonly risen: readonly (Tick | null)[]
  /** The tick he last told himself what it wants, having let go of the wires (`wires`, `letsGo`). */
  readonly bidAt?: Tick
  /** R371: the pen whose door had its current from the wires he tore out, the one he had come by: its bolt is home for the night (breach/roomDoors.ts). Absent: every door opens. */
  readonly bolted?: PenId
  /** On the journey: the doors he has come to, by hatch: each went up by itself then, and has stayed up (breach/roomDoors.ts doorsLeft). Absent: none. */
  readonly left?: readonly number[]
  /** 585: his own card at the time clock: punched last then, and the rack it goes to (breach/timeClock.ts). Absent: he has none. */
  readonly card?: { readonly at: Tick; readonly rack: 'down' | 'up' }
  /** What he has opened of the hall's cupboard (breach/keeperChest.ts), when, and the cartridges that were in it. Absent: nothing. */
  readonly opened?: readonly { readonly which: number; readonly at: Tick; readonly rounds?: number }[]
}

/**
 * R266: what you say to yourself the first time you meet it: a hunter that has not seen you, a pen's hatch, a room's terminal (src/core/breach/firstTimes.ts). R348, `eye`: a man says
 * how a gun is held, or you have held it so already and nobody need.
 */
export type FirstTime = 'low' | 'hatch' | 'room' | 'eye' | 'roll'

/** R354: something that happens in one of a hall's tunnels: which, how far along it from its door, whether he set out from the door (`out`) or from the ladder; when he came to it, and when it was over by him. */
export interface TunnelThing {
  readonly hatch: number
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

/** `BreachState.rooms`, present exactly when `BreachLevel.rooms` is. */
/** R418: one thing seen from under a lid (data/lids.ts): since when, from which lid, the way it was set (a yaw), how far off, and to which hand it goes. */
export interface LidNow { readonly what: LidSight; readonly since: Tick; readonly from: Vec2; readonly yaw: number; readonly off: number; readonly hand: 1 | -1 }

export interface RoomsNight {
  readonly zones: readonly ZoneNight[]
  readonly move?: RoomMove
  /** You stand on the ladder with the lid a hand's width up, looking out. */
  readonly peek?: {
    readonly zone: number
    readonly hatch: number
    readonly since: Tick
    /** C was held as you came up and has not been let go: only a fresh press of it takes you down again. */
    readonly low?: true
  }
  /** R418: what he has had from under a lid tonight where nothing that lives was about (breach/underLid.ts); the peek it was last settled for (its `since`); the one that goes on, or went on last; and the ball, which stays where it has come to. */
  readonly lids?: { readonly had: readonly LidSight[]; readonly peek?: Tick; readonly now?: LidNow; readonly ball?: LidNow }
  /** What you did this tick that the animals of a pen may hear, beside your steps: KEEPER_EARS' names. */
  readonly acts?: readonly { readonly what: 'gate' | 'wheel' | 'wheelQuiet' | 'lid'; readonly at: Vec2 }[]
  /** How far up each pressure door of the zone you are under is, 0 shut to 1 (roomDoors.ts). Absent: all shut, or you are not below. */
  readonly doors?: readonly number[]
  /** 545, R447: how far the plate his hand has in has filled, of each, 0 to 1; only then does it go up: 1, he has opened it. Absent: none is pushed but of those that are up. */
  readonly plates?: readonly number[]
  /** R354, on the journey: what happens and stands in this area's tunnels, what of it he has met tonight, and the tunnel he is in, or has only the open door of (`looks`). Absent: he has been in none. */
  readonly below?: MetBelow & { readonly things: readonly TunnelThing[]; readonly at?: number; readonly looks?: true }
  /** R384: the trolleys of this area's long tunnels, each from when he first saw it; and the one he is on: he is on its board from `since` on, and got on at `from`. Absent: none. */
  readonly trolleys?: readonly TrolleyNight[]
  /** R435: her dinner. Absent: he has not touched it. */
  readonly dinner?: DinnerNight
  readonly ride?: { readonly pen: PenId; readonly since: Tick; readonly from: number; /** 619: he goes round to its board first: from when, and by which places. Absent: he stood by it. */ readonly round?: { readonly at: Tick; readonly by: readonly Vec2[] } }
  /** R402: the area's own way down. Absent: it has none, or he has not been in it. */
  readonly way?: WayNight
  /** R402: he was let down into the hall he is in by the high land's cable, and came by none of its doors. Absent: he did. */
  readonly lift?: true
  /** A hatch's wheel your hands are at since E went down there; `goes`: E was let go at once and they turn on by themselves (rooms.ts turnsOn). Absent: at none. */
  readonly turns?: { readonly since: Tick; readonly goes?: true }
  /**
   * R447: his arm is behind the terminal of that zone's hall, since one press of E, and works on by itself (breach/terminal.ts). `his`: the last tick his mouse moved, from which on the look is his own for a while; `turns`: how
   * fast his head goes round by itself now, radians a second. Absent: it is not.
   */
  readonly arm?: { readonly zone: number; readonly since: Tick; readonly his?: Tick; readonly turns?: number }
  /** E, down still, has done something already: held on it opens no gate as well. */
  readonly spent?: true
  /** 540: he has been down a hatch's ladder tonight. Absent: not. */
  readonly went?: true
  /** The times you have come up out of a hatch. Absent: never. */
  readonly outs?: number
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
  | { readonly kind: 'doorBolts'; readonly zone: number; readonly hatch: number; readonly at: Vec2 }
  /** The wires are out, `done` of `needed`: at the terminal (`at`) and over the ground (`mast`) it is still; the town's gate has one less to hold it, at `gate`. */
  | { readonly kind: 'sensorOut'; readonly zone: number; readonly at: Vec2; readonly mast: Vec2; readonly gate: Vec2; readonly done: number; readonly needed: number }
  /** What saw you go in lies down at the hatch, or gives it up. */
  | { readonly kind: 'watches'; readonly actor: ActorId; readonly at: Vec2 }
