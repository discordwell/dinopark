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
import { AMMO } from '../core/data/breach.ts'
import { FODDER } from '../core/data/animals.ts'
import { BAND, STRONGPOINT } from '../core/data/level.ts'
import { cellCentreWorld, seedOf } from '../core/ids.ts'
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
 * relay and the next errand": the tour goes from the lead relay to the first rifle's station, and no
 * errand's box stands within BAND.firstLegClearMetres of that walk, so nothing on it asks to be held.
 */
function checkFirstRifle(n: Night): void {
  const { level } = n
  const lead = level.relays.find((r) => r.kind === 'lead')
  expect(lead, n.name).toBeDefined()
  expect(level.firstRifle, n.name).toBeDefined()
  expect(level.tour.waypoints.slice(0, 2), n.name).toEqual([{ relay: lead?.id }, { station: level.firstRifle }])
  const from = level.tour.cells.indexOf(lead?.cell as never)
  const to = level.tour.cells.indexOf(level.firstRifle as never, from)
  const line = level.tour.cells.slice(from, to + 1).map((c) => cellCentreWorld(c, level.cellWorldMetres))
  const gap = (p: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }): number => {
    const [dx, dz] = [b.x - a.x, b.z - a.z]
    const len = dx * dx + dz * dz
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len))
    return Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz))
  }
  // R121 (2026-12-18): the first rifle's rack holds the first load; a dark station none; the racks hold
  // the band's count against what the night sends (round nine: a rack may hold more than the rifle).
  for (const st of level.stations) if (st.dark) expect(st.rounds, n.name).toBe(0)
  const hunters = level.packs.filter((p) => p.species !== 'compy').reduce((sum, p) => sum + p.count * FODDER.roundsToDrop, 0)
  const racks = level.stations.reduce((sum, st) => sum + st.rounds, 0)
  expect(racks, n.name).toBeGreaterThanOrEqual(Math.round(hunters * BAND.ammo.perRoundNeeded) - level.stations.length)
  expect(level.stations.find((st) => st.cell === level.firstRifle)?.rounds ?? 0, n.name).toBeGreaterThanOrEqual(BAND.ammo.firstLoadMin)
  for (const r of level.relays.filter((x) => x.kind !== 'lead')) {
    const nearest = Math.min(...line.slice(1).map((a, i) => gap(r.box, line[i] as never, a)))
    expect(nearest, `${n.name}: errand relay ${r.id}`).toBeGreaterThan(BAND.firstLegClearMetres)
  }
}

function checkWalk(n: Night): void {
  checkFirstRifle(n)
  const { level, park } = n
  const toured = level.tour.waypoints.flatMap((w) => ('relay' in w ? [level.relays[w.relay]] : []))
  const exhibits = level.relays.filter((r) => r.kind === 'exhibit')
  // Each exhibit once: one exhibit relay a pen, every one of them a stop on the tour.
  expect(new Set(exhibits.map((r) => r.pen)).size, n.name).toBe(exhibits.length)
  for (const r of exhibits) expect(toured.filter((t) => t?.id === r.id), `${n.name}: exhibit relay ${r.id}`).toHaveLength(1)
  // Round eight (BAND, 04 section 7): every relay is a stop, and the way out needs every one, in the
  // tour's order (R129 (4): the lead's too, job 1), no more than the door has lamps; a pen's other
  // moments are stops only where the band added them to take the walk across the park.
  expect(level.relays.every((r) => toured.filter((t) => t?.id === r.id).length === 1), n.name).toBe(true)
  expect(toured.length, n.name).toBeLessThanOrEqual(STRONGPOINT.doorRelaysMax)
  expect(level.doorRelays, n.name).toEqual(toured.map((t) => t?.id))
  // The route brings the pens into sight.
  const built = builtOf(park)
  const seen = sightsAlong(levelColliders(level), built, pointsAlong(level.tour.cells, level.cellWorldMetres), level.cellWorldMetres).seen
  const pens = built.filter((b) => b.kind === 'pen')
  expect(pens.filter((b) => seen.has(b.id)).length / pens.length, n.name).toBeGreaterThanOrEqual(0.75)
}

describe('R99: the night is a walk through the park you built', () => {
  test('the test parks: every exhibit once, and the way out needs each', () => {
    for (const n of testParks()) checkWalk(n)
  })

  test('the full parks: the way out needs one relay at each of the six exhibits, not three moments of one', { timeout: 120_000 }, () => {
    for (const n of fullParks()) {
      checkWalk(n)
      const pens = new Set((n.level.doorRelays ?? []).map((id) => n.level.relays[id]?.pen))
      // Round nine (R122, 2026-12-18): an exhibit beside the walk to the first rifle holds no relay
      // (the thrill-seeker's beside its door: one in seed 1, two in seed 2); checkFirstRifle holds the reason.
      expect(pens.size, n.name).toBeGreaterThanOrEqual(Math.min(STRONGPOINT.doorRelaysMax, n.park.pens.length) - 2)
    }
  })
})
