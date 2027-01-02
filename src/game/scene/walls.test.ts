/**
 * R319 as a whole (2026-12-23): what is drawn between a knee and a head stops you, and nothing else does. The four fresh players of the one night each lost 15 to 50 seconds to walls
 * they could not see, and walked through boxes they could. tools/play/walls.ts stands a body everywhere on any ground, over the meshes the night really draws, and counts; here it
 * is asked of a stretch of compact with banks, rocks, crates and tables on it, and of all its rooms and tunnels.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { disagreements } from '../../../tools/play/wallsOf.ts'
import { footprints } from '../../../tools/look/footprintsOf.ts'
import { oneNight } from '../../core/testing/oneNight.ts'

const act = oneNight('compact')
const told = (at: Parameters<typeof disagreements>[1], kinds: readonly string[]): string[] =>
  disagreements(act, at).places.filter((p) => kinds.includes(p.kind)).map((p) => `${p.kind} ${p.what} at ${p.at.x.toFixed(1)},${p.at.z.toFixed(1)} (${p.size})`)

describe('the picture and the walls', () => {
  it('agree along a walk between banks', () => {
    // Before that day 28 unseen walls and 31 things walked through lay within thirty metres of here.
    const found = told({ x: 340, z: 180, r: 30 }, ['through', 'unseen', 'fall', 'pop'])
    expect(found.length, found.join('\n')).toBeLessThan(6)
  }, 120_000)
  it('agree in the keepers’ rooms and their tunnels', () => {
    // In each of its three halls the edge of the pens' board, and the recess of half a metre between the terminal and what stands beside it, into which nobody goes: longer or shorter as the hall lies to its door (2027-01-02: one of them moved).
    const found = disagreements(act, 'below').places.filter((p) => p.size > 8).map((p) => `${p.kind} ${p.what} at ${p.at.x},${p.at.z} (${p.size})`)
    expect(found.length, found.join('\n')).toBeLessThanOrEqual(6)
  }, 120_000)
  it('are read from the art as it is now', () => {
    expect(footprints() === readFileSync(new URL('../../core/data/footprints.ts', import.meta.url), 'utf8'), 'node tools/look/footprints.ts writes the table').toBe(true)
  }, 60_000)
})
