/**
 * What sets off a small break. Two strangers of 2026-12-23 paid $3M for an electric fence again and again, and the very animal got out; day-5
 * (2026-12-26) had Juniper named by THREAT, bought her fence, and two hours later Bramble was out: "I had NO warning". Now nothing is thrown:
 * whoever is named goes, when it was said it would, and a fence is worth what is said of it. Two more of 2026-12-29 fenced each one the window named, five of them,
 * and then Louie got out; and Daisy, fenced as well, stood there "any time now. Electric fence already.": the window names everybody, and a fence ends it.
 */
import { describe, expect, it } from 'vitest'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import type { FenceKind } from '../data/frontBack.ts'
import { reading } from '../frontback/hand.ts'
import { penById } from '../frontback/park.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { animalView, threatView } from '../view/runView.ts'
import { rowOf, threatRows, type GuardsAt } from '../view/threatRows.ts'
import { nearInZoo } from '../view/nearView.ts'
import { WILD } from '../data/control.ts'
import { commander } from '../control/commanders.ts'
import { playEscape } from '../control/escape.ts'
import { resultOf } from '../control/result.ts'
import { guardsIn } from '../control/soon.ts'
import { playIsle } from '../areas/play.ts'
import { comingOn, nextOn, nextOut } from '../areas/escapes.ts'
import { actOn, startIsle } from '../areas/run.ts'
import { landingZoo } from '../areas/zoo.ts'
import { firstWith, isleWith } from '../testing/isleWith.ts'
import { DAY_TICKS } from './clock.ts'
import { breakOut, caseNow, comingNow, dueEscape, endEscape, goesIn, nextNow } from './escapes.ts'
import { playRunning } from './play.ts'
import type { Run } from './state.ts'
import { enter, tickRun } from './step.ts'
import { STEP_TICKS, foretold, nextOf, steppedOn, stirsOf, type Herd } from './unrest.ts'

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
  it('takes a hungry hunter over wire in little more than a month, a fed one in four, and a fed plant-eater never; a better fence holds as much longer as it is higher', () => {
    const run = playRunning(4, 'careful', { days: 9, leaves: true }).run, hungry = until(run, 'wire', false), fed = until(run, 'wire', true)
    expect(hungry.size).toBeGreaterThan(1)
    for (const [species, months] of hungry) if (WILD[species as keyof typeof WILD].nature === 'hunter') expect(months).toBeLessThan(2.5)
    for (const [species, months] of fed) if (WILD[species as keyof typeof WILD].nature === 'grazer') expect(months).toBe(Infinity)
    // Behind a strong fence whoever is fed stays.
    for (const months of until(run, 'electric', true).values()) expect(months).toBe(Infinity)
    for (const [species, months] of hungry) {
      expect(fed.get(species) ?? Infinity).toBeGreaterThan(2.9 * months)
      expect(until(run, 'electric', false).get(species)).toBeCloseTo(2 * months, 9)
      expect(until(run, 'moat', false).get(species)).toBeCloseTo(3 * months, 9)
    }
  }, 240_000)

  it('climbs while an animal lacks something, and sinks to nothing once it does not', () => {
    const { park } = playRunning(4, 'careful', { days: 9, leaves: true }).run, herd = (p: typeof park, unrest: Herd['unrest']): Herd => ({ park: p, unrest, named: new Map(), owed: null, only: false, shut: () => false })
    const bare = { ...park, buildings: park.buildings.filter((b) => b.kind !== 'yard') }
    let unrest: Herd['unrest'] = new Map()
    for (let i = 0; i < 15; i++) unrest = steppedOn(herd(bare, unrest))
    const calm = stirsOf(park).find((s) => s.rise < 0 && stirsOf(bare).some((q) => q.pen === s.pen && q.why === 'hungry'))!, high = unrest.get(calm.pen)!
    expect(high).toBeGreaterThan(0)
    unrest = steppedOn(herd(park, unrest))
    expect(unrest.get(calm.pen)).toBeLessThan(high)
    for (let i = 0; i < 40 * UNREST.steps; i++) unrest = new Map([[calm.pen, steppedOn(herd(park, unrest)).get(calm.pen)!]])
    expect(unrest.get(calm.pen)).toBe(0)
  }, 240_000)

  it('takes another along that is as near to its top', () => {
    const { park: fed } = playRunning(4, 'careful', { days: 9, leaves: true }).run, park = { ...fed, buildings: fed.buildings.filter((q) => q.kind !== 'yard') }, [a, b] = [...stirsOf(park)].sort((p, q) => q.rise - p.rise)
    const next = (at: number) => nextOf({ park, unrest: new Map([[a!.pen, a!.top], [b!.pen, b!.top * at]]), named: new Map([[a!.pen, 1], [b!.pen, 1]]), owed: null, only: false, shut: () => false })!
    expect(next(0.97).pens).toEqual([a!.pen, b!.pen])
    expect(next(0.2).pens).toEqual([a!.pen])
    // Not if the window has only just come to name it.
    const h = { park, unrest: new Map([[a!.pen, a!.top], [b!.pen, b!.top]]), owed: null, only: false, shut: () => false }
    expect(nextOf({ ...h, named: new Map([[a!.pen, 1]]) })!.pens).toEqual([a!.pen])
  }, 240_000)
})

