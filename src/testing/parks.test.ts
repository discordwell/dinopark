import { describe, expect, it } from 'vitest'
import { walkCheck } from '../core/park/facts.ts'
import { buildPark, PLANS, renderPark, type ParkPlan } from './parks.ts'

// The fixtures are the document's example parks. These checks are live now: they guard the
// transcription, not any unit's code.
describe.each(Object.values(PLANS))('the $name fixture', (plan: ParkPlan) => {
  const park = buildPark(plan)

  it('draws back as the map in notes/design/01-mechanics.md (service roads aside)', () => {
    const drawn = renderPark(park)
    for (const [row, text] of Object.entries(plan.map)) {
      const mine = drawn[Number(row)] ?? ''
      const differences = [...text].flatMap((ch, x) => (ch !== ':' && mine[x] !== ch ? [`(${x}, ${row}) map ${ch} fixture ${mine[x]}`] : []))
      expect(differences).toEqual([])
    }
  })

  it('has a closed walk that reaches every stop in order', () => {
    expect(walkCheck(park)).toMatchObject({ ok: true })
  })

  it('survives a JSON round trip', () => {
    expect(JSON.parse(JSON.stringify(park))).toEqual(park)
  })
})
