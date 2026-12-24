import type { HallHand, Drawn } from './seam.ts'
import type { Room } from './a-common.ts'
import { hatchery } from './a-hatchery.ts'

const rooms: Record<Drawn, Room> = { hatchery, stables: hatchery, high: hatchery, safari: hatchery, aviary: hatchery }

export const handA: HallHand = {
  shell: (m, hall) => rooms[hall].shell(m),
  shellLamps: (hall, seconds, shade) => rooms[hall].lamps(seconds, shade),
  wall: (m, hall) => rooms[hall].wall(m),
  piece: (m, hall, own) => rooms[hall].piece(m, own),
  pieceLamps: (hall, own) => rooms[hall].local(own),
  thing: (press, hall) => rooms[hall].work(press),
  thingLamps: (hall, share, since) => rooms[hall].light(share, since),
  looks() {},
}
