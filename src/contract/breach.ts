/**
 * The breach at run time (notes/design/01-mechanics.md sections 2.9 to 2.13 and 10): state, the
 * per-tick input and the events a tick emits. `advanceBreach(act, input)` steps it at 30 Hz.
 * Positions are world metres on the ground plane (Vec2: x east, z south).
 */
import type { Vec3 } from './view.ts'
import type { FeltWay } from '../core/data/felt.ts'
import type { Hum } from '../core/breach/animals/follows.ts'
import type { Rumble } from '../core/breach/animals/alongside.ts'
import type { HomePlace } from '../core/breach/atHome.ts'
import type { Aloft, CableEvent, CableNight, CoasterEvent, CoasterNight, GlassBlow, GlassEvent, GlassNight } from './ownPark.ts'
import type { Motor } from '../core/journey/jeepCalls.ts'
import type { BottleEvent, BottlesNight, CallNight, Deeds, HandledFind, YoungNight, FindEvent, HomeNight, InJeep, JeepEvent, JeepNight, JeepWant, PassingNight, DearNight, FieldNight, TideNight, UnaskedEvent, UnaskedNight } from './journey.ts'
import type { Spot, Vec2 } from '../core/geom/vec2.ts'
import type { ActorId, MemberId, PackId, PenId, RelayId, SiteCell, Tick } from './ids.ts'
import type { Cause } from './level.ts'
import type { OpeningDeath, OutNight, ShutterNight } from './openingNight.ts'
import type { PackSpecies, SpeciesId } from './park.ts'
import type { ClipName } from './asset-names.ts'
import type { GateLeave, Gun, MapNight, Way, WayEvent } from './way.ts'
import type { RoomEvent, RoomsEvent, RoomsNight } from './room.ts'
import type { Above, MadeSound, PairMind, ProwlEvent, Prowling } from './prowl.ts'
import type { StirEvent, StirsState } from './stirs.ts'
import type { HandsState, LockedThing, LooseRounds } from './ownHands.ts'

/** One tick of first-person input, in the breach. */
export interface FirstPersonInput {
  /** Strafe: -1 left to 1 right. */
  readonly moveX: number
  /** -1 back to 1 forward. (moveX, moveZ) is never longer than 1. */
  readonly moveZ: number
  /** Radians to add to the yaw; positive turns left. */
  readonly yawDelta: number
  /** Radians to add to the pitch; positive looks up. */
  readonly pitchDelta: number
  /** Held. */
  readonly sprint: boolean
  /** Held. */
  readonly crouch: boolean
  /** Held: pull a job (05 rule 6), contain at the gate (r93). */
  readonly use: boolean
  /** Pressed since the previous tick. */
  readonly fire: boolean
  /** At the strongpoint, when offered (r92). */
  readonly choose: 'contain' | 'escape' | null
  /** Held: the map up in your hand (R42, R56). Absent is down. */
  readonly map?: boolean
  /** Round twenty-four (Addendum 25): pressed since the previous tick, throw a flare (FLARE). Absent: not pressed. */
  readonly flare?: boolean
  /** lane/no-screen (R238): held, the gun up at the eye. Read only under `BreachState.hands`. Absent: at the hip. */
  readonly aim?: boolean
  /** lane/no-screen (R238): held, the cylinder (or the rifle's magazine) out to be looked into, and loose rounds loaded. Absent: shut. */
  readonly open?: boolean
  /** lane/no-screen (R238): pressed since the previous tick, the other gun. Absent: not pressed. */
  readonly swap?: boolean
  /** R381: pressed since the previous tick, the hand lamp he has found, on or out. Absent: not pressed. */
  readonly lamp?: boolean
}

/** Round twenty-four (Addendum 25, flares come back, red): a thrown flare burning where it lies until `until`. */
export interface Flare {
  readonly at: Vec2
  readonly until: Tick
}

export const IDLE_INPUT: FirstPersonInput = {
  moveX: 0,
  moveZ: 0,
  yawDelta: 0,
  pitchDelta: 0,
  sprint: false,
  crouch: false,
  use: false,
  fire: false,
  choose: null,
}

export type Stance = 'walk' | 'sprint' | 'crouch'

/**
 * What stops a walker at night, by kind (look's ask of 2026-12-19 14:25Z; `blockerKindOf` in src/level/geometry.ts reads it
 * from a collider's id). Round twenty-one (sound's 17:39Z ask): `blocked` carries it, so a shut pen gate rattles. `penWall`
 * (R213 as amended, 2026-12-22): a moat pen's concrete wall, a `penFence` by its id, which `blocked` names by the pen's tier.
 */
export type BlockerKind = 'siteEdge' | 'water' | 'building' | 'cover' | 'glass' | 'penFence' | 'penWall' | 'penGate' | 'openGate' | 'groundFence' | 'groundGate' | 'platform' | 'trunk' | 'relayCase' | 'booth' | 'wreck' | 'townGate' | 'sign' | 'stall' | 'table' | 'post' | 'signpost' | 'station'

export interface PlayerState {
  readonly at: Vec2
  readonly yaw: number
  readonly pitch: number
  readonly stance: Stance
  /** Seconds of sprint left (r80). */
  readonly sprintLeft: number
  /** R224: run out of breath, and not yet back to PLAYER.secondWindSeconds of it: you walk whatever you press. Absent: you can run. */
  readonly winded?: true
  /** In a keeper tunnel, by its pen; nothing attacks there (r73). */
  readonly underground: PenId | null
  /** Inside a station or the strongpoint, by its cell. */
  readonly inside: SiteCell | null
  /** World metres walked in all, for the head-bob. */
  readonly walkedMetres: number
  /** Ticks until the rifle can fire again. */
  readonly cooldown: number
  /** A press of fire made while `cooldown` ran, held in hand until the rifle allows it (one, not a queue). Absent: none. */
  readonly fireHeld?: true
  /** Metres of asked travel stopped short in a row (`blocked`, sound's ask of 03:40Z). Absent: the last step went. */
  readonly stoppedMetres?: number
  /** Metres of his walk pushed against something low that he slid along, in a row: soon he is up on it (breach/player.ts, HEIGHTS.past). Absent: none. */
  readonly leant?: number
  /** R233 (`&night=one`): how far down you are, 0 standing to 1 crouched: your eye sinks with it (shot.ts eyeHeightOf). Absent: 0. */
  readonly stoop?: number
  /** How high your feet stand, world metres (src/core/ground, 0 the guests' ground), on a night with heights. Absent: on the ground where you are. */
  readonly feet?: number
  /** Off an edge: the metres you have fallen so far. Absent: you stand on something. */
  readonly fell?: number
  /** The seconds you have pushed on at the lip of a drop that holds your foot (HEIGHTS.lip). Absent: at none. */
  readonly lip?: number
  /** R371: where his foot last found the lip of a drop, while he is by it; `anew`: he has let go of the key since, and the next push is meant. */
  readonly brink?: { readonly at: Vec2; readonly anew?: true }
  /** 599: how far he leans out over that edge to see what is under it, 0 to 1 (HEIGHTS.lip.peers). Absent: he stands up straight. */
  readonly peers?: number
  /** What lets nobody through has turned him back (breach/turnedBack.ts): which, for how long, seconds, and the way he comes round to, a unit step. Absent: his feet are his own. */
  readonly turnedBack?: { readonly by: 'water' | 'rock'; readonly since: number; readonly to: Vec2 }
  /** 2026-12-23: the tick you last came down off an edge a good way over the ground below, and how far: the eye goes down with it (LANDS). */
  readonly landed?: { readonly at: Tick; readonly metres: number }
  /** R371: the tick a large animal that walked on last shouldered him aside (breach/shoulder.ts): he stumbles. */
  readonly shoved?: { readonly at: Tick }
  /** R294 (src/contract/ownPark.ts): in a cabin of his gondola, on one of its towers, on a ladder or the cable. Absent: on what the ground's rules know. */
  readonly up?: Aloft
  /** R340 (src/contract/journey.ts): at the wheel of one of the road's jeeps. Absent: on his feet. */
  readonly jeep?: InJeep
}

/** What an actor is doing (section 10). Every actor is in exactly one state. */
export type ActorMode =
  | 'feeding' | 'alert' | 'stalk' | 'crouch' | 'leap' | 'dead'
  | 'wander' | 'charge' | 'swing' | 'rest' | 'home' | 'flee'
  /** R87: come to a relay that has come on and search its platform (`searchAt`); `timer` is the seconds left. */
  | 'search'
  /**
   * 05 rule 3 (the owner, 2026-12-19: "Larger threats are stunned and damaged but not killed."): a large animal a man's
   * shot has stunned, down where it met him; `timer` is the seconds until it is on its feet (SAVE.stunSeconds and its rise).
   */
  | 'stunned'
  /** R231 (`&night=one`): one of a prowling pair that is neither eating nor coming at you; `Actor.prowl` says what it is doing. */
  | 'prowl'

/** R139: a stretch an animal stood in your frame: `seconds` long, its last tick `at`. */
export interface Framed {
  readonly seconds: number
  readonly at: Tick
}

