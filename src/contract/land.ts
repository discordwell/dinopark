/**
 * The land world (docs/design/round-11/world-land.md; 10 section 3): one zone of the night whose ground has height, behind
 * the test door's `&world=land` (`withLand`, src/core/land/lay.ts). Absent `BreachLevel.land` every night is as it was.
 *
 * The height is two layers and the places where one passes over the other:
 * - the **top**: guests' ground at 0, and the spoil thrown up between one way and the next (a bank rises with the distance
 *   from the nearest path, pen or clearing), the stream's bed below it;
 * - the **cut**: what a zoo digs, with a wall round it: a sunk pen, the keepers' yard, the keepers' roads, a ramp out;
 * - a **crossing**: a footbridge over a cut or the stream (`deck`), a culvert under a path (`pipe`).
 *
 * An edge of the cut stops whoever stands below it, and nobody above it: you can drop into a cut and not climb out of it but
 * by a ramp, steps or a stream's bank. Everything here is data; src/core/land/ground.ts turns it into the grids that the
 * rules and the picture both read.
 */
import type { Bounds, Vec2 } from '../core/geom/vec2.ts'
import type { PackId, PenId } from './ids.ts'

/** A point of a way: world x and z, and the way's height there. */
export type LandPoint = readonly [x: number, z: number, y: number]

/** What a way is, which decides its ground and its sides. */
export type LandWayKind =
  /** The guests' walk: paved. */
  | 'walk'
  /** A gardener's trodden track or a gap through a bank: earth. */
  | 'track'
  /** The keepers' road, sunk between walls: gravel. */
  | 'road'
  /** Steps out of a cut, between walls. */
  | 'steps'
  /** The stream in its bed; its banks slope and are walked anywhere. */
  | 'stream'

export interface LandWay {
  readonly id: string
  readonly kind: LandWayKind
  readonly at: readonly LandPoint[]
  /** Half its width, metres. */
  readonly half: number
}

/** A sunk floor with a wall round it: a pen behind its ha-ha, or the keepers' yard. */
export interface LandPit {
  readonly id: string
  readonly box: Bounds
  readonly y: number
  /** How round its corners are, metres. */
  readonly round: number
  /** The pen it is; absent, the keepers' yard. */
  readonly pen?: PenId
}

/** Where one layer passes over the other, along the line `a` to `b`, `half` to each side. */
export interface LandCrossing {
  readonly id: string
  /** `deck`: a footbridge, walked on at `upper`, walked under. `pipe`: a culvert under a path, crept through at `lower`. */
  readonly kind: 'deck' | 'pipe'
  readonly a: Vec2
  readonly b: Vec2
  readonly half: number
  readonly upper: number
  readonly lower: number
}

/** A thing that stands on the land and hides what is behind it up to `top` metres over the ground at its foot. */
export interface LandStand {
  readonly id: string
  /**
   * `rock`: a boulder. `thicket`: planting you can creep into. `tree`: its trunk. `seat`: a low stone wall the guests sit on.
   * `bed`: a raised flower bed. `log`: a trunk left lying. `stack`: the yard's bales. `skip`: its iron container. `tank`: its
   * water tank. `shed`: its store.
   */
  readonly kind: 'rock' | 'thicket' | 'tree' | 'seat' | 'bed' | 'log' | 'stack' | 'skip' | 'tank' | 'shed'
  readonly at: Vec2
  readonly radius: number
  /** A long thing: half its length, lying along its own X (`yaw` as three.js turns it). Absent: round. */
  readonly half?: number
  readonly top: number
  /** Its turn and its look. */
  readonly yaw: number
}

/** One of the park's own pieces, as the day places it, put on the land: a kiosk, a bench, a sign, a jeep. */
export interface LandThing {
  readonly id: string
  readonly asset: 'prop.ices' | 'prop.parasol' | 'prop.bench' | 'prop.bin' | 'prop.sign.exhibit' | 'prop.flags' | 'prop.jeep' | 'prop.crate' | 'prop.carcass' | 'prop.balloons'
  readonly at: Vec2
  /** Its facing, as an entity's (0 leaves its front at +Z). */
  readonly facing: number
}

export interface LandLamp {
  readonly at: Vec2
  readonly on: boolean
}

/** A pair's round through the zone: the points walked in order, closed, and the stops it makes to look and listen. */
export interface LandRound {
  readonly pack: PackId
  readonly ring: readonly Vec2[]
  readonly speed: number
  /** The ring's point (by index) it stands at, and for how long, seconds. */
  readonly stops: readonly { readonly at: number; readonly seconds: number }[]
}

export interface LandLevel {
  /** The ground laid: everything outside it is the park as it was, and out of reach. */
  readonly bounds: Bounds
  /** The ground the held map's sheet shows: the zone, not the whole park. */
  readonly sheet: Bounds
  /** The rim you can reach, a closed line of points; past it the ground goes up in rock. */
  readonly rim: readonly Vec2[]
  readonly pits: readonly LandPit[]
  readonly ways: readonly LandWay[]
  readonly crossings: readonly LandCrossing[]
  /** Where no spoil was thrown: level ground at a place guests stand, a building's pad. */
  readonly clearings: readonly { readonly at: Vec2; readonly radius: number }[]
  /** Places in a pen its floor is kept level: its hatch, its keepers' gate. */
  readonly level: readonly Vec2[]
  /** Earth heaped on the ground it lies on (a cut's floor where that is a cut): a mound in a pen, a bank thrown up by hand. */
  readonly mounds: readonly { readonly at: Vec2; readonly radius: number; readonly rise: number }[]
  readonly stands: readonly LandStand[]
  readonly things: readonly LandThing[]
  readonly lamps: readonly LandLamp[]
  readonly rounds: readonly LandRound[]
  /** The sides of a sunk pen with no fence on them, the guests': `north`, `south`, `west`, `east`. */
  readonly haha: readonly { readonly pen: PenId; readonly sides: readonly LandSide[] }[]
}

export type LandSide = 'north' | 'south' | 'west' | 'east'

/** The player's height on the land (`PlayerState.land`): the feet, world metres, and the eye's height over them. */
export interface LandFooting {
  readonly y: number
  readonly eye: number
  /** Metres dropped so far, while in the air. */
  readonly fell?: number
  /** In a culvert: bent double. */
  readonly pipe?: true
}
