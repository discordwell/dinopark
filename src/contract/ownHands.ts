/**
 * lane/no-screen, 2026-12-22 (R237, R238; the owner: "You don't ever get a GUI when you're in 1st person mode as the park
 * founder. Yes this means you have to count bullets. I'm inclined to say that your pistol is a dirty harry magnum
 * revolver."). What the player's own hands do this frame, as shares and seconds and never as a clip, so the hands can be
 * between any two things: the rules and the view write it (src/core/view/ownHands.ts), the art poses it
 * (src/assets/looks/brochure/ownHands.ts), and nothing else on the screen says any of it.
 *
 * Eye space: the camera's own (x right, y up, -z ahead), metres, the eye at the origin.
 */
import type { PenId, SiteCell, Tick } from './ids.ts'
import type { Vec3 } from './view.ts'
import type { Gun } from './way.ts'
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'

/** What a chamber of the cylinder holds: a round, a fired case, or nothing. */
export type Chamber = 'live' | 'spent' | 'empty'

/** What the free hand does at the thing it goes out to: closes on a bar and pulls it down, turns a wheel, goes round with a knob or a crank's handle (`at` is where that is now), picks up, presses. */
/** `arm`: on his own other forearm, wherever `at` is. */
export type Grip = 'arm' | 'lever' | 'wheel' | 'crank' | 'take' | 'press' | /** R389: his open palm held out, a treat on it. */ 'offer' | /** 555: laid on the edge of what holds him, his weight on it: E does nothing there. */ 'lean' | /** R447: flat on a push plate, and in with it. */ 'push' | /** R447: round the edge of a terminal's casing and in behind it, where nobody sees it: `at` is his wrist, and `behind` and `across` say how it lies. */ 'behind'

/** The free (left) hand gone out toward a thing it can use. */
export interface Reach {
  readonly grip: Grip
  /** The point of the thing the palm goes to, eye space. It may be farther than an arm: the hand then stops short on the line to it. */
  readonly at: Vec3
  /** How far out the hand is: 0 out of the frame, 1 on the thing (or as near as an arm goes). */
  readonly share: number
  /** The world's up, eye space: a bar lies as it lies, however he looks at it. Absent: he looks level. */
  readonly up?: Vec3
  /** How far the thing has gone under the hand, 0 to 1, while it works it; null while it only waits there, open. */
  readonly done: number | null
  /** How hard it fights back now, 0 to 1: the wrist shakes, the arm strains. */
  readonly strain: number
  /** 445: it tries a wheel by itself and is not strong enough: `grip` how far shut on the rim, `slip` how far slid off it, `pull` how far it has drawn it, each 0 to 1. Absent: it only waits, or works it. */
  readonly tries?: { readonly grip: number; readonly slip: number; readonly pull: number }
  /** 531, on a wheel: how far from `at`, its hub, the hand has its rim, metres; `done` is then its turns, and the hand goes with it. Absent: a small one's. */
  readonly rim?: number
  /** With `rim`: the way across that wheel, level and to his right, a unit long, in the frame `at` is in: seen aslant, a hand gone round it as if it faced him was a hand's width off it. Absent: it faces him. On a crank: the line its
   * handle lies along, which the fist closes round. */
  readonly across?: Vec3
  /** Half as thick as the bar, the rim or the handle is that the hand closes round at `at`, metres; `across` is then the line it lies along. Absent: a thin one, or none. */
  readonly half?: number
  /** R447, with `across` (there the way along the wall to his right): how far his hand has gone round behind the casing, 0 to 1; and the way to that wall, level, a unit long, in the frame `at` is in. */
  readonly behind?: { readonly in: number; readonly into: Vec3 }
}