export interface Actor {
  readonly id: ActorId
  readonly kind: SpeciesId | PackSpecies
  readonly at: Vec2
  /** How high its feet stand, world metres, as yours (PlayerState.feet). Absent: on the ground where it is. */
  readonly feet?: number
  readonly facing: number
  /** Which way a hunter's body lies near you, as `facing` says a way (animals/standClear.ts): it comes round to the way it goes, or to you, and through nothing. Absent: as it faces. */
  readonly lies?: number
  /** How a dead hunter lies, once and for all: where, how high the ground is there, turned as `facing` is, and how that ground rises along X and Z (animals/lieDown.ts). Absent: where and as it fell. */
  readonly rests?: { readonly at: Vec2; readonly feet: number; readonly facing: number; readonly rises: Vec2 }
  readonly mode: ActorMode
  /** Seconds in this mode, or until it ends; the mode says which. */
  readonly timer: number
  /** Rounds still needed to drop it (r81); Infinity is not JSON, so large animals hold -1. */
  readonly rounds: number
  readonly pack: PackId | null
  readonly pen: PenId | null
  readonly cause: Cause | null
  /** R87: in mode `search`, the relay it searches round. */
  readonly searchAt?: Vec2
  /**
   * 09 rule 10, step 1 (`JOB.wakes`): a pair a job done woke feeds here, beside the job left it came to, and not at its
   * pack's cell; absent, at its pack's cell. A pair that turns (the second fight) drops it and goes to its own home.
   */
  readonly feedsAt?: Vec2
  /**
   * R215 (`QUIET_SENDS`): sent across the park by the quiet, toward here (where you stood; `searchAt` is short of it on the
   * way). There, and home to its food after, it finds its way over the whole nav grid (step.ts `walkOver`), not from site
   * cell to site cell. Gone once it is home, or a shot or a horn calls it. Absent: not sent.
   */
  readonly sent?: Vec2
  /**
   * home/rooms (R235, src/core/breach/animals/holders.ts): what an animal the night of rooms steps is doing, for the view
   * and the ear: it lies asleep, eats with its head down, walks its fence's round, stands at a corner of it listening, or
   * lies at a hatch. Absent: anything else, as every other night.
   */
  readonly penned?: 'lies' | 'eats' | 'walks' | 'listens' | 'guards' | 'runs'
  /** R444, on a calm night (src/core/visit/calm.ts): one that lies asleep has heard him go by, since this tick: it lifts its head, and lays it down again. Absent: it sleeps. */
  readonly heardHim?: Tick
  /** It is one of a herd of the level's (`BreachLevel.herds`), by its place among them. Absent: it is not. */
  readonly herd?: number
  /** How often a pen's great animal has put him aside since he came in to it (LETS_BE): from the second on it lets him be. Absent: never. */
  readonly shoves?: number
  /**
   * home/rooms (R235; 09 rule 7): it saw you go down, or the horns over the hall called it to the hatch it lives beside: it waits here, at that hatch
   * (`zone`, `hatch`), until it senses you again or `until`. Absent: it waits nowhere.
   */
  readonly watches?: { readonly zone: number; readonly n: number; readonly at: Vec2; readonly until: Tick; /** R354: not at the hatch: it was called off it, and eats where `at` is. */ readonly eats?: true }
  /**
   * Round nine (the standoff): seconds a fodder animal has hunted you without reaching you, counting up;
   * past FODDER.standoffSeconds it gives up and goes back to its food, and the count runs from minus
   * FODDER.standoffCooldownSeconds back to 0, while it lets you be. Absent: 0.
   */
  readonly standoff?: number
  /**
   * R123 (2026-12-18): busy with the member who stepped in between you and it: it stands on his far side,
   * facing him, in mode `feeding`, for `seconds` more, and lets you be. `dies`: he killed it, and it drops
   * when the scene ends (COMPANION.sceneSeconds); else he died, and when the busy seconds end it comes on.
   */
  readonly busy?: { readonly seconds: number; readonly dies: boolean }
  /**
   * R125 (2026-12-18): seconds a hunting fodder animal has stood in your view without a break
   * (FODDER.showSeconds); its pack may leap from anywhere once one has stood that long. Absent: 0.
   */
  readonly shown?: number
  /**
   * Round eleven (R125's aim, unmet in round ten: "most first strikes still come from under the hands or
   * at a member beside you"): this animal's leap has ended, landed or not. The rest of its pack may leap
   * from anywhere only once one of them has: the first strike of a pack is the shown one's. Absent: not yet.
   */
  readonly struck?: true
  /** 05 rule 3, Addendum 15: a large animal stunned once by a man's shot is damaged: slower after (SAVE.damagedPace). Absent: whole. */
  readonly damaged?: true
  /**
   * R139 (2026-12-19): its last stretch in your frame (STRIKE_WARNING): `seconds` long, ending at tick `at` (this
   * tick while it is in it). The share of it within the last three seconds is what counts. Absent: not lately, or
   * not minding you.
   */
  readonly framed?: Framed
  /**
   * R351 (animals/atPanes.ts): he is in the glass that goes through its pen, and it is at this pane or on its way there; at `next` it strikes, or has only come to look. `through`: it goes in by
   * the gap where one was, or out again.
   */
  readonly atPane?: { readonly glass: number; readonly pane: number; readonly next: Tick }
  readonly through?: { readonly glass: number; readonly pane: number; readonly to: 'in' | 'out' }
  /** A pen's large one that has you by the iron grate of a tunnel under its ground, or had (animals/atGrates.ts). Absent: never. */
  readonly above?: Above
  /**
   * R139: the tick it gave its tell (`tell`) in this attack. R190 (1): under the growl's rule, the tick its growl's clock
   * counts from: each tick you spend in a refuge moves it on one, so the clock stands still there. Absent: it has not.
   */
  readonly toldAt?: Tick
  /** The one night: the tick the other of its pair fell to a shot. Absent: it has not. */
  readonly mateFell?: Tick
  /** R182: its growl (`toldAt`) was given in your view, so its bite may come `ANIMAL_UNSEEN.growlSeenSeconds` after. Absent: out of view, or no growl. */
  readonly toldSeen?: true
  /**
   * R190 (1): the tick you went into a refuge (a station, below, the door's grace) while its growl stood. In longer than
   * `ANIMAL_UNSEEN.growlHoldsSeconds`, the growl is gone. Absent: you are out, or it has no growl.
   */
  readonly heldSince?: Tick
  /**
   * Round twenty-four (actors' 00:34Z; R182 (1) rule 6): a pack's other while one of it strikes. `edge`: it stands at your
   * frame's edge on your `side` of your look, square to you (actors' `wait`); `circle`: it walks round you, near, to that
   * edge (actors' `circleCall`). Absent: not a waiting other (the striker, coming from afar, not hunting you, or the rule
   * before R182).
   */
  readonly waits?: { readonly how: 'edge' | 'circle'; readonly side: 'left' | 'right' }
  /**
   * R182 (1), 08 section 10.1 rule 1: where it last saw or heard you while it stalks you; out of its senses it goes there and
   * searches, not to where you are. Absent: not stalking you, or the rule before R182 (`ANIMAL_UNSEEN.walksIntoView`).
   */
  readonly sensedAt?: Vec2
  /**
   * R126 (e) (round ten): a large animal that has noticed you (its sight clock running, or warning you
   * off its ground) takes a step or two toward you and plants: the metres it has stepped so far, up to
   * LARGE.plantMetres; at that it stands planted, facing you. Absent: not noticing you.
   */
  readonly planted?: number
  /**
   * lane/pack, 2026-12-19 (the second fight, notes/design/round-6/pack.md; 07 rule 18): under `BreachState.fight` 'wound', this
   * animal's pair has turned from you: it runs (`run`), keeps its distance in view and follows (`keep`), rises on easy prey
   * (`rise`, its warning) and comes in (`in`), each since tick `since`. R162 (1): its mate killed, it goes where you see it
   * and cries (`cry`), then rises and comes whatever the rifle holds (`avenges`). Absent: whole, or today's fight.
   */
  readonly turned?: Turned
  /** It hunts you and has no way to you: its place at the wire or the wall between, since when, and where you stood then (animals/atTheWire.ts). Absent: it has one, or minds you not. */
  readonly wire?: { readonly at: Vec2; readonly since: Tick; readonly him: Vec2 }
  /** R375: it hunts you beside the other of its pair, and is behind something, or was, since when (animals/ducks.ts); and the tick you fired at the other, and it came in. */
  readonly ducks?: { readonly at: Spot; readonly since: Tick }
  readonly rushes?: Tick
  /** R231: what one of a prowling pair is doing while it is not coming at you. Absent without `&night=one`, and while it comes. */
  readonly prowl?: Prowling
  /** R423: a round went into its tail, or a foot of it, and it lives, hurt for the rest of the night. Absent: whole. */
  readonly grazed?: Grazed
  /**
   * R431: it is not here (mode 'dead', and nowhere on this ground: again.ts `GONE`): it fell since this ground was laid; or, with `until`, it was on the last one, and cannot be here before that tick, by the
   * way it has to come. Absent: here.
   */
  readonly gone?: { readonly until?: Tick }
  /** R431: the pair it was laid with, by which it is who it is: its other fell, and it goes with one that was alone as it was, in that one's pair (`pack`). Absent: it is with its own. */
  readonly own?: PackId
}

/** R423: what a round has met of an animal: its trunk, neck or head, or a thigh (`trunk`), its tail behind the hips, or a foot below the knee, the one on its own left or right. */
export type BodyPart = 'trunk' | 'tail' | 'left' | 'right'
/** R423 (src/core/breach/animals/grazed.ts; far-11: "the sights were NOT on it, only its tail there, yet it died. Not sure I believe it"). */
export interface Grazed {
  readonly where: Exclude<BodyPart, 'trunk'>
  /** When a round last did it, and how often one has. */
  readonly at: Tick
  readonly times: number
  /** What it has lost on its way, the newest last. */
  readonly drops: readonly Vec2[]
  /**
   * While it is out of the hunt, by itself: `Actor.pack` is null so long, and this is whose it is. It throws itself round at him (`turns`), runs (`runs`), drags itself on (`limps`) and lies (`lies`), each since tick
   * `since`; `gun`: where it was shot from, or where he last came too near it; from `back` on it is one of its pair again. Absent: it is.
   */
  readonly away?: { readonly pack: PackId; readonly does: 'turns' | 'runs' | 'limps' | 'lies'; readonly since: Tick; readonly gun: Vec2; readonly back: Tick }
}

/** lane/pack, 2026-12-19: a turned pair's phase (Actor.turned). */
export interface Turned {
  /**
   * R167 (1): `quit`, a following pair refused by a station's door twice running has given you up: it stands where it is,
   * facing you, until it has stood a second in your frame (or you are out of its sight); then `gone`: it turns from you, its
   * eyes out (its attention at rest), and walks back to its food. At `until` it is a follower again (`keep`).
   */
  readonly phase: 'run' | 'keep' | 'cry' | 'rise' | 'in' | 'quit' | 'gone'
  readonly since: Tick
  /** R162 (1): the mate your round killed (its body, for the view to turn the crier's head to); it cries in your frame and comes in whatever the rifle holds. */
  readonly avenges?: ActorId
  /** R167 (1): its comings in that a station's door refused, running (a coming in that met no door begins the count again). */
  readonly refused?: number
  /** R167 (1): this coming in (`in`) found you behind a station's door. */
  readonly shut?: true
  /**
   * R167 (1): `quit` and `gone`, the tick it is a follower again (`WOUND.givesUpSeconds` after the door refused it). Absent
   * on `quit` and `gone`: R169 (2), sent home for good by `WOUND.followersMost`; it stays `gone` at its food.
   */
  readonly until?: Tick
}

/** lane/pack, 2026-12-19: the night's fight. 'wound' is the second fight (07 rule 18), chosen only at the test door; absent is today's. */
export type Fight = 'wound'

export type HeadlinePhase = 'away' | 'called' | 'striking' | 'contain'

/**
 * 05 rule 8: the big one (`BreachLevel.bigOne`), and in contain the headline (r93). Its phase:
 * - 'away': at home, or going home. With `until`, it feeds on a man or rests after three hits until that tick, and hears nothing.
 * - 'called': it heard a horn from the second socket on, or the siren (`siren`), and comes to `goal` (where the horn
 *   was, or the shelter's door). There it searches until `until`, then goes home; after the siren it waits at the
 *   door until `until`, then wanders home.
 * - 'striking': it saw you (05 rule 4's sight) and charges; `hits` is the rounds that have hit it in this charge.
 * - 'contain': the contain walk (r93).
 * A level with no big one keeps it at home all night.
 */
