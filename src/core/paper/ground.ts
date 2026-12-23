/**
 * The one night, 2026-12-22 (R266, docs/design/round-13/one-night.md): the night's ground on the printed map: where the banks stand,
 * the walks, tracks and keepers' cuts, the river in its bed, bridges, culverts, hedges and steps, the yards over the rooms, and the
 * houses of a ready-built heart. All of it was there by day (10 section 3), so the park printed it; what the night did to it is not on
 * the paper. Taken from the same grids the feet walk on (src/core/land/ground.ts), so a bank on the sheet is a bank you can lie behind.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { Part } from '../../contract/houses.ts'
import type { LandLevel, LandWay } from '../../contract/land.ts'
import type { PaperGround, PaperLine, PaperRun } from '../../contract/paper.ts'
import { placed, planOf } from '../../level/built.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { goesUp, groundOf, type Ground } from '../land/ground.ts'

/** Ground over this much higher than the walk by it is a bank on the paper, metres: a crouched player's own height. */
const BANK_METRES = 1.1
/** The banks are read on a grid this wide; a bank smaller than `leastArea` square metres is not printed; its line may lie `give` metres off. */
const READ = { step: 2, leastArea: 70, give: 1 } as const

/** The rings round every part of the ground that stands `BANK_METRES` or more over the guests', cuts left out. */
function banksOf(land: LandLevel, g: Ground): Vec2[][] {
  const S = READ.step
  const cols = Math.floor((g.cols - 1) / S) + 1
  const rows = Math.floor((g.rows - 1) / S) + 1
  const high = (i: number, j: number): number => {
    if (i < 0 || j < 0 || i >= cols || j >= rows) return 0
    const k = j * S * g.cols + i * S
    return g.out[k]! < 0 ? 0 : g.top[k]!
  }
  /** Where the line crosses the side of a square from node a to node b, as a point; its key is the side's own. */
  const points = new Map<string, Vec2>()
  const cross = (ai: number, aj: number, bi: number, bj: number): string => {
    const key = `${Math.min(ai, bi)},${Math.min(aj, bj)},${ai === bi ? 'v' : 'h'}`
    if (!points.has(key)) {
      const [ha, hb] = [high(ai, aj), high(bi, bj)]
      const t = (BANK_METRES - ha) / (hb - ha)
      points.set(key, { x: land.bounds.min.x + (ai + (bi - ai) * t) * S, z: land.bounds.min.z + (aj + (bj - aj) * t) * S })
    }
    return key
  }
  // Each square's pieces of the line, walked with the high ground on the left.
  const next = new Map<string, string[]>()
  const piece = (from: string, to: string): void => void next.set(from, [...(next.get(from) ?? []), to])
  for (let j = -1; j < rows; j++)
    for (let i = -1; i < cols; i++) {
      const corner = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const
      const up = corner.map(([x, y]) => high(x, y) >= BANK_METRES)
      const sides: { readonly at: string; readonly into: boolean }[] = []
      for (let e = 0; e < 4; e++) {
        const [a, b] = [corner[e]!, corner[(e + 1) % 4]!]
        if (up[e] !== up[(e + 1) % 4]) sides.push({ at: cross(a[0], a[1], b[0], b[1]), into: up[(e + 1) % 4]! })
      }
      // Round the square clockwise (z down): coming on to high ground at one side, off it at the next.
      sides.forEach((s, n) => {
        if (!s.into) return
        piece(sides[(n + 1) % sides.length]!.at, s.at)
      })
    }
  const rings: Vec2[][] = []
  for (const start of [...next.keys()]) {
    if (!next.has(start)) continue
    const ring: Vec2[] = []
    let here = start
    for (;;) {
      const ways = next.get(here)
      if (ways === undefined) break
      ring.push(points.get(here)!)
      const to = ways.pop()!
      if (ways.length === 0) next.delete(here)
      here = to
      if (here === start) break
    }
    if (Math.abs(areaOf(ring)) >= READ.leastArea) rings.push(thinned(ring))
  }
  return rings
}

