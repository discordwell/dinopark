/** The station's truck goes round a yard on the island (D292). far-8: it "crawls over the lawn of the young at a walking pace", and six people were hurt meanwhile. */
import { expect, it } from 'vitest'
import { FH, FW, GROUND, groundOf, middleOf, squareAt, wayTo, type Spot } from '../control/ground.ts'
import { fieldOf } from './night.ts'
import { AT, LAND } from '../testing/zonesThere.ts'

/** The squares a way goes over, a metre at a time. */
const over = (from: Spot, way: readonly Spot[]): number[] => {
  const out: number[] = []
  let at = from
  for (const to of way) { const n = Math.max(1, Math.ceil(Math.hypot(to.x - at.x, to.y - at.y))); for (let i = 0; i <= n; i++) out.push(squareAt({ x: at.x + ((to.x - at.x) * i) / n, y: at.y + ((to.y - at.y) * i) / n })); at = to }
  return out
}

it('goes round the yard of the young from one side of it to the other, where people on foot go straight over it', () => {
  const g = groundOf(fieldOf(LAND.areas.find((a) => a.id === AT.hatchery)!)), yard = [...g.yard.keys()].filter((i) => g.yard[i])
  expect(yard.length).toBeGreaterThan(20)
  // From every open square just west of it to the first open one east of it in the same row.
  const rows = [...new Set(yard.map((i) => Math.floor(i / FW)))].filter((y) => y > 0 && y < FH - 1)
  let tried = 0, round = 0, feet = 0
  for (const y of rows) {
    const xs = yard.filter((i) => Math.floor(i / FW) === y).map((i) => i % FW), open = (x: number): boolean => x > 0 && x < FW - 1 && !g.yard[y * FW + x] && (g.kind[y * FW + x] === GROUND.open || g.kind[y * FW + x] === GROUND.road)
    const west = [1, 2, 3].map((d) => Math.min(...xs) - d).find(open), east = [1, 2, 3].map((d) => Math.max(...xs) + d).find(open)
    if (west === undefined || east === undefined) continue
    const from = middleOf(y * FW + west), to = middleOf(y * FW + east), way = wayTo(g, 'truck', from, to)
    if (!way.length) continue
    tried++
    if (over(from, way).every((i) => !g.yard[i])) round++
    if (over(from, wayTo(g, 'foot', from, to)).some((i) => g.yard[i])) feet++
  }
  expect(tried).toBeGreaterThan(2)
  expect(round / tried).toBeGreaterThan(0.6)
  expect(feet).toBeGreaterThan(0)
})