export interface HeadlineState {
  readonly phase: HeadlinePhase
  readonly at: Vec2
  readonly facing: number
  /** Seconds the player has been out of its sight during a charge (r91). */
  readonly unseenFor: number
  /** 'called': where it comes to. Absent otherwise. */
  readonly goal?: Vec2
  /** 'called': the tick its search (or its wait at the door) ends, once there; 'away': the tick it feeds or rests until. */
  readonly until?: Tick
  /** 'striking': the rounds that have hit it in this charge (05 rule 8: three turn it home). */
  readonly hits?: number
  /** 422, 'striking': how often it has put him aside in this charge (breach/shoulder.ts), and that it has reared for him since, and now means it. */
  readonly shoves?: number
  readonly means?: true
  /** 'striking': it sees him and cannot get at him: about where it has come to a stand, and since when (MEANS_IT.stands). Absent: it gets on. */
  readonly stands?: { readonly at: Vec2; readonly since: Tick }
  /** 'called' and after: the siren has sounded (05 rule 11); no horn calls it again. */
  readonly siren?: true
  /** R139: as `Actor.framed`, while it comes at you. */
  readonly framed?: Framed
  /** R139: as `Actor.toldAt`, while it charges. */
  readonly toldAt?: Tick
  /** R182: as `Actor.toldSeen`. */
  readonly toldSeen?: true
  /** 05 rule 3, Addendum 15: 'away' and down where a man's shot stunned it, until `until` (the stun and its rise). Absent: not stunned. */
  readonly stunned?: true
  /** 05 rule 3, Addendum 15: stunned once, it is damaged: slower after, and one hit fewer turns it home. Absent: whole. */
  readonly damaged?: true
  /**
   * Round twenty (actors' 13:58Z (2)): 'away' after three hits turned it, the tick they did, until it is home (at its pen's
   * centre) or comes again; the view draws it limping meanwhile. Absent otherwise.
   */
  readonly turnedAt?: Tick
  /** R219, R220: what the big one is about on the map's night (src/core/breach/animals/bigOneNight.ts). Absent: today's night, or not yet about. */
  readonly hunt?: BigHunt
  /** R435: she has been fed tonight (src/core/data/dinner.ts): she is slower to make up her mind about him. Absent: not. */
  readonly fed?: true
  /** R335, the one night (bigWay.ts): how high its feet are, and the way it walks: where to, the places of it still before it, and when it was found. */
  readonly feet?: number
  readonly way?: { readonly toward: Vec2; readonly left: readonly Spot[]; readonly asked: Tick }
}

/**
 * R219, R220: the big one's errand on the map's night, one after another while its phase is 'called':
 * - 'leaves': walking off from the opening's bite as control comes back.
 * - 'about': keeping its distance from you, standing or walking to another place as far off.
 * - 'waits': going to, or standing at, one side of your way ahead; 'crosses': walking across it, not hunting you.
 * - 'cuts': after the last sensor, going to a place on your way to the gate; 'stands': there, looking down your way;
 *   'comes': down your way to near where you were; 'looks': round the place, or round where a charge lost you.
 * - 'train': going to, or standing at, the fence where it came to the train of his coaster by day (R326), while that is out.
 * - 'home': he waits at its own pen (R389): going to stand across its ground from him, or standing there and looking at him.
 * - 'gone': turned by three hits, fed or stunned, or it gave you up: at rest or going home until a sensor calls it again.
 */
export type HuntLeg = 'leaves' | 'about' | 'waits' | 'crosses' | 'train' | 'home' | /** R435: to her dinner, which has come up in her pen; `until`: she is at it till then. */ 'dines' | /** It heard you by an iron grate: it goes there, and `until` that it stands over you. */ 'grate' | 'cuts' | 'stands' | 'comes' | 'looks' | 'gone'

export interface BigHunt {
  readonly leg: HuntLeg
  /** The sensors done as it was last called, and the count of them its last crossing came after. */
  readonly sensors: number
  readonly crossed: number
  /** The tick the errand began, the tick it sets out (its way found by then), and the tick it is given up. */
  readonly since: Tick
  readonly sets?: Tick
  readonly by?: Tick
  /** Standing: the tick it stands until; 'gone': the tick until which it hears no sensor; 'train': the tick it roared at it. */
  readonly until?: Tick
  /** 'waits', 'crosses': where it crosses your way, and the far side it walks to. */
  readonly over?: { readonly at: Vec2; readonly to: Vec2 }
  /** After the last sensor: where it last heard you (a step taken upright, a shot, a horn) or saw you; near there, where it comes to; and how many times it has come. */
  readonly heard?: Vec2
  readonly you?: Vec2
  readonly passes?: number
  /** The tick before which it does not look for a place to cross again. */
  readonly retry?: Tick
  /** Charging: the tick it runs from; until then it stands where it saw you, turned to you, and roars. */
  readonly rears?: Tick
  /** R335: after the last sensor, the tick you came up from below. Absent: not yet. */
  readonly up?: Tick
  /** R371: in an area he comes to by road it crosses his way once, to be seen (breach/felt.ts); gone once it sets out over it. */
  readonly shows?: true
  /** 'grate': the iron grate it heard you under and stands over; kept a while after (animals/atGrates.ts). */
  readonly above?: Above
}

/**
 * R43, R54, R59: how an animal or pack regards you. Under the truce everything starts `ignoring`: it
 * leaves a quiet player alone. A loud act makes what hears it `hostile` for a time. A hunter that
 * sees you long enough goes to `warning` (it faces you, shadows you and hisses) and then `hostile`
 * (R59); the companion rule's warning is the same pose (R55).
 */
export type AttentionState = 'ignoring' | 'warning' | 'hostile'

/** R54: the loud acts. R63: a station's door is quiet; the doors that make noise (the opening's, a pen's gate) are not the truce's. */
export type NoiseKind = 'shot' | 'sprint' | 'relay'

/** One actor's attention, by actor id in `BreachSnapshot.attention`. A pack's animals share theirs. */
export interface ActorAttention {
  readonly state: AttentionState
  /** Seconds of `hostile` left; for a warning that will turn (a loud act's, R61, or R81's before any hostility), seconds until it turns hostile; 0 otherwise. */
  readonly seconds: number
  /**
   * What made it warning or hostile: a loud act (a relay's own packs warn first, R61), its own sight
   * of you (R59), the companion rule (R55), or you on a large animal's ground (R81); null while ignoring.
   */
  readonly by: NoiseKind | 'sight' | 'companion' | 'ground' | null
  /**
   * R59: the hunter's sight clock, seconds: it runs while the animal (any of its pack) sees you and
   * runs back when it does not. `warning` from `HUNTER_SIGHT.warnSeconds`, `hostile` at `HUNTER_SIGHT.hostileSeconds`
   * (src/core/data/animals.ts). Above 0 and below the first mark it has looked up and faces you.
   * Always 0 for what does not hunt by sight (compies, gallimimus, plant-eaters).
   */
  readonly noticed: number
  /**
   * R81: seconds it has shown its warning since it last ignored you (0 or absent while ignoring); it
   * turns hostile only past `TRUCE.warnBeforeAttackSeconds`. Its first tick of warning is the warn
   * clip's start (asked by look, 2026-12-17 13:40Z).
   */
  readonly warned?: number
}

/** R54: a loud act this tick: where, and how far it carries (site cells, straight line, through walls). */
export interface Noise {
  readonly kind: NoiseKind
  readonly at: Vec2
  readonly cells: number
  /** home/rooms (R236): a bark of the horns over a zone's hall, heard by itself: no job's horn sounds for it. */
  readonly horns?: true
}

/** What a save stores; a reload restores it whole (r83, r86). */
export interface BreachSnapshot {
  readonly tick: Tick
  readonly player: PlayerState
  /** 05 rule 1: whether you have the rifle; false only in the opening, and the hand that takes the map takes it. */
  readonly armed: boolean
  readonly rounds: number
  readonly withYou: readonly MemberId[]
  readonly waiting: readonly { readonly station: SiteCell; readonly members: readonly MemberId[] }[]
  readonly dead: readonly MemberId[]
  /** By relay id. */
  readonly relaysOn: readonly boolean[]
  /** R19: seconds of use held at each relay so far, by relay id; kept when you let go. */
  readonly relayProgress: readonly number[]
  /** R121: stations whose rack you have drawn empty: empty for the rest of the night, through every reload. */
  readonly racksTaken: readonly SiteCell[]
  /**
   * R121 (round nine): racks drawn from but not empty (the rifle was full before the rack was), with the
   * rounds still in each; a rack not listed here nor in `racksTaken` holds its whole `Station.rounds`.
   */
  readonly racksLeft: readonly { readonly station: SiteCell; readonly rounds: number }[]
  /** R333: the stations whose dressing is used, empty for the rest of the night. Absent: none. */
  readonly aidUsed?: readonly SiteCell[]
  readonly headline: HeadlineState
  readonly actors: readonly Actor[]
  /** R54: each actor's attention, by actor id (actor ids run from 0 in `actors` order). */
  readonly attention: readonly ActorAttention[]
}

/** A lethal hit and who took it (r84, r87). Survives reloads, so the ending card counts deaths. */
/**
 * R413: `said`, the lines (data/speech.ts, without who says them where any of the six can: 'own.2', 'mine', 'saw', 'minute', 'was'); `last`, when one was; `until`, when somebody else has
 * done speaking; `aims`, whose animal his gun is at his eye on now; `mine`, that he was told whose it is, by whom, since when the gun is down again and whether he fired; `fell`, that one of
 * a man's has fallen to him.
 */
export interface TheirsNight {
  readonly said: readonly string[]
  readonly last?: Tick
  readonly until?: Tick
  readonly aims?: PenId
  readonly mine?: { readonly pen: PenId; readonly by: number; readonly at: Tick; readonly down?: Tick; readonly shot?: true }
  readonly fell?: { readonly by: number; readonly at: Tick }
  /** A man has just heard his own call, and has not had a moment to say so. */
  readonly heard?: { readonly by: number; readonly at: Tick }
}

export interface Hit {
  readonly tick: Tick
  readonly cause: Cause
  readonly takenBy: MemberId | 'player'
  readonly died: boolean
  /**
   * Asked by actors (2026-12-18 05:20Z, the brochure's "Night life"): where a member who died of this
   * hit fell and which way the body faces (`yaw` as `PlayerState.yaw`, from `at` back to where you
   * stood), frozen when written, so the body stays where he fell for the walk back. Only on a member's
   * fatal hit.
   */
  readonly fell?: { readonly at: Vec2; readonly yaw: number }
  /** How high it happened (your feet), on a night with heights. Absent: on the ground. */
  readonly feet?: number
  /**
   * Asked by actors (2026-12-18 05:28Z): what struck, the landing's `by`, written by `resolveHits` on
   * every hit (member's or yours, died or not). Optional only because saves from before it lack it.
   */
  readonly by?: ActorId | 'headline'
  /**
   * Round sixteen (stranger P: "the cross on his portrait came some seconds after the die sound"; "the death sound came
   * 17 s before the man appeared"): on a man's scene, the tick both are down (the hit's tick and `guardSaves`'
   * `downInSeconds`). He is lost to you from the hit (`withYou`), but seen dead, his face crossed and his death heard,
   * only from this tick. Absent on a hit that was not a man's scene, and in saves from before it.
   */
  readonly downAt?: Tick
  /**
   * R160 ("a face crosses only when its man dies in the player's frame"; night-local-9: "Reyes (red cap) died between night 41
   * and 47. I never saw it happen. I only saw the red X on his face"): the first tick from `downAt` on that his body (`fell`)
   * stood in your frame. Until then he is lost to you but not seen dead: his face is not crossed and the card does not
   * name him. Absent: not seen down yet (or not a man's scene).
   */
  readonly seenAt?: Tick
  /**
   * Round twenty (actors' 13:58Z (1)): on a pack hunter's man's scene, the sequence the scene plays (guardScene.ts
   * `guardSceneOf`): the rules lay `fell` and the striker's body where it leaves them (`saveDownAt`), following your eye
   * until GUARD_SCENE.followSeconds after the hit as the scene does. Absent otherwise.
   */
  readonly scene?: { readonly clip: 'saveSide' | 'saveAhead' | 'saveShoulder'; readonly mirror: boolean; readonly hunter: 'animal.velociraptor' | 'animal.dilophosaurus' }
}

/**
 * R51: the breach begins in phases. `bunker` is the opening scene, whose beat is in `opening`;
 * `crossing` is R51's `sneak`, the breach proper, from the moment you pick the map up.
 */
export type BreachPhase = 'bunker' | 'crossing' | 'atStrongpoint' | 'contain' | 'ended'