export interface OwnHands {
  /** The gun in the right hand; null before the guard post. */
  readonly gun: 'revolver' | 'rifle' | null
  /** How far the gun and its hand are in the frame: 0 below it (the map is up, or the guns are changing hands), 1 in hand. */
  readonly drawn: number
  /**
   * 0 at the hip, 1 at the eye. At 1 with `aim` nothing the top of the front sight stands exactly on the view's middle,
   * level in the rear notch, straight ahead (-z) of the eye: that line is where the round goes.
   */
  readonly raised: number
  /** R271: the gun still on its way from where it lay (eye space; `turn` its pitch, yaw and roll): `share` 0 there, 1 in the hand. Absent: in the hand. */
  readonly lies?: { readonly at: Vec3; readonly turn: readonly [number, number, number]; readonly share: number }
  /** Where the gun points off the view's middle, radians, about the eye: `yaw` turns left, `pitch` up. The rules' own sway, pull and kick: at the eye the sights show it as it is; at the hip it is only felt. */
  readonly aim: { readonly yaw: number; readonly pitch: number }
  /** The hammer: 0 down, 1 cocked. */
  readonly hammer: number
  /** The trigger drawn back, 0 to 1 (a double-action pull lifts the hammer and turns the cylinder with it). */
  readonly trigger: number
  /** Chambers the cylinder has turned since the night began. */
  readonly turned: number
  /** How far it stands turned on from where `chambers` has it, in chambers: 1 with the hammer back, between as it is pulled or turned by hand, below 0 as it is turned back. */
  readonly turn: number
  /** The six in the order they come up: the first comes under the hammer at the next fall, and, the cylinder open, is the one before his thumb. The last is under the hammer now. */
  readonly chambers: readonly Chamber[]
  /** Seconds since the last shot (flash, smoke, the hands' own give on top of `aim`), or null long after. */
  readonly shot: number | null
  /** The cylinder swung out and held up to be looked into, both hands on the gun: 0 shut, 1 open with the six chambers' mouths and rims facing the eye. */
  readonly open: number
  /** It is being shut, his left hand pressing the cylinder home. Absent: it is not. */
  readonly shuts?: true
  /** Something near is after him that he knows of, and his hands at the open gun shake by a hair. Absent: nothing is. */
  readonly shakes?: true
  /** What the left hand does at the open cylinder: strikes the rod and goes to the coat for rounds, or brings one to the chamber before his thumb, home at share 1. Null: it only holds it. */
  readonly loading: { readonly of: 'cases' | 'round'; readonly share: number } | null
  /** Loose rounds lying in the left palm while the cylinder is open, the one between his fingers with them. */
  readonly palm: number
  /** Where fired cases have fallen from the cylinder, near enough to be seen, and how long ago: the floor under him then (the world's), the way he faced, and the chambers they stood in. Absent: none. */
  readonly cases?: readonly { readonly id: number; readonly at: Vec3; readonly yaw: number; readonly seconds: number; readonly from: readonly number[] }[]
  /** The rifle's magazine: `out` 0 seated to 1 held up beside the gun to be looked at, its slot showing brass for `rounds` of `holds`, in the gun as well: none in an empty one. Null: no rifle in hand. */
  readonly magazine: { readonly out: number; readonly rounds: number; readonly holds: number } | null
  readonly reach: Reach | null
  /** R340: in a jeep, where his two hands hold its wheel (eye space), `share` 0 on their way to 1 on it; `key`: the right one is at the key and turns it. Absent: he drives nothing. */
  readonly wheel?: { readonly left: Vec3; readonly right: Vec3; readonly share: number; readonly key: boolean; /** Half as thick as that is, metres. */ readonly half: number; /** The world's up, eye space; absent: he looks level. */ readonly up?: Vec3; /** The way it runs under each hand; absent: one straight bar through both. */ readonly ways?: { readonly left: Vec3; readonly right: Vec3 } }
  /** Seconds since the free hand closed on something it took, and what: it comes back toward the coat with it. Null: nothing taken lately. */
  readonly took: { readonly seconds: number; readonly what: Taken; readonly rounds: number; /** 430: not taken: his own, out of his coat, to see that he has one. */ readonly own?: true } | null
  /**
   * R433: a feeding bottle in his free hand, the gun down meanwhile: how many of its parts have milk in them, seconds since he took it; and, held out, where its teat is and the way it points, a unit long or so (eye space),
   * and how far out it is, 0 as he carries it to 1. Absent: he has none.
   */
  readonly bottle?: { readonly parts: number; readonly took: number; readonly held?: { readonly at: Vec3; readonly way: Vec3; readonly share: number } }
  /** R447: a fistful of wires, torn out behind a terminal so many seconds ago, there (eye space): before his eyes, and let fall. Absent: none. */
  readonly torn?: { readonly seconds: number; readonly at: Vec3 }
  /** R381: the hand lamp at the strap of his coat: whether it burns, and seconds since its key was pressed (his left hand is at it for a moment); `asks`: its key is still to be told. Absent: he has none. */
  readonly lamp?: { readonly on: boolean; readonly seconds: number; readonly asks: boolean }
  /** R404: the key that winds the dressing in his coat round his arm is told him now, for the first time he is hurt with one and quiet enough to use it. Absent: not. */
  readonly asks?: true
  /** A dressing wound round the right forearm by the left hand, 0 to 1 (the gun is away meanwhile); null: none being wound. */
  readonly binding: number | null
  /** It is on: the right sleeve wears it. */
  readonly bound: boolean
  /** 624: it is round it but for its last pull, for which he let go too soon. Absent: not. */
  readonly nearly?: true
  /** The walk under the hands: metres walked in all (the gait's phase, a step each 0.8 m) and how. */
  readonly walk: { readonly metres: number; readonly pace: 'still' | 'walk' | 'run' | 'crouch' }
  /** Metres before his eye to what his gun would be in if he held it out (breach/gunRoom.ts): he draws it in. Absent: there is room. */
  readonly ahead?: number
  /** How far down you are, 0 on your feet to 1 crouched: the gun is drawn in low and laid over, moving or still, so that one look at it says which. */
  readonly low: number
  /** The night's own seconds, for what never stops: a breath, a tremble. */
  readonly seconds: number
  readonly hurt: boolean
  /** Fired from the hip a moment ago: how far off the look the barrel is, radians, as far as it still is. Absent: not. */
  readonly flew?: { readonly yaw: number; readonly pitch: number }
}

