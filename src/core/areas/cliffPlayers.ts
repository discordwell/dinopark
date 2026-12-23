/**
 * Scripted players at the cliffs (R275): what one click there would be, chosen as the others are (players.ts), by what
 * the hand shows. `wide` gives the net all the ground it can pay for; `close` keeps the net small over what it wants
 * most and leaves the ground to animals, resorts and the view; `even` weighs each by its guests for the money.
 */
import { NET, WISH } from '../data/areas.ts'
import { TURNS, cellOf, xOf, yOf, N } from '../frontback/park.ts'
import type { Rng } from '../rng.ts'
import { flyerPriceM, tryAct, type AreaAct } from './acts.ts'
import { birdsWorth, coveredBy, flightOf, roomOf, ropeTo, takesMast } from './net.ts'
import { readIsle, type AreaReading } from './reading.ts'
import type { Area, Isle } from './state.ts'
import { wishNow } from './wishes.ts'

export type CliffStyle = 'even' | 'wide' | 'close'
/** The most squares of net each kind of player hangs. */
const SPAN: Readonly<Record<CliffStyle, number>> = { even: 130, wide: 230, close: 72 }

/** The next click at the net, or null when it would sooner build elsewhere. */
export function skyClick(isle: Isle, area: Area, rng: Rng, style: CliffStyle = 'even', tries = 40): AreaAct | null {
  const sky = area.sky
  if (!sky) return null
  const read = (i: ReturnType<typeof readIsle>): AreaReading => i.areas.find((a) => a.area.id === area.id)!
  const now = read(readIsle(isle)).sky!, wish = wishNow(isle, area.id)?.id
  /** One more thing seen of them, when the falconer wants all five. */
  const more = (s: NonNullable<AreaReading['sky']>): number => (wish === 'allShows' && s.shows.length > now.shows.length ? 2 : 0)
  let top: { act: AreaAct; worth: number } | null = null
  const offer = (act: AreaAct, worth: number): void => { if (worth > (top?.worth ?? 0.35)) top = { act, worth } }
  // Somewhere to watch from, until most of the net is seen.
  if ((now.seen < 0.8 || wish === 'allShows') && sky.lookouts.length < (wish === 'allShows' ? NET.lookoutsMost : 4) && NET.lookoutM + 1 <= isle.cashM) {
    for (let i = 0, k = 0; i < tries && k < tries * 5; k++) {
      const corner = cellOf(rng.int(28), rng.int(18)), turn = TURNS[rng.int(4)]!
      const act: AreaAct = { do: 'lookout', area: area.id, corner, turn }, t = tryAct(isle, act)
      if (!t.ok) continue
      i++
      const s = read(t.after).sky!
      offer(act, (s.wanted - now.wanted) / (t.priceM + 2) + (s.seen - now.seen) * (sky.lookouts.length ? 1 : 3) + more(s))
    }
  }
  // One more to fly, while there is room.
  if (sky.flyers.length < now.room && flyerPriceM(isle) <= isle.cashM) {
    const act: AreaAct = { do: 'flyer', area: area.id }, t = tryAct(isle, act)
    if (t.ok) offer(act, (read(t.after).sky!.wanted - now.wanted) / (t.priceM + 1) + (wish === 'flock' || (wish === 'allShows' && sky.flyers.length < NET.flock) ? 0.7 : 0) + (now.seen > 0 ? 0.1 : 0))
  }
  const span = Math.max(SPAN[style], wish === 'greatNet' || wish === 'allShows' ? WISH.netCells + 40 : 0)
  // More net: what it would bring filled and seen, less what it puts in the dark, for all that filling it costs.
  if (now.cells.length < span) {
    const had = promise(area, sky.masts)
    for (let c = 0; c < N; c++) {
      if (!takesMast(area, c) || ropeTo(sky.masts, c) > NET.reach) continue
      const masts = [...sky.masts, c], cells = coveredBy(masts)
      if (cells.length > span || cells.length <= now.cells.length) continue
      const act: AreaAct = { do: 'mast', area: area.id, cell: c }, t = tryAct(isle, act)
      if (!t.ok) continue
      const after = read(t.after), was = read(t.before), dark = was.pens.reduce((n, p) => n + p.guests, 0) - after.pens.reduce((n, p) => n + p.guests, 0)
      const fill = (after.sky!.room - now.room) * NET.flyerM * 1.6 + after.sky!.lookouts.filter((l) => l.under).length * 3 + 2
      offer(act, ((promise(area, masts) - had) * (style === 'wide' ? 1.5 : 1) - dark * (style === 'wide' ? 0.6 : 1.2)) / (t.priceM + fill) + (wish === 'dive' ? nearer(area, now.cells, cells) : wish === 'greatNet' ? 0.4 : more(after.sky!)))
    }
  }
  return (top as { act: AreaAct } | null)?.act ?? null
}

/** Guests a day the net would bring over these masts, filled and nearly all of it seen. */
function promise(area: Area, masts: readonly number[]): number {
  const cells = coveredBy(masts), n = roomOf(masts)
  const shows = 2 + (cells.some((c) => area.site.terrain[c] === 'water') ? 1 : 0) + (flightOf(masts) >= NET.glide ? 1 : 0) + (n >= NET.flock ? 1 : 0)
  return birdsWorth(n) * 0.85 * (NET.draw + NET.showDraw * shows)
}
/** How much nearer the net comes to water, for a player whose falconer asks for it. */
function nearer(area: Area, was: readonly number[], is: readonly number[]): number {
  const water = area.site.terrain.flatMap((t, c) => (t === 'water' ? [c] : []))
  const gap = (cells: readonly number[]): number => Math.min(9, ...water.map((w) => Math.min(...cells.map((c) => Math.max(Math.abs(xOf(c) - xOf(w)), Math.abs(yOf(c) - yOf(w)))))))
  const a = gap(was), b = gap(is)
  return a === 0 ? 0 : b === 0 ? 1.5 : (a - b) * 0.3
}
