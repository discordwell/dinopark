/**
 * What of the land stops a body, as it is drawn (2026-12-23; R319: what is drawn between a knee and a head stops you, and nothing else does). The shapes a
 * rock, a bridge's end and an edge's bollards have are worked out here once, for the walls (lay.ts, ground.ts) and for the picture (src/game/scene/land.ts) alike;
 * a pile of boxes, a skip or a hut is a block as long and as deep as its picture. `node tools/play/walls.ts` counts where the two still disagree.
 */
import type { LandStand } from '../../contract/land.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { LAND } from '../data/land.ts'
import { WILD_PLACES } from '../data/wild.ts'
import { cos, sin } from '../geom/exactMath.ts'
import type { Shape } from '../geom/shapes.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { hash } from './ground.ts'
import { stairPieces } from './stair.ts'

/** A piece of a thing in its own frame, and between what heights over its foot (absent: from the ground to the thing's own top). */
interface Piece { readonly shape: Shape; readonly from?: number; readonly to?: number; /** A rail holds whoever stands by it: its body is called so. */ readonly name?: 'rail'; /** It stops a body and no eye. */ readonly through?: true }

const line = (ax: number, az: number, bx: number, bz: number, half: number): Shape => ({ kind: 'wall', a: { x: ax, z: az }, b: { x: bx, z: bz }, thickness: 2 * half })
const round = (x: number, z: number, radius: number): Shape => ({ kind: 'circle', center: { x, z }, radius })

/** What stands on a rectangle of a thing's own frame, as solids in the world where the thing stands at `at` turned by `facing`: a box where it is square to the site, else a block or a hut's four walls. */
export function onRectangle([x0, x1, z0, z1]: readonly [number, number, number, number], at: Vec2, facing: number, scale: number): readonly Shape[] {
  const [cx, cz, hx, hz] = [((x0 + x1) / 2) * scale, ((z0 + z1) / 2) * scale, ((x1 - x0) / 2) * scale, ((z1 - z0) / 2) * scale]
  const [c, s] = [cos(facing), sin(facing)]
  if (Math.abs(c * s) < 1e-3) {
    const [mx, mz] = [at.x + cx * c + cz * s, at.z - cx * s + cz * c]
    const [w, d] = Math.abs(c) > 0.5 ? [hx, hz] : [hz, hx]
    return [{ kind: 'box', min: { x: mx - w, z: mz - d }, max: { x: mx + w, z: mz + d } }]
  }
  const pieces = Math.min(hx, hz) > 0.9 ? hut(cx - hx, cx + hx, cz - hz, cz + hz, 0.4) : block(hx, hz).map((p) => ({ shape: moved(p.shape, cx, cz) }))
  return pieces.map((p) => set(p.shape, at, facing))
}

/** A block `x` to each side along its own X and `z` deep to each: one rounded length of wall, or two side by side where it is deep, so its corners stand near where they are drawn. */
function block(x: number, z: number): Piece[] {
  if (z > x) return block(z, x).map(({ shape }) => ({ shape: shape.kind === 'wall' ? { ...shape, a: { x: shape.a.z, z: shape.a.x }, b: { x: shape.b.z, z: shape.b.x } } : shape }))
  const r = z <= 0.5 ? z : z / 2
  const long = Math.max(0.01, x - r + (z <= 0.5 ? 0.1 : 0))
  return z <= 0.5 ? [{ shape: line(-long, 0, long, 0, r) }] : [-1, 1].map((s) => ({ shape: line(-long, s * (z - r), long, s * (z - r), r) }))
}

/** The walls of a hut round its room. */
function hut(x0: number, x1: number, z0: number, z1: number, thick: number): Piece[] {
  const h = thick / 2
  const at = [[x0 + h, z0 + h], [x1 - h, z0 + h], [x1 - h, z1 - h], [x0 + h, z1 - h]] as const
  return at.map(([ax, az], i) => { const [bx, bz] = at[(i + 1) % 4]!; return { shape: line(ax, az, bx, bz, h) } })
}