/**
 * R41, R51: the opening scene's beats, in order. `dome`: the claw comes about a second after the cut
 * and takes the member in the room; you can move from the grab. `tunnel`: you are in the tunnel at
 * the back; the raptor drops in behind you. `door`: you are at the door at the tunnel's end and shut
 * it by holding use. `outside`: the door is shut and the game turns your view to the pair for about
 * four seconds. `map`: the map lies at the door; picking it up (use) ends the opening.
 */
export type OpeningBeat = 'dome' | 'tunnel' | 'door' | 'outside' | 'map'

/** An animal in the opening scene, drawn as given: where it is, which way it faces, which clip at what time. */
export interface SceneAnimal {
  readonly kind: SpeciesId | PackSpecies
  readonly at: Vec2
  readonly facing: number
  readonly clip: ClipName
  /** Seconds into `clip`. */
  readonly clipSeconds: number
}

/**
 * R51: everything a screen needs to draw the opening, beat by beat. Positions are world metres; the
 * command center's inside is the fixed plan in src/core/data/opening.ts, placed by `level.opening`
 * (`openingPoint` in src/core/breach/opening.ts turns a plan point into world metres).
 */
export interface OpeningState {
  readonly beat: OpeningBeat
  /** Seconds into this beat. */
  readonly beatSeconds: number
  /** Seconds since the cut; a restart after a death goes back to the grab's time. */
  readonly sinceCut: number
  /** The claw while it is in the dome: where its tip is, and how far through its sweep (0 breaking in, 0.5 has the member, 1 gone). Null before and after. */
  readonly claw: { readonly at: Vec2; readonly sweep: number } | null
  /** R52: the member who was in the room, where they are, and whether the claw has them. Null if nobody was (the whole detail injured). */
  readonly taken: { readonly member: MemberId; readonly at: Vec2; readonly held: boolean } | null
  /** R51 `tunnel`: the raptor once it has dropped in; `attack` when it reaches you or hits the shut door. */
  readonly raptor: SceneAnimal | null
  /** How far the door is shut, 0 open to 1 shut. */
  readonly doorShut: number
  /** 531 (DOGS): how far he has turned its wheel since, 0 to 1: till then he stands at it, and what followed him comes to its window. Absent: it is open yet, or a night on which it only falls shut. */
  readonly dogs?: number
  /** R51 `outside`: the game owns the view; your yaw goes from `fromYaw` to `toYaw`, `share` of the way so far. Null otherwise. */
  readonly view: { readonly fromYaw: number; readonly toYaw: number; readonly lookAt: Vec2; readonly share: number } | null
  /** R41 beat 5: the large animal taking the small one, from the `outside` beat on. Null before. */
  readonly pair: { readonly large: SceneAnimal; readonly small: SceneAnimal } | null
  /** Deaths in the opening so far. Each restarts it at the grab, costs no member and is not on the ending card (R51). */
  readonly deaths: number
  /** Round ten (the brief's step 5): `sinceCut` when you first reached the door this try, where its prompt shows. Absent: not yet. */
  readonly doorAt?: number
  /** Round ten (OPENING.stillSeconds): when you first moved after the grab, seconds since the cut. */
  readonly movedAt?: number
  /**
   * Round sixteen (R139 for the opening's catch; night-local-6: six catches "with nothing ever seen"): seconds the raptor
   * has stood in your frame without a break, to now. It catches you only after `STRIKE_WARNING.framedSeconds` of it.
   * Absent: not in your frame.
   */
  readonly raptorFramed?: number
  /** The feel lane (OPENING.stillSeconds): when you first pressed a key this try (a look is not a key), seconds since the cut. */
  readonly keyAt?: number
  /** Round twenty-one (OPENING.lookHoldSeconds): when you first turned the view after the grab this try, seconds since the cut. */
  readonly lookedAt?: number
  /** R334: its blow has you on your back, thrown from one place to another, since `at` (`sinceCut`). */
  readonly thrown?: { readonly from: Vec2; readonly to: Vec2; readonly at: number }
  /** He has pushed the door himself (OPENING_DOOR): his own arm does it for him no more. */
  readonly pushed?: true
  /** 461: he has clicked at the open door, and it goes to as if he held E, once. Absent: he has not, or the leaf was flung back since. */
  readonly tapped?: true
  /** When its jaws closed on his arm in the gap of the door he pushed too late, `sinceCut`. */
  readonly bitten?: number
  /** R446, the one night since 2026-12-27: the shutters, the two who run, and what comes through (src/core/breach/shutters.ts); `claw`, `taken` and `pair` are then null. */
  readonly shutters?: ShutterNight
  /** And outside, once the door is shut: the man under the lamp (src/core/breach/outThere.ts). */
  readonly out?: OutNight
}

/** The night as it was at a place of it, for one lost later that begins again there: his guns, and what was in them and in his coat, with it. */
export interface NightThen {
  readonly snapshot: BreachSnapshot
  readonly gun: MapNight['gun']
  readonly holstered?: MapNight['holstered']
  readonly hands: HandsState
}

/** R436: a thing above ground that he can name and has come to (src/core/breach/reached.ts), with the night as he left it there. */
export interface Reached extends NightThen {
  readonly what: 'hut' | 'camp' | 'jeep' | 'fork' | 'gate' | 'hatch' | 'house' | 'bridge' | 'stall' | 'mark' | 'lamp' | 'sign' | 'flags' | 'table'
  /** Which: one of its kind on this level. */
  readonly id: string
  /** What he sees of it as he wakes: a hut's door, the camp's own thing. */
  readonly at: Vec2
  /** Where he was as he came up to it. */
  readonly came: Spot
  readonly jeeps?: readonly JeepNight[]
  readonly part?: JeepWant
  readonly aidUsed?: readonly SiteCell[]
  /** What he had done by then in the area, for the morning after. Absent: it is no leg of the journey. */
  readonly deeds?: Deeds
  /** Where he fell the last time he had woken here: falls he there again, he wakes one thing further back. Absent: he has not woken here. */
  readonly fell?: Vec2
}

