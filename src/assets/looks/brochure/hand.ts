import { Cut, PI, gold, ink, instance, paper, red, tile, type V } from './ink.ts'
import { lookStock } from './press.ts'
import { flat } from './terrain.ts'
import { lettering } from './lettering.ts'
import { round, starRow, type Stars } from './signs.ts'

// World metres. Route centres in walking order, including the join at
// either end. The routing rule supplies the price and clear ticket seat.
type Point = { x: number; z: number; y?: number }
/** `below`: it is a tunnel, shown by its own pieces (staffway/), and here by its price alone. */
type Route = { cells: readonly Point[]; price: string; ticket?: Point; below?: boolean }
export type Ways = { path?: Route; lane?: Route }
export type Placement = { spot: Point; quoteSide?: -1 | 0 | 1 } & (
  | { reason: string }
  | {
      stars: Stars
      guests: number
      seen: readonly Point[]
      spoils: readonly Point[]
      path?: Route
      lane?: Route
    }
)

const paving = '#ffecbf',
  clay = '#a55635'
function route(m: Cut, cells: readonly Point[], keeper: boolean) {
  const width = keeper ? 6 : 8,
    ground = keeper ? clay : paving
  const y = keeper ? 0.14 : 0.21
  for (const [i, a] of cells.entries()) {
    const b = cells[i + 1]
    flat(m, ground, a.x, y, a.z, width, width)
    if (!b) continue
    const x = b.x - a.x,
      z = b.z - a.z,
      run = Math.hypot(x, z)
    m.at([a.x, y, a.z], Math.atan2(x, z), () => {
      flat(m, ground, 0, 0, run / 2, width, run)
      // Cut the chalk seams away from the turns and from crossings.
      for (const s of [-1, 1])
        for (let d = 6; d <= run - 6; d += 6)
          flat(m, keeper ? '#ffdc93' : '#84644d', s * (width / 2 - 0.6), 0.025, d, 0.72, 3.6)
    })
  }
}

// Print ribbons in the fixed plan's right/up basis so a north-east run
// has the same gauge and breaks as an east-west run. Keep an even depth
// offset above the park so long lines cannot climb over their prices.
function ribbon(m: Cut, a: Point, b: Point, bad: boolean, unit: number) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    dy = (b.y ?? 0) - (a.y ?? 0)
  const right = (dx - dz) * Math.SQRT1_2,
    up = dy * Math.sqrt(0.75) - (dx + dz) * Math.SQRT1_2 * 0.5
  const depth = (dx + dz) * Math.sqrt(0.375) + dy * 0.5
  const run = Math.hypot(right, up) / unit
  if (!run) return
  m.at(
    [0, 0, bad ? 29 : 28],
    0,
    () => {
      const col = bad ? red : '#ffd32d',
        edge = bad ? '#fff8df' : '#6a4120'
      const count = bad ? Math.max(1, Math.round(run / 17)) : 1,
        step = run / count
      for (let i = 0; i < count; i++) {
        const x = step * (i + 0.5),
          w = step * (bad ? 0.64 : 1)
        const l = x - w / 2,
          r = x + w / 2
        for (const [paint, half, z] of [
          [edge, 2.5, 0],
          [col, 1.55, 0.12],
        ] as const) {
          const start = (depth * l) / run + z,
            end = (depth * r) / run + z
          m.quad(paint, [l, -half, start], [r, -half, end], [r, half, end], [l, half, start])
        }
      }
      m.at(
        [run, 0, depth + 0.25],
        0,
        () => {
          if (bad) {
            for (const s of [-1, 1])
              m.at(
                [0, 0, 0],
                0,
                () => {
                  m.panel(edge, 0, 0, 0, 7, 20)
                  m.panel(col, 0, 0, 0.16, 4, 17)
                },
                1,
                (s * PI) / 4,
              )
          } else {
            round(m, edge, 0, 0, 0, 6.4)
            round(m, col, 0, 0, 0.12, 4.8)
          }
        },
        1,
        -Math.atan2(up, right),
      )
    },
    [unit, unit, 1],
    Math.atan2(up, right),
  )
}

