/**
 * A hall with a passage as long as they were till 2026-12-30: what happens on a long way below (a telephone, knocks, her dinner, the trolley) is asked there. Since then a hall lies a few steps behind its door, and
 * those wait for his own tunnels.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { PenId } from '../../contract/ids.ts'
import type { HallWay } from '../../contract/room.ts'
import { add, distance, scale, sub } from '../geom/vec2.ts'
import { tunnelLegs } from '../breach/roomPlace.ts'

/** The night with the first plain way of its `zone`th hall `metres` long, straight on from its door in the hall; `id`: named so, as the pen of whoever it is about. */
export function withLongWay(act: BreachAct, metres: number, zone = 0, id?: PenId): { readonly act: BreachAct; readonly zone: number; readonly n: number; readonly h: HallWay } {
  const room = act.level.rooms![zone]!, n = Math.max(0, room.ways.findIndex((w) => w.own === undefined)), was = room.ways[n]!, [mouth, on] = tunnelLegs(was)[0]!
  const { bend: _b, own: _o, ...rest } = was, h: HallWay = { ...rest, ...(id === undefined ? {} : { id }), at: add(mouth, scale(sub(on, mouth), metres / distance(on, mouth))) }
  return { act: { ...act, level: { ...act.level, rooms: act.level.rooms!.map((r, i) => (i === zone ? { ...r, ways: r.ways.map((w, k) => (k === n ? h : w)) } : r)) } }, zone, n, h }
}
