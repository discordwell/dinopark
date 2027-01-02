/**
 * Storms: what still gets out where every fence is strong (the coordinating session, 2026-12-29). The control screen is one of the game's three parts, and whoever had bought every
 * fence was never to see it before the great night. Told half a month ahead, with the animal's name; and he can do something about it, though not with a fence.
 */
import { describe, expect, it } from 'vitest'
import { commander } from '../control/commanders.ts'
import { playEscape, startEscape } from '../control/escape.ts'
import { resultOf } from '../control/result.ts'
import { landingZoo } from '../areas/zoo.ts'
import { playIsle } from '../areas/play.ts'
import { closedFor, comingOn, stormOn } from '../areas/escapes.ts'
import { actOn, enterIsle, walkOf, type IsleRun } from '../areas/run.ts'
import { areaOf } from '../areas/state.ts'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import { FB_FENCE } from '../data/frontBack.ts'
import { STORM } from '../data/storm.ts'
import { goesAt } from './storm.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { comingNow, dueEscape as dueNow } from './escapes.ts'
import { PERSON, playRunning } from './play.ts'
import { cashOf, type Run } from './state.ts'
import { enter, tickRun } from './step.ts'
import { STEP_TICKS } from './unrest.ts'

/** Every fence he can pay for is strong. */
const fences = (run: Run): void => {
  if (run.park.round < STAR_ROUND.kept || cashOf(run) < FB_FENCE.electric.priceM) return
  const id = run.park.pens.find((p) => p.fence === 'wire')?.id
  if (id !== undefined) enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id, fence: 'electric' } })
}
/** Such a zoo, on till a storm is told. */
function told(seed: number): Run {
  let at: Run | null = null
  const { run } = playRunning(seed, 'follower', { days: 6, onTick(run) { fences(run); if (!at && run.storms?.now) at = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run } })
  if (!at) throw new Error(`no storm in ${run.park.day} months`)
  return at
}
/** Ticks till something is out. */
const outIn = (run: Run, due: () => boolean, most = MONTH_TICKS): number => { let n = 0; while (!due() && n < most) { tickRun(run); n++ } return n }

describe('in the zoo', () => {
  it('the first escape is one, between the third month and the sixth, for whoever has bought every fence; the next is four months off at the least', () => {
    for (const seed of [101, 102, 103, 104]) {
      const outs: { month: number; rain: boolean; named: number }[] = []
      let since = new Map<number, number>(), was = false
      playRunning(seed, 'follower', { pace: PERSON, leaves: true, days: 16, onTick(run) {
        fences(run)
        if (run.escape) { if (!was) outs.push({ month: run.tick / MONTH_TICKS, rain: run.escape.case.rain, named: Math.min(...run.escape.case.pens.map((p) => run.tick - (since.get(p) ?? run.tick))) }); was = true; return }
        was = false
        if (run.tick % STEP_TICKS === 0) since = new Map(comingNow(run).map((g) => [g.pen, since.get(g.pen) ?? run.tick]))
      } })
      expect(outs[0]!.month, `zoo ${seed}`).toBeGreaterThan(STORM.first.from)
      expect(outs[0]!.month, `zoo ${seed}`).toBeLessThanOrEqual(STORM.first.by)
      for (const o of outs) { expect(o.rain).toBe(true); expect(o.named).toBeGreaterThanOrEqual(UNREST.named * MONTH_TICKS - STEP_TICKS) }
      for (let i = 1; i < outs.length; i++) expect(outs[i]!.month - outs[i - 1]!.month).toBeGreaterThan(STORM.apart - 0.1)
    }
  }, 120_000)

  it('comes to nobody whose fences are all of wire: there is no current to fail', () => {
    playRunning(101, 'follower', { leaves: true, days: 14, onTick(run) { expect(run.storms?.now).toBeUndefined(); expect(run.escape?.case.rain ?? false).toBe(false) } })
  }, 60_000)

  it('closed for it, has nobody in it from a little before until it is over, no takings, and an escape that nobody can die of', () => {
    const open = told(102), shut = openZoo(keepZoo({ run: open, fight: undefined, entries: null }))!.run, { on, pen } = shut.storms!.now!
    expect(enter(shut, { tick: shut.tick, kind: 'storm', shut: true })).toBe(true)
    expect(enter(shut, { tick: shut.tick, kind: 'storm', shut: true })).toBe(false)
    for (const run of [open, shut]) while (run.tick < on - Math.round(STORM.empties * MONTH_TICKS)) tickRun(run)
    const before = [open, shut].map((run) => run.today.takenM)
    expect(before[0]).toBeGreaterThan(0)
    // Whoever was in it may pay on his way out.
    for (const run of [open, shut]) while (run.tick < on) tickRun(run)
    expect(shut.parties.length).toBeLessThan(0.3 * open.parties.length)
    expect(shut.parties.filter((p) => p.pen >= 0 && p.doing !== 'ride')).toEqual([])
    let c = dueNow(shut)
    while (!c) { tickRun(shut); c = dueNow(shut) }
    expect(c).toMatchObject({ pens: [pen], rain: true, empty: true })
    const e = startEscape(shut.park, c)
    expect(e.guests).toEqual([])
    expect(resultOf(playEscape(shut.park, c, commander('idle'))).killed).toBe(0)
    // And open again as he likes, while it is not over.
    expect(enter(shut, { tick: shut.tick, kind: 'storm', shut: false })).toBe(true)
  }, 60_000)

  it('is kept in a save, and lets out the one that was named', () => {
    const run = told(102), again = openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run
    expect(again.storms).toEqual(run.storms)
    expect(comingNow(run)[0]).toMatchObject({ pen: run.storms!.now!.pen, storm: true })
    const ticks = outIn(run, () => dueNow(run) !== null)
    expect(dueNow(run)!.pens).toEqual([run.storms!.now!.pen])
    expect(ticks).toBeGreaterThan((UNREST.named - 0.1) * MONTH_TICKS)
  }, 60_000)
})

