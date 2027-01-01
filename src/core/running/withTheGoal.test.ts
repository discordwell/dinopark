/**
 * What is promised for a goal comes with that goal, the moment it is met. Four players of 2027-01-01 left the next letter shut for months, for it says that its own goal starts as it is opened: the third star and the
 * evenings waited in there with it, under "★★★ after the second goal" and "Evenings: after your last goal". And "Security station: after your third goal" was said in a zoo that ends with that goal.
 */
import { describe, expect, it } from 'vitest'
import { CABIN_ROUND } from '../data/gondola.ts'
import { FB_BUILDING, TOWER } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { openTo } from '../frontback/park.ts'
import { mostStars } from '../view/whyGuests.ts'
import { eveningView } from '../view/eveningView.ts'
import { AFTER_GOAL } from '../view/lineWords.ts'
import { animalView, penSays } from '../view/runView.ts'
import { PEN_SAYS } from '../view/runWords.ts'
import { rowOf, stormIn } from '../view/threatRows.ts'
import { MONTH_TICKS } from './clock.ts'
import { playRunning } from './play.ts'
import { enter } from './step.ts'
import type { Run } from './state.ts'

/** Asked of a scripted zoo whose letters are left shut until they open by themselves: `at` at the tick at which each goal is met, `each` four times a month. */
function zoo(seed: number, at: (run: Run, goal: number) => void, each: (run: Run) => void = () => {}): Run {
  let goals = 0
  return playRunning(seed, 'follower', { days: 12, post: 'waits', lines: 'good', onTick(run) {
    if (run.park.record.length > goals) { goals = run.park.record.length; if (run.park.record.at(-1)!.met) at(run, goals) }
    if (run.tick % (MONTH_TICKS / 4) === 1) each(run)
  } }).run
}
const stars = (run: Run): readonly number[] => reading(run.park).pens.map((p) => p.stars)

describe('the moment a goal is met', () => {
  it('the second brings the third star, the viewing tower and the open chairs, and not a word says "after the second goal" any more', () => {
    let met = 0, before = 0
    for (const seed of [1, 2]) zoo(seed, (run, goal) => {
      if (goal !== 2) return
      met++
      // The letter of the next is not even there yet.
      expect([run.park.round, run.sealed]).toEqual([1, null])
      expect(Math.max(...stars(run))).toBe(3)
      expect(mostStars(run.park)).toBe(3)
      for (const p of run.park.pens) expect(penSays(run, p.id)!.held.text).not.toBe(PEN_SAYS.starLater)
      expect(openTo(run.park)).toBeGreaterThanOrEqual(Math.max(TOWER.round, CABIN_ROUND.chair))
      for (const p of run.park.pens) { const out = act({ ...run.park, cashM: 1e6 }, { type: 'tower', id: p.id }); if (!out.ok) expect(out.refusal.code).not.toBe('not-yet') }
    }, (run) => {
      if (run.park.record.length !== 1) return
      before++
      expect(Math.max(0, ...stars(run))).toBeLessThan(3)
    })
    expect(met).toBe(2)
    expect(before).toBeGreaterThan(15)
  })

  it('the last brings the evenings: one can be called at once, and it takes place before any letter closes the zoo', () => {
    let on = -1
    const run = zoo(1, (r, goal) => {
      if (goal !== 3) return
      r.flowM += 20
      const view = eveningView(r, { ahead: 1 })!
      expect([view.refused, view.nights.length > 1]).toEqual([null, true])
      expect(enter(r, { tick: r.tick, kind: 'evening', ...view.asked })).toBe(true)
      on = r.park.day + 1
    }, (r) => { if (r.park.record.length < 3) expect(eveningView(r, {})).toBeNull() })
    expect(on).toBeGreaterThan(0)
    expect(run.stage).toBe('rounds')
    expect(run.evenings).toMatchObject([{ on, guests: expect.any(Number) }])
    expect(run.events.some((e) => e.kind === 'evening')).toBe(true)
  })

  it('no station is spoken of in the zoo, which ends with the goal it would come after; where there is a round for one it is said when', () => {
    const third = AFTER_GOAL(FB_BUILDING.station.round)
    let rows = 0, owed = 0
    const asks = (run: Run): void => {
      for (const p of run.park.pens) {
        const row = rowOf(run, p.id)!
        rows++
        if (row.lacks === 'station') owed++
        expect(row.later, `${p.name} in month ${Math.floor(run.tick / MONTH_TICKS)}`).not.toBe(third)
        expect(JSON.stringify(animalView(run, p.id, null, { signs: [], mends: [], need: { kind: 'open' } }, 0, undefined, row))).not.toContain('third goal')
      }
      expect(stormIn(run)?.station ?? null).toBeNull()
    }
    const run = zoo(1, () => {}, asks)
    expect(rows).toBeGreaterThan(60)
    expect(owed).toBeGreaterThan(0)
    const first = run.park.pens.map((p) => ({ ...run, endsAt: null, met: [], first: p.id, park: { ...run.park, opened: undefined, round: 2 } }) as unknown as Run).flatMap((r) => r.park.pens.flatMap((p) => rowOf(r, p.id) ?? [])).filter((r) => r.lacks === 'station')
    for (const r of first) expect(r.later).toBe(third)
  })
})
