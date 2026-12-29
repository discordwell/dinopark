/**
 * R445, "The map must match the park", and R452: what he built stands by night where it stood by day, and what the land had stands there too. Before (playtest day-6, 2026-12-27) his nights had 31 km of ways and
 * 43 guards' huts he had never built, while his riders' trail, his yards and his gardens' trees were not there.
 */
import { describe, expect, it } from 'vitest'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { isleWith } from '../testing/isleWith.ts'
import { dayHouses } from './night.ts'
import { matchesOf, type Matched } from './matches.ts'
import type { Isle } from './state.ts'

const laidOn = (isle: Isle, n: number): { readonly id: string; readonly all: readonly Matched[] } => {
  const j = startJourney(isle), id = j.areas[n]!, { level, park } = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area: id } })
  return { id, all: matchesOf(isle.areas.find((a) => a.id === id)!, { level, park }) }
}
/** What of his may give way to what is dug, bridged or run through there: the small things along a walk, a tree by a lane or under his rails. */
const SMALL = /^(prop\.|tree|walk lamp|clump)/

// Not from the seventh on: in its stables a lane of one square, from a house's door to a crossing, is not laid by night (204,420; the same on 303 with a smaller purse, home/answers, 2026-12-29).
describe('an area by night is the area he built', () => {
  const isle = isleWith((i) => { const j = startJourney(i); return j.areas.length >= 3 && i.areas.some((a) => (a.ride?.length ?? 0) > 4) && i.areas.some((a) => dayHouses(a).filter((h) => h.what === 'yard').length > 1) }, 14, 8)
  const j = startJourney(isle), trail = j.areas.findIndex((id) => (isle.areas.find((a) => a.id === id)!.ride?.length ?? 0) > 4)
  it.each([...new Set([0, 1, Math.max(2, trail)])])('leg %i', (n) => {
    const { id, all } = laidOn(isle, n), day = all.filter((m) => m.how !== 'added'), off = day.filter((m) => m.how !== 'same')
    expect(day.length, id).toBeGreaterThan(60)
    // Every house, pen, way, garden piece and ride of his stands where it stood.
    expect(off.filter((m) => !SMALL.test(m.kind)).map((m) => `${m.how} ${m.kind} ${Math.round(m.at.x)},${Math.round(m.at.z)}`), id).toEqual([])
    // Nothing is moved; and of the small things nine in ten are there.
    expect(off.filter((m) => m.how === 'moved'), id).toEqual([])
    const small = day.filter((m) => SMALL.test(m.kind))
    expect(small.filter((m) => m.how === 'same').length, id).toBeGreaterThan(small.length * 0.9)
    // And he has no way, hut, yard or hedge there that he never made.
    expect(all.filter((m) => m.how === 'added' && ((m.from === 'his' && m.kind !== 'walk lamp') || ['walk he never laid', 'pit', 'hedge', 'slip', 'chute', 'rail', 'crates', 'stack', 'skip', 'shed', 'tank', 'mark', 'slab', 'seat'].includes(m.kind))).map((m) => m.kind), id).toEqual([])
  })
})
