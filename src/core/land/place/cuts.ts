/**
 * What a zoo digs: every pen sunk behind its wall, a keepers' yard over each zone's room, the keepers' roads from it to the
 * pens' gates, and the ways up out of all of it. Nothing dug is without a way out: a pen's keepers' gate, the ramp behind its
 * big gate where that hangs open, a stretch of wall that fell; a yard's ramp and its steps.
 */
import type { LandCrossing, LandLevel, LandPit, LandPoint, LandRamp, LandSide, LandWay } from '../../../contract/land.ts'
import { LAND, PEN_DEPTH } from '../../data/land.ts'
import { add, distance, scale, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { cellAt } from '../../ids.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { hash, outOfBox, sideOf } from '../ground.ts'
import { inside, middleOf, SIDES, type Site, type SitePen, type SiteZone } from './site.ts'
import { fromSegment, outOfWays, route, smooth, type Tiles } from './route.ts'

const FLOOR = -LAND.cutMetres
/** How round a yard's corners are, metres. */
const YARD_ROUND = 2.5

export interface Cuts {
  readonly pits: LandPit[]
  /** Roads, steps, and the drives from a ramp's head. */
  readonly ways: LandWay[]
  readonly ramps: LandRamp[]
  readonly level: (Vec2 & { y?: number })[]
  readonly haha: { pen: SitePen['id']; sides: LandSide[]; looks: LandSide[] }[]
  /** Each zone's yard; null for one whose room lies under ground something else lays. */
  readonly yards: (Bounds | null)[]
  /** Where each ramp and each flight of steps comes up. */
  readonly heads: { readonly at: Vec2; readonly zone: number; readonly kind: 'ramp' | 'steps' }[]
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

export function dig(site: Site, tiles: Tiles): Cuts {
  const cuts: Cuts = { pits: [], ways: [], ramps: [], level: [], haha: [], yards: [], heads: [], shut: [] }
  for (const p of site.pens) {
    cuts.pits.push({ id: `pen:${p.id}`, box: p.box, y: p.sunk ? penY(p) : 0, round: 0, pen: p.id })
    if (p.sunk) for (const at of p.level) cuts.level.push(at)
  }
  site.zones.forEach((zone, z) => {
    if (zone.kept) {
      cuts.yards.push(null)
      return
    }
    const yard = yardOf(site, zone, z, cuts)
    cuts.yards.push(yard)
    cuts.pits.push({ id: `yard:${z}`, box: yard, y: FLOOR, round: YARD_ROUND })
  })
  site.zones.forEach((zone, z) => {
    for (const p of zone.pens) if (p.hatch !== null && p.sunk) lane(site, tiles, cuts, z, p)
    if (!zone.kept) waysUp(site, tiles, cuts, z)
  })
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

// ---------------------------------------------------------------- the yard

/**
 * A zone's yard: of the cells round its mast that nothing stands on, the block that opens on the most keepers' gates and
 * cuts across the fewest walks, each zone's own shape by the draw. Flush with a pen whose gate opens on it (its fence then
 * stands between the two floors), a strip of ground left at every other side.
 */
function yardOf(site: Site, zone: SiteZone, z: number, cuts: Cuts): Bounds {
  const { m } = site
  const busy = (x: number, y: number): boolean => {
    const b = cellBounds(x, y, m)
    return site.spots.some((s) => inside(b, s.at, -2)) || site.pads.some((p) => p.box.max.x > b.min.x + 1 && p.box.min.x < b.max.x - 1 && p.box.max.z > b.min.z + 1 && p.box.min.z < b.max.z - 1)
  }
  const free = (x: number, y: number): boolean => {
    const c = cellAt(x, y)
    if (c === null) return false
    const u = site.use[c]!
    return (u === 'open' || u === 'forest' || u === 'walk' || u === 'road') && !busy(x, y) && !cuts.yards.some((b) => b !== null && outOfBox(b, 0, (x + 0.5) * m, (y + 0.5) * m) < m)
  }
  const paved = (x: number, y: number): boolean => {
    const c = cellAt(x, y)
    return c !== null && (site.use[c] === 'walk' || site.use[c] === 'road' || site.use[c] === 'square')
  }
  let home = { x: Math.floor(zone.mast.x / m), y: Math.floor(zone.mast.z / m) }
  if (!zone.room && !free(home.x, home.y)) {
    // No room here: the nearest cell to its pens' middle that a yard can lie on.
    let best = Infinity
    for (let y = 0; y < site.bounds.max.z / m; y++) for (let x = 0; x < site.bounds.max.x / m; x++) {
      const d = distance({ x: (x + 0.5) * m, z: (y + 0.5) * m }, zone.mast)
      if (free(x, y) && d < best) [best, home] = [d, { x, y }]
    }
  }
  let best: { b: readonly [number, number, number, number]; score: number } | null = null
  for (let w = 1; w <= 3; w++) for (let h = 1; h <= 3; h++) {
    if (w * h > 6) continue
    for (let x0 = home.x - w + 1; x0 <= home.x; x0++) for (let y0 = home.y - h + 1; y0 <= home.y; y0++) {
      let ok = true
      let walks = 0
      for (let y = y0; y < y0 + h && ok; y++) for (let x = x0; x < x0 + w; x++) {
        if ((x !== home.x || y !== home.y) && !free(x, y)) { ok = false; break }
        if (paved(x, y)) walks += 1 + (SIDES.filter((s) => paved(x + s.out.x, y + s.out.z)).length >= 3 ? 1.5 : 0)
      }
      if (!ok) continue
      const b = { min: { x: x0 * m, z: y0 * m }, max: { x: (x0 + w) * m, z: (y0 + h) * m } }
      const gates = zone.pens.filter((p) => p.hatch !== null && inside(b, p.hatch.gate.outside, 0.5)).length
      const score = 9 * Math.min(4, w * h) + 16 * gates - 7 * walks + 10 * hash(z * 31 + w * 7 + h, x0 * 13 + y0)
      if (best === null || score > best.score) best = { b: [x0, y0, x0 + w, y0 + h], score }
    }
  }
  const [x0, y0, x1, y1] = best?.b ?? [home.x, home.y, home.x + 1, home.y + 1]
  const inset = (cells: readonly (readonly [number, number])[], line: 'x' | 'z', at: number, side: -1 | 1): number => {
    const flush = zone.pens.some((p) => p.hatch !== null && Math.abs(p.hatch.gate.at[line] - at) < 1 && p.hatch.out[line] === -side)
    if (flush) return 0
    const walk = cells.some(([x, y]) => paved(x, y))
    const mast = Math.abs(zone.mast[line] - at)
    const by = walk ? 5.5 : 3.5
    return zone.room ? Math.max(1, Math.min(by, mast - 3.5)) : by
  }
  const span = (a: number, b: number): number[] => Array.from({ length: b - a }, (_, i) => a + i)
  return {
    min: { x: x0 * m + inset(span(y0, y1).map((y) => [x0 - 1, y] as const), 'x', x0 * m, -1), z: y0 * m + inset(span(x0, x1).map((x) => [x, y0 - 1] as const), 'z', y0 * m, -1) },
    max: { x: x1 * m - inset(span(y0, y1).map((y) => [x1, y] as const), 'x', x1 * m, 1), z: y1 * m - inset(span(x0, x1).map((x) => [x, y1] as const), 'z', y1 * m, 1) },
  }
}

const cellBounds = (x: number, y: number, m: number): Bounds => ({ min: { x: x * m, z: y * m }, max: { x: (x + 1) * m, z: (y + 1) * m } })

// ---------------------------------------------------------------- the keepers' roads

/** The squares a pen's road so wide goes by from its gate to the yard's edge, or to another pen's road; null where none can. */
function roadTo(tiles: Tiles, cuts: Cuts, z: number, p: SitePen, yard: Bounds, { half, most }: { readonly half: number; readonly most: number }): Vec2[] | null {
  const { gate, out } = p.hatch!
  const from = add(gate.at, scale(out, half + 1.4))
  // The yard's edge, a little inside it.
  const goals: Vec2[] = []
  const e = { min: { x: yard.min.x + 1.5, z: yard.min.z + 1.5 }, max: { x: yard.max.x - 1.5, z: yard.max.z - 1.5 } }
  for (let x = e.min.x + 2; x <= e.max.x - 2; x += 2) goals.push({ x, z: e.min.z }, { x, z: e.max.z })
  for (let q = e.min.z + 2; q <= e.max.z - 2; q += 2) goals.push({ x: e.min.x, z: q }, { x: e.max.x, z: q })
  // Another pen's road is as good as the yard.
  for (const w of cuts.ways) if (w.kind === 'road' && w.id.startsWith(`road:${z}:`)) for (const [x, q] of w.at.slice(1)) goals.push({ x, z: q })
  return route(tiles, from, goals, { keep: half + 0.9, room: half + 2, wander: 0.5, salt: p.id as number, most })
}

/** The road from a pen's keepers' gate to the yard, sunk all the way; where none can go, a small court before the gate with steps up. */
function lane(site: Site, tiles: Tiles, cuts: Cuts, z: number, p: SitePen): void {
  const { gate, out } = p.hatch!
  const yard = cuts.yards[z] ?? null
  const y = penY(p)
  // On all its width: asked for its middle alone, a yard that ended in it left half of it before a wall of earth, and whoever came up in that pen stayed in it (the high land, island 1022, 2026-12-27).
  const opens = (by: number): boolean => outOfBox(yard!, YARD_ROUND, gate.at.x + out.x * 1.5 - out.z * by, gate.at.z + out.z * 1.5 + out.x * by) < 0
  if (yard !== null && [-1.5, 0, 1.5].every(opens)) {
    cuts.level.push({ ...gate.at, y: FLOOR })
    return
  }
  cuts.level.push({ ...gate.inside, y })
  for (const of of yard === null ? [] : [LAND.lane, LAND.lane.narrow]) {
    const found = roadTo(tiles, cuts, z, p, yard!, of)
    if (found === null) continue
    const { half } = of
    const line = [gate.at, ...smooth(found, 1.4)]
    const metres = line.reduce((s, q, i) => (i === 0 ? 0 : s + distance(line[i - 1]!, q)), 0)
    let went = 0
    const at = line.map((q, i): LandPoint => {
      went += i === 0 ? 0 : distance(line[i - 1]!, q)
      return point(q, y + (FLOOR - y) * Math.min(1, went / Math.max(1, metres - 2)))
    })
    cuts.ways.push({ id: `road:${z}:${p.id}`, kind: 'road', half, at })
    tiles.line(at, half + 1.2, LAND.price.road)
    return
  }
  // A court of its own.
  const side = { x: -out.z, z: out.x }
  const court = [add(gate.at, scale(side, -COURT.wide)), add(add(gate.at, scale(side, COURT.wide)), scale(out, COURT.deep))]
  const box = { min: { x: Math.min(court[0]!.x, court[1]!.x), z: Math.min(court[0]!.z, court[1]!.z) }, max: { x: Math.max(court[0]!.x, court[1]!.x), z: Math.max(court[0]!.z, court[1]!.z) } }
  cuts.pits.push({ id: `court:${p.id}`, box, y, round: 0 })
  // It is left by steps, however tight. Where none go the pen is not sunk at all (lay.ts): whoever came out by its gate stood in a pit whose only
  // way on was back through the pen, and two scripted players spent forty minutes in one.
  const { half, narrow } = LAND.flight.steps
  for (const [room, wide] of [[1.1, half], [0.4, half], [0.1, narrow]] as const) if (flight(site, tiles, cuts, z, mouthsOf(box, wide), y, 'steps', [], `court:${p.id}`, room, wide) !== null) return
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
    return crossings.some((c) => c.kind === 'deck' && up.some((p) => fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], p) < c.half + w.half)) ? [Number(court[1]) as SitePen['id']] : []
  })
}

