/** Three hedges between, $150K, stood on Tilly's card, and nothing was paid: those that came along from the zoo's garden are laid first (tools/areas/threeRules.ts numbers, island 5, 2026-12-31). */
import { expect, it } from 'vitest'
import { betweenFor } from '../frontback/screen.ts'
import { act } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import { playRunning } from '../running/play.ts'
import { firstWith } from '../testing/isleWith.ts'

it('says of a row between what it costs with what lies free, and laying it costs that and hides all', () => {
  const { park, pen } = firstWith(2, (seed) => {
    const p = { ...playRunning(seed, 'careful', { days: 5, gardens: 'none', answers: 'closed', leaves: true, lines: 'good' }).run.park, cashM: 50 }
    const seen = reading(p).pens.find((q) => q.lack === 'eye' && (betweenFor(p, q.pen.id)?.n ?? 0) > 1)
    return seen ? { park: p, pen: seen.pen.id } : null
  })
  const whole = betweenFor(park, pen)!, { kind, look, ink } = whole.row.put[0]!
  for (const n of [0, 1, whole.n, whole.n + 3]) {
    const his = { ...park, ...(n ? { brought: [{ key: 1, kind, look, ink, turn: 'south' as const, n }] } : {}) }, says = betweenFor(his, pen)!, out = act(his, says.row)
    expect(says.n).toBe(whole.n)
    expect(out.ok && out.priceM, `${n} free`).toBeCloseTo(says.priceM, 6)
    expect(out.ok && reading(out.park).pens.find((q) => q.pen.id === pen)!.spoiledBy).toEqual([])
  }
  expect(whole.priceM).toBeGreaterThan(0)
})