describe('who THREAT names', () => {
  it('is whoever goes, and it had said "any time now" of it for a good while', () => {
    let out = 0
    for (const seed of [101, 102, 103, 104]) {
      let since = 0, soon: number | null = null, named: readonly number[] = []
      playRunning(seed, 'follower', { leaves: true, days: 26, onTick(run) {
        if (run.escape) {
          // Another that is at its top by then may go with it, whom the window has as well.
          if (soon !== null) { expect(run.escape.case.pens[0]).toBe(soon); expect(named).toEqual(expect.arrayContaining([...run.escape.case.pens])); expect(run.tick - since).toBeGreaterThan(MONTH_TICKS / 20); out++ }
          soon = null
          return
        }
        const t = threatView(run), now = t?.soon ? t.pens[0]! : null
        named = comingNow(run).map((g) => g.pen)
        if (now !== null) expect(threatRows(run).filter((r) => r.soon).map((r) => r.name)).toContain(penById(run.park, now)!.name)
        if (now !== soon) { soon = now; since = run.tick }
      } })
    }
    expect(out).toBeGreaterThan(5)
  }, 240_000)

  it('is nobody the window has not named for half a month, however suddenly they are all at their fences', () => {
    const run = Object.assign(zoo(102), { met: ['first'], lastOver: -1e6 })
    // Nobody feeds them any more, and they have been restless for long.
    run.park = { ...run.park, buildings: run.park.buildings.filter((b) => b.kind !== 'yard') }
    run.unrest = new Map(run.park.pens.map((p) => [p.id, 5]))
    const from = run.tick
    while (goesIn(run) > 0 && run.tick < from + 3 * MONTH_TICKS) tickRun(run)
    expect(goesIn(run)).toBe(0)
    expect(run.tick - from).toBeGreaterThanOrEqual(UNREST.named * MONTH_TICKS)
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
  }, 240_000)

  it('has on its card why it may go and how soon guards would be there; and after it was out what came of that', () => {
    const run = zoo(101), first = threatView(run)!.pen!, { name } = penById(run.park, first)!, frame = { signs: [], mends: [], need: { kind: 'open' as const } }
    run.unrest = new Map([[first, 0.9]])
    let seconds: GuardsAt = () => null
    const card = (): string => ((v) => [...(v.mayGo ?? []).map((l) => l.text), v.wasOut].filter(Boolean).join(' '))(animalView(run, first, null, frame, 0, undefined, rowOf(run, first, seconds))!)
    expect(card()).toBe('May escape any time now: the first escape always comes.')
    seconds = (pen, storm) => guardsIn(run.park, pen, { seed: 1, rain: storm }).seconds
    expect(card()).toMatch(/^May escape any time now: the first escape always comes\. Guards need \d+ s\.$/)
    // The first is over, with nobody hurt: the month, the reason, and the bill.
    breakOut(run, caseNow(run)!)
    endEscape(run, { ...resultOf(playEscape(run.park, run.escape!.case, commander('good'))), killed: 0, menHurt: 0, billM: 0.1 })
    expect(card()).toMatch(/escaped in \w+, year 1: the first escape always comes\. Nobody hurt, \$100K\.$/)
    expect(card()).toContain(`${name} escaped`)
    // No keeper comes to it: that is why, and the line says so.
    const row = firstWith(101, (n) => {
      const run = zoo(n), hungry: Run = { ...run, park: { ...run.park, buildings: run.park.buildings.filter((b) => b.kind !== 'yard') } }, unfed = reading(hungry.park).pens.find((p) => !p.kept)
      if (!unfed) return null
      // It is the next to go.
      hungry.unrest = new Map([[unfed.pen.id, 0.9]])
      return threatRows(hungry).find((r) => r.key === String(unfed.pen.id)) ?? null
    }, 24, 'an animal that only a yard feeds, next to go')
    expect(row).toMatchObject({ why: 'Hungry', lacks: 'feed' })
  }, 240_000)

  it('is kept in a save', () => {
    const run = zoo(101)
    run.unrest = new Map([[run.park.pens[0]!.id, 0.7]])
    for (let i = 0; i < 2 * STEP_TICKS; i++) tickRun(run)
    const again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run
    expect(run.first).toBe(nextNow(run)!.pens[0])
    expect([nextNow(again), comingNow(again), again.first]).toEqual([nextNow(run), comingNow(run), run.first])
  }, 240_000)
})

describe('a fence he has paid for', () => {
  it('takes whoever it is round off the window and off the bar at once, and for good while it is fed, but in a storm; the first of all as well, and no other goes in its place', () => {
    for (const seed of [101, 102, 103]) {
      const run = zoo(seed)
      while (!nearInZoo(run).length) tickRun(run)
      const [first] = nearInZoo(run), before = threatRows(run).map((r) => r.key)
      expect(before).toContain(String(first))
      run.flowM = 20
      expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: first!, fence: 'electric' } })).toBe(true)
      expect(nearInZoo(run)).not.toContain(first)
      // Nobody comes to the window for it who had not been there.
      expect(threatRows(run).map((r) => r.key)).toEqual(before.filter((k) => k !== String(first)))
      for (let i = 0; i < 2 * DAY_TICKS; i++) {
        tickRun(run)
        expect(comingNow(run).filter((g) => g.pen === first && g.why !== 'hungry' && !g.storm)).toEqual([])
      }
    }
  }, 240_000)
})

