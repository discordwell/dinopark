/**
 * What sets off a small break. Two strangers of 2026-12-23 paid $3M for an electric fence again and again, and the very animal got out; day-5
 * (2026-12-26) had Juniper named by THREAT, bought her fence, and two hours later Bramble was out: "I had NO warning". Now nothing is thrown:
 * whoever is named goes, when it was said it would, and a fence is worth what is said of it.
 */
import { describe, expect, it } from 'vitest'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import type { FenceKind } from '../data/frontBack.ts'
import { ROSTER } from '../data/risk.ts'
import { penById } from '../frontback/park.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { animalView, keeperIn, threatView, wellOf } from '../view/runView.ts'
import { WILD } from '../data/control.ts'
import { playIsle } from '../areas/play.ts'
import { nextOn, nextOut } from '../areas/escapes.ts'
import { landingZoo } from '../areas/zoo.ts'
import { DAY_TICKS } from './clock.ts'
import { dueEscape, nextNow } from './escapes.ts'
import { playRunning } from './play.ts'
import type { Run } from './state.ts'
import { nextOf, steppedOn, stirsOf, type Herd } from './unrest.ts'

/** A zoo on its fourth morning, before anybody was out. */
const zoo = (seed: number): Run => {
  const { run } = playRunning(seed, 'follower', { days: 3 })
  expect(run.met).toHaveLength(0)
  return Object.assign(run, { firstEscapeOn: null, tick: 3 * DAY_TICKS + 100 })
}
/** Months until somebody of this park is at its top, all of them fenced alike, with nothing owed; Infinity where nobody ever is. */
function until(run: Run, fence: FenceKind, fed: boolean): Map<string, number> {
  const park = { ...run.park, pens: run.park.pens.map((p) => ({ ...p, fence })), ...(fed ? {} : { buildings: run.park.buildings.filter((b) => b.kind !== 'yard') }) }
  return new Map(stirsOf(park).filter((s) => (fed ? s.why === 'wire' || s.why === 'strong' : s.why === 'hungry')).map((s) => [penById(park, s.pen)!.species, s.rise > 0 ? s.top / s.rise : Infinity]))
}

describe('unrest', () => {
  it('takes a hungry hunter over wire in little more than a month, a fed one in five, and a fed plant-eater never; a better fence holds as much longer as it is higher', () => {
    const run = playRunning(4, 'careful', { days: 9, leaves: true }).run, hungry = until(run, 'wire', false), fed = until(run, 'wire', true)
    expect(hungry.size).toBeGreaterThan(1)
    for (const [species, months] of hungry) if (WILD[species as keyof typeof WILD].nature === 'hunter') expect(months).toBeLessThan(2.5)
    for (const [species, months] of fed) if (WILD[species as keyof typeof WILD].nature === 'grazer') expect(months).toBe(Infinity)
    for (const [species, months] of hungry) {
      expect(fed.get(species) ?? Infinity).toBeGreaterThan(3 * months)
      expect(until(run, 'electric', false).get(species)).toBeCloseTo(2 * months, 9)
      expect(until(run, 'moat', false).get(species)).toBeCloseTo(3 * months, 9)
    }
  }, 60_000)

  it('climbs while an animal lacks something, and sinks to nothing once it does not', () => {
    const { park } = playRunning(4, 'careful', { days: 9, leaves: true }).run, herd = (p: typeof park, unrest: Herd['unrest']): Herd => ({ park: p, unrest, owed: null, only: false, shut: () => false })
    const bare = { ...park, buildings: park.buildings.filter((b) => b.kind !== 'yard') }
    let unrest: Herd['unrest'] = new Map()
    for (let i = 0; i < 15; i++) unrest = steppedOn(herd(bare, unrest))
    const calm = stirsOf(park).find((s) => s.rise < 0 && stirsOf(bare).some((q) => q.pen === s.pen && q.why === 'hungry'))!, high = unrest.get(calm.pen)!
    expect(high).toBeGreaterThan(0)
    unrest = steppedOn(herd(park, unrest))
    expect(unrest.get(calm.pen)).toBeLessThan(high)
    for (let i = 0; i < 40 * UNREST.steps; i++) unrest = new Map([[calm.pen, steppedOn(herd(park, unrest)).get(calm.pen)!]])
    expect(unrest.get(calm.pen)).toBe(0)
  }, 60_000)

  it('takes another along that is as near to its top', () => {
    const { park } = playRunning(4, 'careful', { days: 9, leaves: true }).run, [a, b] = [...stirsOf(park)].sort((p, q) => q.rise - p.rise)
    const next = (at: number) => nextOf({ park, unrest: new Map([[a!.pen, a!.top], [b!.pen, b!.top * at]]), owed: null, only: false, shut: () => false })!
    expect(next(0.97).pens).toEqual([a!.pen, b!.pen])
    expect(next(0.2).pens).toEqual([a!.pen])
  }, 60_000)
})

