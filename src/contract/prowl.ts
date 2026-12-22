/**
 * R231 to R233 (the coordinating session's, 2026-12-22, reversible; docs/design/round-11/prowl.md): under the map's night with
 * `&prowl=1` the park's own pairs of hunters walk rounds a player can watch and learn, each knows only what its own eyes and
 * ears tell it, and what stands between hides you. Laid by `withProwl` and nothing else; without it no field here exists.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { ActorId, PackId, Tick } from './ids.ts'

/** What a pair does while nothing has stirred it. */
export type Habit = 'rounds' | 'feeds' | 'sleeps'

/** A place a round stops at, and what it is there (`why`, for tools and notes; no rule reads it). */
export interface ProwlPlace {
  readonly at: Vec2
  /** The way it stands there, as `Actor.facing`: its back to what it stopped at, looking out over the open. */
  readonly faces: number
  readonly seconds: number
  /** Metres along the round from its first point. */
  readonly along: number
  readonly why: 'thing' | 'pen' | 'fence' | 'water' | 'bend' | 'way' | 'sensor' | 'home'
}

export interface ProwlRound {
  readonly pack: PackId
  readonly habit: Habit
  /** Where it lives: where it eats or sleeps, and what its round is laid about. */
  readonly home: Vec2
  /** The round, a closed ring of points over open ground; empty for a pair that eats or sleeps. */
  readonly ring: readonly Vec2[]
  readonly metres: number
  readonly places: readonly ProwlPlace[]
}

export interface ProwlLevel {
  readonly rounds: readonly ProwlRound[]
}

/**
 * What a pair knows of you, from what its own two animals saw or heard:
 * - 'unaware': on its round, eating or asleep.
 * - 'curious': it half saw or heard something: both stop, head up toward it; one goes a few steps and looks.
 * - 'searching': it goes to where it last sensed you (or to the sound), sniffs, looks behind the things nearest there,
 *   then farther out.
 * - 'coming': it is sure of you, and hunts you as the night's hunters always have (step.ts: the growl before the bite).
 * - 'givingUp': a long call, and it walks back to its round.
 */
export type Knows = 'unaware' | 'curious' | 'searching' | 'coming' | 'givingUp'

/** One pair's mind, by pack (BreachState.prowl). */
export interface PairMind {
  readonly pack: PackId
  readonly knows: Knows
  readonly since: Tick
  /** How sure its eyes are of you, 0 to 1: at PROWLERS.sure.curious it stops and looks, at 1 it comes. */
  readonly sure: number
  /** Where it last sensed you, or where what it heard was; and the way you were going when it last saw you (a unit step). */
  readonly sensed?: Vec2
  readonly heading?: Vec2
  /** The last tick one of its animals had you, by eye or by a sound you made. */
  readonly hadYou?: Tick
  /** Which of the two sensed you: it goes and looks, the other stands. */
  readonly senser?: ActorId
  /** On its round: the first one's metres along it, and while it stands at a place, which, and the tick it stands until. */
  readonly along: number
  readonly stands?: { readonly place: number; readonly until: Tick }
  /**
   * R215 under the prowl: nothing has been near you for a while, and this pair, unaware, walks over to here, a little way off
   * from where you were; it stands there and looks round until `until`, and goes home. `by`: the tick it turns back whether or not it got there.
   */
  readonly visits?: { readonly at: Vec2; readonly by: Tick; readonly until?: Tick }
  /** Until this tick it is wary: the next thing it half senses it goes and searches. */
  readonly wary?: Tick
  /** Searching: the tick it gives up. */
  readonly until?: Tick
}

/** What one animal of a pair is doing, as it is drawn and heard, while it is not coming at you (Actor.prowl; mode 'prowl'). */
export type Does =
  /** Walking its round, or home. */
  | 'walks'
  /** Going to where it sensed something, quicker. */
  | 'goes'
  /** Standing at a place of its round, head up, turning to look and listen. */
  | 'listens'
  /** Standing with its head up toward what it noticed. */
  | 'looks'
  /** Nose down where you were. */
  | 'sniffs'
  /** The long call as it gives you up. */
  | 'calls'
  | 'eats'
  | 'sleeps'

export interface Prowling {
  readonly does: Does
  readonly since: Tick
  /** Curious: 0 it stands and looks, 1 it goes nearer, 2 it looks again, 3 it is done. */
  readonly stage?: number
  /** Standing: the tick it goes on. */
  readonly until?: Tick
  /** Walking: the points left of its way. */
  readonly way?: readonly Vec2[]
  /** Searching: the places it has still to look behind, each the spot it stands at and the way it looks from there. */
  readonly spots?: readonly { readonly at: Vec2; readonly toward: Vec2 }[]
  /** The place it stands to look at, while it looks behind something. */
  readonly toward?: Vec2
}

/** A sound you made this tick that an animal can hear, `metres` off at most (src/core/breach/animals/prowl.ts soundsOf). */
export interface MadeSound {
  readonly kind: 'step' | 'run' | 'shot' | 'bump' | 'gate' | 'horn'
  readonly at: Vec2
  readonly metres: number
}

/** What a pair does that is seen and heard, for sound (src/core/view/sounds.ts) and the tools. */
export type ProwlEvent = {
  readonly kind: 'prowl'
  readonly pack: PackId
  readonly actor: ActorId
  readonly at: Vec2
  /**
   * 'contact': the two keep in touch at a place of their round; 'huh': it noticed something; 'sniff'; 'letsGo': it was
   * nothing; 'searches': it sets out to look for you; 'casts': still looking, it goes on to the next place; 'bark': it is sure of you and comes; 'lost': its mate and it cast
   * about where they lost you; 'givesUp': the long call.
   */
  readonly what: 'contact' | 'huh' | 'sniff' | 'letsGo' | 'searches' | 'casts' | 'bark' | 'lost' | 'givesUp'
}
