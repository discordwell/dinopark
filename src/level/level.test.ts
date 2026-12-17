/**
 * Unit `level`: `generateBreachLevel` (section 4 of docs/design/01-mechanics.md, rules 61 to 79,
 * R11) on the document's parks, and section 9's level with its injected draws.
 * Pending until the unit lands: flip LIVE.
 */
import { describe, expect, vi } from 'vitest'
import type { BreachLevel } from '../contract/level.ts'
import type { PublicPark, RiskRecord } from '../contract/park.ts'
import { findPath } from '../core/geom/nav.ts'
import { LEVEL } from '../core/data/level.ts'
import { HEADLINE } from '../core/data/animals.ts'
import { memberId, penId, riskActIndex, seedOf } from '../core/ids.ts'
import { createRng } from '../core/rng.ts'
import { pending } from '../testing/pending.ts'
import { buildPark, cell, PLANS, riskOf } from '../testing/parks.ts'
import { drawLevel, generateBreachLevel, generateWithDraws } from './generate.ts'
import { cellCentre, levelNav } from './geometry.ts'

const LIVE = true
const test = pending('level', LIVE)

// Units `ratings` may still be stubs: fall back to a stand-in only while the real function throws
// NotImplemented, so these tests run the real ratings as soon as they land.
vi.mock('../core/ratings/rate.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../core/ratings/rate.ts')>()
  const { isNotImplemented } = await import('../core/todo.ts')
  const { standInRatings } = await import('./standInRatings.ts')
  return {
    ...real,
    ratePark: (...args: Parameters<typeof real.ratePark>) => {
      try {
        return real.ratePark(...args)
      } catch (error) {
        if (isNotImplemented(error)) return standInRatings(...args)
        throw error
      }
    },
  }
})
vi.mock('../core/ratings/funding.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('../core/ratings/funding.ts')>()
  const { isNotImplemented } = await import('../core/todo.ts')
  const { standInBoltHole } = await import('./standInRatings.ts')
  return {
    ...real,
    isBoltHole: (...args: Parameters<typeof real.isBoltHole>) => {
      try {
        return real.isBoltHole(...args)
      } catch (error) {
        if (isNotImplemented(error)) return standInBoltHole(...args)
        throw error
      }
    },
  }
})

const parks = Object.values(PLANS).map((plan) => ({ name: plan.name, park: buildPark(plan), risk: riskOf(plan) }))
const seeds = Array.from({ length: 4 }, (_, i) => seedOf(createRng(1234).fork(`seed:${i}`).int(2 ** 31)))

function each(body: (name: string, park: PublicPark, risk: RiskRecord) => void): void {
  for (const { name, park, risk } of parks) body(name, park, risk)
}

describe('the generator is a pure function', () => {
  test('the same park, risk and seed give the same level, and it survives JSON', () => {
    each((_, park, risk) => {
      for (const seed of seeds) {
        const a = generateBreachLevel(park, risk, seed)
        expect(generateBreachLevel(park, risk, seed)).toEqual(a)
        expect(JSON.parse(JSON.stringify(a))).toEqual(a)
      }
    })
  })

  test('it does not change its arguments', () => {
    each((_, park, risk) => {
      const before = JSON.stringify([park, risk])
      generateBreachLevel(park, risk, seeds[0] ?? seedOf(1))
      expect(JSON.stringify([park, risk])).toBe(before)
    })
  })

  test('the seed only matters through the draws', () => {
    each((_, park, risk) => {
      const seed = seeds[1] ?? seedOf(2)
      expect(generateWithDraws(park, risk, seed, drawLevel(park, risk, seed))).toEqual(generateBreachLevel(park, risk, seed))
    })
  })
})

