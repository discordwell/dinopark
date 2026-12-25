import { expect, test } from 'vitest'
import { Cut, lookStock } from '../../assets/looks/brochure/index.ts'
import { act } from '../../core/frontback/actions.ts'
import { runFor } from '../../core/frontback/coaster.ts'
import { playRunning } from '../../core/running/play.ts'
import { tunnelCoaster } from '../../core/running/tunnelBuilders.ts'
import { createRng } from '../../core/rng.ts'
import { glassWays, layFrames } from './tunnelScene.ts'

// Playtest day-3, 2026-12-25: with a coaster's glass laid through a pen, the piece after it came to the hand and the game stood still for good ("reading 'at'"). The hand draws a track
// from the piece it is at, and that part began on the last point of the glass.
test('a track with glass in it can be drawn from any of its pieces on', () => {
  const park = { ...playRunning(5, 'careful', { days: 9 }).run.park, cashM: 500 }, pen = park.pens.find((p) => p.species === 'triceratops')!
  const laid = act(park, tunnelCoaster(park, createRng(5).fork('tunnel'), 90, pen.id)!)
  if (!laid.ok) throw new Error('no tunnel')
  const run = runFor(laid.park.coasters!.find((c) => c.glass)!)!, cut = new Cut(lookStock('builder')), ink = { frame: '#ffffff', trim: '#ffffff' }
  expect(run.points.some((p) => p.glass)).toBe(true)
  for (const { a } of run.pieces) for (const { b } of run.pieces) if (b > a) expect(() => layFrames(cut, laid.park, glassWays(run.points.slice(a, b + 1)), ink), `from ${a} to ${b}`).not.toThrow()
}, 60_000)
