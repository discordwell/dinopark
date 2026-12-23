/**
 * home/paper-map, 2026-12-22 (R240): where the words on the printed map go, for any park. After Imhof's rules for names on
 * maps: a name stands off what it names and never over it, plainly nearer to it than to anything else; no name lies over
 * another; it crosses a way only where there is no other room. tools/paper/labels.ts holds every built park to it.
 */
import type { Box } from './sheet.ts'

/** A place a name may stand, its box's top left, and what choosing it costs before anything is under it. */
export interface Spot {
  readonly x: number
  readonly y: number
  readonly cost: number
}

export interface Wish {
  readonly id: string
  readonly w: number
  readonly h: number
  readonly spots: readonly Spot[]
}

/** What lies on the sheet: `cost` for each square unit of it a name covers; Infinity for what no name may touch. */
export interface Ground {
  readonly box: Box
  readonly cost: number
}

export interface Placed {
  readonly id: string
  readonly box: Box
  /** It touches nothing it may not. */
  readonly clear: boolean
}

export const overlap = (a: Box, b: Box): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))
export const grown = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by })
export const boxesOf = (boxes: readonly Box[]): Box => {
  const x = Math.min(...boxes.map((b) => b.x))
  const y = Math.min(...boxes.map((b) => b.y))
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y }
}

/** What touching a thing no name may touch costs: more than any way round it. */
const FORBIDDEN = 10_000

/**
 * The places round `of` a name `w` by `h` may stand, `gap` off it: its middle under it, beside it or over it, then slid along
 * that side as far as the two still lie side by side, then the same a step further out at a time, `rings` times. `order`
 * changes which side is best.
 */
export function around(of: Box, w: number, h: number, gap: number, { rings = 4, step = 3, order = 'below' }: { readonly rings?: number; readonly step?: number; readonly order?: 'below' | 'right' | 'above' } = {}): Spot[] {
  const out: Spot[] = []
  const best = { below: ['below', 'right', 'left', 'above'], right: ['right', 'left', 'below', 'above'], above: ['above', 'right', 'left', 'below'] }[order]
  const slides = [0, -0.2, 0.2, -0.4, 0.4, -0.6, 0.6, -0.8, 0.8, -1, 1]
  for (let ring = 0; ring < rings; ring++) {
    const g = gap + ring * step
    const [cx, cy] = [of.x + (of.w - w) / 2, of.y + (of.h - h) / 2]
    best.forEach((side, i) => {
      for (const s of slides) {
        const cost = ring * 9 + i * 2 + Math.abs(s) * 5
        // Slid no further than leaves a third of the shorter of the two alongside the other.
        if (side === 'below' || side === 'above') out.push({ x: cx + s * ((w + of.w) / 2 - Math.min(w, of.w) / 3), y: side === 'below' ? of.y + of.h + g : of.y - g - h, cost })
        else out.push({ x: side === 'right' ? of.x + of.w + g : of.x - g - w, y: cy + s * ((h + of.h) / 2 - Math.min(h, of.h) / 3), cost })
      }
    })
  }
  return out
}

/** The clear distance between two boxes, 0 where they touch. */
export const between = (a: Box, b: Box): number => Math.hypot(Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w), Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h))

/** `spots` with what it costs a name to stand nearer to one of `others` than to its own thing: it would be read as theirs. */
export const plainly = (spots: readonly Spot[], w: number, h: number, of: Box, others: readonly Box[], cost = 40): Spot[] =>
  spots.map((s) => {
    const box = { x: s.x, y: s.y, w, h }
    const own = between(box, of)
    return others.some((o) => between(box, o) < own + 0.6) ? { ...s, cost: s.cost + cost } : s
  })

/** Every place a name `w` by `h` may stand within one of `rooms`, on a grid `step` apart; nearest `toward` is best. */
export function within(rooms: readonly Box[], w: number, h: number, toward: { readonly x: number; readonly y: number }, step = 1.5): Spot[] {
  const out: Spot[] = []
  for (const room of rooms)
    for (let y = room.y; y <= room.y + room.h - h + 1e-6; y += step)
      for (let x = room.x; x <= room.x + room.w - w + 1e-6; x += step) out.push({ x, y, cost: 0.12 * Math.hypot(x + w / 2 - toward.x, y + h / 2 - toward.y) })
  return out
}

/**
 * Places every wish at once: each takes its cheapest spot, then each in turn moves to the spot that costs least with the
 * others where they stand, until none moves. A name that can stand nowhere clear stands where it covers least, and says so.
 */
