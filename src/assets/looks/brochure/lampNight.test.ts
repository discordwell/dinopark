/**
 * Regression (stranger H, breach-h s-009; lane/actors round five): "a teal hatted figure standing in the ferns by
 * sprawling's start all night" was an unlit walk lamp with its banner: its teal foot under a gold band and its
 * teal head under the brim read as a man in a hat. At night the post is one dark post.
 */
import { expect, it } from 'vitest'
import type { Mesh } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'

/** The paints of the lamp's vertices in a band of height, as `r,g,b` keys. */
const paints = (look: 'builder' | 'breach', from: number, to: number): Set<string> => {
  const lamp = getAsset('prop.lamp', assetSpec('prop.lamp').size, 0, look)
  lamp.setPose('dead', 0)
  const g = (lamp.root as Mesh).geometry
  const paint = g.getAttribute('paint')
  const position = g.getAttribute('position')
  const out = new Set<string>()
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    if (y >= from && y <= to && Math.abs(position.getX(i)) < 0.2 && Math.abs(position.getZ(i)) < 0.2) out.add([paint.getX(i), paint.getY(i), paint.getZ(i)].map((v) => v.toFixed(3)).join())
  }
  lamp.dispose()
  return out
}

it('stands at night as one dark post, without the day\'s teal foot and head', () => {
  const footByDay = paints('builder', 0, 1.1)
  const headByDay = paints('builder', 5.7, 6.4)
  expect(footByDay.size).toBeGreaterThan(0)
  const byNight = new Set([...paints('breach', 0, 1.3), ...paints('breach', 5.4, 6.85)])
  expect(byNight.size).toBeGreaterThan(0)
  for (const p of [...footByDay, ...headByDay]) expect(byNight.has(p), `day paint ${p} at night`).toBe(false)
})