const areaOf = (ring: readonly Vec2[]): number => ring.reduce((t, a, i) => {
  const b = ring[(i + 1) % ring.length]!
  return t + (a.x * b.z - b.x * a.z) / 2
}, 0)

/** A closed line with every point left out that lies within READ.give of the line without it. */
function thinned(ring: readonly Vec2[]): Vec2[] {
  const open = (from: number, to: number): Vec2[] => {
    const [a, b] = [ring[from]!, ring[to % ring.length]!]
    const long = Math.max(1e-6, distance(a, b))
    let [far, at] = [0, -1]
    for (let i = from + 1; i < to; i++) {
      const p = ring[i]!
      const d = long < 1e-3 ? distance(p, a) : Math.abs((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)) / long
      if (d > far) [far, at] = [d, i]
    }
    return far <= READ.give ? [a] : [...open(from, at), ...open(at, to)]
  }
  const half = ring.length >> 1
  return [...open(0, half), ...open(half, ring.length)].map((p) => ({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 }))
}

const flat = (w: LandWay): Vec2[] => w.at.map(([x, z]) => ({ x, z }))
/** A way as runs between its points, for the walks and the keepers' roads. */
const runs = (ways: readonly LandWay[], over: (a: Vec2, b: Vec2) => boolean): PaperRun[] =>
  ways.flatMap((w) => flat(w).flatMap((a, i, all): PaperRun[] => (i + 1 < all.length ? [{ a, b: all[i + 1]!, bridge: over(a, all[i + 1]!) }] : [])))

/** The land's own ways and shapes for the sheet; `paths` and `lanes` in place of the flat night's paving. */
export function groundOnPaper(level: BreachLevel): { readonly ground: PaperGround; readonly paths: readonly PaperRun[]; readonly lanes: readonly PaperRun[]; readonly lines: readonly PaperLine[] } | null {
  const { land } = level
  if (land === undefined) return null
  const of = (...kinds: readonly LandWay['kind'][]): LandWay[] => land.ways.filter((w) => kinds.includes(w.kind))
  const never = (): boolean => false
  const line = (kind: PaperLine['kind'], at: readonly Vec2[], width: number): PaperLine => ({ kind, at, width })
  const built = (which: (p: Part) => boolean): Vec2[][] => (level.houses?.houses ?? []).flatMap((h) => planOf(h).parts.flatMap((p) => ((p.k === 'slab' || p.k === 'gable') && which(p) ? [ring(p.min, p.max).map((q) => placed(h, q))] : [])))
  const ring = (min: Vec2, max: Vec2): Vec2[] => [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }]
  return {
    paths: runs(of('walk'), never),
    lanes: runs(of('drive', 'road'), never),
    lines: [
      ...of('track').map((w) => line('track', flat(w), 2 * w.half)),
      // Every way up out of a cut, a yard's ramp too: from the wall's line up.
      ...land.ways.filter(goesUp).map((w) => line('steps', flat(w).slice(1), 2 * w.half)),
      ...land.runs.filter((r) => r.kind === 'hedge').map((r) => line('hedge', [r.a, r.b], 2 * r.half)),
      ...land.crossings.map((c) => line(c.kind === 'deck' ? 'footbridge' : 'culvert', [c.a, c.b], 2 * c.half)),
    ],
    ground: {
      banks: banksOf(land, groundOf(land)),
      streams: of('stream').map((w) => ({ at: flat(w), width: 2 * w.half })),
      cuts: of('road').map((w) => ({ at: flat(w), width: 2 * w.half })),
      yards: land.pits.filter((p) => p.pen === undefined).map((p) => ring(p.box.min, p.box.max)),
      // Seen from over them: what is roofed, and what lies open between.
      houses: built((p) => p.k === 'gable' || (p.k === 'slab' && p.skin === 'roof')),
      courts: built((p) => p.k === 'slab' && p.skin !== 'roof'),
    },
  }
}
