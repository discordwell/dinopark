/**
 * How the control room's blast shutters give (R446; the owner, 2026-12-27: "the dinosaur has to tear its way through it, really ripping the metal"): where every point of
 * the curtain is, so many seconds into the tearing (core/data/openingNight.ts TEARS). A function of that and nothing else, so that any moment of it can be drawn again.
 *
 * The room's own frame: metres, the floor's middle at the origin, +Z to the tunnel; the curtain hangs in the plane z = PLANE, and into the room is +Z.
 */
import { TEARS as T, WINDOW } from '../../../../core/data/openingNight.ts'
import { SET } from '../../../../core/view/openingSet.ts'

export const PLANE = SET.domeCentre - WINDOW.v
export const SLATS = 13
/** One slat's height. */
export const HIGH = (WINDOW.head - WINDOW.sill) / SLATS
/** The seam its claws find: between this slat and the one under it; and where along it. */
export const SEAM = 6
export const AT = -0.3
/** The three blows: where, how deep, how wide. */
export const DENTS = [
  { x: -1.15, y: 2.45, deep: 0.46, wide: 0.6 },
  { x: 1.3, y: 2.95, deep: 0.4, wide: 0.54 },
  { x: -0.1, y: 2.5, deep: 0.62, wide: 0.74 },
] as const
/** The strip that is peeled back: these slats, from where the claws have it to the right-hand jamb. */
export const STRIP = { from: SEAM, to: SEAM + 3 } as const

export type P = readonly [x: number, y: number, z: number]
const clamp = (x: number): number => Math.min(1, Math.max(0, x))
export const ease = (x: number): number => { const k = clamp(x); return k * k * (3 - 2 * k) }
const bell = (x: number): number => Math.exp(-x * x)
/** A number of a slat's own, 0 to 1. */
const own = (i: number, k: number): number => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

/** How far the curtain is down, 0 to 1: it falls as a weight does, and comes to a stop on the sill. */
export const fallen = (t: number): number => { const k = clamp(t / T.down); return k * k * (1.6 - 0.6 * k) }
/** How wide the claws have the seam open at its middle, metres each way. */
export const opened = (t: number): number => 0.035 * ease((t - T.finds) / 0.3) + 0.075 * ease((t - T.bends) / 0.5) + 0.02 * Math.sin(9 * t) * ease((t - T.finds) / 0.3) * (1 - ease((t - T.gives) / 0.6)) + 0.12 * ease((t - T.gives) / 0.45) + 0.05 * ease((t - T.peeled) / 0.4)
/** How far along the strip is off, 0 to 1: in three pulls. */
export const peeled = (t: number): number => { const u = (t - T.peels) / (T.peeled - T.peels); return 0.3 * ease(u / 0.24) + 0.34 * ease((u - 0.32) / 0.26) + 0.36 * ease((u - 0.68) / 0.3) }
/** When a slat breaks across, in the end. */
const breaks = (i: number): number => { const off = Math.abs(i - SEAM - 0.5); return off < 3 ? T.snout - 0.06 + off * 0.09 + own(i, 1) * 0.12 : off < 5 ? T.jaws - 0.1 + (off - 3) * 0.22 + own(i, 1) * 0.3 : T.shoulders - 0.1 + own(i, 1) * 0.5 }
/** How far its halves have swung in and round, 0 to 1. */
export const swung = (i: number, t: number): number => { const u = t - breaks(i); return u <= 0 ? 0 : 1 - Math.exp(-3.4 * u) * Math.cos(5 * u) * 0.9 - 0.1 * Math.exp(-u) }

/** How hard the whole of it shakes, metres: after each blow, and as it goes. */
const shiver = (t: number): number => {
  let s = 0
  for (const [i, at] of [T.down, ...T.blows].entries()) if (t > at) s += (i === 0 ? 0.03 : 0.05) * Math.exp(-5 * (t - at)) * Math.sin(58 * (t - at))
  if (t > T.peels && t < T.through) s += 0.008 * Math.sin(71 * t) * (0.4 + 0.6 * ease((t - T.snout) / 0.2))
  return s
}

/**
 * Where a point of slat `i` is: `x` along it, `v` up it, 0 to 1, `out` how far it stands off the curtain's plane. `side`: which half it belongs to once the slat is broken
 * across (−1 the left).
 */
