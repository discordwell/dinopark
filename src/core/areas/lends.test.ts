/** Two of ten had a price before them, and what they had, and not a word of how to get the rest: nine clicks, and four (2026-12-30). What the button offers is enough, is there to be had, and is not offered where it is neither. */
import { expect, it } from 'vitest'
import { LOAN } from '../data/areas.ts'
import { areaAct, landIsle, lendsM, loanMostM } from './acts.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

it('lends by its own steps what is wanting for a price, and offers nothing it would refuse', () => {
  const isle: Isle = { ...landIsle(1, landingZoo(1)), cashM: 11.3 }, most = loanMostM(isle)
  expect(lendsM(isle, 11.3)).toBeNull()
  expect(lendsM(isle, 5)).toBeNull()
  let offered = 0
  for (let priceM = 12; priceM < 11.3 + most + 30; priceM += 3.7) {
    const m = lendsM(isle, priceM)
    if (m === null) { expect(priceM - isle.cashM).toBeGreaterThan(most - LOAN.stepM); continue }
    offered++
    let then = isle
    for (let left = m; left > 0; left -= LOAN.stepM) { const out = areaAct(then, { do: 'loan', take: true }); expect(out.ok).toBe(true); if (out.ok) then = out.isle }
    expect(then.cashM).toBeGreaterThanOrEqual(priceM)
    expect(then.cashM - priceM).toBeLessThan(LOAN.stepM)
  }
  expect(offered).toBeGreaterThan(2)
})
