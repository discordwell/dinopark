/**
 * 2026-12-23: three of four fresh players walked the keepers' tunnels past "the same bucket, puddle, wheel and poster again and again", 40 seconds and more at a time, and came up
 * in the wrong pen, for its door had a number and the map a name.
 */
import { describe, expect, it } from 'vitest'
import { PLAYER } from '../data/breach.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { tunnelLegs } from '../breach/roomPlace.ts'
import { breachScenery } from './firstPersonView.ts'
import { ART, alongOf, roomPieces } from './roomPieces.ts'

describe.each(['compact', 'sprawling', 'exposed'] as const)('%s', (park) => {
  const act = oneNight(park)
  const { level } = act

  it('no walk of fifteen seconds below without something that only this tunnel of its zone has', () => {
    for (const room of level.rooms!) {
      const pieces = room.hatches.flatMap((h) => [...alongOf(level).get(h)!.values()])
      expect(new Set(pieces).size).toBe(pieces.length)
      const laid = roomPieces(level, room)
      room.hatches.forEach((h, i) => {
        // The door and the ladder's foot have the pen's name, and the corner; the rest is what stands along it.
        const own: Vec2[] = laid.filter((e) => e.key.startsWith(`room:tunnel:${i}:`) && ([ART.along, ART.corner, ART.shaft] as string[]).includes(e.asset)).map((e) => e.at)
        let since = 0
        for (const [a, b] of tunnelLegs(h)) {
          const long = distance(a, b)
          for (let m = 0; m <= long; m += 0.5) {
            const p = { x: a.x + ((b.x - a.x) * m) / Math.max(long, 1e-6), z: a.z + ((b.z - a.z) * m) / Math.max(long, 1e-6) }
            since = own.some((o) => distance(o, p) < 2) ? 0 : since + 0.5
            expect(since / PLAYER.walk, `${park} pen ${h.pen}`).toBeLessThan(15)
          }
        }
      })
    }
  })

  it('a pen is named below as the map names it: at its door, on the board, on the way and at its ladder', () => {
    const { namesBelow } = breachScenery(level, act.park)
    for (const h of level.rooms!.flatMap((r) => r.hatches)) {
      expect(namesBelow!.filter((n) => n.pen === h.pen).length, `${park} pen ${h.pen}`).toBeGreaterThanOrEqual(3)
    }
  })
})