/** One bed of a boulder: a tilted slab of stone from one height to the next, each set in from the one under it and turned on it. */
export interface Bed {
  readonly from: number
  readonly to: number
  readonly x: number
  readonly z: number
  readonly wide: number
  /** Each corner's distance from its middle, a share of `wide`; and the first one's way. */
  readonly corners: readonly number[]
  readonly turn: number
}

/** A boulder of the zoo's own rockwork, by where it stands. */
/**
 * Four makes of rock, by where one stands ("the same layered rock stands everywhere", playtest far-2, 424, 509, 580, 603): the zoo's rockwork in beds, a
 * whale's back, broad and worn round, a block split off square, and a leaning stack whose beds slid all one way. As high and as broad as the land asked for, each.
 */
export const rockMake = (at: Vec2): 0 | 1 | 2 | 3 => Math.min(3, Math.floor(hash(Math.round(at.x * 41) + 5, Math.round(at.z * 41) + 11) * 4)) as 0 | 1 | 2 | 3
const MAKES = [
  { beds: 3, keeps: [0.8, 0.12], corners: [6, 3], uneven: 0.16, slides: 0 },
  { beds: 2, keeps: [0.7, 0.08], corners: [9, 3], uneven: 0.07, slides: 0 },
  { beds: 2, keeps: [0.93, 0.05], corners: [4, 2], uneven: 0.22, slides: 0 },
  { beds: 4, keeps: [0.86, 0.06], corners: [5, 2], uneven: 0.14, slides: 0.8 },
] as const
export function bedsOf(s: Pick<LandStand, 'at' | 'radius' | 'top'>): readonly Bed[] {
  let n = 0
  const r = (): number => hash(Math.round(s.at.x * 97) + 31 * n++, Math.round(s.at.z * 97))
  const make = MAKES[rockMake(s.at)], beds = make.beds + (s.top > 1.9 && make.beds > 2 ? 1 : 0), way = make.slides === 0 ? 0 : 6.28 * r()
  const out: Bed[] = []
  let [from, wide, x, z] = [-0.8, s.radius, 0, 0]
  for (let b = 0; b < beds; b++) {
    const to = b === beds - 1 ? s.top : s.top * ((b + 0.85 + 0.3 * r()) / beds)
    out.push({ from, to, x, z, wide, corners: Array.from({ length: make.corners[0] + Math.floor(r() * make.corners[1]) }, () => 1 - make.uneven / 2 + make.uneven * r()), turn: r() * 6.28 })
    const next = wide * (make.keeps[0] + make.keeps[1] * r())
    // Set back within the one under it: nothing of a rock hangs over a foot.
    const slid = make.slides * (wide - next)
    x += slid === 0 ? (r() - 0.5) * 1.6 * (wide - next) : slid * cos(way)
    z += slid === 0 ? (r() - 0.5) * 1.6 * (wide - next) : slid * sin(way)
    wide = next
    from = to - 0.12
  }
  return out
}

/** How far a rock's beds lie tilted, all one way: so much higher for each metre toward +X. */
export const dipOf = (s: Pick<LandStand, 'at'>): number => [0.18, 0.05, 0.26, 0.12][rockMake(s.at)]! * (0.6 + 0.8 * hash(Math.round(s.at.x * 53) + 7, Math.round(s.at.z * 53) + 3))

/**
 * One bed as a body. 642 (far-1: "I walk through the thin trunks and rocks now and then, a trunk or rock fills the picture"): it was one round, level piece, and the bed is drawn tilted and, split off square, has corners standing
 * out of that round: a man got a quarter to half a metre into 377 of a park's rocks. Of few corners it is a thick line from its middle to each, as high as the bed is there; rounder, a round one and a second, higher, on
 * the side it goes up to, by its own tilt and the `slope` the rock leans with together. One no broader than `SMALL` is within a hand of its round.
 */
