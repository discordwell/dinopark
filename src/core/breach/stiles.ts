/**
 * 354 (playtest far-8, 973 to 1043: out of a hatch he saw THE ROAD lit over the pen's far wall, crossed the pen to it past a charging diplodocus, the best minutes of its night, "and stood in a pocket", 2 of 10): a lit
 * name that can be seen from a pen can be come to the way it draws him. Where the straight way from a hatch to the name over the area's gate runs into the pen's own fence, the keepers' stile stands there: steps up
 * and over, a board on top. Whoever takes it is out of the pen on that side.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { OwnFloor } from '../../contract/ownPark.ts'
import { PLAYER } from '../data/breach.ts'
import type { Collider } from '../geom/shapes.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { footingOf } from '../ground/ways.ts'
import { groundAt, isEdge, worldOf } from '../ground/world.ts'
import { footOver, LETTERS } from '../journey/skyLetters.ts'
import { penGround } from './roomPlace.ts'

export const STILE = {
  /** Its board over the higher of the two grounds beside the fence (which is 2.6 m), how far that reaches to each side of the fence, and how wide it is to each side of its middle. */
  high: 2.95, board: 0.55, half: 0.62,
  /** A step's rise, and as much run: it is steep. */
  step: 0.3,
  /** It is moved along the fence so far at most from where he comes to it, a step at a time; clear of everything by so much. */
  slides: 21, by: 1.5, clear: 0.2,
  /** Its middle is no nearer to the middle of a keepers' gate: half of each, a man between them, and the way out from the gate to one side. */
  offGate: 4.5,
  /** No longer than so many steps on either side. */
  most: 24,
} as const
/** So far the night's air lets one see what stands in the way of a name, metres. */
const SKY = 60
/** How far its board is over its own foot, the lower of its two; its posts go so far into the ground. */
export const stileHigh = (within: number, without: number): number => Math.max(within, without) * STILE.step + 0.2
/** What stands along a pen's edge: its wire, and the posts before a sunk one. */
const ITS_FENCE = /^(fence|bollard):/

/** One as it stands: its place on the fence, the way out over it (an entity's facing), and how many steps it has on the pen's side and outside. */
export interface Stile { readonly at: Vec2; readonly facing: number; readonly y: number; readonly within: number; readonly without: number }

