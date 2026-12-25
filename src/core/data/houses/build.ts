/**
 * Round eleven, the built world: how a plan is written down (src/contract/houses.ts). Short makers for its parts, and the
 * heights every plan shares. Metres; a plan's own frame has x east, z south, its origin where the plan says.
 */
import type { BoxSkin, DressName, Fill, FloorSkin, Opening, Part, PlanLamp, PropName, WallSkin } from '../../../contract/houses.ts'
import type { Vec2 } from '../../geom/vec2.ts'

/** The heights of the built world. */
export const H = {
  /** A ground floor's ceiling, and the walk above it: the top of the first floor. */
  floor: 3.2,
  /** The low boardwalks: high enough under them for a crouching person and no raptor (LEVELS.crouched, LEVELS.fits). */
  low: 1.5,
  /** Low cover, a parapet, a counter, a pane's sill: over a crouching person's head and under a standing one's eyes. */
  cover: 1.15,
  /** A door's and a pane's head. */
  door: 2.35,
  paneHead: 2.35,
  /** A zone's wall. */
  zone: 3.8,
} as const

export const p2 = (x: number, z: number): Vec2 => ({ x, z })

export function wall(x1: number, z1: number, x2: number, z2: number, skin: WallSkin, more: { from?: number; to?: number; thick?: number; open?: readonly Opening[] } = {}): Part {
  return { k: 'wall', a: p2(x1, z1), b: p2(x2, z2), from: more.from ?? 0, to: more.to ?? H.floor, thick: more.thick ?? 0.24, skin, ...(more.open === undefined ? {} : { open: more.open }) }
}
/** A doorway `at` metres along its wall. */
export const door = (at: number, width = 1.8, fill: Fill = 'open', to: number = H.door): Opening => ({ at, width, from: 0, to, fill })
/** A pane `at` metres along its wall. */
export const pane = (at: number, width = 2, fill: Fill = 'glass', from: number = H.cover, to: number = H.paneHead): Opening => ({ at, width, from, to, fill })
/** Panes of `width` every `every` metres from `from` to `to` along a wall, each `fill` in turn. */
export const panes = (from: number, to: number, every: number, width: number, fills: readonly Fill[], sill: number = H.cover, head: number = H.paneHead): Opening[] => {
  const out: Opening[] = []
  for (let k = 0, at = from; at <= to + 1e-9; at += every, k++) out.push(pane(at, width, fills[k % fills.length]!, sill, head))
  return out
}

/** A floor whose top is at `top`: walked on. */
export const deck = (x0: number, z0: number, x1: number, z1: number, top: number, skin: FloorSkin = 'boards', thick = 0.24): Part => ({ k: 'slab', min: p2(x0, z0), max: p2(x1, z1), top, thick, skin, walk: true })
/** A flat roof: nothing stands on it. */
export const roof = (x0: number, z0: number, x1: number, z1: number, top: number = H.floor + 0.24, thick = 0.24): Part => ({ k: 'slab', min: p2(x0, z0), max: p2(x1, z1), top, thick, skin: 'roof', walk: false })
/** A floor at the ground: drawn, and no step. */
export const ground = (x0: number, z0: number, x1: number, z1: number, skin: FloorSkin = 'paving'): Part => ({ k: 'slab', min: p2(x0, z0), max: p2(x1, z1), top: 0.03, thick: 0.03, skin, walk: false })

export const box = (x0: number, z0: number, x1: number, z1: number, to: number, skin: BoxSkin, more: { from?: number; sight?: false; move?: false } = {}): Part => ({
  k: 'box', min: p2(x0, z0), max: p2(x1, z1), from: more.from ?? 0, to, skin,
  ...(more.sight === false ? { sight: false as const } : {}), ...(more.move === false ? { move: false as const } : {}),
})
/** A raised bed of tall growth: nothing is seen through or over it. */
export const bed = (x0: number, z0: number, x1: number, z1: number, tall = 2.6): Part[] => [box(x0, z0, x1, z1, 0.85, 'planter'), box(x0 + 0.25, z0 + 0.25, x1 - 0.25, z1 - 0.25, tall, 'thicket', { from: 0.85 })]
/** A hoarding: a standing wall of boards, a head higher than a man, with the park's pictures on it. */
export const hoard = (x1: number, z1: number, x2: number, z2: number, to = 2.75): Part => wall(x1, z1, x2, z2, 'timber', { to, thick: 0.18 })
export const post = (x: number, z: number, from = 0, to: number = H.floor, r = 0.16): Part => ({ k: 'post', at: p2(x, z), r, from, to })
/** Posts at every `every` metres of a rectangle's four sides. */
export function legs(x0: number, z0: number, x1: number, z1: number, to: number, every = 4, r = 0.16): Part[] {
  const out: Part[] = []
  const nx = Math.max(1, Math.round((x1 - x0) / every))
  const nz = Math.max(1, Math.round((z1 - z0) / every))
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    if (i !== 0 && i !== nx && j !== 0 && j !== nz) continue
    out.push(post(x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz, 0, to, r))
  }
  return out
}
export const stair = (x0: number, z0: number, x1: number, z1: number, up: 'n' | 's' | 'e' | 'w', to: number = H.floor, from = 0): Part => ({ k: 'stair', min: p2(x0, z0), max: p2(x1, z1), up, from, to })
export const rail = (x1: number, z1: number, x2: number, z2: number, base: number): Part => ({ k: 'rail', a: p2(x1, z1), b: p2(x2, z2), base })
export const gable = (x0: number, z0: number, x1: number, z1: number, eaves: number, top: number, ridge: 'x' | 'z', skin: 'glasshouse' | 'sheet' = 'sheet'): Part => ({ k: 'gable', min: p2(x0, z0), max: p2(x1, z1), eaves, top, ridge, skin })
export const prop = (what: PropName, x: number, z: number, turn = 0, base = 0): Part => ({ k: 'prop', what, at: p2(x, z), turn, ...(base === 0 ? {} : { base }) })
export const dress = (what: DressName, x: number, z: number, turn = 0, base = 0, size = 1): Part => ({ k: 'dress', what, at: p2(x, z), turn, ...(base === 0 ? {} : { base }), ...(size === 1 ? {} : { size }) })

