/** "Too far to walk: Otto" led to a gondola and then to a card with no word of the walk (2027-01-02): everybody could walk to him, and who had turned back had been sent on round his pen. Other ground spares an animal only what it lacks where it stands. */
import { expect, it } from 'vitest'
import { playIsle } from './play.ts'
import { HAS, type Spared } from './faults.ts'
import { moveHelps } from './moveHelps.ts'
import { readIsle } from './reading.ts'
import { landingZoo } from './zoo.ts'

const ends = <T>(steps: Generator<void, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value } }

it('no move spares an animal what it does not lack', () => {
  const { isle } = playIsle(7, landingZoo(7), 'squares', 20), met = { works: 0, loud: 0, walk: 0 }
  for (const a of readIsle(isle).areas) for (const { pen } of a.site.pens) for (const spares of ['works', 'loud', 'walk'] satisfies Spared[]) {
    if (HAS[spares](a, pen.id)) continue
    met[spares]++
    expect(ends(moveHelps(isle, a.area.id, pen.id, spares)), `${pen.name}, ${spares}`).toBe(false)
  }
  expect(Math.min(...Object.values(met))).toBeGreaterThan(0)
}, 120_000)
