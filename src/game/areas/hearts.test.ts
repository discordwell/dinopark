/** Every piece a heart stands on is drawn, by day and as the night finds it: a kind the night's list has not would stand as a barn. */
import { expect, it } from 'vitest'
import { Mesh } from 'three'
import { drawPiece, type AreaPiece } from '../../assets/looks/brochure/areas/hearts.ts'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { HEART } from '../../core/data/areas.ts'
import { HEART_PLANS } from '../../core/data/heartPlans.ts'
import { HEART_PIECES } from '../../core/view/firstPersonView.ts'

const kinds = [...new Set([...HEART.landing.pieces, ...Object.values(HEART_PLANS).flatMap((h) => [...h.pieces, ...h.more.map((m) => m.piece)])].map((p) => p.what))]

it.each(kinds)('%s', (what: AreaPiece) => {
  expect(HEART_PIECES).toContain(what)
  for (const look of ['builder', 'breach'] as const) {
    const a = drawPiece(lookStock(look), what)
    let drawn = 0
    a.root.traverse((o) => { if (o instanceof Mesh) drawn += o.geometry.getAttribute('position').count })
    expect(drawn).toBeGreaterThan(0)
    a.dispose()
  }
})