const SMALL = 0.8
function bedBody(b: Bed, lowest: boolean, dip: number, slope: Vec2): Piece[] {
  const n = b.corners.length, from = lowest ? -0.5 : b.from
  // How much higher than `b` says it is drawn `far` from its middle the way (x, z), where its body stands `at` from it: that far whoever lays it takes it up the slope himself (lay.ts).
  const up = (x: number, z: number, far: number, at: number): { readonly from: number; readonly to: number } => { const by = (b.x + x * far) * dip + (x * slope.x + z * slope.z) * (far - at); return { from: lowest ? -0.5 : b.from + Math.min(0, by), to: b.to + by } }
  if (b.wide <= SMALL) return [{ shape: round(b.x, b.z, b.wide * 0.95), from, to: b.to }]
  if (n > 5) {
    const [x, z] = [dip + slope.x, slope.z], tilt = Math.sqrt(x * x + z * z)
    if (b.wide * tilt <= 0.12) return [{ shape: round(b.x, b.z, b.wide * 0.95), from, to: b.to }]
    const [ux, uz] = [x / tilt, z / tilt]
    return [{ shape: round(b.x, b.z, b.wide * 0.95), from, to: b.to }, { shape: round(b.x + ux * b.wide * 0.4, b.z + uz * b.wide * 0.4, b.wide * 0.57), ...up(ux, uz, b.wide * 0.7, b.wide * 0.4) }]
  }
  return b.corners.map((e, i) => {
    // As thick as has its side on the straight between two corners.
    const a = b.turn + (i / n) * 6.28318, far = b.wide * e, thick = 0.5 * far * sin(6.28318 / n), end = far - thick
    return { shape: line(b.x, b.z, b.x + sin(a) * end, b.z + cos(a) * end, thick), ...up(sin(a), cos(a), far * 0.75, end / 2) }
  })
}

/** A feed bale, as the keepers stack them. */
export const BALE = { long: 1.15, high: 0.62, deep: 0.8 } as const

/** How a pile of boxes or bales is laid: the height of its lower course, how many boxes in a row, and the one gone from the upper row; and how many courses of bales. */
export function coursesOf(s: Pick<LandStand, 'at' | 'half' | 'radius' | 'top'>): { readonly first: number; readonly boxes: number; readonly gap: number | null; readonly courses: number } {
  const boxes = Math.max(1, Math.round((2 * (s.half ?? 0)) / 1.25) + 1)
  return { first: s.top > 1.5 ? s.top * 0.52 : s.top, boxes, gap: boxes < 2 ? null : Math.floor(hash(Math.round(s.at.x * 97), Math.round(s.at.z * 97) + 7) * boxes), courses: Math.max(1, Math.round(s.top / BALE.high)) }
}

