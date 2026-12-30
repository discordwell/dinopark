/**
 * A keepers' tunnel as it lies below, seen with "Show tunnels" (R465): at its true depth, without its roof, its walls away from the eye standing and the near ones cut down to a kerb, so that one
 * sees its floor and who goes on it. The walls, the floor and the lamps are those of the looks tried on 2026-12-29.
 */
import { type Cut, type V, PI, cream, ink, lemon, sea, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { steel } from '../works.ts'
import type { Door, Dug, Joins, Mouth, Quarter } from './seam.ts'
import { toEye } from './under.ts'

/** Metres from the grass to its floor, and from its middle line to its walls. */
export const DEEP = 4
const HALF = 3.6, EDGE = 12, KERB = 0.4
export interface Bore {
  readonly joins: Joins
  readonly turn: Quarter
  /** One of four, by the place: lamps do not stand at even distances. */
  readonly pick: Quarter
  readonly dug: Dug
  /** It ends under a pen's door, some metres inside the fence. */
  readonly ends: boolean
}
/** The profile of a standing wall from its foot up: metres outward, metres high, and the ink up to there. Its last is the rim, which the ground lies on. */
const WALL = [[0, 0, ''], [0.14, 0.34, '#693936'], [0.5, 1, '#b7754f'], [0.72, 1.9, '#f7d59a'], [0.62, 2.7, '#fdf0cf'], [0.3, 3.3, '#8a5236'], [0.95, 3.3, '#53322b']] as const
/** What would be dug with the thing in the hand, all of it in the hand's own colour: bright blue where it serves, amber and with gaps where it ends too far off, so that the two are told apart without their colours. */
const INKS: Readonly<Record<Dug, { readonly floor: string; readonly worn: string; readonly wall: string | null; readonly rim: string; readonly kerb: string }>> = {
  there: { floor: '#dea467', worn: '#c08652', wall: null, rim: '#53322b', kerb: '#9c6240' },
  serves: { floor: '#16cbe6', worn: '#0fb2d0', wall: '#8ff2ff', rim: '#eafdff', kerb: '#0b87a8' },
  tooFar: { floor: '#ff8636', worn: '#ec6d1f', wall: '#ffc79c', rim: '#fff1e2', kerb: '#b8480f' },
}
const TO = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const

/** A square of it, from its middle to the middle of each side it goes on to. */
export function bore(m: Cut, { joins, turn, pick, dug, ends }: Bore): void {
  const [ex, ez] = toEye(turn), y = -DEEP, inks = INKS[dug], stop = dug === 'tooFar' ? EDGE - 1.6 : EDGE
  /** A stretch of wall from a to b, `n` the way out of the tunnel there. */
  const wall = (a: V, b: V, [nx, nz]: readonly [number, number]): void => {
    const at = (p: V, out: number, up: number): V => [p[0] + nx * out, y + up, p[2] + nz * out]
    if (nx * ex + nz * ez > 0) {
      m.quad(inks.kerb, at(a, 0.45, 0), at(b, 0.45, 0), at(b, 0.45, KERB), at(a, 0.45, KERB))
      return m.quad(inks.wall ?? cream, at(a, 0, KERB), at(b, 0, KERB), at(b, 0.45, KERB), at(a, 0.45, KERB))
    }
    for (let i = 1; i < WALL.length; i++) {
      const [o, u] = WALL[i - 1]!, [p, v, col] = WALL[i]!
      m.quad(i === WALL.length - 1 ? inks.rim : inks.wall ?? col, at(a, o, u), at(b, o, u), at(b, p, v), at(a, p, v))
    }
  }
  if (!ends) {
    flat(m, inks.floor, 0, y, 0, HALF * 2, HALF * 2)
    for (const [i, [dx, dz]] of TO.entries()) if (!(joins & (1 << i))) wall([(dx - dz) * HALF, 0, (dz + dx) * HALF], [(dx + dz) * HALF, 0, (dz - dx) * HALF], [dx, dz])
  }
  for (const [i, [dx, dz]] of TO.entries()) {
    if (!(joins & (1 << i))) continue
    const from = ends ? 4.6 : HALF, at = (d: number, s: number, up = 0): V => [dx * d - dz * s, y + up, dz * d + dx * s]
    m.quad(inks.floor, at(from, -HALF), at(from, HALF), at(stop, HALF), at(stop, -HALF))
    // Where the carts' wheels go.
    for (const s of [-1, 1]) m.quad(inks.worn, at(ends ? from : 0, s * 0.95 - 0.24, 0.02), at(ends ? from : 0, s * 0.95 + 0.24, 0.02), at(stop, s * 0.95 + 0.24, 0.02), at(stop, s * 0.95 - 0.24, 0.02))
    for (const s of [-1, 1]) wall(at(from, s * HALF), at(stop, s * HALF), [-dz * s, dx * s])
    if (ends) wall(at(from, -HALF), at(from, HALF), [-dx, -dz])
    if (dug !== 'there' || (pick + i) % 2) continue
    // A lamp on the wall that is seen, and its light on the floor under it.
    const s = -dz * ex + dx * ez < 0 ? 1 : -1, d = [6.2, 8.8, 7.4, 9.6][pick]!, pool = (col: string, r: number, up: number): void => { const p = at(d, s * (HALF - r * 0.92), up); m.disc(col, p[0], p[1], p[2], r, r, 10) }
    pool('#efb061', 2.7, 0.03)
    pool('#ffc55b', 1.9, 0.05)
    m.surface = tile.evening
    pool('#ffe38a', 1.1, 0.07)
    m.surface = tile.enamel
    const p = at(d, s * (HALF + 0.45), 1.9)
    m.at(p, Math.atan2(dz * s, -dx * s), () => {
      m.box(sea, 0, 0.62, 0.3, 1.5, 0.22, 0.8, false)
      m.panel(ink, 0, 0, 0.3, 1.3, 1.1)
      m.surface = tile.evening
      m.panel(lemon, 0, 0, 0.36, 1.02, 0.84)
      m.surface = tile.enamel
    })
  }
}

/** The way up: the ramp to a yard's arch, or the steps to a pen's door. It stands where that does, turned as that is. */
export function stairs(m: Cut, up: 'door', of: Door, dug: Dug): void
export function stairs(m: Cut, up: 'mouth', of: Mouth, dug: Dug): void
export function stairs(m: Cut, up: 'door' | 'mouth', of: Door | Mouth, dug: Dug): void {
  const inks = INKS[dug], side = inks.wall ? inks.kerb : '#7d5045', foot = -DEEP
  if (up === 'mouth') {
    // The arch looks to +z, and behind it the way goes down to -z (ends.ts, mouth).
    const { yard } = of as Mouth, x = yard === 'front' ? 0 : yard === 'left' ? -1.62 : 1.62, z = yard === 'front' ? 0.2 : 5.6, long = 9, w = 4.2
    flat(m, inks.floor, x, foot + 0.01, (HALF + z - long - 2.4) / 2, w * 2, HALF - (z - long - 2.4))
    m.quad(inks.wall ? inks.floor : '#c9925f', [x - w, 0, z], [x + w, 0, z], [x + w, foot, z - long], [x - w, foot, z - long])
    for (const s of [-1, 1]) {
      m.tri(side, [x + s * w, 0, z], [x + s * w, foot, z], [x + s * w, foot, z - long])
      m.quad(inks.wall ?? '#f7d59a', [x + s * w, 0.02, z], [x + s * (w - 0.5), 0.02, z], [x + s * (w - 0.5), foot + 0.02, z - long], [x + s * w, foot + 0.02, z - long])
    }
    return m.quad(side, [x - w, 0, z], [x + w, 0, z], [x + w, foot, z], [x - w, foot, z])
  }
  const { from } = of as Door, yaw = from === 'behind' ? 0 : from === 'left' ? PI / 2 : -PI / 2
  // From the door's own sill, 1.8 m down, to the floor at the fence.
  m.at([0, 0, from === 'behind' ? 0 : 0.6], yaw, () => {
    const n = 7, w = 2.3, first = -1.8, deep = 0.62
    for (let i = 0; i < n; i++) {
      const top = first + ((foot - first) * i) / n, z = 1.4 - i * deep
      m.box(side, 0, (top + foot) / 2, z - deep / 2, w * 2, top - foot, deep, false)
      flat(m, inks.wall ?? (i % 2 ? '#efd095' : '#f7d59a'), 0, top + 0.02, z - deep / 2, w * 2, deep * 0.8)
    }
    m.box(inks.wall ? inks.kerb : steel, 0, first - 0.05, 2, w * 2, 0.1, 1.4, false)
  })
}