/** What the free hand goes out to, as the view has it: where in the world, before the screen turns it into eye space. */
export type WorldReach = Omit<Reach, 'share'>
/** The hands as the view writes them (`FirstPersonView.hands`): the screen eases the free hand out and turns its place into eye space. */
export type OwnHandsView = Omit<OwnHands, 'reach' | 'bottle'> & { readonly reach: WorldReach | null; readonly bottle?: Omit<NonNullable<OwnHands['bottle']>, 'held'> & { readonly held?: { readonly at: Vec3; readonly way: Vec3 } } }

// ---------------------------------------------------------------- the rules' side (src/core/breach/ownHands.ts)

/** The hands' own state under the night with no screen (`BreachState.hands`, present exactly there). */
export interface HandsState {
  /** The revolver's six, in the order they come up. As many are 'live' as the revolver has rounds (`BreachState.rounds` in hand, `MapNight.holstered.rounds` slung). */
  readonly chambers: readonly Chamber[]
  /** Chambers the cylinder has turned in all. */
  readonly turned: number
  /** Loose .44 rounds in the coat. */
  readonly loose: number
  /** 0 at the hip, 1 at the eye. */
  readonly raised: number
  /** Seconds it has stood at the eye with nothing pulled: the thumb cocks it (REVOLVER.cockAfterSeconds). */
  readonly steady: number
  /** The hammer, 0 down to 1 cocked. */
  readonly hammer: number
  /** A double-action pull under way: ticks since it began. Absent: none. */
  readonly pull?: number
  /** A press that waits for the gun to be ready (`PlayerState.fireHeld`): since when, and where he looked as he pressed. Absent: none does. */
  readonly kept?: { readonly since: Tick; readonly yaw: number; readonly pitch: number }
  /** How much your walking stirs them, 0 standing to 1 walking, eased. */
  readonly stir: number
  /** Where the kick still has the sights, radians, yaw left and pitch up. */
  readonly kick: { readonly yaw: number; readonly pitch: number }
  /** The tick of the last shot. Absent: none yet. */
  readonly shotAt?: Tick
  /** How far off the look the last round went, fired from the hip, radians, yaw left and pitch up: the barrel is seen to go there. Absent: from the eye. */
  readonly flew?: { readonly yaw: number; readonly pitch: number }
  /** The cylinder (or the rifle's magazine) out, 0 to 1. */
  readonly open: number
  /** Seconds since it stood wholly open; below 0 while it is being shut. */
  readonly looked: number
  /** Its key was let go of as it swung out: pressed and not held, it is looked into and loaded all the same (pressedOpen). Absent: held, or shut. */
  readonly pressed?: true
  /** What the left hand does at the open cylinder and for how many seconds. Absent: nothing. */
  readonly loading?: { readonly of: 'cases' | 'round'; readonly seconds: number }
  /** Turned by hand: how far on (or back, below 0) from where `chambers` has it, less than one chamber. Absent: it stands. */
  readonly turn?: number
  /** Rounds in the left palm, fetched from the coat and not yet in the gun. They are still counted in `loose`. Absent: it has not been there. */
  readonly palm?: number
  /** Rounds he has put in since it was opened. Absent: none. */
  readonly put?: number
  /** A shot was wanted with the cylinder or the magazine out: it shuts at once, and stays shut till the key is let go of. Absent: not. */
  readonly snaps?: true
  /** The fired cases he has dropped, the newest last (LOOK_IN.lots). Absent: none. */
  readonly dropped?: readonly DroppedCases[]
  /** R381: what he took up goes into his empty revolver by itself: at it from tick `from` on, and the gun he had in hand before (`back`) comes up again after it (breach/ownHands.ts fillsOn). Absent: nothing to do. */
  readonly fills?: { readonly from: number; readonly back: Gun }
  /** R381: the hand lamp he has found (breach/handLamp.ts): whether it burns, since when, and whether he has ever worked its key. Absent: he has none. */
  readonly lamp?: { readonly on: boolean; readonly at: Tick; readonly told?: true }
  /** 656: Q or R pressed while his hands were at something else, and not yet carried out (breach/keptPress.ts). Absent: nothing is. */
  readonly owed?: 'swap' | 'open'
  /** 658: the trigger clicked while they changed guns or put on a dressing: a shot as soon as they can (breach/keptPress.ts). Absent: not. */
  readonly shoots?: true
  /** The guns changing hands: ticks into it, and the gun coming up. Absent: not. */
  readonly swap?: { readonly ticks: number; readonly to: Gun }
  /** The loose rounds of the world already taken, by id (`BreachLevel.loose`). */
  readonly taken: readonly number[]
  /** 592: when E, let go of too soon at what is worked by holding it, had his hand slide off it. Absent: it has not. */
  readonly slips?: Tick
  /** What looked as if it could be used and could not, tried, by id, or by kind for the ShutKinds (LockedThing): the hand goes to none of it again. Absent: nothing. */
  readonly tried?: readonly string[]
  /** R333: a dressing being wound round your arm, ticks into it (BINDING, src/core/data/ownHands.ts; src/core/breach/aid.ts). Absent: none is. */
  readonly binding?: number
  /** R372: E held on his wounded arm, ticks into it: the dressing in his coat is wound on (BINDING.own), or, with none, he feels in his coat for one (`felt`). Absent: not. */
  readonly arm?: number
  /** Hurt, he has felt in his coat for a dressing and found none: he does not do it again till he has had one. Absent: he has not. */
  readonly felt?: true
  /** 486, 624: let go of when only its last pull was left (BINDING.own.pullSeconds): it stays round his arm so (nights kept before 2026-12-27 have the ticks here). Absent: nothing is round his arm. */
  readonly nearly?: true
  /** R404: ticks the line that names the wound's key has stood before him, in the whole night; as many as BIND_ASKS and it never stands again. Absent: it has not. */
  readonly asked?: number
  /** One is on it, for the rest of the night. Absent: none. */
  readonly bound?: true
  /** A dressing in the coat, taken out of a hut's box or a pack while he was whole; he winds it on himself once he is hurt (src/core/breach/aid.ts). Absent: none. */
  readonly roll?: true
  /** R389: treats in his coat, and one held out on his palm for so many ticks (treats.ts). Absent: none. */
  readonly treats?: number
  readonly offers?: number
  /** R372: what those that hunt him have learnt of his guns by `at`: one for each that fell to them, over all the night's areas, the older ones counting for less (animals/learned.ts). Absent: nothing. */
  readonly fell?: number
  readonly fellAt?: Tick
  /** R401: a shot of his has hit an animal tonight. Absent: none has. */
  readonly hurtOne?: true
  /** R401: how many shots of his that hit nobody have gone off of late, and when the last did (data/prowl.ts `BANG`): all that hunt him have heard them, one by one or from one another. Absent: none. */
  readonly bangs?: { readonly n: number; readonly at: Tick }
  /** The last taking: when, what. Absent: none. */
  readonly took?: { readonly tick: Tick; readonly what: Taken; readonly rounds: number; readonly own?: true }
  /** 442: he has had a hand lamp, and its key named to him: found again after a night begun again, it is not named again. Absent: never. */
  readonly lampTold?: true
  /** 594: he has said what a bandage is, over the first he took. Absent: not. */
  readonly rollTold?: true
}