export function bent(i: number, x: number, v: number, out: number, side: -1 | 1, t: number): P {
  const down = fallen(t), y0 = WINDOW.sill + (i + v) * HIGH
  // It comes down out of its box, each slat behind the one under it.
  let [px, py, pz] = [x, Math.min(WINDOW.head + 0.16 + 0.02 * v, y0 + (1 - down) * (WINDOW.head - WINDOW.sill)), PLANE + out]
  if (t <= T.down) return [px, py, pz + 0.012 * Math.sin(90 * t + i)]
  const free = Math.cos((Math.PI / 2) * (x / WINDOW.half)) ** 0.5
  pz += shiver(t) * free
  // ---- the dents: each comes in a tenth of a second and rings
  for (const [k, d] of DENTS.entries()) {
    const u = t - T.blows[k]!
    if (u <= 0) continue
    const come = 1 - Math.exp(-30 * u) * Math.cos(44 * u), r = Math.hypot(x - d.x, (y0 - d.y) * 1.25) / d.wide
    // Creased, not dished: the slats ride over one another about the middle of it.
    pz += d.deep * come * (0.6 * bell(r) + 0.4 * Math.max(0, 1 - r * 1.3)) + 0.035 * come * bell(r * 0.8) * (i % 2 === 0 ? 1 : -1)
    // Its slats are driven apart over it and under it, and stay so: that is what is seen of it from straight before.
    py += (y0 - d.y) * 0.34 * come * bell(r * 1.2) + 0.045 * come * bell(r) * Math.sin(5.5 * (x - d.x) + i * 1.9)
  }
  // ---- the seam: what is over it bends up, what is under it down, and both come in
  const wide = opened(t)
  if (wide > 0) {
    const g = bell((x - AT) / 0.6), above = i >= SEAM, near = above ? i - SEAM : SEAM - 1 - i
    const give = wide * g * Math.exp(-0.55 * near)
    py += (above ? 1 : -0.8) * give * (1 + 0.1 * own(i, 2))
    pz += give * (0.95 + 0.6 * (above ? 1 - v : v))
  }
  // ---- the strip: off its end, and round on itself, pull by pull
  const off = peeled(t)
  if (off > 0 && i >= STRIP.from && i <= STRIP.to && x > AT) {
    const long = WINDOW.half - AT, held = AT + off * 0.9 * long, loose = held - x
    if (loose > 0) {
      const r = 0.34 + 0.05 * (i - STRIP.from), turn = Math.min(loose / r, 4.4)
      px = held + 0.02 - r * Math.sin(turn) + 0.1 * Math.max(0, loose - 4.4 * r)
      const back = r * (1 - Math.cos(turn))
      pz = PLANE + out * Math.cos(turn) + back + 0.12 * off
      py += 0.1 * off * (i - STRIP.from) - 0.24 * off * ease(loose / long) + out * 0.3
    }
  }
  // ---- the end: slat after slat breaks across, and its halves swing in and lie along the jambs
  const w = swung(i, t)
  if (w > 0) {
    const jamb = side * (WINDOW.half - 0.04 - 0.1 * own(i, side + 3)), along = Math.abs(jamb - x), most = 1.25 + 0.55 * own(i, side + 5), a = w * most * (0.55 + 0.45 * ease(along / 1.6))
    // The torn end hangs, or stands up.
    const lift = (own(i, side + 7) - 0.62) * 0.8 * w * ease(along / 2.2)
    const [bx, bz] = [jamb - side * along * Math.cos(a), PLANE + out + along * Math.sin(a) * 0.86], k = ease(w * 3)
    px += (bx - px) * k
    pz += (bz - pz) * k
    py += lift * along * 0.42 + (i < SEAM ? -1 : 1) * 0.03 * w
  }
  return [px, py, pz]
}

/** The screws: when each lets go, from where, and how it flies. Null: it is in its slat yet. */
export interface Screw { readonly at: number; readonly from: P; readonly by: P }
export const SCREWS: readonly Screw[] = ([
  [T.blows[0] + 0.02, -1.5, 2.9], [T.blows[1] + 0.02, 1.9, 3.2], [T.blows[2] + 0.02, -0.7, 3.1], [T.bends + 0.05, -0.8, 2.6], [T.bends + 0.42, 0.25, 2.62], [T.gives, -0.55, 2.7], [T.gives + 0.2, 0.1, 2.4],
  [T.peels + 0.1, 0.5, 2.7], [T.peels + 0.95, 1.2, 2.75], [T.peels + 1.05, 1.3, 2.95], [T.peels + 1.95, 2.1, 2.7], [T.snout + 0.15, -1.2, 2.5], [T.jaws + 0.1, 0.8, 3.2], [T.shoulders + 0.1, -2, 3.3],
] as const).map(([at, x, y], i) => ({ at, from: [x, y, PLANE + 0.1], by: [(own(i, 11) - 0.5) * 5, 0.6 + 2.4 * own(i, 12), 4 + 6 * own(i, 13)] }))
/** Where a screw is `t` seconds into the tearing: it flies, strikes the floor, hops, and lies. */
export function screwAt(s: Screw, t: number): { readonly at: P; readonly spin: number } | null {
  const u = t - s.at
  if (u < 0) return null
  const [vx, vy, vz] = s.by, g = 9.8, lands = (vy + Math.sqrt(vy * vy + 2 * g * (s.from[1] - 0.03))) / g, on = Math.min(u, lands), hop = Math.min(Math.max(0, u - lands), 0.34)
  const over = Math.min(u, lands) + 0.35 * hop
  // The room is round: none goes through its wall.
  const x = s.from[0] + vx * over, z = s.from[2] + vz * over, r = Math.hypot(x, z), k = r > 7.2 ? 7.2 / r : 1
  return { at: [x * k, u < lands ? s.from[1] + vy * on - (g * on * on) / 2 : 0.03 + Math.max(0, 1.66 * hop - (g * hop * hop) / 2), z * k], spin: 31 * on + 9 * hop }
}

/** What finds the seam: how far in through the steel it is, metres, how it works there, and whether it is there at all. */
export function pries(t: number): { readonly in: number; readonly up: number; readonly shown: boolean } {
  const comes = ease((t - T.finds + 0.12) / 0.16), goes = ease((t - T.peels - 0.2) / 0.35), work = ease((t - T.bends) / 0.3) * (1 - goes)
  return { in: 0.02 + 0.5 * comes * (1 - 0.35 * work) - 1.4 * goes, up: opened(t) * 0.7 + 0.03 * work * Math.sin(9 * t), shown: comes > 0 && goes < 1 }
}
