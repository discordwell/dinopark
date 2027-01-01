/** "You have $7.2M", said the hint beside a pen, with $7.7M on the bar: it read the park as it was up to a million ago, and could call a place too dear that a press would buy (2027-01-01). */
import { expect, it } from 'vitest'
import { N } from '../frontback/park.ts'
import type { Run } from '../running/state.ts'
import { enter, startRun } from '../running/step.ts'
import { handFrame, heldAction, outOfDate, type Held } from './fbView.ts'
import { handSays } from './runView.ts'

it('the hint beside a pen names the purse of this moment, and is asked anew where a price of it lies between that and the one it was read with', () => {
  const run = startRun({ seed: 3, endsAt: 3 }), held: Held = { kind: 'part', part: { type: 'pen', species: 'gallimimus', fence: 'wire' }, hand: true }
  const handAt = (hover: number, cashM: number) => handFrame({ ...run.park, cashM }, { held, turn: 'south', hover })!
  // A place that is refused for the money alone.
  const { hover, priceM } = Array.from({ length: N }, (_, c) => ({ hover: c, pr: handAt(c, 500).preview })).flatMap(({ hover: c, pr }) => (pr.ok ? [{ hover: c, priceM: pr.priceM }] : []))
    .find((x) => { const { preview: pr } = handAt(x.hover, x.priceM - 0.6); return !pr.ok && pr.refusal.code === 'cash' && Math.abs(pr.refusal.priceM - x.priceM) < 1e-9 })!
  const was = { ...run.park, cashM: priceM - 0.6 }, hand = handAt(hover, was.cashM)
  const now = (m: number): Run => ({ ...run, park: was, flowM: m }) as Run
  // Half a million has come since, and it is too dear yet.
  expect(handSays(now(0.5), was, hand, true)[0]!.text).toBe(`Costs $${priceM.toFixed(1)}M with paths, you have $${(priceM - 0.1).toFixed(1)}M.`)
  expect(outOfDate(hand, was.cashM, priceM - 0.1)).toBe(false)
  // And then a press buys it, as the hint will say once it is asked anew.
  expect(outOfDate(hand, was.cashM, priceM + 0.1)).toBe(true)
  const fresh = handAt(hover, priceM + 0.1), rich = structuredClone(now(0.7))
  expect(fresh.preview.ok).toBe(true)
  expect(outOfDate(fresh, priceM + 0.1, priceM + 0.3)).toBe(false)
  expect(enter(rich, { tick: rich.tick, kind: 'act', action: heldAction(fresh.held, fresh.corner, 'south') })).toBe(true)
})
