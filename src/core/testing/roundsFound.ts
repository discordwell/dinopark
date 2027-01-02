/**
 * Whether what lies loose in a night can be found: a person stands by it on the floor it lies on, sees it there, and it comes to hand. Till 2026-12-24 the rounds in a house lay under its
 * floor and those by a siren over its room, in every night that was live; a playtester "found no loose rounds all night" (notes/play/far-3) and no test had asked.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import { liesAt } from '../breach/looseRounds.ts'
import { clearBelow } from '../breach/roomPlace.ts'
import { usableOf } from '../breach/usable.ts'
import { atan2, cos, sin } from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { openNear } from '../ground/ways.ts'
import { floorAt, groundAt, worldOf } from '../ground/world.ts'
import { heightOn, inArea, surfacesOf } from '../../level/built.ts'
import { breachView } from '../view/firstPersonView.ts'

/** What is wrong with each that cannot be, by its id and where it lies. */
export function lostRounds(act: BreachAct): string[] {
  const { level, breach: b } = act, floors = surfacesOf(level.houses?.houses ?? [])
  const near = (r: LooseRounds): { readonly at: Vec2; readonly feet?: number }[] => {
    const round = Array.from({ length: 12 }, (_, k): Vec2 => ({ x: r.at.x + 0.9 * sin((k * Math.PI) / 6), z: r.at.z + 0.9 * cos((k * Math.PI) / 6) }))
    if (r.zone !== undefined) return round.filter((p) => clearBelow(level.rooms![r.zone!]!, p)).map((at) => ({ at }))
    // What lies on something is taken from the floor that stands on, upstairs too (till 2027-01-01 he stood under it here, on the lowest, and took it through the ceiling, 3.8 m over his feet).
    const y = r.on === undefined ? liesAt(level, r) : floorAt(worldOf(level), r.at, r.on)
    return round.flatMap((p) => { const s = openNear(level, 'person', { ...p, y }, 1); return s === null || Math.abs(s.y - y) > 0.35 || distance(s, r.at) < 0.2 ? [] : [{ at: { x: s.x, z: s.z }, feet: s.y }] })
  }
  return level.loose!.flatMap((r): string[] => {
    const what = `${r.what} ${r.id} at ${r.at.x.toFixed(1)},${r.at.z.toFixed(1)}${r.zone === undefined ? '' : ` in the room of zone ${r.zone}`}`
    // No floor over them that one walks on in the room they were laid in, nor the paving they would be sunk in: under some houses one can crawl, and there they would be found.
    const over = r.zone !== undefined || !inArea(level, r.at) ? -Infinity : Math.max(groundAt(level, r.at) + 0.03, ...floors.filter(({ box: f }) => r.at.x > f.min.x && r.at.x < f.max.x && r.at.z > f.min.z && r.at.z < f.max.z).map((f) => heightOn(f, r.at)).filter((y) => y < groundAt(level, r.at) + 1.75))
    if (liesAt(level, r) < over - 1e-6) return [`${what}: ${(over - liesAt(level, r)).toFixed(2)} m under the floor`]
    const spots = near(r)
    if (spots.length === 0) return [`${what}: nobody can stand by it on the floor it lies on`]
    const { feet: _f, ...you } = b.player
    const taken = spots.some(({ at, feet }) => {
      const stands: BreachAct = { ...act, breach: { ...b, opening: null, armed: true, player: { ...you, ...(feet === undefined ? {} : { feet }), at, yaw: atan2(-(r.at.x - at.x), -(r.at.z - at.z)), pitch: -0.9, inside: null, underground: r.zone === undefined ? null : level.rooms![r.zone]!.ways[0]!.id } } }
      const u = usableOf(level, stands.breach)
      return u?.kind === 'rounds' && breachView(stands, []).entities.some((e) => e.key === `loose:${u.rounds.id}`) && (u.rounds.id === r.id || distance(u.rounds.at, r.at) < 1.5)
    })
    return taken ? [] : [`${what}: it does not come to hand`]
  })
}
