/** An island kept while its pens had hatches, on which one of the men had spoken of one (till 2026-12-30): it opens, with the day of it, and goes on. */
import { expect, it } from 'vitest'
import { playIsle } from '../areas/play.ts'
import { startIsle, tickIsle } from '../areas/run.ts'
import { landingZoo } from '../areas/zoo.ts'
import { encodeIsle, openIsle } from './isleKeep.ts'

it('opens and goes on, whatever was said of a hatch', () => {
  const { isle } = playIsle(5, landingZoo(5), 'sensible', 3), day = isle.day
  const { run } = openIsle(encodeIsle({ run: startIsle({ ...isle, big: { on: day, came: day }, hatch: day }) }, 0))!
  expect(run.isle.hatch).toBe(day)
  const from = run.tick
  for (let i = 0; i < 20; i++) tickIsle(run)
  expect(run.tick).toBeGreaterThan(from)
  expect(run.isle.hatch).toBe(day)
}, 60_000)
