/**
 * R94: danger is a choice the player can see making. A pen's card shows how likely its animal is to
 * get out this week as it stands, and the part in hand shows what it risks beside what it adds.
 */
import { describe, expect, it } from 'vitest'
import type { OpenPark } from '../../contract/park.ts'
import { OPERATIONS } from '../data/operations.ts'
import { seedOf } from '../ids.ts'
import { applyCommand } from '../park/commands.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { startOperations } from '../acts/operations.ts'
import { consoleView } from '../view/consoleView.ts'
import { breachPoints } from './chance.ts'
import { rollDay } from './schedule.ts'
import { handRisk, weekRisk, WHOLE_WEEK } from './weekRisk.ts'

const thrill = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const opening: OpenPark = { ...thrill, operations: null, ipo: null }

describe('R94: a pen\'s chance this week', () => {
  it('is its chance a day over the week, and the likeliest pen also carries the quiet week r48 forces', () => {
    const week = weekRisk(opening, risk)
    const daily = opening.pens.map((p) => breachPoints(opening, risk, p.id).points / 100)
    const quiet = daily.reduce((q, p) => q * (1 - p) ** OPERATIONS.days, 1)
    const likeliest = daily.indexOf(Math.max(...daily))
    week.forEach((r, i) => {
      const own = 1 - (1 - (daily[i] as number)) ** OPERATIONS.days
      expect(r.chance).toBeCloseTo(i === likeliest ? own + quiet : own, 9)
    })
  })

  it('matches how often the rules let it out: 400 seeds of the opening week rolled day by day', () => {
    const week = weekRisk(opening, risk)
    const out = new Map(opening.pens.map((p) => [p.id, 0]))
    const seeds = 400
    for (let seed = 0; seed < seeds; seed++) {
      let ops = startOperations(seedOf(seed), opening, risk, 1).ops
      const pens = new Set<number>()
      for (let day = 1; day <= OPERATIONS.days; day++) {
        const rolled = rollDay(seedOf(seed), opening, risk, ops, day)
        for (const b of rolled) pens.add(b.pen)
        ops = { ...ops, consoleBreaches: ops.consoleBreaches + rolled.length }
      }
      for (const p of pens) out.set(p as never, (out.get(p as never) ?? 0) + 1)
    }
    for (const r of week) expect(Math.abs((out.get(r.pen) ?? 0) / seeds - r.chance)).toBeLessThan(0.07)
  })

  it('a heavier fence lowers it, and the hand says so before the click', () => {
    const rich: OpenPark = { ...opening, rounds: [...opening.rounds, { kind: 'bridge', amountM: 1000, demoThrill: null }] }
    const pen = rich.pens.find((p) => p.tier < 3)
    if (!pen) throw new Error('no pen below the heaviest fence')
    const heavier = applyCommand(rich, risk, { kind: 'setTier', pen: pen.id, tier: 3 }, 'betweenDays')
    if (!('park' in heavier)) throw new Error('refused')
    const hand = handRisk(rich, risk, pen.id, heavier.park, heavier.risk)
    const before = weekRisk(rich, risk).find((r) => r.pen === pen.id)?.chance ?? 0
    expect(hand.chance).toBeLessThan(before)
    expect(hand.weekCostM).toBeLessThan(0)
  })

  it('the console\'s pens carry it for the days still ahead, and nothing once the week is over', () => {
    const act = startOperations(seedOf(1), opening, risk, 1)
    const atStart = consoleView(act, []).pens
    expect(atStart.every((p) => p.weekChance > 0 && p.weekChance <= 1 && p.breakoutCostM > 0)).toBe(true)
    const over = consoleView({ ...act, ops: { ...act.ops, day: act.ops.lastDay, phase: { phase: 'betweenDays' } } }, []).pens
    expect(over.every((p) => p.weekChance === 0)).toBe(true)
    expect(weekRisk(opening, risk, WHOLE_WEEK).map((r) => r.chance)).toEqual(atStart.map((p) => p.weekChance))
  })
})

describe('R94: the red bar is the week\'s danger', () => {
  it('a park of plant-eaters gets out less than half as often as the same pens with predators in them', () => {
    const gentle: OpenPark = { ...opening, pens: opening.pens.map((p, i) => ({ ...p, species: i % 2 === 0 ? 'gallimimus' : 'stegosaurus', tier: 1 })) }
    const fierce: OpenPark = { ...opening, pens: opening.pens.map((p, i) => ({ ...p, species: i % 2 === 0 ? 'velociraptor' : 'tyrannosaurus', tier: 1 })) }
    const sum = (park: OpenPark): number => park.pens.reduce((s, p) => s + breachPoints(park, risk, p.id).points, 0)
    expect(sum(fierce)).toBeGreaterThan(2 * sum(gentle))
  })
})
