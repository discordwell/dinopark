/** D299, day-6, 2026-12-27: "Not fed: keepers 31 squares off", with a keepers' yard next door, twelve times, until it saw that another pen lay across the lane. */
import { expect, it } from 'vitest'
import { FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { N, TURNS, type FbPark } from '../frontback/park.ts'
import { readPark } from '../frontback/rules.ts'
import { playRunning } from '../running/play.ts'
import { acrossLane } from './laneWay.ts'

const REACH = FB_SPECIES.velociraptor.reach

it('names what is across the lane of a pen nobody would feed, and with that sold the keepers get there', () => {
  let named = 0, pens = 0, freed = 0
  const things = new Set<string>()
  for (const seed of [2, 6, 9, 11, 13, 14]) {
    const { run } = playRunning(seed, 'careful', { keepers: 'back', days: 7, answers: 'closed' }), park: FbPark = { ...run.park, cashM: 400 }
    for (let corner = 0; corner < N; corner++) for (const turn of TURNS) {
      const put = (on: FbPark): { readonly kept: boolean; readonly steps: number; readonly across: string | null } | null => {
        const out = act(on, { type: 'pen', species: 'velociraptor', corner, turn, fence: 'wire' })
        if (!out.ok) return null
        const pen = out.park.pens.at(-1)!, read = readPark(out.park).pens.find((p) => p.pen.id === pen.id)!
        return { kept: read.kept, steps: read.keeperSteps, across: acrossLane(on, pen) }
      }
      const now = put(park)
      if (!now || now.kept || now.across === null) continue
      named++
      things.add(now.across)
      const by = park.pens.find((p) => now.across === `${p.name}’s pen`)
      if (!by) continue
      const sold = act(park, { type: 'sell', id: by.id })
      if (!sold.ok) continue
      pens++
      const then = put({ ...sold.park, cashM: 400 })
      if (then && then.steps >= 0 && then.steps <= REACH) freed++
    }
  }
  expect(things.size).toBeGreaterThan(3)
  expect(named).toBeGreaterThan(pens)
  expect(pens).toBeGreaterThan(5)
  expect(freed).toBe(pens)
}, 120_000)