export interface BreachState extends BreachSnapshot {
  readonly save: { readonly at: SiteCell | 'door'; readonly snapshot: BreachSnapshot }
  readonly hits: readonly Hit[]
  /** Player deaths. */
  readonly reloads: number
  readonly phase: BreachPhase
  /** Holding use at a relay or the headline's gate (r77, r93). At a relay, `seconds` is its whole progress (R19). */
  readonly holding: { readonly target: { readonly relay: RelayId } | { readonly gate: SiteCell }; readonly seconds: number } | null
  readonly ending: null | { readonly kind: 'contain' | 'escape'; readonly sharePercent: number }
  readonly nextId: number
  /**
   * R30: the tick you stepped out of the bunker, or restarted at its door, while you have not yet left
   * the door's cell and 10 seconds have not passed: no pack hunts you. Absent or null otherwise.
   */
  readonly doorSince?: Tick | null
  /** R80: the tick of the last restart after a death; for `WAKE` seconds after it your input is ignored and nothing comes for you. Absent before any. */
  readonly wokeAt?: Tick
  /**
   * R129 (2) (2026-12-18): you as you took the map at the door, and the tick: with the park as at the cut
   * (it waits through the opening; `doorSnapshot`), the night whole, where a lost night begins again.
   * Absent in the opening.
   */
  readonly cut?: { readonly player: PlayerState; readonly tick: Tick }
  /** R129 (2): the ticks at which a night was lost (a death with nobody left) and begun again. Absent before any. */
  readonly lostNights?: readonly Tick[]
  /**
   * R160 (2026-12-19, "a face crosses only for a man who died in the frame"): whether the man in the room stood in your
   * frame when the claw took him (`level.detail.inRoom`; NIGHT_PRINT.fovDegrees). Seen, his is the opening's death, crossed
   * and named on the card; unseen, he is the cut's, as the rest of its cull, and goes from the row uncrossed. Absent: the
   * claw has not come (or there was no man in the room).
   */
  readonly grabSeen?: boolean
  /**
   * Round nineteen, step 5 (stranger T: "the night ended while I ran at the stairs, with no helicopter on screen"; look's
   * 12:45Z ask): the tick you reached the helicopter's pad with the way out yours and the escape chosen. For
   * HELI_BOARD.seconds your input is ignored while the view shows the climb, the helicopter idling on its pad and its door;
   * then the night ends. Absent: not boarding.
   */
  readonly boarding?: Tick
  /** R339: him as he came into this leg of the journey, where a night lost before its hall begins again: his guns and what was in them. Absent: a night of one level, or its first. */
  readonly arrived?: NightThen
  /** R436: the last things with a name he came to on this leg since its gate or its hall, the newest last: a night lost begins again at one of them. Absent: none yet, or a night from before 2026-12-27: at the hall or the gate. */
  readonly reached?: readonly Reached[]
  /** R340: the road's jeeps as they are now, and what for one of them he carries. Absent: no road, or none. */
  readonly jeeps?: readonly JeepNight[]
  /** When he came to each of `BreachLevel.finds`, null: not yet. Absent: to none. */
  readonly finds?: readonly (Tick | null)[]
  /** 570, 602, 560: what he has had his hand at of them (journey/byHand.ts). Absent: nothing. */
  readonly handled?: readonly HandledFind[]
  /** R377: the crates he has come up to, and which of them somebody had been at by then (breach/crates.ts). Absent: none. */
  readonly racksSeen?: readonly { readonly station: SiteCell; readonly robbed?: true }[]
  /** R377: how `BreachLevel.passing` goes. Absent: not yet, or it has none. */
  readonly passed?: PassingNight
  readonly part?: JeepWant
  /** 454: when he took it up: he has it before his eyes for a moment, as all that he takes. Absent: he has none, or since before 2026-12-27. */
  readonly partAt?: Tick
  /** R222: the town's gate is passed and the night is closing (GATE_LEAVE); it ends by itself. Absent: not passed. */
  readonly leaving?: GateLeave
  /** 05 rule 3: a member stepped in and died since the last raptor crouched to leap: the next window is longer. Absent: no. */
  readonly longerWindow?: true
  /** R97 (economy's ask, 2026-12-18 02:00Z): the tick contain was first chosen at the strongpoint; kept through reloads and choosing again. Absent: never chosen. */
  readonly containFrom?: Tick
  /** R97: the tick the contain failed (the player's death on the contain walk); kept through reloads. Absent: it has not failed. */
  readonly containFailed?: Tick
  /**
   * R135 (2) (the feel lane): the actors as they stood at the start of each of the last ticks, newest first, as many
   * as AMMO.trailSeconds holds; a round also meets an animal where it stood in them. Absent: none kept.
   */
  readonly shotTrail?: readonly (readonly Actor[])[]
  /** R54: the loud acts of the last tick, for the screen (a ring, a sound) and for the animals. */
  readonly noises: readonly Noise[]
  /** R51: the opening scene while `phase` is 'bunker'; null from the moment you pick the map up. */
  readonly opening: OpeningState | null
  /** R55: where each member with you stands, in `withYou`'s order; they walk your trail at a distance by themselves. */
  readonly party: readonly PartyMember[]
  /** R55: where you have walked lately, oldest first, a point a metre. On the one night a hunter may nose along it (animals/ends.ts); water, and what is off the ground, ends it. */
  readonly trail: readonly TrailPoint[]
  /** R44, R55: the companion clock. */
  readonly companion: CompanionClock
  /** R62: whether use was held last tick, so a press at a station's door counts once. */
  readonly useHeld: boolean
  /** E went down with nothing in reach of the hand and is held yet: it takes the first thing that comes to hand (acts/breach.ts). Absent: no such press. */
  readonly useEarly?: true
  /** What was shut and rattled under the hand in that press, the last of it. Absent: nothing. */
  readonly useRattled?: string
  /** E is down yet from what it was held for and is done, a dressing tied or a stove opened: it does nothing more until it is let go (acts/breach.ts). Absent: it may. */
  readonly useDone?: true
  /** What E, held, has been put to since it went down (breach/usable.ts `handIsAt`): by the same press his hand begins nothing else that is worked by holding it. Absent: nothing yet, or it is not held. */
  readonly useOn?: string
  /** Since when. */
  readonly useFrom?: Tick
  /** R42, R56: the map, from the moment you pick it up; null before. */
  readonly map: MapState | null
  /**
   * 05 rule 6: a pulled job's horn, calling the packs that were in its earshot one at a time: at `at`, `left`
   * blasts still to sound, the next at tick `next`. Absent: no horn sounding.
   */
  readonly horn?: { readonly at: Vec2; readonly left: number; readonly next: Tick; /** home/rooms: how far it carries; absent, a job's horn (JOB.earshotMetres). */ readonly metres?: number }
  /**
   * 05 rules 6 and 7 (asked by look, 21:54Z): the jobs pulled, in the order pulled, each with the packs its horn
   * called (its red lamps at the pull): the shelter's sockets fill in this order. Kept through a night begun again
   * (R131). Absent: none pulled.
   */
  readonly pulls?: readonly { readonly job: RelayId; readonly packs: number }[]
  /**
   * Round sixteen (stranger P: "the arrow flips left, right, behind at a barrier and fence for four minutes"): the
   * lead's place (`leadPlaceOf`) and the point of the way it last aimed at, held while the way past it is no more
   * than `JOB.leadHoldMetres` longer than the best way, so the lead does not flip between two ways round an obstacle.
   * Absent: no lead yet.
   */
  readonly leadHeld?: { readonly place: string; readonly via: Vec2 }
  /**
   * 05 rule 3 (the owner, 2026-12-19: "yes you can take a hit yourself."; two states and no bar, his side's reading):
   * you are hurt since tick `at`, by `by`: the next hit that lands brings a man's scene, or with no man left ends the
   * night. Mended in a lit station, or after YOU_HURT.mendQuietSeconds of quiet. Absent: well.
   */
  readonly hurt?: {
    readonly at: Tick
    readonly by: ActorId | 'headline' | 'fall' | 'door'
    /**
     * Round nineteen, step 4 (YOU_HURT.mendQuietFromMinded): the last tick an animal minded you (coming at you, or awake to
     * you) since the hurt; the quiet that mends counts from it. Absent: none has since `at`.
     */
    readonly mindedAt?: Tick
  }
  /**
   * Addendum 15, the coordinator's, reversible: after a hit that hurt you, `by` and its pack cannot land another until
   * tick `until` (YOU_HURT.spellSeconds), so the hurt is seen before anything else comes. Absent: no spell.
   */
  readonly spell?: { readonly by: ActorId | 'headline'; readonly pack: PackId | null; readonly until: Tick }
  /**
   * R181 (3): the tick of the first hurt of this save, when the view was told to show the first hurt's one line (the hurt
   * event's `first`). Kept through a lost night and a reload, so the line is shown once. Absent: never hurt yet.
   */
  readonly hurtTold?: Tick
  /** lane/pack, 2026-12-19: the night's fight, read in one place (src/core/breach/animals/pack.ts). Absent: today's, one hit one raptor. */
  readonly fight?: Fight
  /** Round twenty-four (Addendum 25, FLARE): the flares you carry. Absent: none. */
  readonly flares?: number
  /** Round twenty-four: the flare you threw last, while it burns (one at a time: a new one is the one that burns). Absent: none. */
  readonly flare?: Flare
  /**
   * lane/way, 2026-12-19 (R173 (1)): the night's way of finding the way out, read in one place (src/core/breach/mapNight.ts),
   * set only by the test door's `&way=map` (`withWay`). Absent: today's night, the lead and its marks, to the hash.
   */
  readonly way?: Way
  /** lane/way (src/contract/way.ts): the map's night's own state, present exactly when `way` is 'map'. */
  readonly mapNight?: MapNight
  /** home/rooms, 2026-12-22 (src/contract/room.ts): the zones' rooms, present exactly when `BreachLevel.rooms` is. */
  readonly rooms?: RoomsNight
  /** R294: his gondolas as they run tonight, in the order of `BreachLevel.own.lines`. Absent: he built none. */
  readonly cables?: readonly CableNight[]
  /** R326: his coasters as they stand or run tonight, in the order of `BreachLevel.own.coasters`. Absent: he built none. */
  readonly coasters?: readonly CoasterNight[]
  /** R351: his tunnels' glass as it is tonight, in the order of `BreachLevel.own.glass`. Absent: he has none. */
  readonly glass?: readonly GlassNight[]
  /**
   * R215 (2026-12-21): the quiet's clock (src/core/breach/animals/quiet.ts): the tick since which nothing has been near you
   * or awake to you, how many pairs the quiet has sent this night, and, in the last `QUIET_SENDS.aheadSeconds` before one
   * is sent, where you stood as they began: where it will be sent. Absent while `QUIET_SENDS` is off for the night.
   */
  readonly quiet?: { readonly since: Tick; readonly sent: number; readonly toward?: Vec2; /** R256: the place you have been about, and since when (PROWLERS.linger). */ readonly about?: { readonly at: Vec2; readonly since: Tick }; /** Where you were a few seconds ago, for which way you are walking (PROWLERS.visits). */ readonly walked?: { readonly at: Vec2; readonly since: Tick }; /** How many pairs in a row had no way to come. */ readonly missed?: number }
  /** 2026-12-23: what stirs in the night where nothing hunts near you, and its clock (src/core/breach/stirs.ts). Absent: any night but the one. */
  readonly stirs?: StirsState
  /** R377: after the last of the night's sensors, who has gone to the town, and the one that looks after them (breach/tide.ts). Absent: before it, and wherever it is not the last. */
  readonly tide?: TideNight
  /** R381: on a road that goes by an area of his that is shut tonight, the animal behind each such gate (breach/dear.ts). Absent: none has minded him yet. */
  readonly dears?: readonly DearNight[]
  /** R434: on a road, those of his own that are out there, how the field gates stand, and what he has come by (breach/field.ts). Absent: he has come by nothing of it yet. */
  readonly field?: FieldNight
  /** R389: the animals he is fond of by whose pens he has stood tonight, and what came of it (breach/atHome.ts). Absent: by none. */
  readonly homes?: readonly HomeNight[]
  /** R389: how far he is with what nobody asks of him here (`BreachLevel.unasked`). Absent: not touched. */
  readonly unasked?: UnaskedNight
  /**
   * 361, 387: since when none of his men has been heard of, since when it is quiet about him, and who of them has been, by roster place (breach/menHeard.ts). It is the night's and no area's: a road has no `rooms`, and
   * each leg goes on from the one before (journey/legs.ts `stepInto`). Absent: not asked yet.
   */
  readonly men?: { readonly since: Tick; readonly calm: Tick; readonly heard: readonly number[] }
  /** R413: what his men have said tonight of the animals they look after by day (breach/ofTheirs.ts). The night's and no area's, as `men`. Absent: nobody says anything of them, for the night began without it. */
  readonly theirs?: TheirsNight
  /** R389, 357: he has knocked on the pipe the knocks came from: when, and which of his men is in it, by roster place; null: nobody of his (breach/knocker.ts); `away`: it was on a leg before. Absent: not. */
  readonly pipe?: { readonly at: Tick; readonly by: number | null; readonly away?: true }
  /** R389, 407: the young one in the hatchery's hall, once he has come near it. Absent: he has not. */
  readonly young?: YoungNight
  /** R433: the feeding bottles of that hall, once he has taken one. Absent: he has not. */
  readonly bottles?: BottlesNight
  /** R389, 392: the last telephone he has lifted on this leg (breach/phone.ts). Absent: none. */
  readonly call?: CallNight
  /**
   * R439, 651: the telescope by a road he has looked through on this leg (breach/scope.ts): which of the leg's finds, how many times before, where its eyepiece is. While his eye is at it: since when, the blows he had by then, and
   * one of those that hunt that stood in plain sight from it, where it stood, and since when it comes for him. Absent: he has not.
   */
  readonly scope?: { readonly find: number; readonly nth: number; readonly eye: Spot; readonly hits: number; readonly since?: Tick; readonly hunter?: { readonly actor: ActorId; readonly at: Vec2; readonly facing: number; readonly comes?: Tick } }
  /** 392: the one thing of a night that stopped as he came to it, by its number among the leg's finds (journey/finds.ts); -1: on a leg before. Absent: none has yet. */
  readonly stopped?: number
  /** R424: the one tear in the cloud tonight (breach/moon.ts): since when, where the middle of its light lies half way through, and which way the moon stands (a yaw); `from` -1: it was on a leg before. Absent: not yet. */
  readonly moon?: { readonly from: number; readonly at: Vec2; readonly yaw: number }
  /** R371: how and since when the largest hunter of an area has been felt (breach/felt.ts), and where it was. Absent: not yet, or it has none. */
  readonly felt?: { readonly way: FeltWay; readonly since: Tick; readonly from: Vec2; /** It was to go by before him, and has set out to; and the seconds he has had it before him. */ readonly went?: true; readonly seen?: number; /** Held back: not to be shown again before then; and where he stood. */ readonly rests?: Tick; readonly held?: Vec2 }
  /** R231, R232: what each prowling pair knows of you, present exactly when `BreachLevel.prowl` is. */
  readonly prowl?: readonly PairMind[]
  /**
   * lane/no-screen, 2026-12-22 (R237, R238; src/contract/ownHands.ts): the night with nothing drawn over the picture, and its
   * revolver: your hands' own state, the one field that night is read from. Laid by `withFace` (src/core/breach/nightFace.ts),
   * which the one night calls. Absent: the night as it was, to the hash.
   */
  readonly hands?: HandsState
}

/**
 * R42, R56: the map in your hand, a picture of the builder's view of your park. Held up without a
 * break for `MAP.circleAfterSeconds`, a circle appears and closes in on where you are. What differs
 * from the park as built is written on it in blue ink as you first come within sight of it.
 */
export interface MapState {
  /** Seconds held up without a break; 0 while it is down. */
  readonly raisedSeconds: number
  /** The circle on the map, world metres, once it shows: centred where you stand, closing from `MAP.circleStartMetres` to `MAP.circleEndMetres`. */
  readonly circle: { readonly at: Vec2; readonly radiusMetres: number } | null
  /** The blue ink, oldest first. */
  readonly notes: readonly MapNote[]
  /** R81: a warning near you knocked it down; it stays down until you let go of the key. Absent otherwise. */
  readonly knocked?: true
  /** Asked by look (2026-12-17 15:40Z): true once you have raised it after the opening, so the screen stops saying how. Absent before. */
  readonly heldOnce?: true
}

/**
 * R56: what a note says. `fenceDown`: a loose animal's pen; `relayDead`: a relay still off;
 * `relayRestored`: a relay you turned on; `body`: where a member died; `brokenIn`: the command
 * center and, when its hatchery's packs are out, the lab; `wreck`: the viewing point of an
 * operations incident.
 */
