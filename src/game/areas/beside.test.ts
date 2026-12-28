/** R449, "Side by side": which zones live beside the one in view, and that none of them loses a second by being drawn by turns. */
import { expect, it } from 'vitest'
import { areaSpec } from '../../core/data/areas.ts'
import { MANY_ISLES } from '../../core/testing/manyOfAKind.ts'
import { BESIDE, createTurns, zonesBeside } from './beside.ts'

it('are those in the window but the one he is in, the nearest first, three at the most, and none from so high that nobody is drawn on his feet', () => {
  const isle = MANY_ISLES[0]!, ids = isle.areas.map((a) => a.id), s = areaSpec('landing'), over = (half: number, x = s.x + 600, z = s.z + 100) => zonesBeside(isle, 'landing', { x, z, half }, 1.6)
  // Over the landing's north-east corner: the stables beside it before whatever lies farther off.
  expect(over(200)[0]).toBe(ids[1])
  expect(over(200)).not.toContain('landing')
  expect(over(BESIDE.half).length).toBeLessThanOrEqual(BESIDE.most)
  expect(over(BESIDE.half).length).toBeGreaterThan(1)
  expect(over(BESIDE.half + 1)).toEqual([])
  // Out at sea there is nobody.
  expect(over(60, -900, -900)).toEqual([])
})

it('come to life one a frame, the nearest first, and are drawn by turns then, each with all the time that has gone by since it came', () => {
  const turns = createTurns(), three = ['stables', 'high', 'woods'] as const, had = new Map<string, number>()
  for (let i = 0; i < 40; i++) {
    const now = turns(three, 0.02, 0.05)
    // Three built in one picture were seen as a halt (2026-12-28).
    if (i < 3) { expect(now.map((t) => t.id)).toEqual(three.slice(0, i + 1)); expect(now.filter((t) => t.at !== null).map((t) => t.id)).toEqual([three[i]]) }
    expect(now.filter((t) => t.at !== null).length).toBeLessThan(3)
    for (const t of now) had.set(t.id, (had.get(t.id) ?? 0) + (t.at?.life ?? 0))
  }
  for (const [i, id] of three.entries()) expect(had.get(id)!, id).toBeGreaterThan((40 - i) * 0.05 - 0.051)
  // Alone it is drawn every frame; and one that was away comes back with nothing of what it was away for.
  expect(turns(['stables'], 0.02, 0.05)[0]!.at).not.toBeNull()
  expect(turns(['stables', 'safari'], 0.02, 0.05).find((t) => t.id === 'safari')!.at).toEqual({ seconds: 0.02, life: 0.05 })
})
