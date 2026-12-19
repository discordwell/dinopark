/**
 * The map's night (R173 to R175; docs/design/08-finding-your-way-out.md sections 2 to 4), built beside today's behind
 * one field, `BreachState.way`, as the second fight is behind `fight`. The owner, 2026-12-19: "we do not want a guiding
 * arrow. It should indicate that you need to look at the map. In order to figure out where to go and the game does not
 * pause while you look at the map." Set only by the test door's `&way=map` (`withWay`, src/core/breach/mapNight.ts);
 * absent, the night is today's to the hash.
 *
 * This file is the contract the other lanes build on: the rules' state (`MapNight`), the level's things (`WayLevel`),
 * what the view carries (`MapNightView`, `WayView`, `CheckpointView`) and the events for sound (`WayEvent`). Every
 * number named here lives in src/core/data/mapNight.ts.
 */
import type { Vec2 } from '../core/geom/vec2.ts'
import type { RelayId, SiteCell, Tick } from './ids.ts'

/** The night's way of finding the way out. 'map': the held map's night; absent: today's (the lead, the marks, the sign). */
export type Way = 'map'

// ---------------------------------------------------------------- the level (laid by withWay, never by the generator)

/**
 * What the map's night adds to the level, from the park at the cut (`BreachLevel.way`). Absent on today's night, so the
 * level of today's night is unchanged.
 */
export interface WayLevel {
  /**
   * R175 (1): the guard checkpoint where the tunnel comes out (today's door, where the dead guard held the rifle and the
   * map lay at your feet). `desk`: where its desk stands, world metres, and `facing` the yaw it faces (as
   * PlayerState.yaw); the pistol is stashed under it, the map hangs on the wall behind it. A named thing (it settles the
   * circle, `named`).
   */
  readonly checkpoint: { readonly desk: Vec2; readonly facing: number }
  /**
   * The airfield, the first of the two rings: today's helicopter pad (the strongpoint). `at`: the pad's middle;
   * `wrecks`: where each wrecked helicopter lies on it and which way its nose points (yaw). On the map it is ringed;
   * in the world the wrecks are found on coming in sight of `at` (MAP_LIE.findMetres).
   */
  readonly airfield: { readonly cell: SiteCell; readonly at: Vec2; readonly wrecks: readonly { readonly at: Vec2; readonly yaw: number }[] }
  /**
   * The gate to town, the second ring: the guests' way in, outside the visitor center's door. `barrier`: where the
   * containment barrier stands across it and the yaw its face looks into the park. Shut from the start; found on coming
   * in sight of it; opened by the last job. The night ends when you reach it open (MAP_LIE.gateReachMetres).
   */
  readonly gate: { readonly cell: SiteCell; readonly at: Vec2; readonly barrier: { readonly at: Vec2; readonly yaw: number } }
  /**
   * 08 section 2.3, "A sign settles it": the things whose name is on the map. Standing within BEARINGS.signMetres of
   * one makes the circle and the fan tight the moment the map is up. On today's parks: each station, each pen's gate,
   * the checkpoint, the pad and the gate to town.
   */
  readonly named: readonly { readonly kind: 'station' | 'penGate' | 'checkpoint' | 'airfield' | 'gate'; readonly at: Vec2 }[]
}

// ---------------------------------------------------------------- the rules' state (BreachState.mapNight)

/**
 * 08 section 2.3: how sure the character is of where they are and which way they face. Both loosen with the map down
 * (by metres walked and quarter turns; four times as fast on a run, or for a while after a hit or a grab) and tighten
 * with it up (to BEARINGS' tightest, walking or standing). The truth lies inside both and not at their middles (R174):
 * where, from the night's seed and `grewAt`, never by chance at the frame (src/core/breach/mapNight.ts `drawnBearings`).
 */
