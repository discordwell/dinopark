/** R449, "Side by side": which zones live beside the one in view, and that none of them loses a second by being drawn by turns. */
import { expect, it } from 'vitest'
import { folkOnIsle } from '../../core/areas/folk.ts'
import { playIsle } from '../../core/areas/play.ts'
import { startIsle } from '../../core/areas/run.ts'
import { areaOf } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { areaSpec, type HeartId } from '../../core/data/areas.ts'
import { MANY_ISLES } from '../../core/testing/manyOfAKind.ts'
import { createFolkShow } from '../running/folk.ts'
import { createLife } from '../running/life.ts'
import { createPeople } from '../running/people.ts'
import { BESIDE, aboutBeside, createTurns, zonesBeside } from './beside.ts'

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
  const turns = createTurns(), three = ['stables1@1,1', 'high1@5,0', 'woods1@2,1'] as const, had = new Map<string, number>()
  for (let i = 0; i < 40; i++) {
    const now = turns(three, 0.02, 0.05)
    // Three built in one picture were seen as a halt (2026-12-28).
    if (i < 3) { expect(now.map((t) => t.id)).toEqual(three.slice(0, i + 1)); expect(now.filter((t) => t.at !== null).map((t) => t.id)).toEqual([three[i]]) }
    expect(now.filter((t) => t.at !== null).length).toBeLessThan(3)
    for (const t of now) had.set(t.id, (had.get(t.id) ?? 0) + (t.at?.life ?? 0))
  }
  for (const [i, id] of three.entries()) expect(had.get(id)!, id).toBeGreaterThan((40 - i) * 0.05 - 0.051)
  // Alone it is drawn every frame; and one that was away comes back with nothing of what it was away for.
  expect(turns([three[0]], 0.02, 0.05)[0]!.at).not.toBeNull()
  expect(turns([three[0], 'safari1@1,5'], 0.02, 0.05).find((t) => t.id === 'safari1@1,5')!.at).toEqual({ seconds: 0.02, life: 0.05 })
})

it('has those of the ten who are about in it, each where the rule has him, and none of another zone', () => {
  const { isle } = playIsle(5, landingZoo(5), 'squares', 8, { breeds: 'none' }), all = folkOnIsle(isle), id = all[0]!.on as HeartId, r = startIsle(isle), its = all.filter((o) => o.on === id)
  const ten = { show: createFolkShow(), now: { on: id, site: areaOf(isle, id)!.site, out: its, run: false, gate: { x: 0, z: 0 } }, on: () => true }
  const { about } = aboutBeside(r, id, { life: 0.1, seconds: 0.1, owed: 0, half: 60 }, createLife(), createPeople(), null, ten)
  for (const { who, at } of its) {
    const him = about!.more!.find((e) => e.key === `folk:${who}`)!
    expect(Math.hypot(him.at.x - at.x, him.at.z - at.z), who).toBeLessThan(6)
  }
  expect(about!.more!.filter((e) => /^folk:[a-z]+$/.test(e.key))).toHaveLength(its.length)
}, 120_000)