/** How a yard is left: a ramp a truck takes, toward a walk or a road, and steps well away from it; steps out of a long road too. */
function waysUp(site: Site, tiles: Tiles, cuts: Cuts, z: number): void {
  const yard = cuts.yards[z]!
  const first = flight(site, tiles, cuts, z, mouthsOf(yard, LAND.flight.ramp.half), FLOOR, 'ramp', [], `yard:${z}`)
  const narrow = mouthsOf(yard, LAND.flight.steps.half)
  const second = flight(site, tiles, cuts, z, narrow, FLOOR, 'steps', first === null ? [] : [first], `yard:${z}:a`)
  const round = yard.max.x - yard.min.x + yard.max.z - yard.min.z
  const third = round > 74 ? flight(site, tiles, cuts, z, narrow, FLOOR, 'steps', [first, second].filter((p) => p !== null), `yard:${z}:b`) : null
  if (round > 100) flight(site, tiles, cuts, z, narrow, FLOOR, 'steps', [first, second, third].filter((p) => p !== null), `yard:${z}:c`)
  for (const w of cuts.ways.filter((x) => x.kind === 'road' && x.id.startsWith(`road:${z}:`))) stepsAlong(site, tiles, cuts, z, w)
}

/**
 * 2026-12-23: steps up out of a keepers' road, so often that nobody in it is far from a way back to the guests' ground (three fresh players of
 * four looked for one and never found it; one road of 139 m had none): the first a little way from its gate, the next each `every` metres, at the
 * first place after that with room for them. Near the yard, and on a short road, the yard's own will do.
 */
