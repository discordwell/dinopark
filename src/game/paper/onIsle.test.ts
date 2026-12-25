/** 152 (playtest far-5, steps 2839, 2864, 2891): "it said I was at the side road when I was 150 m west of it". The ring on the island's sheet may be wide, never wrong. */
import { describe, expect, it } from 'vitest'
import { firstBearings } from '../../core/breach/mapNight.ts'
import { BEARINGS } from '../../core/data/mapNight.ts'
import { distance, type Vec2 } from '../../core/geom/vec2.ts'
import { roadLies } from '../../core/journey/roadLies.ts'
import { metresOf, pointAlong } from '../../core/journey/roadLine.ts'
import { isleSheetOf } from '../../core/paper/isle.ts'
import type { Journey, RoadSpec } from '../../contract/journey.ts'
import { guessOnIsle } from './island.ts'

const areas = ['landing', 'stables', 'high', 'hatchery'] as const
const sheet = isleSheetOf({ areas, owns: areas } as unknown as Journey)
/** The sheet's units to the island's metres (island.ts `at`). */
const metres = (g: { readonly x: number; readonly y: number }): Vec2 => ({ x: (g.x - 68) * 4, z: (g.y - 110) * 4 })

describe('the pencilled ring on the island’s sheet', () => {
  it.each([1, 7, 13, 24])('holds the place he stands on, however lost he is and on whichever arm the pen has him (island %i)', (seed) => {
    const lies = roadLies({ seed: seed * 16 + 2, from: 'stables', to: ['high', 'hatchery'] } as unknown as RoadSpec)
    const drawn = (at: Vec2, share: number, angle: number, radius: number) =>
      guessOnIsle({ sheet, done: [], came: ['landing', 'stables'], on: true, pen: { from: 'stables', to: ['high', 'hatchery'], lines: lies.lines, fork: lies.fork, at, radius, share, angle, yaw: 0, halfAngle: firstBearings(seed).fanDegrees } })!
    const place = (at: Vec2): Vec2 => metres(drawn(at, 0, 0, 0))
    // Where the arms part is where the printed ones do, and each comes in at its own gate.
    expect(distance(place(lies.fork!), { x: 1450, z: 555 })).toBeLessThan(25)
    expect(distance(place(lies.lines[0]!.at(-1)!), { x: 1450, z: 444 })).toBeLessThan(5)
    expect(distance(place(lies.lines[1]!.at(-1)!), { x: 1782, z: 800 })).toBeLessThan(5)
    for (const line of lies.lines) for (let s = 0; s <= metresOf(line); s += 30) for (const aside of [-40, 0, 40]) {
      const { at: on, along } = pointAlong(line, s), at = { x: on.x - along.z * aside, z: on.z + along.x * aside }
      for (let k = 0; k < 8; k++) {
        const g = drawn(at, BEARINGS.truthMost, (k * Math.PI) / 4, BEARINGS.loosest.circleMetres)
        expect(distance(metres(g), place(at))).toBeLessThanOrEqual(g.r * 4)
      }
    }
  })
})
