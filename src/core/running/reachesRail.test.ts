/** Who was given a place at a rail his legs do not reach turned back, though he could have looked from the front: on the islands that was nearly all of "Too far to walk" (2027-01-02). */
import { expect, it } from 'vitest'
import { firstWith } from '../testing/isleWith.ts'
import { MONTH_TICKS } from './clock.ts'
import { playRunning } from './play.ts'
import { gateOf, sightsOf, spotOf, stepsTo } from './sights.ts'
import { tickRun } from './step.ts'

const anywhere = (): boolean => true

it('nobody turns back from a pen that he could have looked at from one of its places', () => {
  // A zoo with a walk round a pen, and some who come for it and are given a rail beyond their legs, the front within them; and no bench on the way, which would give them more.
  const seen = firstWith(1, (seed) => {
    const { run } = playRunning(seed, 'careful', { days: 5, answers: 'closed', keepers: 'tunnel', gardens: 'none' })
    if (!sightsOf(run.park).some((s) => s.rails)) return null
    const known = new Set(run.parties.map((p) => p.id)), legs = new Map<number, number>(), turned: { readonly legs: number; readonly least: number }[] = []
    let spared = 0
    for (let n = 0; n < MONTH_TICKS; n++) {
      tickRun(run)
      const home = stepsTo(run.park, gateOf(run.park)), of = new Map(sightsOf(run.park).filter((s) => !s.line).map((s) => [s.pen, s]))
      for (const p of run.parties) {
        const s = of.get(p.came)
        if (known.has(p.id) || !s) continue
        if (!legs.has(p.id)) { legs.set(p.id, p.legs); if (p.legs >= 2 * home[s.front]! && p.legs < 2 * home[spotOf(p.id, s, anywhere)]!) spared++ }
        if (p.thought !== 'far') continue
        known.add(p.id)
        turned.push({ legs: legs.get(p.id)!, least: 2 * Math.min(...[s.front, ...(s.rails ?? []).map((r) => r.cell)].map((c) => home[c]!)) })
      }
    }
    return spared > 5 ? turned : null
  }, 24, 'a pen with a rail too far for some to whom its front is not')
  expect(seen.filter((p) => p.legs >= p.least)).toEqual([])
}, 120_000)

it('who can reach them all is spread round a pen as its rails have room, and who cannot goes to one he reaches', () => {
  const s = { pen: 3, front: 10, stars: 3, lack: null, guests: 100, nth: 1, tower: null, room: 16, rests: 0, lit: false, rails: [{ cell: 20, look: [1, 0], room: 16 }, { cell: 30, look: [0, 1], room: 16 }, { cell: 40, look: [-1, 0], room: 16 }] } as const
  const parties = Array.from({ length: 640 }, (_, id) => id), at = (reach: (cell: number) => boolean): ReadonlyMap<number, number> => { const n = new Map<number, number>(); for (const id of parties) { const c = spotOf(id, s, reach); n.set(c, (n.get(c) ?? 0) + 1) } return n }
  expect([...at(anywhere)].sort((a, b) => a[0] - b[0])).toEqual([[10, 160], [20, 160], [30, 160], [40, 160]])
  const near = at((c) => c === 10 || c === 20)
  expect([...near.keys()].sort()).toEqual([10, 20])
  expect(Math.min(...near.values())).toBeGreaterThan(200)
  expect([...at(() => false)]).toEqual([[10, 640]])
  // Whoever reached his own place keeps it, whatever else lies out of reach.
  for (const id of parties) { const own = spotOf(id, s, anywhere); if (own !== 40) expect(spotOf(id, s, (c) => c !== 40)).toBe(own) }
})
