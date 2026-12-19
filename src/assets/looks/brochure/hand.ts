import { Cut, PI, gold, ink, instance, paper, red, tile, type V } from './ink.ts'
import { lookStock } from './press.ts'
import { flat } from './terrain.ts'
import { lettering } from './lettering.ts'
import { stamp } from './effects.ts'
import { round, star, starRow, type Stars } from './signs.ts'

// World metres. Route centres in walking order, including the join at
// either end. The routing rule supplies the price and clear ticket seat.
type Point = { x: number; z: number; y?: number }
type Route = { cells: readonly Point[]; price: string; ticket?: Point }
export type Placement = { spot: Point; quoteSide?: -1 | 0 | 1 } & (
  | { reason: string }
  | {
      stars?: Stars
      guests: number
      unit?: 'guests'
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
  // Hang the lost star just below its deck pin, clear of the current
  // rating. Shorten the dashes too, or a deep run cuts across the star.
  const right = (dx - dz) * Math.SQRT1_2,
    up = dy * Math.sqrt(0.75) - (dx + dz) * Math.SQRT1_2 * 0.5 - (bad ? 9 * unit : 0)
  const depth = (dx + dz) * Math.sqrt(0.375) + dy * 0.5
  const run = Math.hypot(right, up) / unit
  if (!run) return
  m.at(
    [0, 0, bad ? 29 : 28],
    0,
    () => {
      const col = bad ? red : '#ffd32d',
        edge = bad ? '#fff8df' : '#6a4120'
      const line = bad ? Math.max(0, run - 15.5) : run
      const count = bad ? Math.max(1, Math.round(line / 17)) : 1,
        step = line / count
      for (let i = 0; line > 0 && i < count; i++) {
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
            round(m, edge, 0, 0, 0, 15.5)
            round(m, ink, 0, 0, 0.08, 14)
            stamp(m, star, '#ffca28', 13, 0.16)
            m.at([0, 0, 0.24], 0, () => {
              m.panel(ink, 0, 0, 0, 5.2, 30)
              m.panel(red, 0, 0, 0.08, 3.8, 30)
            }, 1, PI / 4)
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

// guestsMark on the strip, in the same 40 x 36 coordinates. Reverse
// the inks on navy and cut around the central visitor's shoulders.
function guestsMark(m: Cut, x: number) {
  m.at([x - 11, 28, 0.1], 0, () => {
    for (const head of [8, 32]) round(m, paper, head, 13, 0, 5, 5, 10)
    const shoulders = (col: string, w: number, h: number, bottom: number, z: number) => {
      const y = 28 - h
      for (const s of [-1, 1]) {
        const q = (t: number): V => [20 + s * w * (1 - t * t), y + h * (1 - t) ** 2, z]
        for (let i = 0; i < 4; i++) m.tri(col, [20, 28, z], q(i / 4), q((i + 1) / 4))
      }
      m.panel(col, 20, (28 + bottom) / 2, z, w * 2, bottom - 28)
    }
    m.panel(paper, 20, 25, 0, 24, 10)
    for (const x of [8, 32]) {
      const out = x === 8 ? -1 : 1
      const q = (t: number): V => [x + out * 8 * (1 - t * t), 20 + 6 * (1 - t) ** 2, 0]
      for (let i = 0; i < 4; i++) m.tri(paper, [x, 26, 0], q(i / 4), q((i + 1) / 4))
      m.panel(paper, x, 28, 0, 16, 4)
    }
    round(m, ink, 20, 9, 0.02, 9, 9, 12)
    round(m, paper, 20, 9, 0.04, 7, 7, 12)
    shoulders(ink, 12, 11, 35, 0.06)
    shoulders(paper, 10, 9, 33, 0.08)
  }, [0.55, -0.55, 1])
}

function ticket(m: Cut, copy: string, trim: string, stars?: Stars, side = 0, unit?: 'guests') {
  const text = copy.toUpperCase().replace(/[^ A-Z0-9'$.+?/-]/gu, '?')
  const w = 11 * text.length,
    left = unit ? (stars === undefined ? 30 : 84) : trim === red ? 21 : 0
  const shift = (side * (w + left)) / 2
  m.at([shift, 0, 48], 0, () => {
    m.tri(ink, [-7 - shift, 8, 0], [7 - shift, 8, 0], [-shift, 0, 0])
    m.panel(ink, 0, 19, 0, w + left + 16, 26)
    m.panel(trim, 0, 30, 0.05, w + left + 16, 4)
    if (stars !== undefined) starRow(m, stars, -(w + left) / 2 + 23, 18, 0.1, 16)
    if (unit) guestsMark(m, (left - w) / 2 - 16)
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
    if (unit && text.startsWith('-')) {
      m.panel(paper, (left - w) / 2 + 5.5, 18.5, 0.12, 8, 2.6)
      lettering(m, text.slice(1), left / 2 + 5.5, 18.5, 0.12, w - 11, 14, paper)
    } else lettering(m, text, left / 2, 18.5, 0.12, w, unit ? 14 : 13, paper)
  })
}

const priceAt = (r: Route) => r.ticket ?? r.cells[Math.floor(r.cells.length / 2)]!
const gauge = (metresPerPixel: number) => Math.min(0.69, Math.max(0.06, metresPerPixel))

/** One disposable instance in world space. Recut on placement or zoom
 * change, never for a pointer motion within the same cell. */
export function handPreview(hand: Placement, metresPerPixel: number) {
  const m = new Cut(lookStock('builder'))
  m.surface = tile.lit
  const unit = gauge(metresPerPixel)
  const at = (p: Point, draw: () => void, scale = 1) => {
    const centre: V = [p.x, p.y ?? 0, p.z]
    m.at(centre, PI / 4, draw, [scale, scale, 1], 0, -PI / 6)
  }
  if ('reason' in hand) at(hand.spot, () => ticket(m, hand.reason, red, undefined, hand.quoteSide), unit)
  else {
    const { spot, seen, spoils, guests, stars } = hand
    for (const r of [hand.lane, hand.path]) {
      if (!r?.cells.length) continue
      const back = r === hand.lane
      route(m, r.cells, back)
      at(priceAt(r), () => ticket(m, r.price, back ? clay : paving), unit)
    }
    at(spot, () => {
      for (const b of seen) ribbon(m, spot, b, false, unit)
      for (const b of spoils) ribbon(m, spot, b, true, unit)
    })
    const count = guests >= 0 ? '+' + guests : String(guests)
    at(spot, () => ticket(m, count, gold, stars, hand.quoteSide, hand.unit ?? 'guests'), unit)
  }
  return instance(m.finish(false))
}
