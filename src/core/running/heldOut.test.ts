/** 2027-01-02: "Bruno breaks out in 1 s: storm", the zoo closed for it, and nobody came: a new coaster was on its test run, and the storm was over before its train was home. Then the next one was told at once. */
import { expect, it } from 'vitest'
import type { Case } from '../control/state.ts'
import { penById } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { FB_FENCE } from '../data/frontBack.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { firstWith } from '../testing/isleWith.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { breakOut, dueEscape, outIn } from './escapes.ts'
import { createHeldOut } from './heldOut.ts'
import { playRunning } from './play.ts'
import { cashOf, type Run } from './state.ts'
import { enter, tickRun } from './step.ts'
import { goesAt, isStorming } from './storm.ts'

/** A zoo whose every fence is strong, on till a storm is told. */
const stormy = (): Run => firstWith<Run>(101, (n) => {
  const found: Run[] = []
  playRunning(n, 'follower', { days: 6, onTick(run) {
    const id = run.park.round < STAR_ROUND.kept || cashOf(run) < FB_FENCE.electric.priceM ? undefined : run.park.pens.find((p) => p.fence === 'wire')?.id
    if (id !== undefined) enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id, fence: 'electric' } })
    if (!found.length && run.storms?.now) found.push(openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run)
  } })
  return found[0] ?? null
}, 6, 'a storm that is told')

it('lets whoever the storm let out go as soon as the test ride is home, after seconds that are counted, and not before', () => {
  const run = stormy(), { pen } = run.storms!.now!, due = goesAt(run.storms!.now!), held = createHeldOut<{ readonly case: Case }>((w) => w.case.pens.every((id) => penById(run.park, id) !== undefined)), ask = (holds: boolean) => { const c = dueEscape(run); return held.due(c && { case: c }, holds, run.tick) }
  const until = (stop: () => boolean, holds: boolean) => { for (let n = 0; n < 4000; n++) { const goes = ask(holds); if (goes) return goes; if (stop()) return null; tickRun(run) } throw new Error('no end to it') }
  const storm = run.storms!.now!
  // The ride comes home long after the storm is over.
  expect(until(() => run.tick > due && !isStorming(storm, run.tick) && run.storms?.now !== storm && run.tick > due + 200, true)).toBeNull()
  expect(held.next()).toBeNull()
  const home = run.tick, goes = until(() => { const next = held.next(); if (next) expect(next.who.case.pens).toContain(pen); return false }, false)!
  expect(goes.case.pens).toContain(pen)
  // Without its rain, for that has gone by; and counted down to the tick.
  expect(goes.case).toMatchObject({ rain: false, whys: ['storm'] })
  const counted = (run.tick - home) / RUN_CLOCK.ticksASecond
  expect(counted).toBeGreaterThan(3)
  expect(counted).toBeLessThan(15)
  const { now } = run.storms!
  expect(breakOut(run, goes.case)).toBe(true)
  // The storm that is told by then is another, and still comes.
  expect(run.storms!.now?.went).toBe(now?.went)
}, 120_000)

it('is as it was for one that nothing holds', () => {
  const run = stormy(), held = createHeldOut<{ readonly case: Case }>(() => true)
  for (let n = 0; n < 1000; n++) {
    const said = outIn(run), c = dueEscape(run), goes = held.due(c && { case: c }, false, run.tick)
    if (goes) { expect(goes.case).toBe(c); expect(said).toBe(0); return }
    tickRun(run)
  }
  throw new Error('nobody went')
}, 120_000)
