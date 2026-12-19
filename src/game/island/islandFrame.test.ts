/**
 * The stand-in for the core's screen functions (islandFrame.ts): it reads the rules and decides nothing, so its
 * prices, refusals and counts are the core's on a real landing (seed 1, the follower's zoo moved at the lease).
 */
import { describe, expect, it } from 'vitest'
import { islandStart } from '../../core/island/start.ts'
import { endMonth } from '../../core/island/month.ts'
import { islandClick, islandFrame } from './islandFrame.ts'
import { landingZoo } from './islandStart.ts'
import { REFUSAL } from './islandWords.ts'

const landed = islandStart(1, landingZoo(1))

describe("the island's first screen, read from the rules", () => {
  it('lands with the first zone ours, the town, the crates by name and the council open at 0 of 30 by month 4', () => {
    const f = islandFrame(landed)
    expect(f.zones.filter((z) => z.land === 'ours').map((z) => z.index)).toEqual([f.landing])
    expect(f.zones[f.town]!.land).toBe('town')
    expect(f.crates.length).toBeGreaterThan(0)
    expect(f.crates.every((c) => c.name.length > 0)).toBe(true)
    expect(f.letter).toEqual({ id: 'council', count: 0, ask: 30, by: 4 })
    expect(f.month).toBe(0)
  })

  it('prices wild land next to ours and refuses land that is not, and the town for its price', () => {
    const f = islandFrame(landed)
    const L = f.zones[f.landing]!
    const next = f.zones.find((z) => z.land === 'wild' && Math.max(Math.abs(z.x - L.x), Math.abs(z.y - L.y)) === 1)!
    const far = f.zones.find((z) => z.land === 'wild' && Math.abs(z.x - L.x) > 1)!
    expect(next.take).toEqual({ ok: true, priceM: 4 })
    const refused = islandClick(landed, { do: 'take', zone: far.index })
    expect(refused.ok ? null : REFUSAL(refused.refusal)).toBe('NOT NEXT TO OURS')
    const town = islandClick(landed, { do: 'take', zone: f.town })
    expect(town.ok ? null : REFUSAL(town.refusal)).toBe('NEED $604M')
  })

  it('opens a crate as a pen with its name in our zone, and refuses it on land not ours', () => {
    const f = islandFrame(landed)
    const crate = f.crates[0]!
    const wild = f.zones.find((z) => z.land === 'wild')!
    const no = islandClick(landed, { do: 'pen', zone: wild.index, crate: crate.index })
    expect(no.ok ? null : REFUSAL(no.refusal)).toBe('NOT OURS YET')
    const yes = islandClick(landed, { do: 'pen', zone: f.landing, crate: crate.index })
    if (!yes.ok) throw new Error('the pen was refused')
    const after = islandFrame(yes.island)
    expect(after.pens).toEqual([{ zone: f.landing, pen: 0, species: crate.species, name: crate.name, heads: crate.heads }])
    expect(after.crates.map((c) => c.index)).not.toContain(crate.index)
  })

  it("counts the letter from the month's beds, and shows nothing past the Tourist Board", () => {
    let island = landed
    for (const c of islandFrame(island).crates) {
      const o = islandClick(island, { do: 'pen', zone: island.landing, crate: c.index })
      if (o.ok) island = o.island
    }
    const { island: next } = endMonth(island)
    const f = islandFrame(next)
    expect(f.letter!.count).toBe(next.history.at(-1)!.filled)
    expect(f.letter!.count).toBeGreaterThan(0)
    const past = { ...next, letters: { ...next.letters, open: 2 } }
    expect(islandFrame(past).letter).toBeNull()
  })
})
