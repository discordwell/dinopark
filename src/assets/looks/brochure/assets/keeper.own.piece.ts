import { Cut, define, instance } from '../kit.ts'
import { drawn, hall } from '../halls/index.ts'
import { laterOf } from '../halls/later/index.ts'

// What stands along the walls of an area's own hall (R354; ../halls/seam.ts): 10 x the hall and the piece's own number; and what he has taken off it (R433), a bit for each, from 1000 on.
export default define('keeper.own.piece', (press, variant) => {
  const m = new Cut(press), which = variant % 1000, nth = Math.floor(which / 10), room = laterOf(nth)
  if (room === undefined) hall.piece(m, drawn(nth), which % 10, Math.floor(variant / 1000))
  else room.piece(m)
  return instance(m.finish(false))
}, (_clip, _t, variant) => { const nth = Math.floor((variant % 1000) / 10), room = laterOf(nth); return (room === undefined ? hall.pieceLamps(drawn(nth), variant % 10) : room.pieceLamps ?? []).map((l) => [...l]) })