function stepsAlong(site: Site, tiles: Tiles, cuts: Cuts, z: number, w: LandWay): void {
  const { from, first, every, yard, step } = LAND.flight.along
  const legs = w.at.slice(1).map((b, i) => ({ a: w.at[i]!, b, long: distance({ x: w.at[i]![0], z: w.at[i]![1] }, { x: b[0], z: b[1] }) }))
  const metres = legs.reduce((s, l) => s + l.long, 0)
  if (metres < from) return
  /** Steps up at the first place from `start` with `room` round them, and before `end`; how far along they are, or null. */
  const upFrom = (start: number, end: number, room?: number): number | null => {
    for (let went = start; went < end; went += step) {
      let on = went
      const { a, b, long } = legs.find((l) => on < l.long || ((on -= l.long), false))!
      const [x, q, y] = [0, 1, 2].map((k) => a[k]! + ((b[k]! - a[k]!) * on) / long) as [number, number, number]
      // Square to the road, whichever way it runs here.
      const left = { x: -(b[1] - a[1]) / long, z: (b[0] - a[0]) / long }
      const mouths = [left, scale(left, -1)].map((out) => ({ at: add({ x, z: q }, scale(out, w.half)), out }))
      if (flight(site, tiles, cuts, z, mouths, y, 'steps', cuts.heads.filter((h) => h.zone === z).map((h) => h.at), `${w.id}:up:${Math.round(went)}`, room) !== null) return went
    }
    return null
  }
  const end = metres - yard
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

/** A ramp or a flight of steps up from one of those, on ground nothing else has; its head, or null where none goes. */
function flight(site: Site, tiles: Tiles, cuts: Cuts, zone: number, mouths: readonly Mouth[], y: number, kind: 'ramp' | 'steps', away: readonly Vec2[], id: string, room = 1.1, half: number = LAND.flight[kind].half): Vec2 | null {
  const F = { metres: LAND.flight[kind].metres, half }
  // What it keeps from on either side of it.
  const beside = room < 0.4 ? 0.3 : 0.9
  const paved = (p: Vec2): boolean => {
    const c = cellAt(Math.floor(p.x / site.m), Math.floor(p.z / site.m))
    return c !== null && (site.use[c as SiteCell] === 'walk' || site.use[c as SiteCell] === 'road')
  }
  for (const metres of F.metres) {
    let best: { foot: Vec2; head: Vec2; score: number } | null = null
    for (const { at, out } of mouths) {
      const across = { x: -out.z, z: out.x }
      let clear = true
      for (let s = 1; s <= metres + 2 && clear; s += 1.5) for (const o of [-F.half - beside, 0, F.half + beside]) {
        const q = add(add(at, scale(out, s)), scale(across, o))
        const k = tiles.at(q)
        if (!inside(site.bounds, q, -4) || tiles.clear[k]! < room || (room > 1 && tiles.laid[k]! > 1.5) || outOfCuts(cuts, q) < 0.4) { clear = false; break }
      }
      if (!clear) continue
      const head = add(at, scale(out, metres))
      const far = away.length === 0 ? 0 : Math.min(...away.map((a) => distance(a, head)))
      const score = (paved(add(head, scale(out, 3))) ? 14 : 0) + Math.min(60, far) * 0.6 + 6 * hash(Math.round(head.x), Math.round(head.z) + 17)
      if (best === null || score > best.score) best = { foot: add(at, scale(out, -1.2)), head, score }
    }
    if (best === null) continue
    const u = scale({ x: best.head.x - best.foot.x, z: best.head.z - best.foot.z }, 1 / distance(best.head, best.foot))
    const at: LandPoint[] = [point(best.foot, y), point(add(best.foot, scale(u, 1.4)), y), point(best.head, 0), ...(kind === 'ramp' ? [point(add(best.head, scale(u, 1.5)), 0)] : [])]
    cuts.ways.push({ id: `${kind}:${id}`, kind: kind === 'ramp' ? 'road' : 'steps', half: F.half, at })
    tiles.line(at, F.half + 1, LAND.price.road)
    cuts.heads.push({ at: add(best.head, scale(u, kind === 'ramp' ? 2.5 : 1)), zone, kind })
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

/** The middle of a zone's yard: what stands over its room. */
export const yardMiddle = (zone: SiteZone, yard: Bounds | null): Vec2 => (zone.room || yard === null ? zone.mast : middleOf(yard))