/** What a zone's tall mark stands on (src/game/scene/landPieces.ts `mark`): the ribs of its gate, a trunk's foot, a pillar's, a hopper's legs and ladder, a pump's lattice and trough, a digger. */
function markBodies(of: LandStand['of']): Piece[] {
  switch (of) {
    case 'garden': return [-1.7, 0, 1.7].flatMap((z) => [-1, 1].map((s) => ({ shape: round(s * 3.38, z + 0.08, 0.36) })))
    // 494: its roots stand out to there at the height of a knee.
    case 'wood': return [{ shape: round(0, 0, 0.88) }]
    case 'quarry': return [{ shape: round(0, 0, 1.98), to: 1.5 }, { shape: round(0.2, 0, 1.75), from: 1.4 }]
    case 'works': return [
      ...[-1.4, 1.4].flatMap((x) => [-1.4, 1.4].map((z) => ({ shape: round(x, z, 0.12) }))),
      // Its braces, as far as they are lower than a head.
      ...[-1, 1].flatMap((s) => [{ shape: line(s * 1.4, -1.4, s * 1.37, -0.5, 0.06) }, { shape: line(-1.4, s * 1.4, -0.5, s * 1.37, 0.06) }]),
      { shape: line(-0.24, 1.72, 0.24, 1.72, 0.06) },
    ]
    case 'water': return [...hut(-1.33, 1.33, -1.33, 1.33, 0.16), ...block(1.3, 0.5).map((p) => ({ shape: moved(p.shape, 0, 1.9), to: 0.62 }))]
    default: return block(1.26, 1.62)
  }
}
/** R370: what of an area's tall thing by its road stands between a knee and a head (src/assets/looks/brochure/roadside): the wind sock's foot, the stair one mounts by, a high seat's legs, a net's mast, a flue's house, a weather box, a trunk and its fallen bridge, a hoarding's posts. */
function tallBodies(of: NonNullable<LandStand['look']>['of']): Piece[] {
  const filled = (x0: number, x1: number, z0: number, z1: number): Piece[] => block((x1 - x0) / 2, (z1 - z0) / 2).map((p) => ({ shape: moved(p.shape, (x0 + x1) / 2, (z0 + z1) / 2) }))
  const posts = (...at: readonly (readonly [number, number])[]): Piece[] => at.map(([x, z]) => ({ shape: round(x, z, 0.22) }))
  switch (of) {
    case 'landing': return filled(-2.6, -0.9, -1.1, 1.1)
    case 'stables': return [...stairPieces()]
    case 'safari': return hut(-2, 2.1, -2.4, 1.9, 0.3)
    case 'aviary': return [...filled(-1.6, 0.1, -1.1, 1.1), ...posts([-1.5, -2], [-1.5, 2])]
    case 'hatchery': return filled(-2.1, 2.1, -1.6, 1.6)
    case 'high': return filled(-1.2, 1.2, -1.1, 1.1)
    case 'woods': return [{ shape: round(-1, -0.2, 1.2) }, ...filled(1.9, 2.6, -1.3, 1)]
    case 'townroad': return [-2.1, 2.1].flatMap((x) => [{ shape: round(x, 0, 0.7) }, { shape: line(x, -2, x, 0, 0.16) }])
  }
}
const moved = (s: Shape, x: number, z: number): Shape => {
  const by = (p: Vec2): Vec2 => ({ x: p.x + x, z: p.z + z })
  return s.kind === 'circle' ? { ...s, center: by(s.center) } : s.kind === 'wall' ? { ...s, a: by(s.a), b: by(s.b) } : { ...s, min: by(s.min), max: by(s.max) }
}

/** Half as long and half as deep as such a heap is drawn: ROAD_BODY.block (assets/looks/brochure/roadside/seam.ts) by 0.72 and 1.3. */
const HEAPED = { x: 1.37, z: 0.91 } as const
const heaped = (s: LandStand): boolean => s.look?.piece === 'block' && s.half === undefined

/** What a stand is on the ground, in its own frame. */
function ofStand(s: LandStand, slope: Vec2): Piece[] {
  const half = s.half ?? 0
  const r = s.radius
  // R370: what an area had there in place of a boulder is as broad and stands straight up; its tall thing has its own foot.
  // 494: a heap of what they stack there is a block a good deal longer than the boulder was round (src/game/scene/land.ts `upright`, `heaped`), and what lies long is drawn out to its ends.
  if (s.kind === 'rock' && heaped(s)) return [...block(HEAPED.x, HEAPED.z), { shape: line(-HEAPED.x + 0.4, 0, HEAPED.x - 0.4, 0, 0.4) }]
  if (s.look?.piece === 'long' && s.half !== undefined) return block(half + r, r + 0.14)
  if (s.look !== undefined && s.kind === 'rock') return [{ shape: round(0, 0, 0.92 * r) }]
  if (s.look !== undefined && s.kind === 'mark') return tallBodies(s.look.of)
  switch (s.kind) {
    case 'rock': return bedsOf(s).flatMap((b, i) => bedBody(b, i === 0, dipOf(s), slope))
    case 'crates': {
      const { first, boxes, gap } = coursesOf(s)
      const reach = half + 0.87 * r
      if (first === s.top) return block(reach, 0.96 * r)
      const wide = (2 * reach) / boxes
      // The upper course stands to either side of the box that is gone from it.
      const upper = ([[-reach, gap === null ? reach : -reach + gap * wide], ...(gap === null ? [] : [[-reach + (gap + 1) * wide, reach]])] as [number, number][]).filter(([a, b]) => b - a > 0.3)
      return [...block(reach, 0.96 * r).map((p) => ({ ...p, from: -0.5, to: first })), ...upper.flatMap(([a, b]) => block((b - a) / 2, 0.92 * r).map((p) => ({ shape: moved(p.shape, (a + b) / 2, 0), from: first - 0.1, to: s.top })))]
    }
    case 'slab': return block(half + 0.76 * r, 0.9 * r)
    case 'stack': {
      // One bale is gone from its upper course.
      const top = BALE.high * (coursesOf(s).courses - 1)
      return [...block(1.19, 0.84).map((p) => ({ ...p, from: -0.5, to: top })), { shape: line(-0.78, -0.42, 0.78, -0.42, 0.41), from: top - 0.1, to: s.top }, { shape: round(-0.6, 0.42, 0.46), from: top - 0.1, to: s.top }]
    }
    case 'skip': return block(half + r, 1.06 * r)
    // 340, 391 (playtest far-8, three times: "half through the spikes of a log"): its roots and boughs stand as high as his face, and out to its bark; it holds him an arm's breadth off that.
    case 'log': return block(half + 0.12, r + 0.14)
    case 'bed': return block(2.42, r)
    case 'seat': return block(half + 0.16, 1.05 * r)
    case 'mark': return markBodies(s.of)
    case 'place': return WILD_PLACES[s.place!].solids.map((p) => ({ shape: 'radius' in p ? round(p.at[0], p.at[1], p.radius) : line(p.a[0], p.a[1], p.b[0], p.b[1], p.thick / 2), ...(p.from === undefined ? {} : { from: p.from }), ...(p.to === undefined ? {} : { to: p.to }), ...(p.through === true ? { through: true as const } : {}) }))
    default: return half === 0 ? [{ shape: round(0, 0, r) }] : [{ shape: line(-half, 0, half, 0, r) }]
  }
}

