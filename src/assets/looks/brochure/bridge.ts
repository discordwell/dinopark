// The guests' footbridge over a staff path, and the boards they go on over water (core/frontback/bridge.ts says where and which way).
// Up at the middle of its square, down to the ground at its edge on every side that no other bridge goes on from.
import { FOOTBRIDGE } from '../../../core/data/frontBack.ts'
import { type Cut, type V, PI, cream, tile } from './ink.ts'

/** A bridge's sides as bits (north 1, east 2, south 4, west 8): where one goes on, where of those the boards stay up, where a staff path runs under it. `low`: over water. */
export interface BridgeShape { readonly walk: number; readonly on: number; readonly lane: number; readonly low?: boolean }
export const bridgeVariant = ({ walk, on, lane, low }: BridgeShape): number => walk + 16 * on + 256 * lane + (low ? 4096 : 0)
export const bridgeOf = (variant: number): BridgeShape => ({ walk: variant & 15, on: (variant >> 4) & 15, lane: (variant >> 8) & 15, low: (variant & 4096) !== 0 })

/** Metres. `high`: its boards over the road, with room for a keeper and his cart (staff.cart is 3 high); over water. `half` its width; the road's half, with its kerb; how thick it is; half a square. */
export const BRIDGE = { high: FOOTBRIDGE.boardsM, low: 0.5, half: 3.1, road: 5, thick: 0.45, edge: 12 } as const
/** How high the boards are so far from the middle on a side that comes down. */
const fall = (top: number, d: number): number => top * (1 - Math.max(0, (d - BRIDGE.half) / (BRIDGE.edge - BRIDGE.half)) ** 1.4)
export const boardsAt = ({ on, low }: Pick<BridgeShape, 'on' | 'low'>, bit: number, d: number): number => { const top = low ? BRIDGE.low : BRIDGE.high; return on & bit ? top : fall(top, d) }

const planks = ['#dba766', '#c88f52', '#e4b475'], timber = '#83502f', dark = '#5b371f', stone = '#d8c39a', shade = '#a98f68'

/** One side, laid to the north. */
function arm(m: Cut, shape: BridgeShape, bit: number) {
  const w = BRIDGE.half, at = (d: number) => boardsAt(shape, bit, d), long = BRIDGE.edge - w, n = 9
  const up = shape.low ? 0.95 : 1.55, foot = (d: number) => (shape.low ? 0 : Math.max(0, at(d) - BRIDGE.thick))
  // Boards over a dark bed, which shows between them.
  for (let i = 0; i < n; i++) {
    const a = w + (long * i) / n, b = w + (long * (i + 1)) / n, gap = 0.1
    m.quad(dark, [-w, at(a) - 0.05, -a], [w, at(a) - 0.05, -a], [w, at(b) - 0.05, -b], [-w, at(b) - 0.05, -b])
    m.quad(planks[(i * 2 + bit) % 3]!, [-w - 0.12, at(a) + 0.03, -a], [w + 0.12, at(a) + 0.03, -a], [w + 0.12, at(b - gap) + 0.03, -b + gap], [-w - 0.12, at(b - gap) + 0.03, -b + gap])
  }
  const side = (color: string, a: number, b: number, low: (d: number) => number, high: (d: number) => number) => {
    m.quad(color, [w, low(a), -a], [w, low(b), -b], [w, high(b), -b], [w, high(a), -a])
    m.quad(color, [-w, low(b), -b], [-w, low(a), -a], [-w, high(a), -a], [-w, high(b), -b])
  }
  const cuts = [w, BRIDGE.road, 7.3, 9.7, BRIDGE.edge]
  for (let i = 1; i < cuts.length; i++) side(timber, cuts[i - 1]!, cuts[i]!, foot, at)
  if (!shape.low && !(shape.on & bit)) {
    // Beside the road it stands on a foot of stone, and from there on earth.
    for (let i = 2; i < cuts.length; i++) side(stone, cuts[i - 1]!, cuts[i]!, () => 0, foot)
    m.quad(shade, [-w, 0, -BRIDGE.road], [w, 0, -BRIDGE.road], [w, foot(BRIDGE.road), -BRIDGE.road], [-w, foot(BRIDGE.road), -BRIDGE.road])
  } else if (!shape.low) for (const d of [BRIDGE.road, BRIDGE.edge - 0.3]) {
    // Over a road that runs on under it: a beam across on two legs, clear of the wheels.
    m.box(timber, 0, foot(d) - 0.2, -d, 2 * BRIDGE.road - 0.2, 0.4, 0.4)
    for (const s of [-1, 1]) m.box(timber, s * (BRIDGE.road - 0.35), foot(d) / 2 - 0.2, -d, 0.45, foot(d), 0.45)
  }
  for (const s of [-1, 1]) {
    const x = s * (w - 0.05), posts = [w, 6.1, 9, BRIDGE.edge - 0.15]
    posts.forEach((d, i) => {
      m.box(timber, x, at(d) + up / 2, -d, 0.3, up + 0.2, 0.3, false)
      if (i === 0) return
      const was = posts[i - 1]!
      for (const [h, color, thick] of [[up, cream, 0.34], [up * 0.52, timber, 0.18]] as const) m.beam(color, [x, at(was) + h, -was], [x, at(d) + h, -d] as V, thick)
    })
  }
}

export function footbridge(m: Cut, shape: BridgeShape) {
  const w = BRIDGE.half, top = shape.low ? BRIDGE.low : BRIDGE.high, up = shape.low ? 0.95 : 1.55, sides = [1, 2, 4, 8]
  m.surface = tile.enamel
  // Its middle: boards across the way one goes.
  const across = (shape.walk & 5) !== 0
  m.at([0, 0, 0], across ? 0 : PI / 2, () => {
    m.quad(dark, [-w, top - 0.05, w], [w, top - 0.05, w], [w, top - 0.05, -w], [-w, top - 0.05, -w])
    for (let i = 0; i < 6; i++) { const z = w - ((i + 0.5) * 2 * w) / 6; m.quad(planks[(i * 2) % 3]!, [-w - 0.12, top + 0.03, z + w / 6 - 0.05], [w + 0.12, top + 0.03, z + w / 6 - 0.05], [w + 0.12, top + 0.03, z - w / 6 + 0.05], [-w - 0.12, top + 0.03, z - w / 6 + 0.05]) }
  })
  sides.forEach((bit, i) => m.at([0, 0, 0], (-i * PI) / 2, () => {
    if (shape.walk & bit) return arm(m, shape, bit)
    // Closed on the sides nobody goes on by.
    m.quad(timber, [w, top - BRIDGE.thick, -w], [-w, top - BRIDGE.thick, -w], [-w, top, -w], [w, top, -w])
    m.box(cream, 0, top + up, -w + 0.05, 2 * w, 0.34, 0.34, false)
    m.box(timber, 0, top + up * 0.52, -w + 0.05, 2 * w, 0.18, 0.18, false)
    for (const x of [-w, 0, w]) m.box(timber, x, top + up / 2, -w + 0.05, 0.3, up + 0.2, 0.3, false)
  }))
  m.shadowShape((a) => {
    sides.forEach((bit, i) => a.at([0, 0, 0], (-i * PI) / 2, () => {
      const [y, z] = shape.walk & bit ? [boardsAt(shape, bit, BRIDGE.edge), BRIDGE.edge] : [top, w]
      a.quad(dark, [-w, top, 0], [w, top, 0], [w, y, -z], [-w, y, -z])
    }))
  })
}