export function withStiles(level: BreachLevel): BreachLevel {
  const gate = level.way?.town.gate, S = STILE
  if (gate === undefined || level.rooms === undefined) return level
  const foot = { ...gate.at, y: groundAt(level, gate.at) }, w = worldOf(level), stiles: Stile[] = [], gates = level.rooms.flatMap((r) => r.pens).map((h) => h.gate.at)
  /** Whether he sees the name from `p`, where the picture has it: from as far, and as high over the banks. Until 2027-01-02 it was asked for in plain sight within 180 m, and in a pen 235 m off it stood lit over the fence and no stile there. */
  const seen = (p: Vec2): boolean => {
    const eye = { ...p, y: groundAt(level, p) + PLAYER.eyeHeight }, d = { x: foot.x - p.x, z: foot.z - p.z }, away = distance(p, foot), up = footOver(eye, foot, (x, z) => groundAt(level, { x, z })) + LETTERS.high / 2
    // As far as anything that is no bank of ground stands before it: past that it hangs on the sky.
    const k = Math.min(1, SKY / away)
    return away <= LETTERS.from && clear(level, eye, { x: p.x + d.x * k, z: p.z + d.z * k, y: eye.y + up * k })
  }
  for (const h of level.rooms.flatMap((r) => r.pens)) {
    if (h.stall !== undefined || h.fence !== 'whole') continue
    const g = penGround(level, h), d = { x: gate.at.x - h.gate.inside.x, z: gate.at.z - h.gate.inside.z }
    // Where the straight way leaves the pen's square, and by which side.
    const tx = d.x > 0 ? (g.max.x - h.gate.inside.x) / d.x : d.x < 0 ? (g.min.x - h.gate.inside.x) / d.x : Infinity, tz = d.z > 0 ? (g.max.z - h.gate.inside.z) / d.z : d.z < 0 ? (g.min.z - h.gate.inside.z) / d.z : Infinity, t = Math.min(tx, tz)
    // From where he comes up, or on his way across, a little to either side as well: a tree or a house hides it from one place and not from the next.
    const way = { x: d.x / distance(gate.at, h.gate.inside), z: d.z / distance(gate.at, h.gate.inside) }, from = [0, 0.35, 0.7].flatMap((k) => [0, 8, -8].map((by) => add(h.gate.inside, { x: d.x * t * k - way.z * by, z: d.z * t * k + way.x * by }))).filter((p) => p.x > g.min.x + 1 && p.x < g.max.x - 1 && p.z > g.min.z + 1 && p.z < g.max.z - 1)
    if (t >= 1 || !from.some(seen)) continue
    const out: Vec2 = tx < tz ? { x: Math.sign(d.x), z: 0 } : { x: 0, z: Math.sign(d.z) }, along: Vec2 = { x: -out.z, z: out.x }, meets = add(h.gate.inside, scale(d, t))
    const [lo, hi, own] = tx < tz ? [g.min.z, g.max.z, meets.z] : [g.min.x, g.max.x, meets.x], sign = tx < tz ? along.z : along.x
    for (let k = 0; k <= (2 * S.slides) / S.by; k++) {
      const off = (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * S.by, on = own + off * sign
      if (on < lo + 3 || on > hi - 3) continue
      const at = add(meets, scale(along, off))
      // Nor in a keepers' gateway (2026-12-28): that is of the fence, which may lie under a stile. There its rails stood across the gate, the gate in the way of its steps, and whoever came up in the pen was held in it.
      if (gates.some((q) => distance(q, at) < S.offGate)) continue
      const y = Math.max(groundAt(level, add(at, scale(out, -1))), groundAt(level, add(at, scale(out, 1)))) + S.high
      // Down on each side for as many steps as it takes to stand on the ground there, which rises and falls.
      const down = (side: 1 | -1): number => { let n = 1; while (n < S.most && y - n * S.step > groundAt(level, add(at, scale(out, side * (n * S.step + S.board)))) + S.step * 0.6) n++; return n }
      const within = down(-1), without = down(1), feet = [-(within * S.step + S.board + 0.6), without * S.step + S.board + 0.6]
      // Nothing but the fence itself in all its length, and dry level ground at both its feet.
      const spots = Array.from({ length: Math.ceil((feet[1]! - feet[0]!) / 0.5) + 1 }, (_, i) => add(at, scale(out, feet[0]! + i * 0.5)))
      const taken = spots.some((p) => collidersIn(w.set, { min: { x: p.x - 1.2, z: p.z - 1.2 }, max: { x: p.x + 1.2, z: p.z + 1.2 } }, (c) => c.blocksMove && !isEdge(c) && !ITS_FENCE.test(c.id) && !/^land:(hedge|bed|thicket|reeds):/.test(c.id)).some((c) => signedDistance(c.shape, p).distance < S.half + S.clear))
      const dry = ([[feet[0]!, within], [feet[1]!, without]] as const).every(([m, n]) => { const p = add(at, scale(out, m)), q = groundAt(level, p); return Math.abs(q - (y - n * S.step)) < 0.6 && footingOf(level, p, q) !== 'water' })
      if (taken || !dry || within >= S.most || without >= S.most) continue
      stiles.push({ at, facing: exact.atan2(out.x, out.z), y, within, without })
      break
    }
  }
  if (stiles.length === 0) return level
  const floors: OwnFloor[] = [], bodies: Collider[] = []
  stiles.forEach((s, i) => {
    const out = { x: exact.sin(s.facing), z: exact.cos(s.facing) }, side = { x: out.z, z: -out.x }, p = (m: number, aside = 0): Vec2 => add(s.at, add(scale(out, m), scale(side, aside)))
    const strip = (m0: number, y0: number, m1: number, y1: number): void => {
      const a = p(m0), b = p(m1), by = S.half + 0.3
      floors.push({ box: { min: { x: Math.min(a.x, b.x) - by, z: Math.min(a.z, b.z) - by }, max: { x: Math.max(a.x, b.x) + by, z: Math.max(a.z, b.z) + by } }, axis: null, y0, y1, strip: { a, b, half: S.half } })
    }
    const [inner, outer] = [-(s.within * S.step + S.board), s.without * S.step + S.board]
    strip(inner, s.y - s.within * S.step, -S.board, s.y)
    strip(-S.board, s.y, S.board, s.y)
    strip(outer, s.y - s.without * S.step, S.board, s.y)
    // Its rails, on both sides of him all the way over, and what stands under it.
    for (const [m0, y0, m1, y1] of [[inner, s.y - s.within * S.step, -S.board, s.y], [-S.board, s.y, S.board, s.y], [outer, s.y - s.without * S.step, S.board, s.y]] as const) for (const k of [0, 1, 2]) {
      const [f0, f1] = [m0 + ((m1 - m0) * k) / 3, m0 + ((m1 - m0) * (k + 1)) / 3], low = y0 + ((y1 - y0) * k) / 3, high = y0 + ((y1 - y0) * (k + 1)) / 3
      for (const z of [-S.half - 0.06, S.half + 0.06]) bodies.push({ id: `stile:${i}:rail:${k}:${m0.toFixed(1)}:${z > 0 ? 'l' : 'r'}`, shape: { kind: 'wall', a: p(f0, z), b: p(f1, z), thickness: 0.1 }, blocksMove: true, blocksSight: false, band: { from: low - 3, to: high + 0.95 } })
    }
  })
  // The fence ends under its board, whatever of it says no height of its own.
  const colliders = level.geometry.colliders.map((c): Collider => { const s = !ITS_FENCE.test(c.id) ? undefined : stiles.find((x) => signedDistance(c.shape, x.at).distance < S.half + 1); return s === undefined ? c : { ...c, band: { from: Math.min(c.band?.from ?? Infinity, s.y - S.high - 2.5), to: s.y - 0.15 } } })
  return { ...level, stiles, decks: [...(level.decks ?? []), ...floors], geometry: { ...level.geometry, colliders: [...colliders, ...bodies] } }
}
