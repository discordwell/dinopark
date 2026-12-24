import { Cut, define, instance } from '../kit.ts'
import { drawn, hallHand } from '../halls/index.ts'

// Four metres of an area's own hall's wall (R354; ../halls/seam.ts), its face at Z 0.
export default define('keeper.own.wall', (press, variant) => {
  const m = new Cut(press)
  hallHand().wall(m, drawn(variant))
  return instance(m.finish(false))
})
