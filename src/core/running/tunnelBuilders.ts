/**
 * Scripted players who lay a ride through somebody's home (R351), so that a tunnel's worth can be measured and looked at: a coaster or a
 * gondola laid by the hand's own functions with one stretch of glass in it, through the pen asked for or whichever brings the most.
 */
import type { Action } from '../frontback/actions.ts'
import { stationCells, stood, type Stood } from '../frontback/coasterAct.ts'
import { nextPieces, wayHome, wayTo, type Half } from '../frontback/coasterWay.ts'
import { lineFault, linePrice, stationSpots } from '../frontback/lineAct.ts'
import { asDrawn, readLine } from '../frontback/line.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { cellOf, sideOf, xOf, yOf, type FbPark, type FbPen, type LinePost, type TrackNode } from '../frontback/park.ts'
import { glassTo, mouthsTo } from '../frontback/tunnelWay.ts'
import type { Rng } from '../rng.ts'
import { layLaid, weighCoaster, type LaidCoaster } from './coasterBuilders.ts'

const middleOf = (p: FbPen): { readonly x: number; readonly y: number } => ({ x: xOf(p.corner) + sideOf(p) / 2, y: yOf(p.corner) + sideOf(p) / 2 })
const far = (p: FbPen, c: number): number => Math.abs(middleOf(p).x - xOf(c)) + Math.abs(middleOf(p).y - yOf(c))

/** As many guests for the money as he finds, with glass through one pen: `pen`, or any. */
export function tunnelCoaster(park: FbPark, rng: Rng, mostM: number, pen?: number, tries = 70): Action | null {
  const at = stationSpots(park).filter((s) => s.wayM <= 0.4), pens = park.pens.filter((p) => pen === undefined || p.id === pen)
  let best: LaidCoaster | null = null
  for (let k = 0; k < tries && at.length && pens.length; k++) {
    const p = pens[rng.int(pens.length)]!, near = [...Array(5)].map(() => at[rng.int(at.length)]!).sort((a, b) => Math.abs(far(p, a.post.corner) - 8) - Math.abs(far(p, b.post.corner) - 8))[0]!
    const station = { corner: near.post.corner, turn: near.post.turn, door: near.post.door, flip: rng.next() < 0.5 }, on: Stood | { code: string } = stood(park, station)
    if ('code' in on) continue
    let h: Half = { station, before: [], after: [], of: on.id }
    const go = (add: readonly TrackNode[] | null | undefined): boolean => { if (add?.length) h = { ...h, before: [...h.before, ...add] }; return !!add?.length }
    for (let i = 0, top = 5 + rng.int(4); i < 3 && (h.before.at(-1)?.up ?? 0) < top; i++) { const next = nextPieces(on.park, h, top).filter((n) => !n.closes); if (!next.length || !go([next[rng.int(next.length)]!.to])) break }
    const through = glassTo(on.park, h, middleOf(p))
    if ('code' in through || !go(through)) continue
    // On past the fence of one more, now and then.
    if (rng.next() < 0.5) { const q = park.pens[rng.int(park.pens.length)]!, c = cellOf(xOf(q.corner) - 1, yOf(q.corner) + rng.int(sideOf(q))); if (c >= 0) go(wayTo(on.park, h, c, 2)) }
    const home = wayHome(on.park, h), laid = home && weighCoaster(park, on, station, [...h.before, ...home], mostM, true)
    if (laid && (!best || laid.guests - 4 * laid.priceM > best.guests - 4 * best.priceM)) best = laid
  }
  return best && layLaid(best)
}

/** The same with a gondola. */
export function tunnelLine(park: FbPark, rng: Rng, mostM: number, pen?: number, tries = 90): Action | null {
  const at = stationSpots(park).filter((s) => s.wayM <= 0.4), pens = park.pens.filter((p) => pen === undefined || p.id === pen)
  let best: { posts: readonly LinePost[]; worth: number } | null = null
  for (let k = 0; k < tries && at.length && pens.length; k++) {
    const p = pens[rng.int(pens.length)]!, a = at[rng.int(at.length)]!.post, b = at[rng.int(at.length)]!.post
    if (stationCells(a).some((c) => stationCells(b).includes(c)) || far(p, a.corner) > 14) continue
    const through = mouthsTo(park, a, middleOf(p), false, -1, [a])
    if ('code' in through) continue
    const posts: LinePost[] = [a, ...through.add], on = towersToward(park, posts.at(-1)!, b, false, -1, posts)
    if (!on) continue
    const all = [...posts, ...on, b], priceM = linePrice(park, all, false, null).priceM
    if (priceM > mostM || lineFault(park, all, false)) continue
    const worth = readLine(park, asDrawn(park, all, false)).guests - 4 * priceM
    if (!best || worth > best.worth) best = { posts: all, worth }
  }
  return best && { type: 'line', do: 'lay', id: null, posts: best.posts, ring: false, set: { open: true } }
}