export type MapNoteKind = 'fenceDown' | 'relayDead' | 'relayRestored' | 'body' | 'brokenIn' | 'wreck'

export interface MapNote {
  readonly kind: MapNoteKind
  readonly at: SiteCell
  readonly tick: Tick
}

/** R55: a member of the detail with you, where they stand and which trail point they walk to next. */
export interface PartyMember {
  readonly member: MemberId
  readonly at: Vec2
  readonly facing: number
  /** The `seq` of the trail point they walk to next. */
  readonly next: number
}

export interface TrailPoint {
  readonly seq: number
  readonly at: Vec2
  /** R372: a drop of his blood lies there. */
  readonly blood?: true
}

/**
 * R44, R55: while a member stands within a few metres of you and any animal can see you, `seconds`
 * runs; apart, it runs back. Past the first mark every animal that sees you is `warning` (it shadows
 * you and hisses); at the second every animal within a wide radius is `hostile` (`by: 'companion'`),
 * the clock starts again from nothing and `breaks` counts one. The first break's hit is a member's
 * to take as a life; from the second on, nobody takes a hit for you from an animal it made hostile.
 */
export interface CompanionClock {
  readonly seconds: number
  readonly stage: 'quiet' | 'warning'
  readonly breaks: number
  /**
   * R77: the member who stepped in at the first break, once they have: where they lie and the animals
   * that fall on them for `seconds` more. It stays (at 0 seconds) for the rest of the breach, so nobody
   * steps in again. Absent before (saves from before R77 have none).
   */
  readonly fallOn?: FallOn | null
}

/** R77: the animals that fall on the member who stepped in, where they lie, for `seconds` more. */
export interface FallOn {
  readonly at: Vec2
  /** Who stepped in and lies there (asked by look): set when the hit resolves, in the same tick. */
  readonly member?: MemberId
  readonly seconds: number
  readonly actors: readonly ActorId[]
}

/** R55: what the companion clock tells the animals this tick, from where you stand. */
export interface CompanionSignal {
  readonly stage: 'warning' | 'break'
  readonly at: Vec2
}

/** Things that happened during one tick, for sound, effects and the HUD. Not stored in state. */
/** What a round goes into where it ends. */
export type RoundIn = 'earth' | 'water' | 'stone' | 'wood' | 'metal'
/** 2026-12-24 (playtest far-2: three rounds and "no sign why"): a round's way in the world, `from` the eye to `at`; `in` null where it met a body or flew out of its range; `of` (R423): whose body. */
export interface RoundEnds { readonly from: Vec3; readonly at: Vec3; readonly in: RoundIn | null; readonly leaves?: Vec3; readonly of?: ActorId | 'headline' }

