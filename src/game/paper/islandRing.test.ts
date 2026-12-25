/**
 * Playtest far-5, 2026-12-24 (2839 to 2891): the ring on the island's sheet "jumped by 150 m between two looks: it said I was at the side road when I was west of it", and
 * eighty seconds went over an empty plain. A road's arms part elsewhere on the paper than on the ground; at the fork he is at the fork, whichever arm his pen takes.
 */
import { describe, expect, it } from 'vitest'
import { HEARTS } from '../../core/data/areas.ts'
import { isleSheetOf } from '../../core/paper/isle.ts'
import { guessOnIsle } from './island.ts'

const areas = [...HEARTS], sheet = isleSheetOf({ areas, owns: areas } as never)
const at = (from: string, to: string, others: readonly string[], share: number, fork: number) =>
  guessOnIsle({ sheet, done: [], came: [], on: true, pen: { from, to, parts: { at: fork, to: others }, share, reach: 0.05, turn: 0, halfAngle: 1 } } as never)!

describe.each(areas)('on the road out of %s', (from) => {
  const to = [...areas.filter((a) => a !== from), 'town']
  it.each([0.3, 0.5, 0.7])('the ring goes on at the fork from one arm to the next, the fork at %f of the way there', (fork) => {
    for (const a of to) for (const b of to) if (a !== b) {
      const others = [a, b], [p, q] = [at(from, a, others, fork - 0.002, fork), at(from, b, others, fork + 0.002, fork)]
      expect(Math.hypot(p.x - q.x, p.y - q.y), `${a} and ${b}`).toBeLessThan(4)
    }
  })
  it('and never goes back as he goes on', () => {
    for (const a of to) {
      const ends = [0, 1].map((s) => at(from, a, to, s, 0.5)), steps = Array.from({ length: 41 }, (_, i) => at(from, a, to, i / 40, 0.5))
      const long = steps.reduce((t, p, i) => (i === 0 ? 0 : t + Math.hypot(p.x - steps[i - 1]!.x, p.y - steps[i - 1]!.y)), 0)
      expect(long).toBeGreaterThanOrEqual(Math.hypot(ends[0]!.x - ends[1]!.x, ends[0]!.y - ends[1]!.y) - 1)
    }
  })
})
