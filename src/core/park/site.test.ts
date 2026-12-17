/** Unit `park`: the site from the map seed (r2) and a new park (r3, r4). */
import { describe, expect, it } from 'vitest'
import { MONEY } from '../data/economy.ts'
import { ROSTER } from '../data/risk.ts'
import { SITE, TERRAIN } from '../data/scale.ts'
import { cellAt } from '../ids.ts'
import { newPark } from './newPark.ts'
import { generateTerrain } from './site.ts'

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 7919 + 3)

const rowOf = (terrain: readonly string[], y: number): string[] => terrain.slice(y * SITE.width, (y + 1) * SITE.width)

/** Groups of 4-connected cells of one terrain. */
function components(terrain: readonly string[], kind: string): number[][] {
  const seen = new Set<number>()
  const out: number[][] = []
  terrain.forEach((t, start) => {
    if (t !== kind || seen.has(start)) return
    const group: number[] = []
    const queue = [start]
    seen.add(start)
    while (queue.length > 0) {
      const c = queue.pop() as number
      group.push(c)
      const x = c % SITE.width
      const y = Math.floor(c / SITE.width)
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        const n = cellAt(nx, ny)
        if (n !== null && terrain[n] === kind && !seen.has(n)) {
          seen.add(n)
          queue.push(n)
        }
      }
    }
    out.push(group)
  })
  return out
}

describe('the site (r2)', () => {
  it('r2: is 30 by 20 cells and the same seed draws the same site', () => {
    const a = generateTerrain(12345)
    expect(a).toHaveLength(SITE.width * SITE.height)
    expect(generateTerrain(12345)).toEqual(a)
    expect(generateTerrain(12346)).not.toEqual(a)
  })

  it('r2, r4: the south edge is dry on every seed, so the visitor center always fits', () => {
    for (const seed of SEEDS) {
      const t = generateTerrain(seed)
      for (let y = SITE.height - TERRAIN.drySouthRows; y < SITE.height; y++) expect(rowOf(t, y)).not.toContain('water')
    }
  })

  it('r2: one river, joined, running from the west edge to the east edge', () => {
    for (const seed of SEEDS) {
      const t = generateTerrain(seed)
      const rivers = components(t, 'water')
      expect(rivers).toHaveLength(TERRAIN.rivers)
      const xs = new Set((rivers[0] ?? []).map((c) => c % SITE.width))
      expect(xs.size).toBe(SITE.width)
    }
  })

  it('r2: ridges and forest patches are drawn on every seed', () => {
    for (const seed of SEEDS) {
      const t = generateTerrain(seed)
      expect(t.filter((c) => c === 'ridge').length).toBeGreaterThanOrEqual(TERRAIN.ridgeMinCells)
      expect(t.filter((c) => c === 'forest').length).toBeGreaterThan(0)
    }
  })
})

describe('a new park (r3, r4)', () => {
  it('r3, r4, R34: holds the seed round, six members in roster order, and only the visitor center and lab', () => {
    const park = newPark(99)
    expect(park.terrain).toEqual(generateTerrain(99))
    expect(park.rounds).toEqual([{ kind: 'seed', amountM: MONEY.seedRoundM, demoThrill: null }])
    expect(park.spentM).toBe(12)
    expect(park.detail.map((m) => m.name)).toEqual(ROSTER)
    expect(park.detail.map((m) => m.id)).toEqual([0, 1, 2, 3, 4, 5])
    expect([park.bunker, park.strongpoint]).toEqual([null, null])
    expect([park.pens, park.walk, park.views, park.stations]).toEqual([[], [], [], []])
    expect(JSON.parse(JSON.stringify(park))).toEqual(park)
  })
})
