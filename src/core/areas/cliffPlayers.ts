/**
 * Scripted players at the cliffs (R275): what one click there would be, chosen as the others are (players.ts), by what
 * the hand shows. `wide` gives the net all the ground it can pay for; `close` keeps the net small over what it wants
 * most and leaves the ground to animals, resorts and the view; `even` weighs each by its guests for the money.
 */
import { NET } from '../data/areas.ts'
import { TURNS, cellOf, xOf, yOf, N } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import { flyerPriceM, tryAct, type AreaAct } from './acts.ts'
import { coveredBy, ropeTo, takesMast } from './net.ts'
import { readIsle, type AreaReading } from './reading.ts'
import type { Area, Isle } from './state.ts'
import { wishNow } from './wishes.ts'

export type CliffStyle = 'even' | 'wide' | 'close'
/** The most squares of net each kind of player hangs. */
const SPAN: Readonly<Record<CliffStyle, number>> = { even: 110, wide: 230, close: 72 }

/** The next click at the net, or null when it would sooner build elsewhere. */
export function skyClick(isle: Isle, area: Area, rng: Rng, style: CliffStyle = 'even', tries = 40): AreaAct | null {
  const sky = area.sky
  if (!sky) return null
  const read = (i: ReturnType<typeof readIsle>): AreaReading => i.areas.find((a) => a.area.id === area.id)!
  const now = read(readIsle(isle)).sky!, wish = wishNow(isle, area.id)?.id
  let top: { act: AreaAct; worth: number } | null = null
  const offer = (act: AreaAct, worth: number): void => { if (worth > (top?.worth ?? 0.35)) top = { act, worth } }
  // Somewhere to watch from, until most of the net is seen.
  if (now.seen < 0.8 && sky.lookouts.length < 4 && NET.lookoutM + 1 <= isle.cashM) {
    for (let i = 0, k = 0; i < tries && k < tries * 5; k++) {
      const corner = cellOf(rng.int(28), rng.int(18)), turn = TURNS[rng.int(4)]!
      const act: AreaAct = { do: 'lookout', area: area.id, corner, turn }, t = tryAct(isle, act)
      if (!t.ok) continue
      i++
      const s = read(t.after).sky!
      offer(act, (s.wanted - now.wanted) / (t.priceM + 2) + (s.seen - now.seen) * (sky.lookouts.length ? 1 : 3))
    }
  }
  // One more to fly, while there is room.
  if (sky.flyers.length < now.room && flyerPriceM(isle) <= isle.cashM) {
    const act: AreaAct = { do: 'flyer', area: area.id }, t = tryAct(isle, act)
    if (t.ok) offer(act, (read(t.after).sky!.wanted - now.wanted) / (t.priceM + 1) + (wish === 'flock' ? 0.7 : 0) + (now.seen > 0 ? 0.1 : 0))
  }
  // More net: for the room, for the water, for the length; what it darkens counts against it.
  if (now.cells.length < SPAN[style] && (sky.flyers.length >= now.room - 1 || wish === 'dive')) {
    const water = (cells: readonly number[]): boolean => cells.some((c) => area.site.terrain[c] === 'water')
    const wet = water(now.cells)
    for (let c = 0; c < N; c++) {
      if (!takesMast(area, c) || ropeTo(sky.masts, c) > NET.reach) continue
      const cells = coveredBy([...sky.masts, c])
      if (cells.length > SPAN[style] || cells.length <= now.cells.length) continue
      const act: AreaAct = { do: 'mast', area: area.id, cell: c }, t = tryAct(isle, act)
      if (!t.ok) continue
      const s = read(t.after).sky!
      const gives = (s.room - now.room) * 1.8 + (!wet && water(cells) ? 8 : 0) + (s.flight >= NET.glide && now.flight < NET.glide ? 5 : 0)
      const nearWater = !wet && wish === 'dive' ? Math.max(0, 6 - Math.min(...area.site.terrain.flatMap((k, q) => (k === 'water' ? [Math.min(...cells.map((x) => Math.hypot(xOf(x) - xOf(q), yOf(x) - yOf(q))))] : [])))) : 0
      offer(act, (t.wanted * 0.5 + gives + nearWater) / (t.priceM + 2))
    }
  }
  return (top as { act: AreaAct } | null)?.act ?? null
}
