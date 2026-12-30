/** Why an animal has not three stars is said at every sign of it, by one line (four of ten looked for it where it did not stand, 2026-12-30); and whom each way of the keepers' feeds (player c of the same day could not tell). */
import { beforeAll, describe, expect, it } from 'vitest'
import { doorOf, isLane, keepersAt, penById } from '../frontback/park.ts'
import { reading } from '../frontback/hand.ts'
import { isBelow } from '../frontback/ways.ts'
import { feeds, foodOver } from '../running/keepers.ts'
import { playRunning } from '../running/play.ts'
import type { Run } from '../running/state.ts'
import { fbFrame } from './fbView.ts'
import { backBand, wayNamed } from './layWay.ts'
import { whyStars } from './penReason.ts'
import { animalView } from './runView.ts'

let runs: readonly Run[]
beforeAll(() => { runs = [[1, 'careful', 1], [2, 'careless', 5], [3, 'optimiser', 7]].map(([seed, who, days]) => playRunning(seed as number, who as 'careful', { days: days as number, leaves: true }).run) }, 120_000)

describe('every pen with fewer than three stars', () => {
  it('has a reason in words, the first line of its card that says anything is wrong', () => {
    let hungry = 0, others = 0
    for (const run of runs) for (const { pen, stars, kept } of reading(run.park).pens) {
      if (stars === 3) continue
      const v = animalView(run, pen.id, null, fbFrame(run.park, { held: null, turn: 'south', hover: null }))!, why = whyStars(v)
      expect(why?.text, `${pen.name} of zoo ${run.seed}, ${stars} stars`).toBeTruthy()
      if (!v.broken) expect(why!.text).toBe(kept ? v.held.text : v.fed!.text)
      if (kept) others++; else hungry++
    }
    expect(Math.min(hungry, others), JSON.stringify({ hungry, others })).toBeGreaterThan(0)
  })
})

it('names whom food comes to over a square of the keepers\' own, from the yard\'s door to the pen, and nobody where none does', () => {
  let ways = 0
  for (const { park } of runs) {
    const over = foodOver(park)
    for (const [yard, pens] of feeds(park)) for (const id of pens) {
      const pen = penById(park, id)!
      const by = pen.tunnel ? over.below : over.back
      expect(by.get(doorOf(park.buildings.find((b) => b.id === yard)!))).toContain(id)
      expect(by.get(keepersAt(pen))).toContain(id)
      ways++
    }
    park.kind.forEach((k, c) => {
      const says = wayNamed(park, c, true)
      if (isLane(k) || isBelow(park, c)) expect(says, `${c}`).not.toBeNull()
      says?.forEach((text, i) => { if (i % 2) expect(text).toMatch((says[i - 1] === 'Tunnel' ? over.below : over.back).has(c) ? /^Feeds [A-Z]/ : /^Feeds nobody\.$/) })
      if (isLane(k)) expect(backBand(park).length).toBeGreaterThan(0)
    })
  }
  expect(ways).toBeGreaterThan(5)
})