/** Pixels a ticket is wide. */
export const ticketWide = (copy: string, stars = false): number => 11 * copy.length + (stars ? 74 : 0) + 16
function ticket(m: Cut, copy: string, trim: string, stars?: Stars, side = 0) {
  const text = copy.toUpperCase().replace(/[^ A-Z0-9'$.+?/-]/gu, '?')
  const w = 11 * text.length,
    left = stars !== undefined ? 74 : trim === red ? 21 : 0
  const shift = (side * (w + left)) / 2
  m.at([shift, 0, 48], 0, () => {
    m.tri(ink, [-7 - shift, 8, 0], [7 - shift, 8, 0], [-shift, 0, 0])
    m.panel(ink, 0, 19, 0, w + left + 16, 26)
    m.panel(trim, 0, 30, 0.05, w + left + 16, 4)
    if (stars !== undefined) {
      starRow(m, stars, -w / 2 - 10, 18, 0.1, 16)
      round(m, paper, 22 - w / 2, 22, 0.1, 3.1)
      round(m, paper, 22 - w / 2, 14.5, 0.1, 5.5, 3.4)
    }
    if (trim === red)
      m.at(
        [-w / 2 - 9, 18, 0.1],
        0,
        () => {
          m.panel(red, 0, 0, 0, 4, 17)
          m.panel(red, 0, 0, 0, 17, 4)
        },
        1,
        PI / 4,
      )
    lettering(m, text, left / 2, 18.5, 0.12, w, 13, paper)
  })
}

const priceAt = (r: Route) => r.ticket ?? r.cells[Math.floor(r.cells.length / 2)]!
const gauge = (metresPerPixel: number) => Math.min(0.48, Math.max(0.06, metresPerPixel))

/** One disposable instance in world space. Recut on placement or zoom
 * change, never for a pointer motion within the same cell. */
/** Draws on the plan, upright to the eye. */
const upright = (m: Cut) => (p: Point, draw: () => void, scale = 1): void => {
  const centre: V = [p.x, p.y ?? 0, p.z]
  m.at(centre, PI / 4, draw, [scale, scale, 1], 0, -PI / 6)
}
/** The walk and the keepers' lane a click would lay, each with its price. */
function ways(m: Cut, { lane, path }: Ways, unit: number, written: boolean): void {
  for (const r of [lane, path]) {
    if (!r?.cells.length) continue
    const back = r === lane
    if (!r.below) route(m, r.cells, back)
    if (written) upright(m)(priceAt(r), () => ticket(m, r.price, back ? clay : paving), unit)
  }
}
/** Those alone, for a house in the hand (D294: a yard's lane took the ground a pen was to have, and nothing had shown it). */
/** `written`: with what each costs and brings on it; the game writes that over the picture (game/builder/tickets.ts). */
export function waysPreview(hand: Ways, metresPerPixel: number, written = true) {
  const m = new Cut(lookStock('builder'))
  m.surface = tile.lit
  ways(m, hand, gauge(metresPerPixel), written)
  return instance(m.finish(false))
}
/** The road a truck of guards would take, on top of whatever lies there: amber dashes, with an edge, that keep their width on the page. */
export function truckRoad(way: readonly Point[], metresPerPixel: number) {
  const m = new Cut(lookStock('builder')), unit = gauge(metresPerPixel), wide = 9 * unit, dash = 20 * unit, gap = 11 * unit
  m.surface = tile.lit
  let left = 0
  for (const [i, a] of way.entries()) {
    const b = way[i + 1]
    if (!b) break
    const x = b.x - a.x, z = b.z - a.z, run = Math.hypot(x, z)
    if (run > 1e-6) m.at([a.x, 0.5, a.z], Math.atan2(x, z), () => {
      for (let d = -left; d < run; d += dash + gap) {
        const from = Math.max(0, d), to = Math.min(run, d + dash)
        if (to <= from) continue
        flat(m, '#3a2500', 0, 0, (from + to) / 2, wide + 3 * unit, to - from + 3 * unit)
        flat(m, '#ffb224', 0, 0.06, (from + to) / 2, wide, to - from)
      }
    })
    left = (left + run) % (dash + gap)
  }
  return instance(m.finish(false))
}
export function handPreview(hand: Placement, metresPerPixel: number, written = true) {
  const m = new Cut(lookStock('builder'))
  m.surface = tile.lit
  const unit = gauge(metresPerPixel), at = upright(m)
  if ('reason' in hand) { if (written) at(hand.spot, () => ticket(m, hand.reason, red, undefined, hand.quoteSide), unit) }
  else {
    const { spot, seen, spoils, guests, stars } = hand
    ways(m, hand, unit, written)
    at(spot, () => {
      for (const b of seen) ribbon(m, spot, b, false, unit)
      for (const b of spoils) ribbon(m, spot, b, true, unit)
    })
    if (written) at(spot, () => ticket(m, guests >= 0 ? '+' + guests : String(guests), gold, stars, hand.quoteSide), unit)
  }
  return instance(m.finish(false))
}

/** The red crosses alone, from a standing platform to each lane or yard its guests see (R259: shown without a pen in hand). */
export function viewCrosses(spot: Point, spoils: readonly Point[], metresPerPixel: number) {
  const m = new Cut(lookStock('builder'))
  m.surface = tile.lit
  const unit = gauge(metresPerPixel)
  m.at([spot.x, spot.y ?? 0, spot.z], PI / 4, () => { for (const b of spoils) ribbon(m, spot, b, true, unit) }, [1, 1, 1], 0, -PI / 6)
  return instance(m.finish(false))
}