export type BreachEvent =
  /** `bigOne`: the round hit the big one (05 rule 8); `hit` is then null. */
  /** `gun`, `rounds` (lane/way): under the map's night, the gun that fired and the rounds left in it after; absent on today's night (the rifle). */
  /** `heavy` (lane/no-screen, R238): the .44 revolver's. */
  /** `ends`: on the one night, where it ended and in what, and the first leaves it went through: seen and heard there (RoundEnds). */
  /** `part` (R423): what of `hit` it met, where that is not its trunk. */
  | { readonly kind: 'shot'; readonly from: Vec2; readonly to: Vec2; readonly hit: ActorId | null; readonly part?: Grazed['where']; readonly bigOne?: true; readonly gun?: Gun; readonly rounds?: number; readonly heavy?: true; readonly ends?: RoundEnds }
  | { readonly kind: 'dryFire'; readonly heavy?: true }
  /** One that stands on an iron grate has you before its eyes in the tunnel under it, and growls down at you. */
  | { readonly kind: 'growlsDown'; readonly by: ActorId | 'headline'; readonly at: Vec2 }
  /**
   * lane/no-screen (R238): what your hands did this tick, for the ear: the hammer drawn back; the cylinder (or the rifle's
   * magazine, `gun`) out and shut, or let slowly to with nothing put in (`eased`); the fired cases dropped (`count`); a round pushed home; a lever's bar sticking and giving.
   */
  | { readonly kind: 'hands'; readonly did: 'cock' | 'open' | 'shut' | 'eased' | 'cases' | 'round' | 'turn' | 'stick' | 'give'; readonly gun: Gun; readonly count?: number }
  /** Water or rock that lets nobody through turns him back: as it begins. */
  | { readonly kind: 'turnedBack'; readonly by: 'water' | 'rock' }
  /** 2026-12-23: you got down, or up again (the one night), for the ear. */
  | { readonly kind: 'stooped'; readonly down: boolean }
  /** 494: he has begun to climb over something low that stands in his way (player.ts). */
  | { readonly kind: 'climbs' }
  /** 592: E tapped at what wants it held: his hand has had hold of it, and is off it again. */
  | { readonly kind: 'handSlips' }
  | StirEvent
  /** 2026-12-23: your hand on what looks as if it could be used and cannot (src/core/breach/locked.ts); `again`: not the first time. */
  | { readonly kind: 'tried'; readonly what: LockedThing['what']; readonly at: Vec3; readonly again?: true }
  /** lane/no-screen (R238): loose rounds or a carton taken by hand. */
  /** R333: a turn of a dressing round your arm, and its end pulled tight, which mends you. */
  | { readonly kind: 'binds'; readonly did: 'wind' | 'tight' | /** 608: his hand is in his coat for a dressing, and there is none. */ 'none' }
  /** R381: his hand lamp switched on or out by its key. */
  | { readonly kind: 'lamp'; readonly on: boolean }
  | { readonly kind: 'roundsTaken'; readonly what: LooseRounds['what']; readonly rounds: number; readonly at: Vec2 }
  /** `by` (asked by sound, 2026-12-18 20:31Z): your shot, or a member who stepped in (R123's scene ending). Absent: yours. */
  | { readonly kind: 'actorDown'; readonly actor: ActorId; readonly by?: 'you' | 'member' }
  | { readonly kind: 'packAlerted'; readonly pack: PackId }
  | { readonly kind: 'leap'; readonly actor: ActorId }
  /** A large animal starts its run at you (or a held one at you in its pen), from `at`. */
  | { readonly kind: 'charge'; readonly actor: ActorId; readonly at: Vec2 }
  /**
   * A large animal starts an attack that lands later, from `at` (the look lane's ask of 08:20Z: a stun
   * death with nothing on screen): the triceratops lowers its head before its charge, the stegosaurus
   * draws its tail back, the diplodocus lifts a foot.
   */
  | { readonly kind: 'windup'; readonly actor: ActorId; readonly at: Vec2; readonly attack: 'charge' | 'swing' | 'stamp' }
  /**
   * Asked by sound (2026-12-19 08:12Z, round eight step 5 (2)): a large animal's swing or stamp wound up and you were out of
   * its reach when it came: it lets you be and walks home to rest, without a blow. (A charge, once wound up, always runs.)
   */
  | { readonly kind: 'backedOff'; readonly actor: ActorId; readonly at: Vec2 }
  /**
   * Round eighteen (stranger S: "The triceratops showed nothing when I shot it, so I could not tell whether to fight it or
   * run"): a round struck a large animal, which the rifle does not stop (r81); it flinches where it stands, `at`, hit from
   * `from` (where you fired). Every hit raises one. The animal's mind is unchanged (whether a hit turns it is design round 5's).
   */
  | { readonly kind: 'flinch'; readonly actor: ActorId; readonly at: Vec2; readonly from: Vec2 }
  /** R423: a round went into the tail or a foot of one that would have fallen to it (Actor.grazed): it screams, where it stands. */
  | { readonly kind: 'grazed'; readonly actor: ActorId; readonly at: Vec2 }
  /** R80: `at` is where the animal stood as it landed, so the view can turn you to it. */
  /** `mapUp` (lane/way, R182 (6)): under the map's night, set when the map was up as it landed. */
  | { readonly kind: 'hit'; readonly hit: Hit; readonly by: ActorId | 'headline'; readonly at: Vec2; readonly you: { readonly at: Vec2; readonly yaw: number; /** The jeep he sat in. */ readonly jeep?: number }; readonly mapUp?: true }
  | { readonly kind: 'memberJoined'; readonly member: MemberId; readonly station: SiteCell }
  /** R51, R64: the opening's moments, for sound: the claw through the dome, the member taken, the raptor in, the door shut on it, the bite outside. */
  | { readonly kind: 'clawTear'; readonly at: Vec2 }
  | { readonly kind: 'grab'; readonly member: MemberId; readonly at: Vec2 }
  | { readonly kind: 'raptorDrop'; readonly at: Vec2 }
  /** R334: the set on the desk asks for the man just taken (`member`), in the voice of one of the others (`asks`). */
  | { readonly kind: 'deskAsks'; readonly member: MemberId; readonly asks: MemberId; readonly at: Vec2 }
  /** R334: its blow, that throws you on your back. */
  | { readonly kind: 'domeBlow'; readonly at: Vec2 }
  /** Its jaws have his arm in the gap of the bunker's door (OPENING_DOOR): he is hurt. */
  | { readonly kind: 'doorBites'; readonly at: Vec2 }
  /** `alone`: with nothing at it yet, what follows is still running down the tunnel; its blow on the leaf is heard as it comes (view/opening.ts). */
  | { readonly kind: 'doorSlam'; readonly at: Vec2; readonly alone?: true }
  | { readonly kind: 'chomp'; readonly at: Vec2 }
  /** R446: the man outside is taken, by his lamp; null: he is none of the detail. */
  | { readonly kind: 'eaten'; readonly member: MemberId | null; readonly at: Vec2 }
  /** R446: it has the player, in the room, in the tunnel or outside; the scene begins again. */
  | { readonly kind: 'openingTakes'; readonly at: Vec2; readonly by: SpeciesId; readonly taken: OpeningDeath }
  /** R54, R59, R61, R62: an actor's attention changed this tick (a pack's animals one event each), and why. */
  | { readonly kind: 'attention'; readonly actor: ActorId; readonly at: Vec2; readonly state: AttentionState; readonly by: ActorAttention['by'] }
  /** R54: a loud act this tick, where it was and how far it carries. */
  | { readonly kind: 'noise'; readonly noise: Noise }
  /** R72: a small one (a compy or gallimimus) that heard a loud act runs from it: who, where it stood, where the act was and what it was. One event an animal. */
  /** R77: at the first break a member steps in front of you, `at`, and takes the leap of `by`. */
  | { readonly kind: 'steppedIn'; readonly member: MemberId; readonly at: Vec2; readonly by: ActorId }
  | { readonly kind: 'scatter'; readonly actor: ActorId; readonly at: Vec2; readonly from: Vec2; readonly noise: NoiseKind }
  /** R62: a member you left waiting at a station's door. */
  | { readonly kind: 'memberWaits'; readonly member: MemberId; readonly station: SiteCell }
  /**
   * R80: `armed` whether you wake with a rifle; no rifle is heard by a player who has none. R129 (1)
   * (2026-12-18): `lost`, the member the death cost for good (his portrait crosses out as the view comes
   * back); R129 (2): `nightLost`, nobody was left: the night begins again at the door, whole.
   */
  | { readonly kind: 'reloaded'; readonly at: SiteCell | 'door'; readonly armed: boolean; /** With hands of his own: the gun in hand as he wakes, and whether there is a live round in it. */ readonly has?: { readonly gun: Gun; readonly live: boolean }; readonly lost?: MemberId; readonly nightLost?: true }
  /** R89: a truce pack (`LevelPack.truce`) on the route has noticed you: it lifts its head and looks at you for `seconds` from `at` toward `toward`, then eats. */
  | { readonly kind: 'animalLooks'; readonly pack: PackId; readonly at: Vec2; readonly toward: Vec2; readonly seconds: number }
  /** R89: after the bite, the large one of the pair lifts its head and looks at you for `seconds`, then eats: the truce, shown. */
  | { readonly kind: 'pairLooks'; readonly at: Vec2; readonly toward: Vec2; readonly seconds: number }
  /** No longer sent (05 step 4: no saves); kept while the view's sounds and captions name it. */
  | { readonly kind: 'saved'; readonly at: SiteCell }
  /** `rounds` what the rifle holds now; `taken` (asked by sound, 20:00Z) the rounds taken from this rack (absent only in events made before it). */
  | { readonly kind: 'refilled'; readonly rounds: number; readonly taken?: number }
  | { readonly kind: 'holdProgress'; readonly share: number }
  /** No longer sent (05 step 5: `jobPulled` in its place); kept while the view's sounds and markers name it. */
  | { readonly kind: 'relayOn'; readonly relay: RelayId; readonly horn: boolean }
  /**
   * 05 rule 6 (asked by sound, 20:00Z; look draws the sockets from `done` and `needed`): the tick a job's pull
   * completes. `at` its lever; `packs` the red lamps it showed, the packs its horn now calls one at a time (0:
   * the horn calls nothing, the first job's always); `done` the sockets filled now, `needed` K.
   */
  | { readonly kind: 'jobPulled'; readonly job: RelayId; readonly at: Vec2; readonly packs: number; readonly done: number; readonly needed: number; /** home/rooms: the job is a zone's sensor (LevelRelay.zone): it has events of its own. */ readonly zone?: number }
  /** 05 rule 11 (asked by sound): the last socket is filled and the shelter's door opens; `at` the shelter. Sent with `doorOpen`. */
  | { readonly kind: 'lastSocket'; readonly at: Vec2 }
  | { readonly kind: 'doorOpen' }
  /** R90: use pressed at the strongpoint's door while it is barred: a locked door. */
  | { readonly kind: 'doorBarred' }
  /**
   * R95(d): use pressed at the door of a refuge with no power, or inside one, and entering one (it saves
   * all the same: a dead click and its dead lamp's blink). `relay`: the relay it waits for (R74, R95(a)),
   * null for a station dark from the start (R60) or a command center you did not sit in (R39).
   */
  | { readonly kind: 'stationDead'; readonly station: SiteCell; readonly relay: RelayId | null }
  /** R95(d): use pressed at a relay that is already on. */
  | { readonly kind: 'relayAlreadyOn'; readonly relay: RelayId }
  /** R95(d): use pressed inside a lit station, whose rack you emptied coming in (it refills each time you come in, r83). */
  | { readonly kind: 'rackEmpty'; readonly station: SiteCell }
  /**
   * Round twenty (R95(d): nothing answers use with nothing): use pressed at a rack that holds rounds with the rifle full.
   * Nothing is taken and the rack keeps them; it is heard as a refusal.
   */
  | { readonly kind: 'rifleFull'; readonly station: SiteCell }
  /** R151: the opening is over and the dead man's rifle is in your hands with `rounds`, the map with it; no key was asked. */
  | { readonly kind: 'armed'; readonly rounds: number }
  | { readonly kind: 'rollCall'; readonly lines: readonly string[] }
  | { readonly kind: 'headlineCall'; readonly from: Vec2 }
  /**
   * 05 rule 8: the big one heard a horn (from the second socket on) or the siren and calls as it comes, from `from`;
   * how loud says how far (BIG_CALL). Sound's ask of 20:00Z. `headlineCall` goes with it until sound maps this.
   */
  | { readonly kind: 'bigOneCalls'; readonly from: Vec2 }
  /**
   * Round twenty-one (the quiet wait: a dry player who waits out the big one at the shelter's door waits about 50 s with
   * nothing saying why it works): the big one has given up where it was called (its search at a horn, or its wait at the
   * shelter's door after the siren) and goes home, from `from` toward `home` (its pen's middle). Once a giving up.
   */
  | { readonly kind: 'bigOneLeaves'; readonly from: Vec2; readonly home: Vec2 }
  /**
   * R139 (2026-12-19): no hit comes with nothing before it. A striker that has not stood in your frame for a second
   * lately tells where it is (sound places it at `at`, look marks that edge of the screen) at least
   * STRIKE_WARNING.tellSeconds before its hit may land. The oracle's name and shape (asks/gameplay.md 00:28Z), with
   * look's and sound's `inSeconds` (01:10Z, 01:25Z): the least seconds until the hit may land (it lands then or later,
   * or not at all). Who it lands on is chosen as it lands (a man may step in), so the event does not say.
   */
  | {
      readonly kind: 'tell'
      readonly by: ActorId | 'headline'
      readonly at: Vec2
      readonly inSeconds: number
      /**
       * R177, R182 (1): this is the growl every bite comes after, from where the animal stands, turned to you: `seen`, it was
       * in your view as it growled, and `inSeconds` is the least its bite waits (ANIMAL_UNSEEN: longer unseen). Absent:
       * the rule before R182 (`ANIMAL_UNSEEN.walksIntoView`), R139's tell from out of your frame.
       */
      readonly seen?: boolean
    }
  /** 05 rule 3, Addendum 15: a hit landed on you while you were well: you are hurt (BreachState.hurt). `at`: where it struck from. No man is spent. */
  | {
      readonly kind: 'hurt'
      readonly by: ActorId | 'headline'
      readonly at: Vec2
      /**
       * R181 (3): the first hurt of this save: the view shows its one line now ("You are hurt. One more hit kills you. A lit
       * station mends you.", the coordinator's words), once (BreachState.hurtTold). Absent: not the first.
       */
      readonly first?: true
      /** R182 (6): the map was up as it landed (lane/way: under the map's night). Absent: down. */
      readonly mapUp?: true
    }
  /** 05 rule 3, Addendum 15: you are well again: in a lit station ('station'), or after YOU_HURT.mendQuietSeconds with nothing landing ('quiet'). */
  | { readonly kind: 'mended'; readonly why: 'station' | 'quiet' }
  /**
   * 05 rule 3 (the owner, 2026-12-19: "there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on him
   * instead. Both die"): a hit that would have killed you, hurt, is taken by `member` in one scene in front of you, raised
   * on the hit's tick (with its 'hit' event). `by` turns from you to him. `at`: where both go down (the Hit's fell), in
   * front of you. `from`: where he runs in from, by what the ground allows (left or right: a run of SAVE.runMetres to that
   * side of `at` is open; behind: SAVE.behindMetres open behind you); `shotFrom`: where he fires from as it begins, out of
   * the frame. `clear`: metres open from where you stand, left, right, ahead and behind as you look (to
   * SAVE.clearCapMetres), for the scene's staging to choose its sequence by. `downInSeconds`: until both are down.
   * `sceneSeconds`: nothing else lands on you until it ends. `stunSeconds`: a large animal or the big one is not killed but
   * stunned this long where it met him (then rises, damaged); absent for a pack hunter, which dies with him.
   */
  | {
      readonly kind: 'guardSaves'
      readonly member: MemberId
      /** R372: he took this bite for you, and the wound you had is still to be seen to. */
      readonly hurtStill?: true
      readonly by: ActorId | 'headline'
      readonly at: Vec2
      readonly from: 'left' | 'right' | 'behind'
      readonly shotFrom: Vec2
      readonly clear: { readonly left: number; readonly right: number; readonly ahead: number; readonly behind: number }
      readonly downInSeconds: number
      readonly sceneSeconds: number
      readonly stunSeconds?: number
      /**
       * Round eighteen (stranger S: "Each death landed as bookkeeping, not loss"; R154: a hit lands only from a striker
       * that stood in your frame its last second): where the striker stands as the scene begins, world metres, and
       * its bearing off your look, degrees (negative left, inside the frame's half-width): the scene starts at it. Always set by the rules; optional only for hand-made events in tests and pages.
       */
      readonly striker?: { readonly at: Vec2; readonly bearingDegrees: number }
    }
  | { readonly kind: 'strikeStart'; readonly from: Vec2 }
  /** 05 rule 8: `turned`, three hits turned the big one home; `member`, a man stepped in and his shot stunned it; `hurt`, its hit hurt you and it goes home. */
  | { readonly kind: 'strikeEnd'; readonly why: 'lostSight' | 'underground' | 'station' | 'member' | 'turned' | 'hurt' }
  /** Round twenty-four (Addendum 25): you threw a flare; it lands at `at` and burns `seconds` (red: look draws it, sound lights it). */
  | { readonly kind: 'flareThrown'; readonly at: Vec2; readonly seconds: number }
  /** Round twenty-four: a rack gave you flares (`count`, now `carried`). */
  | { readonly kind: 'flaresTaken'; readonly count: number; readonly carried: number }
  /**
   * Round twenty-four (sound's 00:11Z): a growl (`tell` with the same `by`) ended with no bite of its own: gone stale, spent
   * by another's bite, gone while you were in a refuge longer than `ANIMAL_UNSEEN.growlHoldsSeconds`, or the animal gave you
   * up. Not raised when it dies (`actorDown`). In a tick where the same animal growls again, it comes before that `tell`.
   * `at`: where it stands.
   */
  | { readonly kind: 'strikeOff'; readonly by: ActorId | 'headline'; readonly at: Vec2 }
  | { readonly kind: 'footstep'; readonly stance: Stance }
  /**
   * Sound's ask (2026-12-19T03:40Z; stranger M ran in place at the lake's edge "with no bump or sound"): the input asked to
   * move and the player made less than half the step, `against` the water's edge or anything solid; at most once per
   * PLAYER.strideMetres of asked travel. Round twenty-one (sound's 17:39Z): `blocker`, the kind of the nearest thing that
   * stopped it (absent when none has a kind).
   */
  | { readonly kind: 'blocked'; readonly stance: Stance; readonly against: 'water' | 'solid'; readonly blocker?: BlockerKind; /** R213: the town's gate, walked into while it is locked. */ readonly locked?: true }
  /** `town`: down in its street, among whoever is left (R355), where no music tells him what to feel. */
  | { readonly kind: 'ended'; readonly ending: 'contain' | 'escape'; readonly town?: true }
  /**
   * R97: the contain has failed: you died on the contain walk, with nobody of the detail left to take the
   * blow. Once a night, at the moment of the death (`at`, where you fell). Contain is not offered again;
   * the night ends in escape. Its finish is `ended` with `ending: 'contain'`.
   */
  | { readonly kind: 'containFailed'; readonly at: Vec2 }
  /** lane/pack, 2026-12-19: the second fight's four (PackEvent, at the end of this file), asked as BreachEvents by sound 13:18Z. */
  | PackEvent
  /** lane/way, 2026-12-19: the map's night's events (src/contract/way.ts), sent only under it. */
  | WayEvent
  | RoomEvent
  /** R232: what a prowling pair does that is seen and heard, sent only under `&night=one`. */
  | ProwlEvent
  | CableEvent
  | JeepEvent
  | UnaskedEvent
  | BottleEvent
  | FindEvent
  | CoasterEvent
  | GlassEvent
  /** R294: you came down off a height that hurts, so many metres: hurt as by a bite, and nobody can take it for you. */
  | { readonly kind: 'fell'; readonly at: Vec2; readonly metres: number }
  /** You came down off an edge, `metres`, hurt by it or not: heard and felt. */
  /** A hunter takes an edge so high in one bound, up it or `down`: its claws leave the stone at `at`, and it lands. */
  | { readonly kind: 'bounds'; readonly actor: ActorId; readonly at: Vec2; readonly metres: number; readonly down: boolean }
  /** R371: his foot has found the lip of a drop: he checks, and stones go down. */
  | { readonly kind: 'brink'; readonly at: Vec2 }
  /** R371: a large animal walked on into him and has shouldered him aside. */
  | { readonly kind: 'shouldered'; readonly by: SpeciesId; readonly at: Vec2 }
  | { readonly kind: 'landed'; readonly at: Vec2; readonly metres: number; /** Into water. */ readonly wet?: true }
  | RoomsEvent