/** Fired cases struck out of the cylinder: when and where he stood, as the player has it, and the chambers they came from. */
export interface DroppedCases {
  readonly tick: Tick
  readonly at: Vec2
  readonly yaw: number
  readonly feet?: number
  readonly underground: PenId | null
  readonly from: readonly number[]
}

/**
 * R369: what of the night looks as if E would do something and is shut (src/core/breach/shutThings.ts), by kind: a pen's great gate, the back of a hatch's block, a
 * building's front door, a door of a room in a house, a cupboard, a rack of guns, a jeep that goes nowhere, a crate, a kiosk, a cage or a turnstile, a machine; and (2027-01-01) the bars of a ramp, from where they do not open to him.
 */
export type ShutKind = 'gate' | 'back' | 'front' | 'roomDoor' | 'cupboard' | 'gunRack' | 'car' | 'crate' | 'kiosk' | 'cage' | 'machine' | 'bars'

/** 2026-12-23: a door that stays shut, a radio nobody answers (src/core/breach/locked.ts). */
export interface LockedThing {
  readonly id: string
  readonly what: 'door' | 'bar' | 'bay' | 'radio' | 'aid' | ShutKind
  /** A body one comes to from any side: the hand goes to its nearest. */
  readonly box?: Bounds
  readonly at: Vec3
  /** Long: `half` to each side of its middle, `along` it (a unit step). */
  readonly along?: Vec2
  readonly half?: number
  /** The station it stands in; the zone whose room it stands in. */
  readonly station?: SiteCell
  readonly zone?: number
  /** 430: a dressing that lies open there while he has one already (locked.ts secondRoll). */
  readonly lies?: true
}

