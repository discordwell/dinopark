/**
 * Unit `shell`. Sound eight, R152 (the owner's side: "the way out is heard and seen before any card"; night-local-6: "I
 * never saw or heard a helicopter"): the helicopter from the frame every door relay is on. Sound nine: it is heard where
 * the screen flies it (src/game/fp/flight.ts, look's HELI_FLIGHT): from `from` metres out on its line in and `up` metres
 * higher, down to the pad over `seconds`, slowing as (1 - k)^2. A held sound moved along that path every frame, by its
 * own law (WAY_OUT_SOUND.law) over the whole distance, height included: far off it is faint and dull by distance alone.
 */
import { HELI_FLIGHT } from '../../core/data/look.ts'
import { WAY_OUT_SOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import { filter, gain, noise, osc, type Strike, tremolo } from './synth.ts'

/** Where the helicopter lands (the pad on the shelter's deck) and the unit step on the ground from it out to where it starts. */
export interface Flight {
  readonly pad: Vec2
  readonly out: Vec2
}

/**
 * The flight for a shelter at `shelter` turned by `turn` (the view's building facing), as flight.ts flies it: the pad at
 * HELI_FLIGHT.pad on the deck, and the line in along its landing heading (`turn` + HELI_FLIGHT.yaw).
 */
export function flightOf(shelter: Vec2, turn: number): Flight {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const [px, pz] = HELI_FLIGHT.pad
  const facing = turn + HELI_FLIGHT.yaw
  return { pad: { x: shelter.x + px * cos + pz * sin, z: shelter.z - px * sin + pz * cos }, out: { x: -Math.sin(facing), z: -Math.cos(facing) } }
}

/** Where it is `seconds` into its flight: on the ground, and how high over the pad. */
export function heliAt(flight: Flight, seconds: number): { readonly at: Vec2; readonly up: number } {
  const k = Math.max(0, Math.min(1, seconds / HELI_FLIGHT.seconds))
  const left = (1 - k) * (1 - k)
  return { at: { x: flight.pad.x + flight.out.x * HELI_FLIGHT.from * left, z: flight.pad.z + flight.out.z * HELI_FLIGHT.from * left }, up: HELI_FLIGHT.up * left }
}

/** The point on the ground on the helicopter's bearing from `ear` as far off as the helicopter is, its height counted. */
function heard(at: Vec2, up: number, ear: Ear | null): Vec2 {
  if (!ear) return at
  const [dx, dz] = [at.x - ear.x, at.z - ear.z]
  const ground = Math.hypot(dx, dz)
  if (ground < 1e-6) return { x: ear.x, z: ear.z - up }
  const stretch = Math.hypot(ground, up) / ground
  return { x: ear.x + dx * stretch, z: ear.z + dz * stretch }
}

export interface WayOut {
  /** The way out's flight (absent until every door relay is on), heard by `ear`. */
  update(flight: Flight | undefined, ear: Ear | null, now: number): HeldStart[]
  stop(now: number): HeldStart[]
}

/** Long enough for any night: the rotor's sources run this long and are stopped with it. */
const FOREVER = 3600

export function createWayOut(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): WayOut {
  const W = WAY_OUT_SOUND
  let rotor: { readonly sound: Held; readonly since: number } | null = null
  return {
    update(flight, ear, now) {
      if (!flight) return rotor ? this.stop(now) : []
      const first = rotor === null
      if (!rotor) {
        const sound = held(ctx, into, reverb, W.law, W.level, now, W.inSeconds)
        const s: Strike = { ctx, out: sound.input, t: now, rng }
        // The blades: a band of air chopped at the blade rate.
        const chop = tremolo(s, W.bladeHz, W.chop, FOREVER)
        noise(s, now, FOREVER).connect(filter(ctx, 'bandpass', W.bandHz, W.q)).connect(chop).connect(sound.input)
        // The engine under it and its turbine over it.
        osc(s, 'sine', W.rumbleHz, now, FOREVER).connect(gain(ctx, W.rumble)).connect(sound.input)
        osc(s, 'sine', W.whineHz, now, FOREVER).connect(gain(ctx, W.whine)).connect(sound.input)
        rotor = { sound, since: now }
      }
      const h = heliAt(flight, now - rotor.since)
      const at = heard(h.at, h.up, ear)
      rotor.sound.move(at, ear, now)
      if (!first) return []
      const was = heldHeard(W.law, at, ear)
      return [{ key: 'way.out', gain: was.gain, pan: was.pan }]
    },
    stop(now) {
      if (!rotor) return []
      rotor.sound.stop(now, 1)
      rotor = null
      return [{ key: 'way.out:stop', gain: 0, pan: 0 }]
    },
  }
}
