import { Group } from 'three'
import type { HallHand, Drawn } from './seam.ts'
import type { Room } from './a-common.ts'
import { hatchery } from './a-hatchery.ts'
import { stables } from './a-stables.ts'
import { high, looks } from './a-high.ts'
import { safari } from './a-safari.ts'
import { aviary } from './a-aviary.ts'
import { woods } from './a-woods.ts'
import { townroad } from './a-townroad.ts'

const rooms: Record<Drawn, Room> = { hatchery, stables, high, safari, aviary, woods, townroad }

export const handA: HallHand = {
  shell: (m, hall) => rooms[hall].shell(m),
  shellLamps: (hall, seconds, shade) => rooms[hall].lamps(seconds, shade),
  wall: (m, hall) => rooms[hall].wall(m),
  piece: (m, hall, own, gone = 0) => rooms[hall].piece(m, own, gone),
  pieceLamps: (hall, own) => rooms[hall].local(own),
  thing(press, hall) {
    // The scene places this outer node at the hall origin every frame.
    const work = rooms[hall].work(press)
    return { root: new Group().add(work.root), pose: work.pose }
  },
  thingLamps: (hall, share, since) => rooms[hall].light(share, since),
  looks,
}
