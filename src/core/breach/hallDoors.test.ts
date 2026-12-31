/** Where a hall's doors above the ground stand: he comes to each on foot from inside the zone's gate, and gets back there from it. The count over many islands is tools/play/hallDoors.ts. */
import { expect, it } from 'vitest'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { kindOf } from '../data/areas.ts'
import { add, forward, scale } from '../geom/vec2.ts'
import { netOf, nodeNear } from '../ground/ways.ts'
import { nightGoesTo } from '../journey/areas.ts'
import { firstWith, legTo } from '../testing/isleWith.ts'
import { townSide } from './townWall.ts'
import { onGround, shutOff, walksOf } from './wayThrough.ts'

/** From the middle of the stables' hall to a door beside it, metres. */
const BESIDE = 27

// The stables' second door stood beside its hall ten metres outside the zone's own gate: nobody came to it, and whoever came up by it was shut out of the zone (island 1097 on squares, 2026-12-31).
it('a hall one side of which lies beyond the zone’s own gate has no door there', () => {
  const { level } = firstWith(1097, (n) => {
    const { isle } = playIsle(n, landingZoo(n), 'squares', 20, { desk: 'good', keepers: 'back' })
    return isle.areas.filter((a) => kindOf(a.id) === 'stables' && nightGoesTo(a)).map((a) => legTo(isle, a.id)).find(({ level: l }) => {
      const hall = l.rooms?.[0]
      return hall?.ways[0]!.own === 'feed' && [0, 1, 2, 3].some((k) => townSide(l, add(hall.mast.at, scale(forward((k * Math.PI) / 2), BESIDE))))
    }) ?? null
  })
  expect(shutOff(level).lost.filter((g) => g.name === 'the door of a hall')).toEqual([])
  for (const w of level.rooms![0]!.ways) {
    const n = nodeNear(netOf(level), 'person', onGround(level, w.door.before), 1.5)
    expect(n === -1 ? 0 : walksOf(level).home[n], `from the door of way ${w.id}`).toBe(1)
  }
}, 600_000)