export function placeWords(wishes: readonly Wish[], ground: readonly Ground[], field: Box, apart = 1.2): Map<string, Placed> {
  // What each spot costs on the ground alone, once.
  const costs = wishes.map((w) =>
    w.spots.map((s) => {
      const box = { x: s.x, y: s.y, w: w.w, h: w.h }
      const outside = w.w * w.h - overlap(box, field)
      let cost = s.cost + (outside > 1e-6 ? FORBIDDEN + outside : 0)
      for (const g of ground) {
        const covered = overlap(box, g.box)
        if (covered > 0) cost += g.cost === Infinity ? FORBIDDEN + covered : covered * g.cost
      }
      return cost
    }),
  )
  const at = wishes.map((_, i) => argmin(costs[i]!))
  const boxAt = (i: number, spot = at[i]!): Box => {
    const w = wishes[i]!
    const s = w.spots[spot]!
    return { x: s.x, y: s.y, w: w.w, h: w.h }
  }
  // The hardest to place first: fewest spots that are clear of the ground.
  const order = wishes.map((_, i) => i).sort((a, b) => costs[a]!.filter((c) => c < FORBIDDEN).length - costs[b]!.filter((c) => c < FORBIDDEN).length || a - b)
  for (let pass = 0; pass < 40; pass++) {
    let moved = false
    for (const i of order) {
      const others = wishes.flatMap((_, j) => (j === i ? [] : [grown(boxAt(j), apart)]))
      const w = wishes[i]!
      const now = w.spots.map((_, s) => {
        const own = costs[i]![s]!
        const box = boxAt(i, s)
        let cost = own
        // A clash weighs less in the first passes, so names push through each other to better places before they settle.
        for (const o of others) {
          const covered = overlap(box, o)
          if (covered > 0) cost += (pass < 6 ? 5 + covered : FORBIDDEN) + covered
        }
        return cost
      })
      const best = argmin(now)
      if (best !== at[i] && now[best]! < now[at[i]!]! - 1e-9) {
        at[i] = best
        moved = true
      }
    }
    if (!moved && pass >= 6) break
  }
  return new Map(
    wishes.map((w, i) => {
      const box = boxAt(i)
      const clash = wishes.some((_, j) => j !== i && overlap(box, boxAt(j)) > 1e-6)
      return [w.id, { id: w.id, box, clear: costs[i]![at[i]!]! < FORBIDDEN && !clash }]
    }),
  )
}

const argmin = (xs: readonly number[]): number => xs.reduce((best, x, i) => (x < xs[best]! ? i : best), 0)

/**
 * The largest boxes free within a set of square cells (a pen, or an open ground of any shape), each at least `least` each
 * way, clear of `keepOff`: rooms for an animal's picture and its name, largest first.
 */
export function roomsIn(cells: readonly Box[], keepOff: readonly Box[], least: { readonly w: number; readonly h: number }): Box[] {
  const all = boxesOf(cells)
  const step = 2
  const [cols, rows] = [Math.floor(all.w / step), Math.floor(all.h / step)]
  const free: boolean[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const box = { x: all.x + c * step, y: all.y + r * step, w: step, h: step }
      const mid = { x: box.x + step / 2, y: box.y + step / 2 }
      free.push(cells.some((q) => mid.x > q.x && mid.x < q.x + q.w && mid.y > q.y && mid.y < q.y + q.h) && !keepOff.some((k) => overlap(k, box) > 0))
    }
  // Every maximal free rectangle, by the usual walk over column heights.
  const found: Box[] = []
  const high = new Array<number>(cols).fill(0)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) high[c] = free[r * cols + c]! ? high[c]! + 1 : 0
    for (let c = 0; c < cols; c++) {
      let low = high[c]!
      for (let e = c; e < cols && low > 0; e++) {
        low = Math.min(low, high[e]!)
        const box = { x: all.x + c * step, y: all.y + (r - low + 1) * step, w: (e - c + 1) * step, h: low * step }
        if (box.w >= least.w && box.h >= least.h) found.push(box)
      }
    }
  }
  found.sort((a, b) => b.w * b.h - a.w * a.h)
  const kept: Box[] = []
  for (const f of found) if (!kept.some((k) => k.x <= f.x && k.y <= f.y && k.x + k.w >= f.x + f.w && k.y + k.h >= f.y + f.h)) kept.push(f)
  return kept
}