export interface Bearings {
  /** The pencil circle's radius, world metres: "I'm approximately here." */
  readonly circleMetres: number
  /** The fan's half angle, degrees: the true facing is inside it. */
  readonly fanDegrees: number
  /** The tick both last loosened (or the night began): with the seed it fixes where the truth lies inside them. */
  readonly grewAt: Tick
  /** A hit or a grab shook you: until this tick everything loosens at BEARINGS.shakenRate. Absent: steady. */
  readonly shakenUntil?: Tick
}

/** The weapon in your hands under the map's night. Today's night has the rifle only (no field). */
export type Gun = 'pistol' | 'rifle'

/**
 * R175 (3): one ring on the map, pencil, as the character draws it. `airfield` and `gate`: the two at the start (the
 * lie); `job`: each of today's jobs, ringed all at once when the lie is found at either (the stand-ins for 08's
 * detectors), in no order. `crossed`: the airfield once its wrecks are found, a job once pulled. The gate's ring is never
 * crossed: it is the way out, shut until the last job.
 */
export interface Ring {
  readonly kind: 'airfield' | 'gate' | 'job'
  readonly cell: SiteCell
  /** The job, for a job's ring. */
  readonly job?: RelayId
  readonly crossed: boolean
  /** The tick it was drawn (or crossed, the later): the screen draws the pencil going on from here. */
  readonly since: Tick
}

/** The map's night's own state, beside the rest of BreachState. Present exactly when `BreachState.way` is 'map'. */
export interface MapNight {
  readonly bearings: Bearings
  readonly gun: Gun
  readonly rings: readonly Ring[]
  /** Found on coming in sight of each (MAP_LIE.findMetres, nothing walled between): the tick. Absent: not yet. */
  readonly wrecksFound?: Tick
  readonly barrierFound?: Tick
  /** The tick the last job was pulled and the barrier began to open; open from MAP_LIE.barrierOpenSeconds after it. */
  readonly barrierOpens?: Tick
  /**
   * 08 section 2.4: "You can also click to show points of interest": a click (the fire key) with the map up shows or
   * hides the racks with rounds. Kept down and up. Absent: hidden.
   */
  readonly pointsShown?: true
  /**
   * 08 section 2.1: the tick an objective was new or changed (the rings at the checkpoint, the jobs' rings, the
   * barrier open). The folded map's prompt shows from here until the map is next raised (`readAt`).
   */
  readonly newAt: Tick
  /** The tick the map was last raised. Absent: never raised. */
  readonly readAt?: Tick
  /** 08 section 2.5: the tick the lesson's line first showed: the first raise after the checkpoint. Absent: not yet. */
  readonly lessonAt?: Tick
  /** The tick the pistol and the map were in your hands and control came back (the checkpoint's end). */
  readonly armedAt?: Tick
  /** Seconds the map has been up since the checkpoint, in all (for the night's record, `op=played`). */
  readonly upSeconds: number
}

// ---------------------------------------------------------------- the view (for look and actors)

/**
 * Under the map's night, what `MapView` carries differently (look). The rest of MapView is as today, but:
 * - `circle` is the bearings circle from the first frame the map is up (no wait, no close-in from R56's 120 m: R56's old
 *   circle becomes this one), in site cells, its centre off the truth;
 * - `facing` is the fan's middle line, not the true facing;
 * - `markers` holds no 'player' marker, `route` and `leads` are empty, `shelter` and `refuge` are absent;
 * - `way` (this) holds the fan, the rings and the points of interest.
 * Drawn on the isometric paper that never turns (R174): the circle and the fan as they would lie on that ground.
 */
export interface MapNightView {
  /** The fan from the circle's centre (site cells): its middle line as a yaw (0 faces north, -z, as MapView.facing) and its half angle in radians. */
  readonly fan: { readonly x: number; readonly y: number; readonly yaw: number; readonly halfAngle: number }
  /** The pencil rings at site cell centres, oldest first; `crossed` a cross through it; `since` seconds since drawn or crossed. */
  readonly rings: readonly { readonly kind: Ring['kind']; readonly x: number; readonly y: number; readonly crossed: boolean; readonly since: number }[]
  /** 08 section 2.4: the points of interest (racks with rounds, at their station's cell middle) while shown; null while hidden. */
  readonly points: readonly { readonly kind: 'rack'; readonly x: number; readonly y: number }[] | null
  /** 08 section 2.5: the lesson's line and the margin's two drawings show on this raise. */
  readonly lesson: boolean
}