export const tube = (x: number, z: number, y: number = H.floor - 0.35, on = true): PlanLamp => ({ at: p2(x, z), y, kind: 'tube', reach: 5, on })
export const bulb = (x: number, z: number, y: number = H.floor - 0.4, on = true): PlanLamp => ({ at: p2(x, z), y, kind: 'bulb', reach: 4, on })
export const lantern = (x: number, z: number, y = 4.2, on = true): PlanLamp => ({ at: p2(x, z), y, kind: 'lantern', reach: 6.5, on })
/** The light of a machine's front. */
export const glow = (x: number, z: number, y = 1.4): PlanLamp => ({ at: p2(x, z), y, kind: 'glow', reach: 2.5, on: true })
/** What a keepers' lantern (hatchSign) lights of the ground before it. */
export const signLight = (x: number, z: number, y = 1.9): PlanLamp => ({ at: p2(x, z), y, kind: 'glow', reach: 1.6, on: true })
export const redLamp = (x: number, z: number, y = 2.7): PlanLamp => ({ at: p2(x, z), y, kind: 'red', reach: 0, on: true })

// ---------------------------------------------------------------- the hearts' (src/core/data/houses/hearts): walls told by where they stand, not by how far along themselves

type Holes = readonly Opening[]
const from = (start: number, open: Holes | undefined): { open?: readonly Opening[] } => (open === undefined ? {} : { open: open.map((o) => ({ ...o, at: o.at - start })) })
type WallMore = { readonly from?: number; readonly to?: number; readonly thick?: number; readonly open?: Holes }
/** A wall along x at `z`, its openings told by their own x. */
export const wx = (z: number, x1: number, x2: number, skin: WallSkin, more: WallMore = {}): Part => wall(x1, z, x2, z, skin, { ...more, ...from(x1, more.open) })
/** A wall along z at `x`, its openings told by their own z. */
export const wz = (x: number, z1: number, z2: number, skin: WallSkin, more: WallMore = {}): Part => wall(x, z1, x, z2, skin, { ...more, ...from(z1, more.open) })
/** A hole low in a wall that a crouching person goes through and no hunter (HEIGHTS.fits). */
export const crawl = (at: number, width = 1.4): Opening => ({ at, width, from: 0, to: 1.3, fill: 'open' })
/** A half door, shut: seen over by whoever stands. */
export const half = (at: number, width = 1.8, to = 2.9): Opening => ({ at, width, from: 1.3, to, fill: 'open' })
/** A doorway or a window of an upper floor: its sill and head over the wall's foot, open. */
export const high = (at: number, width: number, sill: number, head: number, fill: Fill = 'open'): Opening => ({ at, width, from: sill, to: head, fill })

/** A floor with holes in it, each a rectangle [x0, z0, x1, z1] inside it: laid in the strips between them. */
export function holed(x0: number, z0: number, x1: number, z1: number, top: number, holes: readonly (readonly [number, number, number, number])[], skin: FloorSkin = 'boards', thick = 0.24): Part[] {
  const cuts = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[2]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b)
  const out: Part[] = []
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i]!, cuts[i + 1]!]
    let at = z0
    for (const h of holes.filter((q) => q[0] < b - 1e-9 && q[2] > a + 1e-9).sort((p, q) => p[1] - q[1])) {
      if (h[1] > at + 1e-9) out.push(deck(a, at, b, h[1], top, skin, thick))
      at = Math.max(at, h[3])
    }
    if (at < z1 - 1e-9) out.push(deck(a, at, b, z1, top, skin, thick))
  }
  return out
}
/** Bales stacked: a crouching person's cover at one course, a standing one's at two. */
export const hay = (x0: number, z0: number, x1: number, z1: number, courses: 1 | 2 | 3 = 1, base = 0): Part => box(x0, z0, x1, z1, base + courses * 1.2, 'hay', base === 0 ? {} : { from: base })
/** A cloth or a hide that hangs: nothing is seen through it, and one goes through. */
export const cloth = (x0: number, z0: number, x1: number, z1: number, to: number, base = 0): Part => box(x0, z0, x1, z1, to, 'cloth', { from: base, move: false })
