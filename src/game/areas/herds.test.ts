/** The guests an area draws (herds.ts guestWalks): where they walk is the screen's, and no place to look at may stop it. */
import { describe, expect, it } from 'vitest'
import { areaAct, landIsle } from '../../core/areas/acts.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { TURNS, doorOf, endsOf, penEnds, W, H } from '../../core/frontback/park.ts'
import { guestWalks } from './herds.ts'

describe('the guests on the paths', () => {
  it('come to a pen whose front is the very square they arrive on', () => {
    const start = landIsle(3, { cashM: 900, crates: [] })
    const bought = areaAct({ ...start, cashM: 900 }, { do: 'buy', area: 'stables' })
    if (!bought.ok) throw new Error('the stables were not sold')
    const flat = { ...bought.isle, cashM: 900, areas: bought.isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) }
    const door = doorOf(flat.areas[1]!.site.buildings[0]!)
    // A pen that looks onto the arrivals' own door.
    let seen = 0
    for (let corner = 0; corner < W * H; corner++) for (const turn of TURNS) {
      if (endsOf(corner, 3, turn).front !== door) continue
      const out = areaAct(flat, { do: 'site', area: 'stables', action: { type: 'pen', species: 'gallimimus', corner, turn, fence: 'wire' } })
      if (!out.ok) continue
      const a = readIsle(out.isle).areas[1]!
      expect(penEnds(a.area.site.pens.at(-1)!).front).toBe(door)
      const people = [0, 3, 40].flatMap((t) => guestWalks()(a, door, t))
      for (const g of people) expect(Number.isFinite(g.x) && Number.isFinite(g.z)).toBe(true)
      seen++
    }
    expect(seen).toBeGreaterThan(0)
  })
})
