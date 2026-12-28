/** R410: the six stand apart before their yard, one spoken to goes to the animal he is given, and nobody is left standing there at night. */
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import { carersAsk } from '../../core/running/carers.ts'
import { OPEN_TICKS, ofDay } from '../../core/running/clock.ts'
import { HURRIED, playRunning } from '../../core/running/play.ts'
import type { Run } from '../../core/running/state.ts'
import { enter, replay, tickRun } from '../../core/running/step.ts'
import { CARERS } from '../../core/view/carerWords.ts'
import { SCREEN_RIGHT } from '../../gfx/rigs/iso.ts'
import { createYardMorning, rowOf } from './yardMorning.ts'

function morning(seed: number): Run {
  let at = -1
  const { entries } = playRunning(seed, 'optimiser', { pace: HURRIED, days: 8, answers: 'closed', onTick(run) { if (at < 0 && run.carers) at = run.tick } })
  return replay({ seed, endsAt: 3, entries: entries.filter((e) => e.tick < at), tick: at })
}
const seen = (): boolean => true, page = (x: number, z: number): { x: number; y: number } => ({ x: x * 10, y: z * 10 })

describe('the six at their yard', () => {
  it('stand apart, each where a pointer finds him, in one zoo and another', () => {
    for (const seed of [2, 4]) {
      const run = morning(seed), row = rowOf(run.park), yard = createYardMorning()
      yard.frame(run, 0, 0.1, 40, seen)
      expect(row).toHaveLength(ROSTER.length)
      row.forEach((a, i) => { row.slice(i + 1).forEach((b) => expect((b.x - a.x) * SCREEN_RIGHT.x + (b.z - a.z) * SCREEN_RIGHT.z, `seed ${seed}: from left to right of the page`).toBeGreaterThan(4)); expect(yard.at(page(a.x, a.z), page)).toBe(i) })
    }
  }, 60_000)

  it('ask, answer with a word of themselves, go to their animals by the lane, and are gone after dark', () => {
    const run = morning(2), yard = createYardMorning(), pens = run.park.pens
    yard.frame(run, 0, 0.1, 40, seen)
    expect(yard.says(run)!.text).toContain(CARERS.asks(pens.length))
    const words = new Set(ROSTER.map((_, i) => { yard.speaks(i); return yard.says(run)!.text }))
    expect(words.size).toBe(ROSTER.length)
    // Dana to every one of them, the second while she is on her way to the first.
    pens.forEach((p, n) => {
      yard.speaks(2)
      expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'carer', id: p.id, who: 2 } })).toBe(true)
      yard.goes(run, 2, p.id)
      expect(yard.says(run)!.text).toContain(p.name)
      yard.frame(run, 0.4 + n, 0.1, 40, seen)
    })
    const steps = Array.from({ length: 60 }, () => { const a = yard.where(2)!; yard.frame(run, 0.5, 0.5, 40, seen); const b = yard.where(2)!; return Math.hypot(a.x - b.x, a.z - b.z) })
    expect(Math.max(...steps)).toBeLessThan(8)
    const back = penEnds(run.park.pens.at(-1)!).back, she = yard.where(2)!
    expect(Math.hypot(she.x - (xOf(back) + 0.5) * M, she.z - (yOf(back) + 0.5) * M)).toBeLessThan(1)
    // With himself off the page what he says stands over the animal; and Marsh has the last word there too.
    const far = run.park.pens[0]!
    yard.speaks(5)
    enter(run, { tick: run.tick, kind: 'act', action: { type: 'carer', id: far.id, who: 5 } })
    yard.goes(run, 5, far.id)
    yard.frame(run, 0, 0.1, 40, () => false)
    const at = yard.says(run)!
    expect(at.who).toBe('Lindqvist')
    expect(Math.hypot(at.at.x - (xOf(far.corner) + 2) * M, at.at.z - (yOf(far.corner) + 2) * M)).toBeLessThan(M)
    while (ofDay(run.tick) < OPEN_TICKS || carersAsk(run)) tickRun(run)
    for (let i = 0; i < 80; i++) yard.frame(run, 0.5, 0.5, 40, seen)
    expect(yard.here()).toBe(false)
    expect(yard.views(40, 0)).toHaveLength(0)
  }, 60_000)
})