describe('who THREAT names', () => {
  it('is whoever goes, and it had said "any day now" of it for a good while', () => {
    let out = 0
    for (const seed of [101, 102, 103, 104]) {
      let since = 0, soon: string | null = null
      playRunning(seed, 'follower', { leaves: true, days: 26, onTick(run) {
        if (run.escape) {
          if (soon !== null) { expect(run.escape.case.pens.map(String).join()).toBe(soon); expect(run.tick - since).toBeGreaterThan(MONTH_TICKS / 20); out++ }
          soon = null
          return
        }
        const t = threatView(run), now = t?.soon ? t.pens.join() : null
        if (now !== null) for (const id of t!.pens) expect(t!.says).toContain(penById(run.park, id)!.name)
        if (now !== soon) { soon = now; since = run.tick }
      } })
    }
    expect(out).toBeGreaterThan(5)
  }, 240_000)

  it('is the quiet one first, alone, whoever else is in the zoo', () => {
    const run = zoo(101), t = threatView(run)!
    expect(t.pens).toHaveLength(1)
    const quiet = run.park.pens.some((p) => WILD[p.species].nature === 'grazer')
    if (quiet) expect(WILD[penById(run.park, t.pen!)!.species].nature).toBe('grazer')
    run.unrest = new Map(run.park.pens.map((p) => [p.id, 5]))
    if (!run.parties.length) run.parties.push({} as never)
    let due = null
    for (; !due && run.tick < 5 * DAY_TICKS; run.tick++) due = dueEscape(run)
    expect(due!.pens).toEqual(t.pens)
  }, 60_000)

  it('is well, says a keeper on THREAT and on its card, before and for a day after; not of one that is hungry', () => {
    const run = zoo(101)
    run.unrest = new Map([[threatView(run)!.pen!, 0.9]])
    const t = threatView(run)!, { name } = penById(run.park, t.pen!)!, frame = { signs: [], mends: [], need: { kind: 'open' as const } }
    const card = (): string => animalView(run, t.pen!, null, frame, 0, keeperIn(run, t.pen!))!.notes?.map((n) => n.text).join() ?? ''
    expect(t.well).toContain(`A keeper: “${name} is well. `)
    expect(card()).toBe(t.well)
    // Once the first has been, and nobody is near the top, he has nothing to say of it.
    Object.assign(run, { met: ['first'], lastOver: -1e6, unrest: new Map() })
    expect(card()).toBe('')
    // day-7, 2026-12-27 (D304): "the keeper with one sentence for all of them". Of each animal another, and where somebody looks after it, by him, in words nobody else has.
    const { pens } = run.park, twelve = { ...run.park, pens: Array.from({ length: 12 }, (_, i) => ({ ...pens[0]!, id: 900 + i, name: `N${i}` })) }
    const words = (park: typeof run.park, id: number, how: 'wants' | 'wanted' = 'wants'): string => wellOf(park, [id], how)!.replace(/^[^“]*“\S+ /, '')
    expect(new Set(twelve.pens.map((p) => words(twelve, p.id))).size).toBe(12)
    expect(words(twelve, 900)).toBe('is well. It wants to see the other side.”')
    const his = { ...twelve, pens: twelve.pens.map((p, i) => ({ ...p, carer: i % 6 })) }
    for (const how of ['wants', 'wanted'] as const) expect(new Set(his.pens.map((p) => words(his, p.id, how))).size).toBe(12)
    his.pens.forEach((p) => expect(wellOf(his, [p.id], 'wants')).toMatch(new RegExp(`^${ROSTER[p.carer]}: “${p.name} is well\\. `)))
    // No keeper comes to it: that is why, and the line says so.
    const hungry = zoo(101)
    hungry.park = { ...hungry.park, buildings: hungry.park.buildings.filter((b) => b.kind !== 'yard') }
    expect(threatView(hungry)).toMatchObject({ says: expect.stringContaining('hungry'), well: null })
  }, 60_000)

  it('is kept in a save', () => {
    const run = zoo(101)
    run.unrest = new Map([[run.park.pens[0]!.id, 0.7]])
    expect(nextNow(openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run)).toEqual(nextNow(run))
  }, 60_000)
})

describe('on the island', () => {
  it('whoever has met none by the third month meets one, a quiet animal or a runner where there is one', () => {
    for (const seed of [1, 2, 3]) {
      const met: { kind: string; natures: string[]; month: number; owed: boolean }[] = []
      let named = ''
      playIsle(seed, landingZoo(seed), 'sensible', 6, { desk: 'good', onTick(r) {
        if (r.escape) { if (met.length < r.isle.outs) { const { area, case: c } = r.escape, site = r.isle.areas.find((a) => a.id === area)!.site; met.push({ kind: c.kind, natures: site.pens.map((p) => WILD[p.species].nature), month: r.tick / MONTH_TICKS, owed: met.length === 0 }); expect(`${area}:${c.pens.join()}`).toBe(named) } return }
        const n = nextOn(r.isle, r.tick)
        named = n ? `${n.area}:${n.pens.join()}` : ''
        if (n) expect(nextOut(r.isle, r.tick)!.case.pens).toEqual(n.pens)
      } })
      expect(met.length).toBeGreaterThan(0)
      expect(met[0]!.month).toBeLessThan(UNREST.islandFirst + UNREST.owed + UNREST.within + 0.6)
      for (let i = 1; i < met.length; i++) expect(met[i]!.month - met[i - 1]!.month).toBeGreaterThanOrEqual(UNREST.rests)
    }
  }, 240_000)
})