// ---------------------------------------------------------------- the seam between breach-core and breach-animals

/**
 * One tick of the animals and the headline, as the breach tick asks for it. breach-core owns the
 * player, the detail, stations, relays and saves; breach-animals owns `stepAnimals`. Neither
 * reaches into the other's fields: the animals read the player and return the hits that would land.
 */
/** R372: what those that know his gun go by, beside their own eyes and ears: whether his hands are at something they cannot leave in a blink (his gun open, the other coming up, a dressing); where whoever goes through this ground comes by; and what stands in the light. */
export interface Learned {
  readonly busy: boolean
  readonly ways: () => readonly Vec2[]
  readonly lit: (at: Spot) => boolean
}

/** R431: what the same ones go by on a night on which they come again: he has his hands full (a wheel, his gun open, a dressing); his lamp burns; and fewer of them than four are on their feet on this ground. */
export interface SameOnes { readonly hands: boolean; readonly lamp: boolean; readonly few: boolean; /** The pairs of which one is left, and there is another such of its kind for it to go to: it does that first. */ readonly seekers: ReadonlySet<PackId> }

export interface AnimalTickInput {
  readonly tick: Tick
  /** Absent: a night from before R431, or no journey. */
  readonly same?: SameOnes
  readonly player: PlayerState
  /** R351: his tunnels' glass as it is. Absent: he has none. */
  readonly glass?: readonly GlassNight[]
  /** Where the player fired from this tick, or null; fodder notices a shot within 3 cells (table 3.7). */
  readonly shotFrom: Vec2 | null
  /** The actor the shot hit, if any; breach-core resolves the ray, breach-animals the damage. */
  readonly shotHit: ActorId | null
  /** R423: what of it, where that is its tail or a foot. Absent: its trunk, or nobody was hit. */
  readonly shotPart?: Grazed['where']
  /** R54: the loud acts this tick (a shot, a sprint's footfalls, a relay's hold starting, a station door). */
  readonly noises: readonly Noise[]
  readonly actors: readonly Actor[]
  /** R377: those that are gone from this ground: nothing steps them (breach/tide.ts). Absent: none. */
  readonly out?: ReadonlySet<number>
  readonly attention: readonly ActorAttention[]
  readonly headline: HeadlineState
  /** 05 rule 8: the round fired this tick hit the big one. Absent: it did not. */
  readonly shotBigOne?: true
  /** Cells the player walked this tick above ground outside stations: a large animal rests until you have walked on (05 rule 9). */
  readonly walkedCells: number
  /** R74: true until the player has the rifle. Absent: armed. */
  readonly unarmed?: boolean
  /** R30: the player stands in the door's grace; no pack notices, stalks or leaps at them. */
  readonly doorGrace: boolean
  /** 05 rule 3: a member died since the last raptor crouched: its window is `FODDER.pounce.afterManSeconds` longer. Absent: false. */
  readonly longerWindow?: boolean
  /**
   * 05 rule 4 ("back off and it settles", actors' ask of 19:52Z): where you stood at the tick's start. A pack's sight
   * clock runs back while you move away from it, seen or not. Absent: as if you stood still.
   */
  readonly from?: Vec2
  /** home/rooms: the zones' state (BreachState.rooms). Absent: a night without them. */
  readonly rooms?: RoomsNight
  /** R59: the player stands in a powered lamp's light (a lamp of a relay that is on, R57): hunters see them from farther. */
  readonly lit: boolean
  /** R232: each prowling pair's mind as the last tick left it, and what you did this tick that can be heard. Absent without `&night=one`. */
  readonly prowl?: readonly PairMind[]
  readonly sounds?: readonly MadeSound[]
  /** R372 (animals/learned.ts): so many of theirs lie by his gun tonight that the others know it. Absent: they do not. */
  readonly learned?: Learned
  /** R375: something of theirs has fallen to his gun lately (animals/ducks.ts). */
  readonly wary?: true
  /** R401: how many shots that hit nobody he has fired of late, before this tick. Absent: none. */
  readonly bangs?: number
  /** R372: which area of the night this is, the first 1; on a road the one he comes from. Absent: a night on one park. */
  readonly area?: number
  /** 266 (animals/knowsHim.ts): he carries a gun and has hurt nothing with it all night (R401: that it has spoken is no matter). Absent: he has, or it is no night with his own hands. */
  readonly quiet?: true
  /** The way he has walked lately (BreachState.trail), as a hunter's nose has it (animals/ends.ts). */
  readonly trail?: readonly TrailPoint[]
  /** R294: the cabins of his gondola whose motor runs, or that hang dead (animals/follows.ts). Absent: he built none. */
  readonly hums?: readonly Hum[]
  /** R340: the jeep whose motor runs, or that has just stopped for good (src/core/journey/jeepCalls.ts). Absent: none is heard. */
  readonly motor?: Motor
  /** R430: he sits still behind the shut door of a car that does not go (journey/shutCar.ts): no eye finds him, and nothing large minds him. */
  readonly shutIn?: true
  /** R326: his coasters' trains, out or home (animals/alongside.ts). Absent: he built none. */
  readonly trains?: readonly Rumble[]
  /** R389: those at home that go to their fence for him, who stands there quietly (breach/atHome.ts). Absent: none does. */
  readonly homes?: readonly HomePlace[]
  /** R402: the large animal of a pen that comes under the cabin that hangs over its ground, and where that hangs (breach/underChair.ts). Absent: none does. */
  readonly chair?: { readonly actor: number; readonly at: Vec2 }
  /** R220: the same as the picture shows it, in the light of a lamp that burns, asked by the map's night's big one alone. Absent: `lit`. */
  readonly inLight?: () => boolean
  /** R381: his hand lamp burns, and this is the way he points it (as PlayerState.yaw): to whom it shines on he stands in light. Absent: none burns. */
  readonly beam?: number
  /**
   * 05 rule 3: a man's scene is playing (SAVE.sceneSeconds from his hit): nothing lands on you (a leap is spent
   * beside you, the headline does not strike). Absent: false.
   */
  readonly shielded?: boolean
  /** 05 rule 3, Addendum 15: what a hit that lands this tick does: hurts you (well), brings a man's scene (hurt, a man with you), or ends the night. Absent: 'hurts'. */
  readonly landing?: 'hurts' | 'saves' | 'kills'
  /** Addendum 15: the striker and pack that hurt you, which cannot land another until `until` (BreachState.spell). Absent: none. */
  readonly spell?: BreachState['spell']
  /**
   * Round twenty (look's 14:57Z, R139): the posts standing on the night's ground as the view draws them (walk lamps,
   * station lamps, battery banners: src/core/breach/cover.ts), asked for only when the frame test needs them. An animal
   * a post covers from your eye is not in your frame. Absent: nothing covers.
   */
  readonly cover?: () => readonly Vec2[]
  /**
   * Round twenty (actors' 14:38Z): a man's scene is playing (`shielded`): where he is (Hit.fell) and the striker's pack
   * (null for a large animal or the big one). That pack and any hunter near you give way (SCENE_HOLD). Absent: none.
   */
  readonly scene?: { readonly man: Vec2; readonly pack: PackId | null }
  /** Round twenty-four (Addendum 25): a flare burning (BreachState.flare). Absent: none. */
  readonly flare?: Flare
  /**
   * R182 (1), 08 section 10.1 rule 7: the tick the last bite landed (a hurt, or a hit on a man or on you). For
   * `ANIMAL_UNSEEN.restSeconds` after it nothing starts in, and a growl from before it is spent. Absent: none yet.
   */
  readonly lastBite?: Tick
  /**
   * R182 (1), rule 7: the player is in something they cannot break off (the waking after a death, boarding the helicopter):
   * nothing growls or bites. Absent: false.
   */
  readonly helpless?: boolean
  /** The one night: your hands are on a hatch's wheel, and one bite now would not be the end of you (PROWLERS.hunt.busy). */
  readonly busy?: true
}

export interface AnimalTickResult {
  readonly actors: readonly Actor[]
  readonly attention: readonly ActorAttention[]
  readonly headline: HeadlineState
  /** R232: each prowling pair's mind after this tick (`AnimalTickInput.prowl`). Absent without `&night=one`. */
  readonly prowl?: readonly PairMind[]
  /** Lethal hits that land this tick (r84). breach-core gives each to a member or the player. */
  readonly hits: readonly { readonly by: ActorId | 'headline'; readonly at: Vec2; readonly cause: Cause; readonly large: boolean }[]
  readonly events: readonly BreachEvent[]
  /** R351: their blows on the glass he is in. Absent: none. */
  readonly blows?: readonly GlassBlow[]
}

/**
 * lane/pack, 2026-12-19 (the second fight, notes/design/round-6/pack.md): what a turned pair does, for the view and the sound
 * to hang on.
 * `packWounded`: a round met it before its leap and it lives, hurt (Actor.damaged). `packRuns`: its pair turns from you and
 * runs, because one was wounded or killed, or it saw that happen near you (`saw`). `packFollows`: it keeps its distance in
 * view and follows (after running, or falling back after coming in). `packRises`: easy prey, the rifle empty or you hurt:
 * the followers that see you rise at once, and come after their warning. R162 (1): `packCries`, a pair hunter whose mate your
 * round killed cries where you see it (it has stood a second in your frame), its warning begun; `packComes`: a pair that
 * rose (on easy prey) or cried (`avenge`) comes in, its warning shown, and the hunt's rules take it. Emitted by the breach tick (src/core/acts/breach.ts)
 * from `packEventsOf(before, after)` (src/core/breach/animals/pack.ts), which names them from the state's changes
 * (Actor.turned, its `since` the tick; Actor.damaged). Only under the second fight.
 */
export type PackEvent =
  | { readonly kind: 'packWounded'; readonly actor: ActorId; readonly at: Vec2 }
  | { readonly kind: 'packRuns'; readonly pack: PackId; readonly at: Vec2; readonly why: 'wounded' | 'killed' | 'saw' }
  | { readonly kind: 'packFollows'; readonly pack: PackId; readonly at: Vec2 }
  | { readonly kind: 'packRises'; readonly pack: PackId; readonly at: Vec2; readonly why: 'empty' | 'hurt' }
  | { readonly kind: 'packCries'; readonly pack: PackId; readonly actor: ActorId; readonly at: Vec2 }
  | { readonly kind: 'packComes'; readonly pack: PackId; readonly at: Vec2; readonly why: 'avenge' | 'empty' | 'hurt' }
  /** R167 (1): a following pair a station's door refused twice running gives you up (`Turned.phase` 'quit'): it stands, then turns and goes. */
  | { readonly kind: 'packGivesUp'; readonly pack: PackId; readonly at: Vec2 }
