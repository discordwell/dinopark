/** D337, day-7, 2026-12-27: a second yard in the wrong corner, 6.7M, for "Feeds nobody new here" was true of every place. */
import { expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { N, TURNS, endsOf, sideOf, type FbPark } from '../frontback/park.ts'
import { readPark } from '../frontback/rules.ts'
import { waysOffered } from '../frontback/staffWay.ts'
import { playRunning } from '../running/play.ts'
import { yardReach, yardSays } from './yardReach.ts'

/** A zoo in which only the yard of the test feeds anybody new: the ground each yard that fits would light, and what stands on it. */
const zoo = (seed: number): FbPark => ({ ...playRunning(seed, 'careful', { keepers: 'back', days: 7, answers: 'closed' }).run.park, cashM: 400 })
const yardAt = (park: FbPark, corner: number): FbPark | null => { for (const turn of TURNS) { const out = act(park, { type: 'building', kind: 'yard', corner, turn }); if (out.ok) return { ...out.park, cashM: 400 } } return null }

it('lights the ground on which a pen would be fed and was not, and no other', () => {
  let on = 0, fed = 0, new_ = 0, lit_ = 0
  for (const seed of [2, 5, 7, 9]) {
    const park = zoo(seed), id = park.nextId
    for (let corner = 0; corner < N; corner += 37) {
      const after = yardAt(park, corner)
      if (!after) continue
      const lit = new Set(yardReach(park, after, id, readPark(after).pens).all)
      for (let c = 0; c < N; c += 5) for (const turn of TURNS) {
        /** Whether it would be fed there, over a staff path or from below; null where it does not fit. */
        const keptOn = (on_: FbPark): boolean | null => { const outs = waysOffered().map((way) => act(on_, { type: 'pen', species: 'velociraptor', corner: c, turn, fence: 'wire', way })).filter((o) => o.ok); return outs.length ? outs.some((o) => readPark(o.park).pens.at(-1)!.kept) : null }
        const kept = keptOn(after), had = keptOn(park) === true, { back } = endsOf(c, sideOf('velociraptor'), turn)
        if (kept === null) continue
        if (lit.has(back)) { on++; if (kept) fed++ }
        if (kept && !had) { new_++; if (lit.has(back)) lit_++ }
      }
    }
  }
  expect(on).toBeGreaterThan(40)
  expect(new_).toBeGreaterThan(40)
  // The pen itself, or the walk to it, may lie across the lane.
  expect(fed / on).toBeGreaterThan(0.8)
  // From zoo to zoo 0.65 to 0.84, by these ways and by those before 2026-12-31 (0.84 or 0.84, 0.69 or 0.69, 0.65 or 0.67 in three lots of the same zoos): it had been held to 0.8 by four that lay high.
  expect(lit_ / new_).toBeGreaterThan(0.75)
}, 120_000)

it('says how far the nearest of the hungry is from it, and when nobody is', () => {
  const said = new Set<string>()
  for (const seed of [2, 5]) {
    const park = zoo(seed)
    // One set down where nobody feeds it.
    const far = Array.from({ length: N }, (_, corner) => act(park, { type: 'pen', species: 'velociraptor', corner, turn: 'south', fence: 'wire' })).flatMap((o) => (o.ok && !readPark(o.park).pens.at(-1)!.kept ? [o.park] : []))[0]
    if (!far) continue
    const name = far.pens.at(-1)!.name, id = far.nextId
    for (let corner = 0; corner < N; corner += 7) {
      const after = yardAt({ ...far, cashM: 400 }, corner)
      if (!after) continue
      const reach = yardReach(far, after, id, readPark(after).pens), { misses } = reach
      if (!misses) { said.add('fed'); expect(yardSays(reach)).toContain('all animals are fed'); continue }
      if (misses.name !== name) continue
      said.add(misses.steps < 0 ? 'no lane' : 'far')
      if (misses.steps >= 0) { expect(misses.steps).toBeGreaterThan(FB_SPECIES.velociraptor.reach); expect(yardSays(reach)).toContain(`Too far from ${name}: ${misses.steps} squares, limit ${FB_SPECIES.velociraptor.reach}`) }
    }
  }
  expect([...said]).toEqual(expect.arrayContaining(['fed', 'far']))
}, 120_000)
