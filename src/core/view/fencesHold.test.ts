/**
 * "Threat: all fences hold" stood on the shield with four months left for one animal and three for another: it had meant "nobody within two months", and was passed on as settled (a player of 2027-01-01). And a pen
 * was set down inside a coaster's loop without a word that its trains halve the time its fence holds the animal.
 */
import { describe, expect, it } from 'vitest'
import { UNREST } from '../data/breaks.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import { comingNow, laterNow } from '../running/escapes.ts'
import { playRunning } from '../running/play.ts'
import type { Run } from '../running/state.ts'
import { enter } from '../running/step.ts'
import { holdsOf, restless, steppedOn } from '../running/unrest.ts'
import { N, TURNS, penById } from '../frontback/park.ts'
import { handFrame, heldAction, type Held } from './fbView.ts'
import { handSays } from './runView.ts'
import { CALM, rowOf } from './threatRows.ts'
import { whenSays } from './runWords.ts'

const withCoaster = (): Run => playRunning(3, 'follower', { days: 12, lines: 'good', coasters: 'good', answers: 'closed' }).run
const first = (run: Run): string => { const g = laterNow(run)[0], p = g && penById(run.park, g.pen); return CALM(false, p ? { name: p.name, months: g.months } : null) }

describe('the shield, while the window names nobody', () => {
  it('says that all fences hold only where nobody goes as things are, and else who is first and by when', () => {
    let calm = 0, later = 0
    for (const seed of [101, 102]) playRunning(seed, 'follower', { leaves: true, days: 22, onTick(run) {
      if (run.tick % (MONTH_TICKS / 4) !== 1 || run.escape || !run.met.length || comingNow(run).length) return
      const ends = holdsOf(run).filter((h) => h.months < Infinity && !run.shut.has(h.pen)).sort((a, b) => a.months - b.months)
      if (!ends.length) { calm++; return expect(first(run)).toBe('all fences hold') }
      later++
      expect(first(run)).toBe(`${penById(run.park, ends[0]!.pen)!.name} may escape ${whenSays(ends[0]!.months)}`)
      // And its row says the same, though the window does not count it among those who may go now.
      expect(rowOf(run, ends[0]!.pen)).toMatchObject({ when: null, then: whenSays(ends[0]!.months) })
    } })
    expect([calm > 0, later > 0]).toEqual([true, true])
  }, 60_000)
})

describe('a pen in the hand beside a coaster that runs', () => {
  const held: Held = { kind: 'part', part: { type: 'pen', species: 'dilophosaurus', fence: 'wire' }, hand: true }
  it('says that its trains disturb the animal and how many months that costs, which is how long its fence holds it there', () => {
    const run = withCoaster(), park = { ...run.park, cashM: 500 }
    let near = 0, far = 0
    for (let c = 0; c < N && (near < 2 || far < 2); c++) for (const turn of TURNS) {
      const hand = handFrame(park, { held, turn, hover: c })!
      if (!hand.preview.ok) continue
      const line = handSays(run, park, hand, true).map((l) => l.text).find((t) => t.startsWith('Trains disturb'))
      if (line ? near >= 2 : far >= 2) continue
      // Set down, and left as it is.
      const on = { ...run, park, flowM: 0, unrest: new Map(), events: [] } as unknown as Run, id = park.nextId
      expect(enter(on, { tick: on.tick, kind: 'act', action: heldAction(hand.held, hand.corner, turn) })).toBe(true)
      const { months } = holdsOf(on).find((h) => h.pen === id)!
      if (!line) { far++; expect(restless(on.park, id)).not.toBe('stirred'); continue }
      near++
      expect(line).toMatch(/^Trains disturb it here: may escape in about (\d+) months, without them in about \d+ months\.$/)
      expect(line).toContain(whenSays(months))
      // By the clock's own steps.
      let steps = 0
      for (let unrest: ReadonlyMap<number, number> = new Map(); (unrest.get(id) ?? 0) < 1 && steps < 400; steps++) unrest = steppedOn({ park: on.park, unrest, owed: null, shut: () => false })
      expect(Math.abs(steps / UNREST.steps - months)).toBeLessThan(0.1)
    }
    expect([near, far]).toEqual([2, 2])
  }, 60_000)
})