describe('on the island', () => {
  it('fails in one zone with strong fences, four months apart at the least, and never in the month before the great night', () => {
    let storms = 0
    for (const seed of [101, 102]) {
      const had: number[] = [], outs: number[] = []
      playIsle(seed, landingZoo(seed), 'sensible', 22, { desk: 'good', night: true, onTick(r) {
        const s = stormOn(r.isle), { big } = r.isle
        if (r.isle.outs > outs.length) outs.push(r.tick)
        if (!r.escape && r.tick % STEP_TICKS === 0 && r.isle.cashM >= FB_FENCE.electric.priceM) {
          const wire = r.isle.areas.flatMap((a) => a.site.pens.filter((p) => p.fence === 'wire').map((p) => ({ area: a.id, id: p.id })))[0]
          if (wire) enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'site', area: wire.area, action: { type: 'fence', id: wire.id, fence: 'electric' } } })
        }
        if (!s || s.went) return
        // The great one's month, counted from 1, and the one before it.
        if (big && big.came === null) expect(Math.floor(s.on / MONTH_TICKS) + 1, `island ${seed}, month ${r.isle.day + 1}`).toBeLessThan(big.on - 1)
        if (r.tick < s.on || had.at(-1) === s.on) return
        had.push(s.on)
        expect(areaOf(r.isle, s.area)!.site.pens.some((p) => p.fence !== 'wire')).toBe(true)
        // It is named as the storm's, or by what makes it restless where that lets it out before the storm does (island 101: nobody had fed it for half a month).
        const first = comingOn(r.isle, r.tick)[0]!
        expect(first).toMatchObject({ area: s.area, pen: s.pen })
        expect(first.storm === true || first.months < (goesAt(s) - r.tick) / MONTH_TICKS).toBe(true)
      } })
      for (let i = 1; i < had.length; i++) expect(had[i]! - had[i - 1]!).toBeGreaterThanOrEqual(STORM.apart * MONTH_TICKS)
      for (let i = 1; i < outs.length; i++) expect(outs[i]! - outs[i - 1]!).toBeGreaterThanOrEqual(UNREST.rests * MONTH_TICKS)
      storms += had.length
    }
    expect(storms).toBeGreaterThan(2)
  }, 240_000)

  it('closed, that zone alone is empty', () => {
    let r: IsleRun | null = null
    const found = new Error('found')
    try {
      playIsle(101, landingZoo(101), 'sensible', 14, { desk: 'good', onTick(x) {
        const wire = x.isle.areas.flatMap((a) => a.site.pens.filter((p) => p.fence === 'wire').map((p) => ({ area: a.id, id: p.id })))[0]
        if (wire && !x.escape && x.isle.cashM >= FB_FENCE.electric.priceM) enterIsle(x, { tick: x.tick, kind: 'act', act: { do: 'site', area: wire.area, action: { type: 'fence', id: wire.id, fence: 'electric' } } })
        const s = stormOn(x.isle)
        if (s && !s.shut) expect(actOn(x, { do: 'storm', shut: true }).ok).toBe(true)
        if (s && x.tick >= s.on) { r = x; throw found }
      } })
    } catch (e) { if (e !== found) throw e }
    const run = r!, { area } = stormOn(run.isle)!
    expect(closedFor(run.isle, area, run.tick)).toBe(true)
    const others = run.isle.areas.filter((a) => a.id !== area && (walkOf(run, a.id)?.parties.length ?? 0) > 0)
    expect(others.length).toBeGreaterThan(0)
    expect(walkOf(run, area)!.parties.filter((p) => p.pen >= 0 && p.doing !== 'ride')).toEqual([])
  }, 120_000)
})
