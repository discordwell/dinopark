import { define } from '../definition.ts'
import { Cut, instance, tile } from '../ink.ts'
import { penNumber } from '../number.ts'

export default define('ground.pen', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.paddock
  const id = penNumber(variant)
  // Red and green hold the two digit indices. All inlays share one flat surface.
  const indices = '#' + (Math.floor(id / 10) * 65536 + (id % 10) * 256).toString(16).padStart(6, '0')
  m.quad(indices, [-20, 0, 16], [20, 0, 16], [20, 0, -16], [-20, 0, -16], [0, 0, 1024, 1024])
  return instance(m.finish(false))
})
