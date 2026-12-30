/** 2026-12-29: a new player spent some 20 clicks looking for land just bought: it lay at the window's edge, nothing named it, and that a hotel stood on it nobody said; and three prices were told for it. */
import { describe, expect, it } from 'vitest'
import { areaAct } from '../../core/areas/acts.ts'
import { forSaleNow, landSays, leastLandM } from '../../core/areas/landActs.ts'
import { zonesOn, type Area, type Isle } from '../../core/areas/state.ts'
import { SQUARE_M, areaSpec, heartOf } from '../../core/data/areas.ts'
import { BLOCK, USES, colOf, rowOf, type Use } from '../../core/data/squares.ts'
import { N } from '../../core/frontback/park.ts'
import { LAND as ISLAND } from '../../core/testing/zonesThere.ts'
import { islePages } from './isleBar.ts'
import { plotSays } from './landTool.ts'
import { COMES_WITH } from './landWords.ts'
import { groundSeen, newLandSign, newLandWashes } from './newLand.ts'

const rich: Isle = { ...ISLAND, cashM: 900 }
/** A zone of a kind bought on the first plots that do for it, and the island then. */
function bought(use: Use): { readonly isle: Isle; readonly area: Area; readonly squares: readonly number[] } {
  const free = forSaleNow(rich)
  for (const q of free) for (const squares of [[q], [q, q + 1], [q, q + 1, q + 2]]) {
    const out = squares.every((x) => free.includes(x)) ? areaAct(rich, { do: 'zone', use, squares }) : null
    if (out?.ok) return { isle: out.isle, area: out.isle.areas.at(-1)!, squares }
  }
  throw new Error(`no land here for a ${use}`)
}

describe('land just bought', () => {
  it('is looked at with its own plots in the middle, however many of its block they are', () => {
    for (const use of USES) {
      const { area, squares } = bought(use), s = areaSpec(area.id), g = groundSeen(area.site.squares)
      const mean = (of: (q: number) => number): number => (Math.min(...squares.map(of)) + Math.max(...squares.map(of)) + 1) / 2
      expect(s.x + (g.x0 + g.x1) / 2, use).toBeCloseTo(mean(colOf) * SQUARE_M, 6)
      expect(s.z + (g.z0 + g.z1) / 2, use).toBeCloseTo(mean(rowOf) * SQUARE_M, 6)
      // All of it, and never from nearer than two plots.
      expect(Math.min(g.x1 - g.x0, g.z1 - g.z0)).toBeGreaterThanOrEqual(2 * SQUARE_M - 1e-6)
    }
    expect(groundSeen()).toEqual({ x0: 0, z0: 0, x1: BLOCK.w * SQUARE_M, z1: BLOCK.h * SQUARE_M })
  })

  it('is lit whole, and brighter along its edge and nowhere else', () => {
    const { area } = bought('resort'), [all, edge] = newLandWashes(area)
    expect(all!.cells).toHaveLength(N / (BLOCK.w * BLOCK.h))
    // One plot of ten by ten cells: its rim.
    expect(edge!.cells).toHaveLength(36)
    expect(edge!.cells.every((c) => all!.cells.includes(c))).toBe(true)
    expect(edge!.opacity).toBeGreaterThan(all!.opacity * 3)
  })

  it('has its name over it, and what came with it by the words he read before he paid', () => {
    for (const use of USES) {
      const { isle, area } = bought(use), sign = newLandSign(isle, area), his = zonesOn(isle).find((z) => z.id === area.id)!.squares
      expect(sign.says).toBe(COMES_WITH(use))
      expect(sign.text.length).toBeGreaterThan(2)
      expect(his.some((q) => Math.abs(sign.x - colOf(q) * SQUARE_M) < 1 && rowOf(q) * SQUARE_M >= sign.z - 1), use).toBe(true)
    }
    const { isle, area } = bought('resort')
    expect(newLandSign(isle, area).text).toMatch(/^Resort/)
  })

  // What is said to come with it stands there, and nothing that stands there and matters is left out.
  it('came with what is said', () => {
    const HAS: Readonly<Record<Use, (a: Area) => boolean>> = {
      zoo: (a) => heartOf(a).pieces.length === 0, stables: (a) => heartOf(a).pieces.some((p) => p.what === 'barn'), safari: (a) => heartOf(a).pieces.some((p) => p.what === 'jeepYard'),
      aviary: (a) => (a.sky?.flyers.length ?? 0) > 0, hatchery: (a) => heartOf(a).pieces.some((p) => p.what === 'incubator'), resort: (a) => a.resorts.some((r) => r.given),
    }
    for (const use of USES) {
      const { area } = bought(use)
      expect(HAS[use](area), use).toBe(true)
      expect(area.site.buildings.some((b) => b.kind === 'lab'), use).toBe(true)
      expect(COMES_WITH(use)).toMatch(/keeper yard$/)
      expect(/hotel/.test(COMES_WITH(use)), use).toBe(area.resorts.some((r) => r.given))
    }
  })
})

describe('the price of a plot', () => {
  it('is what he pays for what he can have on it, the same over the plot and in the window; and a plot that cannot be had says why', () => {
    let priced = 0, refused = 0
    for (const q of forSaleNow(rich)) {
      const { uses, no } = landSays(rich, [q]), { says, bad } = plotSays(rich, q, null), hotel = uses.find((u) => u.use === 'resort')!
      if (no !== null) { refused++; expect(bad).toBe(true); expect(says).not.toMatch(/\$/); continue }
      priced++
      expect(bad).toBe(false)
      expect(says).toContain(`$${Number(hotel.priceM.toFixed(1))}M with a hotel`)
      const out = areaAct(rich, { do: 'zone', use: 'resort', squares: [q] })
      if (out.ok) expect(rich.cashM - out.isle.cashM).toBeCloseTo(hotel.priceM, 6)
    }
    expect(priced).toBeGreaterThan(5)
    expect(refused + priced).toBe(forSaleNow(rich).length)
  })
  it('is not told for a kind that wants more plots than one', () => {
    const q = forSaleNow(rich).find((x) => landSays(rich, [x]).no === null)!
    expect(plotSays(rich, q, 'safari').says).not.toMatch(/\$/)
    expect(plotSays(rich, q, 'resort').says).toMatch(/\$/)
  })
  it('stands on the bar as it stands in the window, "$25M" and not "$25.0M" beside it', () => {
    const [tile] = islePages('land', rich, undefined, null)[0]!.tiles!
    expect(tile!.price).toBe(`from $${Number(leastLandM(rich)!.toFixed(1))}M`)
  })
})
