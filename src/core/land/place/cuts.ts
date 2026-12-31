/**
 * What a zoo digs in the open: every pen sunk behind its wall, with the earth that goes up out of it behind its big gate, behind its keepers' gate where that opens on a back area, and where its wall fell; and a ramp down to his tunnels at each
 * yard (below.ts). His back areas lie on the level, as by day.
 */
import type { LandPit, LandPoint, LandRamp, LandSide, LandWay } from '../../../contract/land.ts'
import { LAND, PEN_DEPTH } from '../../data/land.ts'
import { add, distance, scale, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { hash, outOfBox, sideOf } from '../ground.ts'
import { inside, SIDES, type Site, type SitePen } from './site.ts'
import { fromSegment, outOfWays, type Tiles } from './route.ts'

export interface Cuts {
  readonly pits: LandPit[]
  /** What of his ways lies in a cut: nothing of a zone's. */
  readonly ways: LandWay[]
  readonly ramps: LandRamp[]
  readonly level: (Vec2 & { y?: number })[]
  readonly haha: { pen: SitePen['id']; sides: LandSide[]; looks: LandSide[] }[]
}

/** So far each way from its middle the ground is level round a gate, a grate and the head of a ramp, metres. */
export const LEVEL_HALF = 3

export const penY = (p: Pick<SitePen, 'tier'>): number => -PEN_DEPTH[p.tier]
export const point = (p: Vec2, y: number): LandPoint => [p.x, p.z, y]

/** Metres a point is out of everything dug so far (negative in it). */
export function outOfCuts(c: Pick<Cuts, 'pits' | 'ways'>, p: Vec2): number {
  let d = Infinity
  for (const { box: { min, max }, box, round } of c.pits) if (Math.max(min.x - p.x, p.x - max.x, min.z - p.z, p.z - max.z) - 1e-6 <= d) d = Math.min(d, outOfBox(box, round, p.x, p.z))
  return outOfWays(c.ways, p.x, p.z, d)
}

/** `below`: what his tunnels dig in the open. */
export function dig(site: Site, tiles: Tiles, below: Pick<Cuts, 'pits' | 'ramps'>): Cuts {
  const cuts: Cuts = { pits: [], ways: [], ramps: [...below.ramps], level: [], haha: [] }
  for (const p of site.pens) {
    cuts.pits.push({ id: `pen:${p.id}`, box: p.box, y: p.sunk ? penY(p) : 0, round: 0, pen: p.id })
    if (p.sunk) for (const at of p.level) cuts.level.push(at)
  }
  cuts.pits.push(...below.pits)
  for (const p of site.pens) if (p.sunk) waysOutOf(site, tiles, cuts, p)
  for (const p of site.pens) {
    if (!p.sunk) continue
    const shut = p.gateBack === null ? null : sideOf({ box: p.box }, p.gateBack.at)
    // A side a ramp comes up against keeps its fence; a broken pen's has none left.
    const taken = (s: LandSide): boolean => {
      const { out } = SIDES.find((x) => x.side === s)!
      return [0.2, 0.5, 0.8].some((t) => outOfCutsBut(cuts, p, along(p.box, s, t, out, 2)) < 1)
    }
    // Nor the side its big gate hangs in: a gate stands in a fence.
    const gated = sideOf({ box: p.box }, p.gate.at)
    const looks = p.looks.filter((s) => s !== shut && s !== gated && !taken(s)).slice(0, 2)
    const sides = p.whole ? looks : (['north', 'south', 'west', 'east'] as const)
    if (sides.length > 0) cuts.haha.push({ pen: p.id, sides: [...sides], looks })
  }
  return cuts
}

/** The point `out` metres off a box's side, the share `t` along it. */
export function along(b: Bounds, side: LandSide, t: number, dir: Vec2, off: number): Vec2 {
  const x = b.min.x + (b.max.x - b.min.x) * t
  const z = b.min.z + (b.max.z - b.min.z) * t
  const at = side === 'north' ? { x, z: b.min.z } : side === 'south' ? { x, z: b.max.z } : side === 'west' ? { x: b.min.x, z } : { x: b.max.x, z }
  return add(at, scale(dir, off))
}

const outOfCutsBut = (c: Cuts, pen: SitePen, p: Vec2): number => outOfCuts({ pits: c.pits.filter((q) => q.pen !== pen.id), ways: c.ways }, p)

// ---------------------------------------------------------------- out of a pen

/** The ramps behind a pen's big gate and behind its keepers' gate on the ground, and, where its fence lies broken, a stretch of its wall fallen in. */
function waysOutOf(site: Site, tiles: Tiles, cuts: Cuts, p: SitePen): void {
  const y = penY(p)
  const inward = scale(p.gate.out, -1)
  const id = `pen:${p.id}`
  const mine = p.level
  if (outOfCutsBut(cuts, p, add(p.gate.at, scale(p.gate.out, 2.5))) > 1) for (const { slope, half } of LAND.ramp.gate) {
    const foot = add(p.gate.at, scale(inward, -y / slope))
    if (mine.some((q) => fromSegment([p.gate.at.x, p.gate.at.z], [foot.x, foot.z], q) < half + LAND.ramp.clear)) continue
    cuts.ramps.push({ id: `${id}:gate`, pit: id, head: point(p.gate.at, 0), foot: point(foot, y), half })
    break
  }
  // It is his way in: whatever is kept level beside it, it goes down there.
  if (p.gateBack !== null) cuts.ramps.push({ id: `${id}:back`, pit: id, head: point(p.gateBack.at, 0), foot: point(add(p.gateBack.at, scale(p.gateBack.out, y / LAND.ramp.back.slope)), y), half: LAND.ramp.back.half })
  if (p.whole) return
  const spots: { at: Vec2; inward: Vec2; score: number }[] = []
  for (const { side, out } of SIDES) for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
    const at = along(p.box, side, t, out, 0)
    const off = add(at, scale(out, 3))
    if (!inside(site.bounds, off, -5) || tiles.clear[tiles.at(add(at, scale(out, 5)))]! < 1.5 || outOfCutsBut(cuts, p, off) < 2) continue
    if ([p.gate.at, ...(p.gateBack === null ? [] : [p.gateBack.at]), ...mine].some((q) => distance(q, at) < 15)) continue
    spots.push({ at, inward: scale(out, -1), score: distance(at, p.gate.at) * 0.4 + 40 * hash(Math.round(at.x) + 5, Math.round(at.z)) })
  }
  const best = spots.sort((a, b) => b.score - a.score)[0]
  if (best === undefined) return
  cuts.ramps.push({ id: `${id}:fell`, pit: id, head: point(best.at, 0), foot: point(add(best.at, scale(best.inward, -y / LAND.ramp.fallen)), y), half: 3, fallen: true })
}
