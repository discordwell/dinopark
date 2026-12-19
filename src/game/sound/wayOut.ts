/**
 * Unit `shell`. Sound eight, R152 (the owner's side: "the way out is heard and seen before any card"; night-local-6: "I
 * never saw or heard a helicopter"): the helicopter from the frame every door relay is on. Sound nine: it is heard where
 * the screen flies it (src/game/fp/flight.ts, look's HELI_FLIGHT): from `from` metres out on its line in and `up` metres
 * higher, down to the pad over `seconds`, slowing as (1 - k)^2. A held sound moved along that path every frame, by its
 * own law (WAY_OUT_SOUND.law) over the whole distance, height included: far off it is faint and dull by distance alone.
 * Sound ten (look twenty-three's line in, chosen from where you stand and face): the place at each second is flight.ts's
 * heliAt, the one the screen draws, so the ear holds no copy of the flight's geometry.
 */
import { HELI_BOARD } from '../../core/data/breach.ts'
import { WAY_OUT_SOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { approachFrom, heliAt, type padOf } from '../fp/flight.ts'
import type { HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import { filter, gain, noise, osc, type Strike } from './synth.ts'

/**
 * Where the helicopter lands (the pad on the shelter's deck) and its heading there: flight.ts's padOf. Sound eleven:
 * `flown`, the seconds it has flown by the picture's clock (flightClock), so a sound that starts late starts it where the
 * screen has it; Infinity, on the pad already. Absent: it sets off as it is first heard. Sound thirteen: `boarding`, the
 * seconds since you began to board it (BreachState.boarding, HELI_BOARD), absent before.
 */
export type Flight = ReturnType<typeof padOf> & { readonly flown?: number; readonly boarding?: number }

/**
 * Sound eleven (round ten's "the rotor flies its 40 s from the moment the sound starts"): the flight's clock as the screen
 * keeps it (flight.ts createFlight): from the first frame the helicopter is there, or, there on the page's first frame
 * (the page reopened with it on its pad), already landed. Told every frame from the first, the sound's engine running or
 * not, with that frame's flight (absent before the door opens) and the time in seconds.
 */
export function createFlightClock(): (flight: Flight | undefined, seconds: number) => Flight | undefined {
  let first = true
  let since: number | null = null
  return (flight, seconds) => {
    const wasFirst = first
    first = false
    if (!flight) {
      since = null
      return flight
    }
    since ??= wasFirst ? -Infinity : seconds
    return { ...flight, flown: seconds - since }
  }
}

/**
 * Sound ten: the helicopter as heard, `seconds` into its flight: its line in chosen as the screen chooses it, from where
 * `ear` stands and faces the first frame the flight is heard (flight.ts approachFrom), or with no ear the landing
 * heading's line, as the screen flies it with no eye; its place at each second flight.ts's heliAt.
 */
export function heardFlight(flight: Flight, ear: Ear | null): (seconds: number) => { readonly x: number; readonly y: number; readonly z: number } {
  const out = ear ? approachFrom(flight.pad, { at: { x: ear.x, y: 0, z: ear.z }, yaw: ear.yaw }) : { x: -Math.sin(flight.landed), z: -Math.cos(flight.landed) }
  return (seconds) => heliAt(flight.pad, out, seconds).at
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
  let rotor: { readonly sound: Held; readonly since: number; readonly path: ReturnType<typeof heardFlight>; readonly blades: OscillatorNode; readonly whine: OscillatorNode; readonly lift: GainNode; boarded: boolean } | null = null
  return {
    update(flight, ear, now) {
      if (!flight) return rotor ? this.stop(now) : []
      const first = rotor === null
      if (!rotor) {
        const sound = held(ctx, into, reverb, W.law, W.level, now, W.inSeconds)
        const s: Strike = { ctx, out: sound.input, t: now, rng }
        // The blades: a band of air chopped at the blade rate. Sound thirteen: through `lift`, which the boarding raises.
        const lift = gain(ctx, 1)
        lift.connect(sound.input)
        const chop = gain(ctx, 1 - W.chop / 2)
        const blades = osc(s, 'sine', W.bladeHz, now, FOREVER)
        blades.connect(gain(ctx, W.chop / 2)).connect(chop.gain)
        noise(s, now, FOREVER).connect(filter(ctx, 'bandpass', W.bandHz, W.q)).connect(chop).connect(lift)
        // The engine under it and its turbine over it.
        osc(s, 'sine', W.rumbleHz, now, FOREVER).connect(gain(ctx, W.rumble)).connect(lift)
        const whine = osc(s, 'sine', W.whineHz, now, FOREVER)
        whine.connect(gain(ctx, W.whine)).connect(lift)
        rotor = { sound, since: now - (flight.flown ?? 0), path: heardFlight(flight, ear), blades, whine, lift, boarded: false }
      }
      // Sound thirteen (HELI_BOARD): you are boarding: the rotor spools up to lift over the seconds left of it.
      if (flight.boarding !== undefined && !rotor.boarded) {
        rotor.boarded = true
        const B = W.board
        const end = now - flight.boarding + HELI_BOARD.seconds
        for (const [param, to] of [[rotor.blades.frequency, B.bladeHz], [rotor.whine.frequency, B.whineHz], [rotor.lift.gain, B.lift]] as const) {
          param.setValueAtTime(param.value, now)
          param.linearRampToValueAtTime(to, Math.max(now + 0.1, end))
        }
      }
      const h = rotor.path(now - rotor.since)
      const at = heard(h, h.y - flight.pad.y, ear)
      rotor.sound.move(at, ear, now)
      if (!first) return []
      const was = heldHeard(W.law, at, ear)
      return [{ key: 'way.out', gain: was.gain, pan: was.pan, ahead: was.ahead, metres: was.metres }]
    },
    stop(now) {
      if (!rotor) return []
      rotor.sound.stop(now, 1)
      rotor = null
      return [{ key: 'way.out:stop', gain: 0, pan: 0 }]
    },
  }
}
