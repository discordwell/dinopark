/** The fourth stranger's findings 1 and 4: the animals' two bars had no names, and the purple wrench on a fence said nothing. */
import { describe, expect, it } from 'vitest'
import type { BuilderView, PenPlan } from '../../contract/view.ts'
import { penId } from '../../core/ids.ts'
import { barLegend, mendAt, penCard, penLine } from './penLines.ts'
import { ANIMAL_BARS } from '../../core/data/advisor.ts'

const pen: PenPlan = { pen: penId(3), species: 'velociraptor', x: 240, z: 240, span: 72, tier: 2, hungry: false, watched: true, defectFound: true, unseen: false, animal: 'pen:3:animal', feeding: null, weekChance: 0, breakoutCostM: 0 }
const view = { pens: [pen] } as unknown as BuilderView
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe("a pen's lines", () => {
  it('names both bars on the card and above the animals, one word each', () => {
    expect(text(penCard(view, pen))).toContain(ANIMAL_BARS.awe)
    expect(text(penCard(view, pen))).toContain(ANIMAL_BARS.menace)
    expect(text(barLegend()).split(' ')).toEqual([ANIMAL_BARS.awe, ANIMAL_BARS.menace])
  })

  it('says a defect the near seat found was mended, on hover and on the card; says nothing of one when there is none', () => {
    expect(text(penLine(view, pen))).toContain('mended')
    expect(text(penCard(view, pen))).toContain('mended')
    const sound = { ...pen, defectFound: false }
    expect(text(penLine(view, sound))).not.toContain('mended')
    expect(text(penCard(view, sound))).not.toContain('mended')
  })

  it('stands the wrench inside the pen on the side that faces the seat, so the pointer over it is over the pen', () => {
    for (const seat of [{ x: 0, z: 276 }, { x: 600, z: 276 }, { x: 276, z: 0 }, { x: 276, z: 600 }]) {
      const at = mendAt(pen, seat)
      expect(at.x).toBeGreaterThan(pen.x)
      expect(at.x).toBeLessThan(pen.x + pen.span)
      expect(at.z).toBeGreaterThan(pen.z)
      expect(at.z).toBeLessThan(pen.z + pen.span)
      // On the seat's side of the middle.
      expect(Math.sign(at.x - 276) * Math.sign(seat.x - 276) + Math.sign(at.z - 276) * Math.sign(seat.z - 276)).toBeGreaterThan(0)
    }
  })
})
