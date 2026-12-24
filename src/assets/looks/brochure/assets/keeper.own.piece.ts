import { Cut, define, instance } from '../kit.ts'
import { drawn, hallHand } from '../halls/index.ts'

// What stands along the walls of an area's own hall (R354; ../halls/seam.ts): 10 x the hall and the piece's own number.
export default define('keeper.own.piece', (press, variant) => {
  const m = new Cut(press)
  hallHand().piece(m, drawn(Math.floor(variant / 10)), variant % 10)
  return instance(m.finish(false))
}, (_clip, _t, variant) => hallHand().pieceLamps(drawn(Math.floor(variant / 10)), variant % 10).map((l) => [...l]))
