/**
 * What a zoo digs: every pen sunk behind its wall and the keepers' lanes he laid (lanes.ts), with the ways up out of all of it. Nothing dug is without a way out: a pen's keepers' gate on a lane or on a
 * court of its own with steps, the ramp behind its big gate where that hangs open, a stretch of wall that fell; a lane's ends and the steps along a long one.
 */
import type { LandCrossing, LandPit, LandPoint, LandRamp, LandSide, LandWay } from '../../../contract/land.ts'
import { LAND, PEN_DEPTH } from '../../data/land.ts'
import { add, distance, scale, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { cellAt } from '../../ids.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { hash, outOfBox, sideOf } from '../ground.ts'
import { onLanes, sunkLanes } from './lanes.ts'
import { inside, SIDES, type Site, type SitePen } from './site.ts'
import { fromSegment, outOfWays, type Tiles } from './route.ts'


export interface Cuts {
  readonly pits: LandPit[]
  /** Roads, steps, and the drives from a ramp's head. */
  readonly ways: LandWay[]
  readonly ramps: LandRamp[]
  readonly level: (Vec2 & { y?: number })[]
  readonly haha: { pen: SitePen['id']; sides: LandSide[]; looks: LandSide[] }[]
  /** Where each flight of steps comes up. */
  readonly heads: Vec2[]
  /** Sunk pens whose keepers' gate opens on a pit nothing leads up out of. */
  readonly shut: SitePen['id'][]
}

export const penY = (p: Pick<SitePen, 'tier'>): number => -PEN_DEPTH[p.tier]
export const point = (p: Vec2, y: number): LandPoint => [p.x, p.z, y]

/** Metres a point is out of everything dug so far (negative in it). */
export function outOfCuts(c: Pick<Cuts, 'pits' | 'ways'>, p: Vec2): number {
  let d = Infinity
  for (const { box: { min, max }, box, round } of c.pits) if (Math.max(min.x - p.x, p.x - max.x, min.z - p.z, p.z - max.z) - 1e-6 <= d) d = Math.min(d, outOfBox(box, round, p.x, p.z))
  return outOfWays(c.ways, p.x, p.z, d)
}

/** `gateWay`: the way in from the zone's gate, in which no court is dug (gateWay.ts `gatesWay`). */
export function dig(site: Site, tiles: Tiles, gateWay?: Bounds): Cuts {
  const cuts: Cuts = { pits: [], ways: [], ramps: [], level: [], haha: [], heads: [], shut: [] }
  for (const p of site.pens) {
    cuts.pits.push({ id: `pen:${p.id}`, box: p.box, y: p.sunk ? penY(p) : 0, round: 0, pen: p.id })
    if (p.sunk) for (const at of p.level) cuts.level.push(at)
  }
  const roads = sunkLanes(site, penY), own = new Set([...onLanes(site).values()].flat())
  cuts.ways.push(...roads)
  for (const w of roads) tiles.line(w.at, w.half + 1.2, LAND.price.road)
  for (const p of site.pens) if (p.sunk && p.hatch !== null) {
    cuts.level.push({ ...p.hatch.gate.inside, y: penY(p) })
    if (!own.has(p)) court(site, tiles, cuts, p, gateWay)
  }
  for (const w of roads) stepsAlong(site, tiles, cuts, w)
  for (const p of site.pens) if (p.sunk) waysOutOf(site, tiles, cuts, p)
  for (const p of site.pens) {
    if (!p.sunk || (p.whole && p.hatch === null)) continue
    const shut = p.hatch === null ? null : sideOf({ box: p.box }, p.hatch.gate.at)
    // A side the yard or a road comes up against keeps its fence; a broken pen's has none left.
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

// ---------------------------------------------------------------- a gate with no lane

/** A small court before a keepers' gate, with steps up. */
function court(site: Site, tiles: Tiles, cuts: Cuts, p: SitePen, gateWay: Bounds | undefined): void {
  const { gate, out } = p.hatch!
  const y = penY(p)
  const side = { x: -out.z, z: out.x }
  const corners = [add(gate.at, scale(side, -COURT.wide)), add(add(gate.at, scale(side, COURT.wide)), scale(out, COURT.deep))]
  const box = { min: { x: Math.min(corners[0]!.x, corners[1]!.x), z: Math.min(corners[0]!.z, corners[1]!.z) }, max: { x: Math.max(corners[0]!.x, corners[1]!.x), z: Math.max(corners[0]!.z, corners[1]!.z) } }
  // Nor is one dug in the way in from the zone's gate, which is level from the gate on: that pen stands level too. Whoever went straight at the gate stood two metres down before it (693: 381, 1017; 2026-12-29).
  if (gateWay !== undefined && box.min.x < gateWay.max.x && box.max.x > gateWay.min.x && box.min.z < gateWay.max.z && box.max.z > gateWay.min.z) { cuts.shut.push(p.id); return }
  cuts.pits.push({ id: `court:${p.id}`, box, y, round: 0 })
  // It is left by steps, however tight. Where none go the pen is not sunk at all (lay.ts): whoever came out by its gate stood in a pit whose only
  // way on was back through the pen, and two scripted players spent forty minutes in one.
  const { half, narrow } = LAND.flight.steps
  // Off his paving wherever they can: a walk goes on straight over them, and a pen with its way out under planks is not sunk (24 of 1694, 2026-12-30).
  for (const off of site.paving === undefined ? [undefined] : [site.paving, undefined]) for (const [room, wide] of [[1.1, half], [0.4, half], [0.1, narrow]] as const) if (flight(site, tiles, cuts, mouthsOf(box, wide), y, [], `court:${p.id}`, room, wide, off) !== null) return
  cuts.shut.push(p.id)
}
/** A court before a keepers' gate: half as wide as it is, and how far out it goes. */
const COURT = { wide: 3.4, deep: 6 } as const

/** Pens whose court has a bridge over its steps: there is no room to stand up where they come up, and they lead nowhere (the landing, seed 3; the stables, seed 14). */
export function bridgedOver(cuts: Pick<Cuts, 'ways'>, crossings: readonly LandCrossing[]): SitePen['id'][] {
  return cuts.ways.flatMap((w) => {
    const court = /^steps:court:(\d+)$/.exec(w.id)
    if (court === null) return []
    const [, foot, head] = w.at as readonly [LandPoint, LandPoint, LandPoint]
    const up = [0, 0.25, 0.5, 0.75, 1, 1.2].map((t) => ({ x: foot[0] + (head[0] - foot[0]) * t, z: foot[1] + (head[1] - foot[1]) * t }))
    return crossings.some((c) => up.some((p) => fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], p) < c.half + w.half)) ? [Number(court[1]) as SitePen['id']] : []
  })
}

/**
 * 2026-12-23: steps up out of a keepers' road, so often that nobody in it is far from a way back to the guests' ground (three fresh players of
 * four looked for one and never found it; one road of 139 m had none): the first a little way from its gate, the next each `every` metres, at the
 * first place after that with room for them. Near its ends, and on a short one, the ends will do.
 */
function stepsAlong(site: Site, tiles: Tiles, cuts: Cuts, w: LandWay): void {
  const { from, first, every, yard, step } = LAND.flight.along
  const legs = w.at.slice(1).map((b, i) => ({ a: w.at[i]!, b, long: distance({ x: w.at[i]![0], z: w.at[i]![1] }, { x: b[0], z: b[1] }) }))
  const metres = legs.reduce((s, l) => s + l.long, 0), deep = [w.at[0]!, w.at.at(-1)!].map(([, , y]) => y < -LAND.cutMetres * 0.7)
  if (metres < (deep.every(Boolean) ? LAND.flight.along.deep.from : from)) return
  /** Steps up at the first place from `start` with `room` round them, and before `end`; how far along they are, or null. */
  const upFrom = (start: number, end: number, room?: number): number | null => {
    for (let went = start; went < end; went += step) {
      let on = went
      const { a, b, long } = legs.find((l) => on < l.long || ((on -= l.long), false))!
      const [x, q, y] = [0, 1, 2].map((k) => a[k]! + ((b[k]! - a[k]!) * on) / long) as [number, number, number]
      // Square to the road, whichever way it runs here.
      const left = { x: -(b[1] - a[1]) / long, z: (b[0] - a[0]) / long }
      const mouths = [left, scale(left, -1)].map((out) => ({ at: add({ x, z: q }, scale(out, w.half)), out }))
      const bends = legs.some((l, i) => { const o = legs[i + 1]; return o !== undefined && distance({ x: l.b[0], z: l.b[1] }, { x, z: q }) < LAND.flight.along.straight && Math.abs((l.b[0] - l.a[0]) * (o.b[1] - o.a[1]) - (l.b[1] - l.a[1]) * (o.b[0] - o.a[0])) > 0.02 * l.long * o.long })
      if (!bends && y < -LAND.cutMetres * 0.7 && flight(site, tiles, cuts, mouths, y, cuts.heads, `${w.id}:up:${Math.round(went)}`, room) !== null) return went
    }
    return null
  }
  const end = metres - (deep[1] ? LAND.flight.along.deep.yard : yard)
  for (let due: number = first; due < end; ) {
    // Where a stretch has no room for them with ground to spare, a tight place will do.
    const stretch = Math.min(end, due + every / 2)
    const at = upFrom(due, stretch) ?? upFrom(due, stretch, 0.4)
    due = at === null ? stretch : at + every
  }
}

/** A place on a cut's wall a way up can begin at, and the way out of the cut there. */
interface Mouth {
  readonly at: Vec2
  readonly out: Vec2
}

/** Those of a sunk box, every two metres of its sides, for a way so wide. */
const mouthsOf = (box: Bounds, half: number): Mouth[] => SIDES.flatMap(({ side, out }) => {
  const long = out.x !== 0 ? box.max.z - box.min.z : box.max.x - box.min.x
  const found: Mouth[] = []
  for (let d = Math.min(long / 2, half + 0.6); d <= Math.max(long / 2, long - half - 0.6); d += 2) found.push({ at: along(box, side, d / long, out, 0), out })
  return found
})

/** A flight of steps up from one of those, on ground nothing else has; its head, or null where none goes. */
function flight(site: Site, tiles: Tiles, cuts: Cuts, mouths: readonly Mouth[], y: number, away: readonly Vec2[], id: string, room = 1.1, half: number = LAND.flight.steps.half, keepsOff?: (p: Vec2) => boolean): Vec2 | null {
  // What it keeps from on either side of it.
  const beside = room < 0.4 ? 0.3 : 0.9
  const paved = (p: Vec2): boolean => {
    const c = cellAt(Math.floor(p.x / site.m), Math.floor(p.z / site.m))
    return c !== null && site.use[c as SiteCell] === 'walk'
  }
  // The river has a bank of its own: a stair by it came off its side (exposed, a lane his bridge goes over).
  const inTheRiver = (p: Vec2): boolean => { const c = cellAt(Math.floor(p.x / site.m), Math.floor(p.z / site.m)); return c !== null && (site.use[c] === 'water' || site.wet.has(c)) }
  for (const metres of LAND.flight.steps.metres) {
    let best: { foot: Vec2; head: Vec2; score: number } | null = null
    for (const { at, out } of mouths) {
      const across = { x: -out.z, z: out.x }
      let clear = true
      for (let s = 1; s <= metres + 2 && clear; s += 1.5) for (const o of [-half - beside, 0, half + beside]) {
        const q = add(add(at, scale(out, s)), scale(across, o))
        const k = tiles.at(q)
        if (!inside(site.bounds, q, -4) || tiles.clear[k]! < room || (room > 1 && tiles.laid[k]! > 1.5) || inTheRiver(q) || outOfCuts(cuts, q) < 0.4 || keepsOff?.(q) === true) { clear = false; break }
      }
      if (!clear) continue
      const head = add(at, scale(out, metres))
      const far = away.length === 0 ? 0 : Math.min(...away.map((a) => distance(a, head)))
      const score = (paved(add(head, scale(out, 3))) ? 14 : 0) + Math.min(60, far) * 0.6 + 6 * hash(Math.round(head.x), Math.round(head.z) + 17)
      if (best === null || score > best.score) best = { foot: add(at, scale(out, -1.2)), head, score }
    }
    if (best === null) continue
    const u = scale({ x: best.head.x - best.foot.x, z: best.head.z - best.foot.z }, 1 / distance(best.head, best.foot))
    const at: LandPoint[] = [point(best.foot, y), point(add(best.foot, scale(u, 1.4)), y), point(best.head, 0)]
    cuts.ways.push({ id: `steps:${id}`, kind: 'steps', half, at })
    tiles.line(at, half + 1, LAND.price.road)
    cuts.heads.push(add(best.head, u))
    return best.head
  }
  return null
}

// ---------------------------------------------------------------- out of a pen

/** The ramp behind a pen's big gate, and, where its fence lies broken, a stretch of its wall fallen in. */
function waysOutOf(site: Site, tiles: Tiles, cuts: Cuts, p: SitePen): void {
  const y = penY(p)
  const inward = scale(p.gate.out, -1)
  const id = `pen:${p.id}`
  const mine = [...p.level, ...(p.hatch === null ? [] : [p.hatch.gate.at])]
  if (outOfCutsBut(cuts, p, add(p.gate.at, scale(p.gate.out, 2.5))) > 1) for (const { slope, half } of LAND.ramp.gate) {
    const foot = add(p.gate.at, scale(inward, -y / slope))
    if (mine.some((q) => fromSegment([p.gate.at.x, p.gate.at.z], [foot.x, foot.z], q) < half + LAND.ramp.clear)) continue
    cuts.ramps.push({ id: `${id}:gate`, pit: id, head: point(p.gate.at, 0), foot: point(foot, y), half })
    break
  }
  if (p.whole) return
  const spots: { at: Vec2; inward: Vec2; score: number }[] = []
  for (const { side, out } of SIDES) for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
    const at = along(p.box, side, t, out, 0)
    const off = add(at, scale(out, 3))
    if (!inside(site.bounds, off, -5) || tiles.clear[tiles.at(add(at, scale(out, 5)))]! < 1.5 || outOfCutsBut(cuts, p, off) < 2) continue
    if ([p.gate.at, ...mine].some((q) => distance(q, at) < 15)) continue
    spots.push({ at, inward: scale(out, -1), score: distance(at, p.gate.at) * 0.4 + 40 * hash(Math.round(at.x) + 5, Math.round(at.z)) })
  }
  const best = spots.sort((a, b) => b.score - a.score)[0]
  if (best === undefined) return
  cuts.ramps.push({ id: `${id}:fell`, pit: id, head: point(best.at, 0), foot: point(add(best.at, scale(best.inward, -y / LAND.ramp.fallen)), y), half: 3, fallen: true })
}