/** The bodies of the park's own pieces on the land: a kiosk's walls, a table with its four stools, a finger post, a jeep. */
export function thingBodies(asset: keyof typeof LAND.things): readonly Piece[] {
  const S = NIGHT_BODIES.stall
  switch (asset) {
    case 'prop.ices': return hut(S.x0, S.x1, S.z0, S.z1, S.thickness)
    // Its stools as high as they are drawn for his own feet, whom they held to the sky (2027-01-02); the table does, with the pole and the cloth over it.
    case 'prop.parasol': return [{ shape: round(0, 0, 1.03) }, { shape: line(-1.48, 0, 1.48, 0, 0.41), to: 0.54 }, { shape: line(0, -1.48, 0, 1.48, 0.41), to: 0.54 }]
    case 'prop.sign.pip': return [{ shape: round(0, 0, 0.16) }]
    case 'prop.jeep': return block(1.27, 2.2)
    case 'prop.flags': return [-1, 1].map((s) => ({ shape: round(s * NIGHT_BODIES.flags.x, 0, NIGHT_BODIES.flags.radius) }))
    default: {
      const b = LAND.things[asset]
      return b === null ? [] : [{ shape: b.half === 0 ? round(0, 0, b.radius) : line(-b.half, 0, b.half, 0, b.radius) }]
    }
  }
}

/** A shape of a thing's own frame where the thing stands, turned by `yaw` as three.js turns it. */
function set(shape: Shape, at: Vec2, yaw: number): Shape {
  const [c, s] = [cos(yaw), sin(yaw)]
  const p = (q: Vec2): Vec2 => ({ x: at.x + q.x * c + q.z * s, z: at.z - q.x * s + q.z * c })
  return shape.kind === 'circle' ? { ...shape, center: p(shape.center) } : shape.kind === 'wall' ? { ...shape, a: p(shape.a), b: p(shape.b) } : shape
}

const placed = (pieces: readonly Piece[], at: Vec2, yaw: number): readonly Piece[] => pieces.map((q) => ({ ...q, shape: set(q.shape, at, yaw) }))
/** `slope`: how much higher it is drawn for each metre toward +X and +Z, leaning with its ground (rests.ts standLies). */
export const standBodies = (s: LandStand, slope: Vec2 = { x: 0, z: 0 }): readonly Piece[] => placed(ofStand(s, slope), s.at, s.kind === 'rock' && !heaped(s) ? 0 : s.yaw)
export const thingPieces = (asset: keyof typeof LAND.things, at: Vec2, facing: number): readonly Piece[] => placed(thingBodies(asset), at, facing)
