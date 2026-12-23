// The coaster's pieces (R324), by the builder's hand: a white-washed timber trestle with a red-capped deck, or a steel tube on
// posts, and a train of round little cars whose people are seen from above.
import { Cut, cream, gold, ink, instance, paper, PI, sea, type V } from '../ink.ts'
import { flat } from '../terrain.ts'
import { COASTER_ART, type CoasterHand, type CoasterInks, type CoasterStyle, type TrackSpot } from './seam.ts'

const plank = '#f5c682', board = '#df9c56', wood = '#c98a4c', steel = '#5f7880', G = COASTER_ART.gaugeM
const along = (s: TrackSpot, right: number, up: number): V => [s.at[0] + s.right[0] * right + s.up[0] * up, s.at[1] + s.right[1] * right + s.up[1] * up, s.at[2] + s.right[2] * right + s.up[2] * up]
/** A plank through two places, a face up and a face to each side: what a rail is, seen from above. */
function ribbon(m: Cut, col: string, a: TrackSpot, b: TrackSpot, x: number, half: number, top: number, deep: number): void {
  const [al, ar, bl, br] = [along(a, x - half, top), along(a, x + half, top), along(b, x - half, top), along(b, x + half, top)]
  m.quad(col, al, ar, br, bl)
  const [cl, cr, dl, dr] = [along(a, x - half, top - deep), along(a, x + half, top - deep), along(b, x - half, top - deep), along(b, x + half, top - deep)]
  m.quad(col, ar, cr, dr, br)
  m.quad(col, cl, al, bl, dl)
}

function track(m: Cut, style: CoasterStyle, spots: readonly TrackSpot[], c: CoasterInks): void {
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!, b = spots[i]!
    for (const s of [-1, 1]) ribbon(m, c.rails, a, b, s * G, 0.3, 0, 0.5)
    if (style === 'steel') m.beam(c.posts, along(a, 0, -1.5), along(b, 0, -1.5), 0.95)
    else for (const s of [-1, 1]) ribbon(m, i % 2 ? board : wood, a, b, s * (G + 0.7), 0.5, -0.5, 0.35)
    // What the rails lie on.
    if (style === 'timber') m.beam(plank, along(a, -G - 1.1, -0.6), along(a, G + 1.1, -0.6), 0.75, 0.3)
    else if (i % 2) for (const s of [-1, 1]) m.beam(c.posts, along(a, s * G, -0.35), along(a, 0, -1.5), 0.42)
  }
}
function chain(m: Cut, spots: readonly TrackSpot[]): void {
  for (let i = 1; i < spots.length; i++) {
    const a = spots[i - 1]!, b = spots[i]!
    ribbon(m, ink, a, b, 0, 0.42, -0.12, 0.3)
    m.beam(gold, along(a, -0.6, 0), along(a, 0.6, 0), 0.42, 0.24)
  }
}
function bent(m: Cut, style: CoasterStyle, s: TrackSpot, ground: number, c: CoasterInks): void {
  // Level, however the track leans over it.
  const l = Math.hypot(s.right[0], s.right[2]) || 1, rx = s.right[0] / l, rz = s.right[2] / l, top = s.at[1] - (style === 'steel' ? 2 : 0.9), h = top - ground
  if (h < 0.4) return
  const p = (x: number, y: number): V => [s.at[0] + rx * x, y, s.at[2] + rz * x]
  if (style === 'steel') {
    m.beam(c.posts, p(0, ground), p(0, top), 1.15)
    m.beam(steel, p(0, ground), p(0, ground + 0.7), 2.6)
    if (h > 15) for (const x of [-1, 1]) m.beam(c.posts, p(x * Math.min(6, h * 0.2), ground), p(0, top - h * 0.18), 0.7)
    return
  }
  const wide = 2.1, foot = wide + Math.min(4.2, h * 0.13), at = (y: number): number => foot + ((wide - foot) * (y - ground)) / h
  for (const x of [-1, 1]) m.beam(c.posts, p(x * foot, ground), p(x * wide, top), 0.62)
  if (h > 9) m.beam(c.posts, p(0, ground), p(0, top), 0.5)
  const floors = Math.max(1, Math.round(h / 7))
  for (let i = 0; i < floors; i++) {
    const y0 = ground + (h * i) / floors, y1 = ground + (h * (i + 1)) / floors, side = i % 2 ? 1 : -1
    m.beam(c.posts, p(-at(y1) - 0.5, y1), p(at(y1) + 0.5, y1), 0.46)
    if (h > 3) m.beam(c.posts, p(-at(y0) * side, y0 + 0.3), p(at(y1) * side, y1 - 0.2), 0.34)
  }
}

