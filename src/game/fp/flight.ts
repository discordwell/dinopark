/**
 * Look round twenty-two (R152: "the way out is heard and seen before any card"; art/wayout afd4d3ca, the kit's
 * "Flight"): the view stands the helicopter on the shelter's deck, idle, from the frame the last job is pulled. The
 * screen flies it in instead: from HELI_FLIGHT.from metres out and `up` metres higher, over `seconds`, slowing as it
 * comes; `heliFar` (its running lights and strobe) while farther than `near` metres from the pad, `heliNear` (through
 * the fog, its beam) closer, `heliWait` on the pad with its rotors turning. One clock for all three, so its blades and
 * lights keep their phase across the switches. It sits where the kit's proof puts it, at `pad` (shelter metres, turned
 * with the building) facing `yaw` past the building's own. A page opened with the helicopter already there shows it
 * waiting.
 * Look round twenty-three (the coordinator: "it comes from where the player can see it ... and lifts off from the pad
 * it landed on"): the line in is chosen the frame of the last pull from where you stand and face. It starts `aside`
 * radians off your look, on the far side of the pad's bearing, so on its way it crosses your view toward the pad; it
 * flies nose first along that line and swings to its landing heading over the near part. The escape's takeoff stands
 * on that pad with that heading, not on the deck's middle.
 */
import type { CameraView, EntityView } from '../../contract/view.ts'
import { HELI_FLIGHT } from '../../core/data/look.ts'

type Eye = Pick<CameraView, 'at' | 'yaw'>

/** Turns `a` toward `b` by `k` (0 to 1) the short way round. */
const turnToward = (a: number, b: number, k: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k

/**
 * The unit step on the ground from the pad out to where the flight begins, for an eye at `eye`: HELI_FLIGHT.aside off
 * the eye's look, to the side away from the pad's bearing (a pad straight ahead or behind takes the left).
 */
export function approachFrom(pad: { readonly x: number; readonly z: number }, eye: Eye): { x: number; z: number } {
  const [fx, fz] = [-Math.sin(eye.yaw), -Math.cos(eye.yaw)]
  // The pad's bearing off the look, right positive (right of a look along -z is +x).
  const right = (pad.x - eye.at.x) * -fz + (pad.z - eye.at.z) * fx
  const side = right >= 0 ? 1 : -1
  // Turning the look by `side * aside` (positive turns left, as the rules' yaw does).
  const a = eye.yaw + side * HELI_FLIGHT.aside
  const aim = { x: eye.at.x - Math.sin(a) * HELI_FLIGHT.from, z: eye.at.z - Math.cos(a) * HELI_FLIGHT.from }
  const [dx, dz] = [aim.x - pad.x, aim.z - pad.z]
  const d = Math.hypot(dx, dz) || 1
  return { x: dx / d, z: dz / d }
}

export function createFlight(): (entities: readonly EntityView[], frameSeconds: number, eye: Eye) => readonly EntityView[] {
  let since: number | null = null
  let first = true
  let out: { x: number; z: number } | null = null
  return (entities, frameSeconds, eye) => {
    const heli = entities.find((e) => e.asset === 'vehicle.helicopter')
    const wasFirst = first
    first = false
    if (!heli) {
      since = null
      return entities
    }
    const shelter = entities.find((e) => e.asset === 'building.strongpoint')
    const turn = shelter?.facing ?? 0
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const [px, pz] = HELI_FLIGHT.pad
    // As three turns an object by `facing` about Y.
    const pad = { x: heli.at.x + px * cos + pz * sin, y: heli.at.y, z: heli.at.z - px * sin + pz * cos }
    const landed = turn + HELI_FLIGHT.yaw
    if (heli.clip !== 'idle') {
      since = null
      return entities.map((e) => (e === heli ? { ...e, at: pad, facing: landed } : e))
    }
    if (since === null) {
      since = wasFirst ? Infinity : 0
      out = approachFrom(pad, eye)
    } else since += frameSeconds
    const k = Math.min(1, since / HELI_FLIGHT.seconds)
    const left = (1 - k) * (1 - k)
    const back = HELI_FLIGHT.from * left
    const step = out ?? { x: -Math.sin(landed), z: -Math.cos(landed) }
    const at = { x: pad.x + step.x * back, y: pad.y + HELI_FLIGHT.up * left, z: pad.z + step.z * back }
    const off = Math.hypot(back, HELI_FLIGHT.up * left)
    const far = off > HELI_FLIGHT.near
    const clip = k >= 1 ? 'heliWait' : far ? 'heliFar' : 'heliNear'
    // Nose first along the line in (its facing turns +z to (sin, cos)), then round to the landing heading over the near part.
    const along = Math.atan2(-step.x, -step.z)
    const swing = far ? 0 : 1 - off / HELI_FLIGHT.near
    const facing = k >= 1 ? landed : turnToward(along, landed, swing)
    const clipTime = Number.isFinite(since) ? since : heli.clipTime
    return entities.map((e) => (e === heli ? { ...e, at, facing, clip, clipTime } : e))
  }
}
