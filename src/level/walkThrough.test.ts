/**
 * R99 (2026-12-18): "they should experience as much of the park as possible; they took the time to
 * build it after all." The night's route from the door to the strongpoint passes every exhibit the
 * player built, once, at its viewing point (its exhibit relay, which the way out needs), and the
 * route brings the park's pens into sight. Before R99 the way out needed the tour's first six relays,
 * which in the thrill-seeker's park sat at three of its six pens (several moments of one exhibit), and
 * the night skipped the rest.
 */
import { describe, expect, test } from 'vitest'
import type { BreachLevel } from '../contract/level.ts'
import type { PublicPark, RiskRecord } from '../contract/park.ts'

import { BAND_05 } from '../core/data/frontBack.ts'
import { seedOf } from '../core/ids.ts'
import { runToBreach } from '../core/scripted/run.ts'
import type { Persona } from '../core/scripted/personas.ts'
import { buildPark, PLANS, riskOf } from '../testing/parks.ts'
import { generateBreachLevel } from './generate.ts'
import { levelColliders } from './geometry.ts'
import { builtOf, pointsAlong, sightsAlong } from './sights.ts'

interface Night {
  readonly name: string
  readonly park: PublicPark
  readonly risk: RiskRecord
  readonly level: BreachLevel
}

const testParks = (): Night[] =>
  Object.values(PLANS).flatMap((plan) =>
    [1, 20261217].map((s) => {
      const park = buildPark(plan)
      const risk = riskOf(plan)
      return { name: `${plan.name} ${s}`, park, risk, level: generateBreachLevel(park, risk, seedOf(s)) }
    }),
  )

/** The thrill-seeker's and twist-aware's full parks, as the scripted players build them. */
const FULL: readonly (readonly [Persona, number])[] = [['thrillSeeker', 1], ['thrillSeeker', 2], ['twistAware', 2]]
const fullParks = (): Night[] =>
  FULL.flatMap(([persona, seed]) => {
    const s = runToBreach({ seed: seedOf(seed), persona, maxInputs: 400_000 }).final
    return s.act === 'breach' ? [{ name: `${persona} ${seed}`, park: s.park, risk: s.risk, level: s.level }] : []
  })

/**
 * R122 (2026-12-18): "the generator puts the first rifle's station on the leg between the silent first
 * relay and the next errand": the tour goes from the lead job to the first rifle's station, and (05 rule 12
 * chooses the jobs; the station is chosen for them, generate.ts) as few other jobs' boxes as a station
 * allows stand within BAND.firstLegClearMetres of that walk. The thrill-seeker's jobs stand round its
 * door, so its first leg passes two or three: nothing there is pulled unasked, and the lead points to the
 * rifle while the player is unarmed (05 rule 6).
 */
function checkFirstRifle(n: Night): void {
  const { level } = n
  const lead = level.relays.find((r) => r.kind === 'lead')
  expect(lead, n.name).toBeDefined()
  expect(level.firstRifle, n.name).toBeDefined()
  expect(level.tour.waypoints.slice(0, 2), n.name).toEqual([{ relay: lead?.id }, { station: level.firstRifle }])
  // 05 rule 12: the rounds follow the raptors in play (at least BAND_05.roundsPerRaptor each, the rifle's
  // included), and the first rifle's rack holds at least the rifle's own.
  const raptors = level.packs.filter((p) => p.species !== 'compy').reduce((sum, p) => sum + p.count, 0)
  const racks = level.stations.reduce((sum, st) => sum + st.rounds, 0)
  expect(racks, n.name).toBeGreaterThanOrEqual(Math.floor(raptors * BAND_05.roundsPerRaptor) - 1)
  expect(level.stations.find((st) => st.cell === level.firstRifle)?.rounds ?? 0, n.name).toBeGreaterThanOrEqual(BAND_05.rifleStart)
}

function checkWalk(n: Night): void {
  checkFirstRifle(n)
  const { level, park } = n
  const toured = level.tour.waypoints.flatMap((w) => ('relay' in w ? [level.relays[w.relay]] : []))
  const exhibits = level.relays.filter((r) => r.kind === 'exhibit')
  // Each pen's job a stop on the tour (05 section 5: a pen is two job places, its front and its back gate).
  for (const r of exhibits) expect(toured.filter((t) => t?.id === r.id), `${n.name}: exhibit relay ${r.id}`).toHaveLength(1)
  // 05 rule 7: every job is a stop, and the board is every one, in the tour's order (the lead's too, job 1),
  // no more than the band's most.
  expect(level.relays.every((r) => toured.filter((t) => t?.id === r.id).length === 1), n.name).toBe(true)
  expect(toured.length, n.name).toBeLessThanOrEqual(BAND_05.jobs[1])
  expect(level.doorRelays, n.name).toEqual(toured.map((t) => t?.id))
  // The route brings the pens into sight.
  const built = builtOf(park)
  const seen = sightsAlong(levelColliders(level), built, pointsAlong(level.tour.cells, level.cellWorldMetres), level.cellWorldMetres).seen
  const pens = built.filter((b) => b.kind === 'pen')
  expect(pens.filter((b) => seen.has(b.id)).length / pens.length, n.name).toBeGreaterThanOrEqual(0.75)
}

describe('R99: the night is a walk through the park you built', () => {
  test('the test parks: every job once, and the way out needs each', () => {
    for (const n of testParks()) checkWalk(n)
  })

  test('the full parks too', { timeout: 120_000 }, () => {
    for (const n of fullParks()) checkWalk(n)
  })
})
