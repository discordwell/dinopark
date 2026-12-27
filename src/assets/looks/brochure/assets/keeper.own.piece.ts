import { Cut, define, instance } from '../kit.ts'
import { drawn, hall } from '../halls/index.ts'

// What stands along the walls of an area's own hall (R354; ../halls/seam.ts): 10 x the hall and the piece's own number; and what he has taken off it (R433), a bit for each, from 100 on.
export default define('keeper.own.piece', (press, variant) => {
  const m = new Cut(press), which = variant % 100
  hall.piece(m, drawn(Math.floor(which / 10)), which % 10, Math.floor(variant / 100))
  return instance(m.finish(false))
}, (_clip, _t, variant) => hall.pieceLamps(drawn(Math.floor((variant % 100) / 10)), variant % 10).map((l) => [...l]))
