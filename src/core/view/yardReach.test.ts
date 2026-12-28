/** D337, day-7, 2026-12-27: a second yard in the wrong corner, 6.7M, for "Feeds nobody new here" was true of every place. */
import { expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { N, TURNS, penEnds, type FbPark } from '../frontback/park.ts'
import { readPark } from '../frontback/rules.ts'
import { playRunning } from '../running/play.ts'
import { yardReach, yardSays } from './yardReach.ts'

/** A zoo in which only the yard of the test feeds anybody new: the ground each yard that fits would light, and what stands on it. */
const zoo = (seed: number): FbPark => ({ ...playRunning(seed, 'careful', { days: 7, answers: 'closed' }).run.park, cashM: 400 })
const yardAt = (park: FbPark, corner: number): FbPark | null => { for (const turn of TURNS) { const out = act(park, { type: 'building', kind: 'yard', corner, turn }); if (out.ok) return { ...out.park, cashM: 400 } } return null }

it('lights the ground on which a pen would be fed and was not, and no other', () => {
  let on = 0, fed = 0, new_ = 0, lit_ = 0
  for (const seed of [2, 5]) {
    const park = zoo(seed), id = park.nextId
    for (let corner = 0; corner < N; corner += 37) {
      const after = yardAt(park, corner)
      if (!after) continue
      const lit = new Set(yardReach(park, after, id, readPark(after).pens).all)
      for (let c = 0; c < N; c += 5) for (const turn of TURNS) {
        const out = act(after, { type: 'pen', species: 'velociraptor', corner: c, turn, fence: 'wire' })
        if (!out.ok) continue
        const pen = out.park.pens.at(-1)!, { back } = penEnds(pen), kept = readPark(out.park).pens.find((p) => p.pen.id === pen.id)!.kept
        const before = act(park, { type: 'pen', species: 'velociraptor', corner: c, turn, fence: 'wire' }), had = before.ok && readPark(before.park).pens.at(-1)!.kept
        if (lit.has(back)) { on++; if (kept) fed++ }
        if (kept && !had) { new_++; if (lit.has(back)) lit_++ }
      }
    }
  }
  expect(on).toBeGreaterThan(40)
  expect(new_).toBeGreaterThan(40)
  // The pen itself, or the walk to it, may lie across the lane.
  expect(fed / on).toBeGreaterThan(0.8)
  expect(lit_ / new_).toBeGreaterThan(0.8)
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
      if (!misses) { said.add('fed'); expect(yardSays(reach)).toContain('Everybody is fed'); continue }
      if (misses.name !== name) continue
      said.add(misses.steps < 0 ? 'no lane' : 'far')
      if (misses.steps >= 0) { expect(misses.steps).toBeGreaterThan(FB_SPECIES.velociraptor.reach); expect(yardSays(reach)).toContain(`${name} is too far from here: ${misses.steps} squares, and they walk ${FB_SPECIES.velociraptor.reach}`) }
    }
  }
  expect([...said]).toEqual(expect.arrayContaining(['fed', 'far']))
}, 120_000)