function station(m: Cut, style: CoasterStyle, c: CoasterInks): void {
  const { deckM } = COASTER_ART.station, z0 = COASTER_ART.trackZ
  flat(m, '#e7cd98', 0, 0.05, 0, 46, 46)
  const legs = style === 'steel' ? steel : wood
  // The deck people wait on, before the track, and a narrow one behind it.
  for (const x of [-20, -7, 7, 20]) for (const z of [-6, 9]) m.box(legs, x, deckM / 2 - 0.3, z, 1.4, deckM - 0.6, 1.4)
  m.box(c.posts, 0, deckM - 0.5, 1.6, 45, 1, 20)
  for (let i = 0; i < 7; i++) flat(m, i % 2 ? plank : board, 0, deckM + 0.02, -7.1 + i * 2.9, 44.4, 2.7)
  m.box(c.posts, 0, deckM - 0.5, z0 - 6.4, 45, 1, 5)
  flat(m, plank, 0, deckM + 0.02, z0 - 6.4, 44.4, 4.6)
  m.box(sea, 0, 0.7, z0, 46, 1.4, 6.4)
  for (let i = 0; i < 8; i++) m.box(i % 2 ? cream : gold, 0, deckM - (i + 1) * (deckM / 9) - 0.1, 12.2 + i * 1.2, 12, 0.5, 1.4)
  for (const s of [-1, 1]) {
    m.beam(c.rails, [s * 6.4, deckM + 1.8, 11.6], [s * 6.4, 1.8, 22], 0.5)
    m.box(c.rails, s * 6.4, 1, 22, 0.8, 2, 0.8)
    m.beam(paper, [s * 6.8, deckM + 1.8, 11.2], [s * 22, deckM + 1.8, 11.2], 0.4)
    for (const x of [7, 14.5, 22]) m.box(c.rails, s * x, deckM + 0.9, 11.2, 0.5, 1.8, 0.5)
    m.beam(paper, [s * 22, deckM + 1.8, 11.2], [s * 22, deckM + 1.8, -7], 0.4)
    // The posts of the roof, and a gate at each mouth with its lamps.
    for (const z of [6.5, z0 - 8.2]) m.box(paper, s * 18, deckM + 4.6, z, 1.1, 9.2, 1.1)
    m.box(paper, 0, deckM + 4.6, z0 - 8.2, 1.1, 9.2, 1.1)
  }
  // A long barrel of a roof in the train's cloth, open to both ends.
  const roof = 14.2, n = 8, z1 = z0 - 9.4, z2 = 8.6, mid = (z1 + z2) / 2, half = (z2 - z1) / 2
  const at = (i: number): [number, number] => { const a = (PI * i) / n; return [mid - half * Math.cos(a), roof + 5.6 * Math.sin(a)] }
  for (let i = 0; i < n; i++) {
    const [za, ya] = at(i), [zb, yb] = at(i + 1)
    for (let k = 0; k < 6; k++) { const x0 = -22 + (k * 44) / 6, x1 = x0 + 44 / 6; m.quad(k % 2 ? paper : c.train, [x0, ya, za], [x0, yb, zb], [x1, yb, zb], [x1, ya, za]) }
  }
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const [za, ya] = at(i), [zb, yb] = at(i + 1); m.beam(c.rails, [s * 22, ya, za], [s * 22, yb, zb], 0.9); m.box(c.rails, s * 22.3, (ya + yb) / 2 + 0.5, (za + zb) / 2, 0.9, 0.9, 0.9) }
  for (const z of [z1, z2]) m.box(c.rails, 0, roof, z, 45, 0.8, 0.8)
  m.shadowShape((q) => { q.box(ink, 0, deckM / 2, -4, 44, deckM, 34); q.box(ink, 0, 16.5, mid, 44, 4, half * 2) })
}

const seats: readonly V[] = [[-0.72, 0.35, 0.75], [0.72, 0.35, 0.75], [-0.72, 0.35, -1.45], [0.72, 0.35, -1.45]]
export const coaster: CoasterHand = {
  station, track, chain, bent,
  band(m, spots, col, half) { for (let i = 1; i < spots.length; i++) ribbon(m, col, spots[i - 1]!, spots[i]!, 0, half, 0.1, 0.5) },
  car(press, front, c) {
    const m = new Cut(press)
    m.box(ink, 0, 0.28, 0, 2.5, 0.5, 4.2)
    for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) m.box(ink, s * G, 0.15, z, 0.5, 0.9, 0.9)
    // A tub with a high back, open above.
    for (const s of [-1, 1]) { m.box(c.train, s * 1.42, 1.15, -0.1, 0.24, 1.5, 4.6); m.box(c.rails, s * 1.46, 1.95, -0.1, 0.3, 0.22, 4.6) }
    m.box(paper, 0, 0.62, -0.1, 2.7, 0.2, 4.5)
    for (const z of [-2.35, -0.15]) { m.box(c.train, 0, 1.5, z, 2.8, 1.9, 0.3); m.box(ink, 0, 1.2, z + 0.45, 2.4, 0.5, 0.7) }
    if (front) {
      m.lathe((_, j) => (j ? c.train : c.rails), [[0.4, 1.45, 1.2, 0, 2.3], [1.3, 1.5, 1.7, 0, 2.3], [1.9, 1.1, 1.1, 0, 2.2]], 10)
    } else m.box(c.train, 0, 1.05, 2.25, 2.8, 1.1, 0.26)
    return instance(m.finish())
  },
  seats,
  nose: [0, 1.6, 2.6],
}