/**
 * Under the map's night, what `FirstPersonView` carries (look, actors). Under it these are absent from the frame and must
 * not be drawn: the arrow (the lead), the mark over a job (`jobLights`), the lit way (`litAhead`, and R157's way lamps:
 * every lamp burns as built, none brighter), the corner sign (`HudView.jobs`), the helicopter that flies in and its
 * board (`boarding`), the dead guard who held the rifle and the map at your feet.
 */
export interface WayView {
  /** The checkpoint's desk (world metres, as the scene's other things) and its facing (Three yaw); always standing. */
  readonly checkpoint: { readonly at: { readonly x: number; readonly z: number }; readonly facing: number }
  /** The wrecked helicopters on the pad, each where it lies and its nose's yaw (Three yaw). Always in the level; found or not. */
  readonly wrecks: readonly { readonly at: { readonly x: number; readonly z: number }; readonly facing: number }[]
  /** The containment barrier across the gate to town: `open` 0 shut to 1 open (it opens over MAP_LIE.barrierOpenSeconds). */
  readonly barrier: { readonly at: { readonly x: number; readonly z: number }; readonly facing: number; readonly open: number }
  /** 08 section 2.1: the folded map and its key, small, while an objective is new and the map has not been raised since. */
  readonly prompt: boolean
  /** 08 section 2.2 (actors): the map is up: the gun is lowered and does not fire, and you walk and cannot run. */
  readonly lowered: boolean
  /** The gun in your hands (actors draw it; the HUD's brass row counts its rounds, of PISTOL.holds or the rifle's). */
  readonly gun: Gun
  /** The checkpoint's scene while it plays; null after. */
  readonly scene: CheckpointView | null
}

/**
 * R175 (1), 08 section 3.2 (actors): the checkpoint's scene, first person, no cut. Control is held from the opening's
 * end for `of` seconds: the hands take the pistol from under the desk at `pistolAt` and the map from the wall at
 * `mapAt` (seconds into the scene), then control returns with both in the hands. Nobody leaves the tunnel without them.
 */
export interface CheckpointView {
  readonly seconds: number
  readonly of: number
  readonly pistolAt: number
  readonly mapAt: number
}

// ---------------------------------------------------------------- events (for sound)

/**
 * The map's night's events, sent only under it (BreachEvent). The pistol's shot is today's `shot` (its `gun` says
 * which); the barrier's and the wrecks' `at` are world metres.
 */
export type WayEvent =
  | { readonly kind: 'mapUp' }
  | { readonly kind: 'mapDown' }
  /** The checkpoint's scene: `begins` as control is taken, `pistol` as the hands take it, `map` as they take the map, `ends` as control returns. */
  | { readonly kind: 'checkpoint'; readonly beat: 'begins' | 'pistol' | 'map' | 'ends' }
  /** The rings changed: drawn at the checkpoint, the jobs' rings at the lie, a cross. The pencil's scratch. */
  | { readonly kind: 'rings'; readonly why: 'start' | 'lie' | 'crossed' }
  | { readonly kind: 'wrecksFound'; readonly at: Vec2 }
  | { readonly kind: 'barrierShut'; readonly at: Vec2 }
  /** The last job is pulled: the barrier starts to open, far off at `at`. */
  | { readonly kind: 'barrierOpens'; readonly at: Vec2 }
  /** You took a rifle: at a station's rack, or beside a man who died for you. */
  | { readonly kind: 'rifleTaken'; readonly from: 'rack' | 'fallen'; readonly rounds: number }
  /** The click with the map up: points of interest shown or hidden. */
  | { readonly kind: 'points'; readonly shown: boolean }
