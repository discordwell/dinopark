/**
 * lane/no-screen, 2026-12-22 (R237, R238; the owner: "You don't ever get a GUI when you're in 1st person mode as the park
 * founder. Yes this means you have to count bullets. I'm inclined to say that your pistol is a dirty harry magnum
 * revolver."). What the player's own hands do this frame, as shares and seconds and never as a clip, so the hands can be
 * between any two things: the rules and the view write it (src/core/view/ownHands.ts), the art poses it
 * (src/assets/looks/brochure/ownHands.ts), and nothing else on the screen says any of it.
 *
 * Eye space: the camera's own (x right, y up, -z ahead), metres, the eye at the origin.
 */
import type { Vec3 } from './view.ts'

/** What a chamber of the cylinder holds: a round, a fired case, or nothing. */
export type Chamber = 'live' | 'spent' | 'empty'

/** What the free hand does at the thing it goes out to: closes on a bar and pulls it down, turns a wheel, picks up, presses. */
export type Grip = 'lever' | 'wheel' | 'take' | 'press'

/** The free (left) hand gone out toward a thing it can use. */
export interface Reach {
  readonly grip: Grip
  /** The point of the thing the palm goes to, eye space. It may be farther than an arm: the hand then stops short on the line to it. */
  readonly at: Vec3
  /** How far out the hand is: 0 out of the frame, 1 on the thing (or as near as an arm goes). */
  readonly share: number
  /** How far the thing has gone under the hand, 0 to 1, while it works it; null while it only waits there, open. */
  readonly done: number | null
  /** How hard it fights back now, 0 to 1: the wrist shakes, the arm strains. */
  readonly strain: number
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
  /** Where the gun points off the view's middle, radians, about the eye: `yaw` turns left, `pitch` up. The rules' own sway, pull and kick: at the eye the sights show it as it is; at the hip it is only felt. */
  readonly aim: { readonly yaw: number; readonly pitch: number }
  /** The hammer: 0 down, 1 cocked. */
  readonly hammer: number
  /** The trigger drawn back, 0 to 1 (a double-action pull lifts the hammer and turns the cylinder with it). */
  readonly trigger: number
  /** Chambers the cylinder has turned since the night began; whole at rest, between as it turns. */
  readonly turned: number
  /** The six in the order they come up: the first is under the hammer at the next fall. */
  readonly chambers: readonly Chamber[]
  /** Seconds since the last shot (flash, smoke, the hands' own give on top of `aim`), or null long after. */
  readonly shot: number | null
  /** The cylinder swung out and held up to be looked into, both hands on the gun: 0 shut, 1 open with the six chambers' mouths and rims facing the eye. */
  readonly open: number
  /** What the left hand does at the open cylinder: the rod pushed and the fired cases dropped, or one loose round brought to chamber `chamber` (index into `chambers`) and seated at share 1. Null: it only holds it. */
  readonly loading: { readonly of: 'cases' | 'round'; readonly share: number; readonly chamber: number } | null
  /** Loose rounds left to load, lying in the left palm while the cylinder is open. */
  readonly loose: number
  /** The rifle's magazine drawn and turned to be looked at: `out` 0 seated to 1 held up beside the gun, its slot showing brass for `rounds` of `holds`. Null: not looking. */
  readonly magazine: { readonly out: number; readonly rounds: number; readonly holds: number } | null
  readonly reach: Reach | null
  /** Seconds since the free hand closed on something it took, and what: it comes back toward the coat with it. Null: nothing taken lately. */
  readonly took: { readonly seconds: number; readonly what: 'rounds' | 'box'; readonly rounds: number } | null
  /** The walk under the hands: metres walked in all (the gait's phase, a step each 0.8 m) and how. */
  readonly walk: { readonly metres: number; readonly pace: 'still' | 'walk' | 'run' | 'crouch' }
  /** The night's own seconds, for what never stops: a breath, a tremble. */
  readonly seconds: number
  readonly hurt: boolean
}
