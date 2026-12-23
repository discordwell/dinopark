/** The one night as it stands before its last all-clear (R335), for the test door (`attack=last`), tests and tools: every other zone signalled, and he in the last zone's room at its machine. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { ALL_CLEAR } from '../data/room.ts'
import { distance } from '../geom/vec2.ts'
import { stepNight } from './oneNight.ts'

/** Metres from the town's gate the room left for last lies at least, where one does. */
const FAR_ENOUGH = 90

export function atTheLastRoom(given: BreachAct, zone?: number): BreachAct {
  // Through the guard post first, for what is taken there.
  let act = given
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level, breach: b } = act
  const rooms = level.rooms, gate = level.way?.town.gate.at
  if (rooms === undefined || gate === undefined || b.rooms === undefined || b.mapNight === undefined) throw new Error('not the one night')
  const off = rooms.map((r) => distance(r.room.at, gate))
  const last = zone ?? off.reduce((best, d, z) => (d >= FAR_ENOUGH && (off[best]! < FAR_ENOUGH || d < off[best]!) ? z : best), 0)
  const room = rooms[last]!
  const jobs = new Set(rooms.filter((_, z) => z !== last).map((r) => r.job))
  const breach: BreachState = {
    ...b, opening: null, phase: 'crossing', doorSince: null,
    relaysOn: b.relaysOn.map((on, id) => on || jobs.has(id as never)),
    rooms: { ...b.rooms, zones: b.rooms.zones.map((x, z) => ({ ...x, enteredAt: b.tick, ...(z === last ? {} : { lever: ALL_CLEAR.seconds, thrownAt: b.tick }) })) },
    mapNight: { ...b.mapNight, lockdown: { at: 'town', tick: b.tick } },
    player: { ...b.player, at: room.lever.at, yaw: room.lever.facing, pitch: 0, underground: room.hatches[0]!.pen, inside: null },
  }
  return { ...act, breach }
}