describe('the level is playable', () => {
  test('every relay, station and the strongpoint can be reached on the nav grid from the spawn', () => {
    each((name, park, risk) => {
      for (const seed of seeds) {
        const level = generateBreachLevel(park, risk, seed)
        const nav = levelNav(level)
        const goals = [...level.relays.map((r) => r.cell), ...level.stations.map((s) => s.cell), level.strongpoint]
        for (const goal of goals) expect(findPath(nav, level.spawn.at, cellCentre(level, goal)), `${name}: cell ${goal}`).not.toBeNull()
      }
    })
  })

  test('two to six relays; strike distances from 20 to 36; member rolls in [0, 1)', () => {
    each((_, park, risk) => {
      const level = generateBreachLevel(park, risk, seeds[2] ?? seedOf(3))
      expect(level.relays.length).toBeGreaterThanOrEqual(LEVEL.relays.min)
      expect(level.relays.length).toBeLessThanOrEqual(LEVEL.relays.max)
      expect(level.strikeDistances).toHaveLength(HEADLINE.strikeDraws)
      for (const d of level.strikeDistances) expect(d >= HEADLINE.strikeCells.min && d <= HEADLINE.strikeCells.max && Number.isInteger(d)).toBe(true)
      for (const r of level.memberRolls) expect(r >= 0 && r < 1).toBe(true)
    })
  })

  test('the linear park\'s tour covers at least 70% of its public cells (R11)', () => {
    const linear = parks.find((p) => p.name === 'linear')
    if (!linear) throw new Error('no linear fixture')
    const level = generateBreachLevel(linear.park, linear.risk, seeds[0] ?? seedOf(1))
    expect(level.coverage.share).toBeGreaterThanOrEqual(LEVEL.coverageTarget)
    expect(level.headline.species).toBe('dilophosaurus')
    expect(level.headline.alpha).toBe(true)
  })

  test('the sprawling park: a T. rex culls three, and its tour lands in the 30 to 40 minute band', () => {
    const sprawling = parks.find((p) => p.name === 'sprawling')
    if (!sprawling) throw new Error('no sprawling fixture')
    const level = generateBreachLevel(sprawling.park, sprawling.risk, seeds[0] ?? seedOf(1))
    expect(level.headline.species).toBe('tyrannosaurus')
    expect(level.detail.culled).toHaveLength(3)
    expect(level.estimate.minutes).toBeGreaterThanOrEqual(LEVEL.minutes.min)
    expect(level.estimate.minutes).toBeLessThanOrEqual(LEVEL.minutes.max)
  })
})

describe("section 9's level", () => {
  const thrill = buildPark(PLANS.THRILL_SEEKER)
  const risk = riskOf(PLANS.THRILL_SEEKER)
  const injected = {
    ties: [],
    cull: [memberId(3), memberId(4), memberId(5)],
    strikeDistances: [24, 29, 33, 21, 30, 27, 22, 35, 26, 31, 20, 36],
    memberRolls: [0.81, 0.12],
  }
  const level = (): BreachLevel => generateWithDraws(thrill, risk, seedOf(941131843), injected)

  test('the animals: T. rex headline, stegosaurus loose by its fence, dilophosaurus loose by its stun', () => {
    const l = level()
    expect(l.headline).toMatchObject({ pen: penId(2), species: 'tyrannosaurus', alpha: false })
    expect(l.animals.find((a) => a.pen === penId(0))).toMatchObject({ state: 'loose', cause: { kind: 'fence', pen: penId(0) } })
    expect(l.animals.find((a) => a.pen === penId(1))).toMatchObject({ state: 'loose', cause: { kind: 'stun', pen: penId(1), day: 5 } })
  })

  test('the detail: Reyes injured, Okafor with you, Dana waiting at (9,8) for the first risky act', () => {
    const d = level().detail
    expect(d.injured).toEqual([memberId(1)])
    expect(d.companion).toBe(memberId(0))
    expect([...d.culled].sort()).toEqual([memberId(3), memberId(4), memberId(5)])
    expect(d.withYou).toEqual([memberId(0)])
    expect(d.scattered).toEqual([{ member: memberId(2), station: cell(9, 8), act: riskActIndex(0) }])
  })

  test('the roll call names every survivor, the station, the act, the injured and the dead', () => {
    const text = level().rollCall.join('\n')
    for (const name of ['Okafor', 'Dana', 'Reyes', 'Marsh', 'Abara', 'Lindqvist']) expect(text).toContain(name)
  })

  test('relays in tour order, 2 and 4 padding, packs 2, 1, 4, 2, 4, inside the minutes band', () => {
    const l = level()
    const inOrder = l.tour.waypoints.flatMap((w) => ('relay' in w ? l.relays.filter((r) => r.id === w.relay) : []))
    expect(inOrder.map((r) => r.cell)).toEqual([cell(13, 11), cell(9, 10), cell(15, 12), cell(15, 14), cell(20, 12)])
    expect(inOrder.map((r) => r.kind)).toEqual(['exhibit', 'padding', 'exhibit', 'padding', 'exhibit'])
    expect(inOrder.map((r) => l.packs.filter((p) => p.cell === r.cell).length)).toEqual([2, 1, 4, 2, 4])
    expect(l.estimate.minutes).toBeGreaterThanOrEqual(LEVEL.minutes.min)
    expect(l.estimate.minutes).toBeLessThanOrEqual(LEVEL.minutes.max)
    expect(l.strikeDistances.slice(0, 4)).toEqual([24, 29, 33, 21])
    expect(l.ending.containOffered).toBe(true)
  })
})
