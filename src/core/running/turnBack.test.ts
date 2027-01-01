/** day-3, 2026-12-25 (D80): he went to the island, and the ride he cared for most stayed in the zoo; no way led back from the farewell page. */
import { expect, it } from 'vitest'
import { landIsle } from '../areas/acts.ts'
import { zooLeft } from '../areas/zoo.ts'
import { mayLeave } from '../frontback/move.ts'
import { closingView } from '../view/runView.ts'
import { playRunning } from './play.ts'
import { cashOf } from './state.ts'
import { enter, tickRun } from './step.ts'
import { DAY_TICKS } from './clock.ts'
import { firstWith } from '../testing/isleWith.ts'

/** A zoo in its closing year with coasters, in which he may go, and nothing promised: an animal he has said yes for is fetched and paid as he leaves, and stays fetched. */
const left = firstWith(5, (seed) => {
  const { run } = playRunning(seed, 'careful', { days: 11, leaves: true, lines: 'good', coasters: 'good', answers: 'closed' })
  while (run.stage === 'closing' && !mayLeave(run.move!)) for (let i = 0; i < DAY_TICKS; i++) tickRun(run)
  return run.stage === 'closing' && run.park.coasters?.length && run.offer?.taken === undefined ? run : null
}, 24, 'a closing year with a coaster, leave to go and no animal promised away')
const closing = (): typeof left => structuredClone(left)

it('he turns round on the farewell page, and the zoo goes on as it stood', () => {
  const run = closing(), was = structuredClone({ month: run.move!.month, said: run.move!.said, cashM: cashOf(run), tick: run.tick })
  expect(enter(run, { tick: run.tick, kind: 'stay' })).toBe(false)
  expect(enter(run, { tick: run.tick, kind: 'move' })).toBe(true)
  expect(run.stage).toBe('moved')
  expect(enter(run, { tick: run.tick, kind: 'stay' })).toBe(true)
  expect(run.stage).toBe('closing')
  expect({ month: run.move!.month, said: run.move!.said, cashM: cashOf(run), tick: run.tick }).toEqual(was)
  expect(run.move!.moved).toBeNull()
  expect(closingView(run)!.canMove).toBe(true)
  for (let i = 0; i < DAY_TICKS; i++) tickRun(run)
  expect(run.tick).toBe(was.tick + DAY_TICKS)
}, 120_000)

it('the clock\'s end leaves him one month more, once', () => {
  const run = closing()
  for (let d = 0; d < 20 && run.stage === 'closing'; d++) for (let i = 0; i < DAY_TICKS; i++) tickRun(run)
  expect(run.move!.moved!.forced).toBe(true)
  expect(enter(run, { tick: run.tick, kind: 'stay' })).toBe(true)
  for (let i = 0; i < DAY_TICKS + 1 && run.stage === 'closing'; i++) tickRun(run)
  expect(run.stage).toBe('moved')
  expect(enter(run, { tick: run.tick, kind: 'stay' })).toBe(false)
}, 120_000)

it('a statue of one that is gone comes along by itself, and waits on the landing', () => {
  const run = closing(), pen = run.park.pens[0]!, statue = { id: 77, kind: 'statue', spot: 1, turn: 'south', look: 1, ink: 0, day: 3, of: { pen: -1, species: pen.species, name: 'Otter', moment: { what: 'out', when: 'Day 4', at: 40 } }, plate: 'Ours' } as const
  const isle = landIsle(5, zooLeft({ ...run.park, decor: [...(run.park.decor ?? []), statue] }, 50)), { crated } = isle.areas[0]!.site
  expect(crated!.find((p) => p.plate)).toMatchObject({ kind: 'statue', look: 1, plate: 'Ours', came: true, of: { pen: -1, name: 'Otter', moment: { what: 'out', when: 'Day 4' } } })
  expect(crated!.find((p) => p.plate)!.of!.moment).not.toHaveProperty('at')
}, 120_000)
