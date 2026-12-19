/**
 * Look round twenty-two (R152: "the way out is heard and seen before any card"; art/wayout afd4d3ca, the kit's
 * "Flight"): the view stands the helicopter on the shelter's deck, idle, from the frame the last job is pulled. The
 * screen flies it in instead: from HELI_FLIGHT.from metres out and `up` metres higher, on the line it lands along, over
 * `seconds`, slowing as it comes; `heliFar` (its running lights and strobe) while farther than `near` metres from the
 * pad, `heliNear` (through the fog, its beam) closer, `heliWait` on the pad with its rotors turning. One clock for all
 * three, so its blades and lights keep their phase across the switches. It sits where the kit's proof puts it, at
 * `pad` (shelter metres, turned with the building) facing `yaw` past the building's own. A page opened with the
 * helicopter already there shows it waiting. The escape's takeoff is the view's.
 */
import type { EntityView } from '../../contract/view.ts'
import { HELI_FLIGHT } from '../../core/data/look.ts'

export function createFlight(): (entities: readonly EntityView[], frameSeconds: number) => readonly EntityView[] {
  let since: number | null = null
  let first = true
  return (entities, frameSeconds) => {
    const heli = entities.find((e) => e.asset === 'vehicle.helicopter')
    const wasFirst = first
    first = false
    if (!heli || heli.clip !== 'idle') {
      since = null
      return entities
    }
    since = since === null ? (wasFirst ? Infinity : 0) : since + frameSeconds
    const shelter = entities.find((e) => e.asset === 'building.strongpoint')
    const turn = shelter?.facing ?? 0
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const [px, pz] = HELI_FLIGHT.pad
    // As three turns an object by `facing` about Y.
    const pad = { x: heli.at.x + px * cos + pz * sin, y: heli.at.y, z: heli.at.z - px * sin + pz * cos }
    const facing = turn + HELI_FLIGHT.yaw
    const k = Math.min(1, since / HELI_FLIGHT.seconds)
    const left = (1 - k) * (1 - k)
    const back = HELI_FLIGHT.from * left
    const at = { x: pad.x - Math.sin(facing) * back, y: pad.y + HELI_FLIGHT.up * left, z: pad.z - Math.cos(facing) * back }
    const clip = k >= 1 ? 'heliWait' : Math.hypot(back, HELI_FLIGHT.up * left) > HELI_FLIGHT.near ? 'heliFar' : 'heliNear'
    const clipTime = Number.isFinite(since) ? since : heli.clipTime
    return entities.map((e) => (e === heli ? { ...e, at, facing, clip, clipTime } : e))
  }
}
