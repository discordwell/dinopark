import { define, Cut, flat, instance, tile } from '../kit.ts'

// Plain backing for older callers and temporary plots. Finished pens use exhibitPieces.
export default define('ground.pen', press => {
  const m = new Cut(press)
  m.surface = tile.paddock
  flat(m, '#8dc77a', 0, 0, 0, 40, 32)
  return instance(m.finish(false))
})