describe('on the island', () => {
  // The two of 2026-12-29 had such an island, on which nobody had been let out for twenty months: five fences for those it named one after another, Daisy "any time now. Electric fence already.", and then Louie.
  it('names everybody at once, the one that is owed among them, and with a fence round each nobody is left to get out', () => {
    // Five and more that may go any day, and each of them fed: a fence does not hold whoever is hungry. And the rail of the one that is owed is not shut just now: on island 7 it was, for a party, and nothing gets out of that (2026-12-31).
    const r = startIsle(isleWith((i) => { const all = comingOn(i, i.day * MONTH_TICKS), { first } = i; return all.filter((g) => g.months <= 0).length > 4 && all.every((g) => g.why !== 'hungry') && first !== undefined && !i.shut.some((x) => x.area === first.area && x.pen === first.pen) }, 20, 11))
    r.isle = { ...r.isle, cashM: 60 }
    const all = comingOn(r.isle, r.tick)
    expect(all.filter((g) => g.months <= 0).length).toBeGreaterThan(4)
    expect(all.some((g) => g.area === r.isle.first!.area && g.pen === r.isle.first!.pen)).toBe(true)
    const next = nextOn(r.isle, r.tick)!
    expect(next.pens.every((pen) => all.some((g) => g.area === next.area && g.pen === pen)), 'who is next is named').toBe(true)
    for (const g of all) expect(actOn(r, { do: 'site', area: g.area, action: { type: 'fence', id: g.pen, fence: 'electric' } }).ok).toBe(true)
    expect(comingOn(r.isle, r.tick)).toEqual([])
    expect(nextOn(r.isle, r.tick)?.months ?? Infinity).toBeGreaterThan(UNREST.tells)
  }, 240_000)

  // The one that goes with the next was named on the last tick alone: what had gone by of a step was taken off twice (2027-01-01).
  it('has been named for so many months more, so many months on, whatever has gone by of the step', () => {
    const { park } = zoo(101), [p] = park.pens, h: Herd = { park, unrest: new Map(), named: new Map([[p!.id, 0.4]]), owed: p!.id, only: false, shut: () => false }
    expect(foretold(h, 0.1).named.get(p!.id)).toBeCloseTo(0.5, 9)
  })

  // With 0.65 times the money two went where "next" had been one of them till that very moment (704, home/answers, 2026-12-29): so with several purses.
  it('whoever has met none by the third month meets one, a quiet animal or a runner where there is one, and who is next, and with whom, had been said a good while', () => {
    let two = 0
    for (const seed of [1, 2, 3]) for (const purse of [0.65, 1, 1.3]) {
      const zoo = landingZoo(seed)
      let told = 0, built: unknown = null
      const met: { kind: string; natures: string[]; month: number; owed: boolean }[] = []
      let named = '', since = new Map<string, number>()
      playIsle(seed, { ...zoo, cashM: zoo.cashM * purse }, 'sensible', 6, { desk: 'good', onTick(r) {
        if (r.escape) { if (met.length < r.isle.outs) { const { area, case: c } = r.escape, site = r.isle.areas.find((a) => a.id === area)!.site; met.push({ kind: c.kind, natures: site.pens.map((p) => WILD[p.species].nature), month: r.tick / MONTH_TICKS, owed: met.length === 0 }); expect(`${area}:${c.pens.join()}`).toBe(named); if (c.pens.length > 1) two++; expect(r.tick - told, named).toBeGreaterThanOrEqual(STEP_TICKS * 2); for (const p of c.pens) expect(r.tick - (since.get(`${area}:${p}`) ?? r.tick)).toBeGreaterThanOrEqual(UNREST.named * MONTH_TICKS - STEP_TICKS) } return }
        since = new Map(comingOn(r.isle, r.tick).map((g) => [`${g.area}:${g.pen}`, since.get(`${g.area}:${g.pen}`) ?? r.tick]))
        const n = nextOn(r.isle, r.tick)
        const is = n ? `${n.area}:${n.pens.join()}` : ''
        // It may be another once he has built, and else only as one is over.
        if (is !== named || built === null) { if (r.isle.areas === built || built === null) told = r.tick; named = is }
        built = r.isle.areas
        if (n) expect(nextOut(r.isle, r.tick)!.case.pens).toEqual(n.pens)
      } })
      expect(met.length).toBeGreaterThan(0)
      expect(met[0]!.month).toBeLessThan(UNREST.islandFirst + UNREST.owed + UNREST.within + 0.6)
      for (let i = 1; i < met.length; i++) expect(met[i]!.month - met[i - 1]!.month).toBeGreaterThanOrEqual(UNREST.rests)
    }
    expect(two).toBeGreaterThan(1)
  }, 240_000)
})