/** R238: rounds for the revolver lying in the night (src/core/breach/looseRounds.ts): a few loose, or a small carton. */
/** What his hand comes back with. 608, `nothing`: it went into his coat for a dressing, and there is none. R445, `pen`: his own, out of his coat for a moment, to strike something out on the folded map (breach/struck.ts). */
export type Taken = LooseRounds['what'] | 'nothing' | 'pen'

export interface LooseRounds {
  readonly id: number
  readonly at: Vec2
  /** They lie in the keepers' room of this zone, below ground (`BreachLevel.rooms`). Absent: above it. */
  readonly zone?: number
  /** They lie on something, at this height, world metres. Absent: on the floor or the ground. */
  readonly on?: number
  /** They lie on the counter of this kiosk (`LandLevel.things`), and one stands `before` it to take them. */
  readonly kiosk?: string
  readonly before?: Vec2
  /** 500: a man who died for him left them: his hand goes to him and to his gun as well, wherever that came to lie by him. */
  readonly his?: readonly Vec2[]
  /** Which way they lie, radians about up. */
  readonly facing: number
  /** 'roll' (R372): no rounds, a dressing, to be wound on by hand (aid.ts); one is all he carries. 'lamp' (R381): a hand lamp (handLamp.ts). */
  readonly what: 'rounds' | 'box' | 'roll' | 'lamp' | /** R389: the stables' own treats, for whoever of his takes one from his palm (treats.ts). */ 'treats'
  readonly rounds: number
}
