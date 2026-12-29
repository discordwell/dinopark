/** What went by day-7 under its hand (2026-12-27): a question at the second speed (D356), and a pen for $5.2M where the map had not come to rest yet (D379). */
import { expect, it } from 'vitest'
import { broods } from '../../core/areas/broods.ts'
import { NOTHING } from '../../core/areas/looksFor.ts'
import type { Happened, Isle, Party } from '../../core/areas/state.ts'
import { pairOn, settled } from '../../core/testing/nursery.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { asksHim, onItsWay } from './underWay.ts'

/** The first clutch laid from here on, and the island it was laid on. */
function laid(isle: Isle): { readonly isle: Isle; readonly h: Happened } {
  let now = isle
  for (let i = 0; i < 60; i++) { const out = broods(now), h = out.happened.find((x) => x.kind === 'laid'); now = out.isle; if (h) return { isle: now, h } }
  throw new Error('nothing was laid')
}

it('the clock slows for eggs he is called to, and for whoever writes about an animal of his; not for what he has said he does not look for', () => {
  const start = settled(pairOn('triceratops', {}, {})), { isle, h } = laid(start)
  expect(asksHim(isle, h)).toBe(true)
  // He has told the nurse what he looks for, and there is nothing of it in these; and what is new to everybody he is called to.
  const told: Isle = { ...isle, bred: { ...isle.bred, looks: NOTHING }, areas: isle.areas.map((a) => (a.brood ? { ...a, brood: { ...a.brood, clutches: a.brood.clutches.map(({ news: _, ...c }) => c) } } : a)) }
  expect(asksHim(told, h)).toBe(false)
  const party: Party = { kind: 'sees', nth: 0, on: 1, by: 4, paysM: 12, costM: 3, how: 'rail', who: [1, 6] }
  expect(asksHim(isle, { kind: 'party', party, how: 'comes' })).toBe(true)
  expect(asksHim(isle, { kind: 'party', party, how: 'missed' })).toBe(false)
  expect(asksHim(isle, { kind: 'party', party: { ...party, kind: 'quiet', who: [] }, how: 'comes' })).toBe(false)
})

it('a map on its way to another land is known from one that has as good as come to rest', () => {
  const to = { x: 1000, z: 600, half: 180 }
  expect(onItsWay({ x: 300, z: 600, half: 400 }, to)).toBe(true)
  expect(onItsWay({ x: 1000 - M, z: 600, half: 180 }, to)).toBe(true)
  expect(onItsWay({ x: 998, z: 601, half: 181 }, to)).toBe(false)
  expect(onItsWay({ x: 0, z: 0, half: 180 }, null)).toBe(false)
  // Sent to the "Best place" by the game's own button, his click there was refused (2026-12-29).
  expect(onItsWay({ x: 1000 - M, z: 600, half: 180 }, to, false)).toBe(false)
})
