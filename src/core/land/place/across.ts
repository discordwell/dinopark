/**
 * Three ways across a zone to one of its hatches that differ in kind (LandZone.ways): by the guests' walk and down the
 * yard's ramp or steps, lit and seen; by the tracks and the ditches and a pen's drain, hidden and slow; and one that costs a
 * risk, over a guests' wall into a pen or down into the keepers' roads. For the scripted players, the tests and the cover tool.
 */
import type { LandLevel, LandZone } from '../../../contract/land.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { LAND } from '../../data/land.ts'
import type { ColliderSet } from '../../geom/colliders.ts'
import { shapeBounds, signedDistance } from '../../geom/shapes.ts'
import { add, distance, scale, type Vec2 } from '../../geom/vec2.ts'
import { cellCentreWorld } from '../../ids.ts'
import { isThick, outOfBox } from '../ground.ts'
import { along, outOfCuts, type Cuts } from './cuts.ts'
import type { Drains } from './drains.ts'
import { decksOf, inside, middleOf, SIDES, type Site } from './site.ts'
import { fromSegment, onto, route, Tiles } from './route.ts'

export function waysAcross(site: Site, level: BreachLevel, land: LandLevel, cuts: Cuts, drains: Drains, solids: ColliderSet, z: number): LandZone['ways'] {
  const zone = site.zones[z]!
  const hatches = zone.pens.filter((p) => p.hatch !== null)
  if (zone.kept || hatches.length === 0) return []
  const tiles = walked(site, land, cuts, solids, zone.box)
  // Where a player comes to the zone: its walk's nearest point to the guard's post.
  const post = cellCentreWorld(level.door, site.m)
  const walks = land.ways.filter((w) => w.kind === 'walk' || w.kind === 'drive')
  let from: Vec2 | null = null
  for (const w of walks) for (const [x, q] of w.at) {
    const p = { x, z: q }
    if (inside(zone.box, p, 10) && tiles.clear[tiles.at(p)]! > 0.4 && (from === null || distance(p, post) < distance(from, post))) from = p
  }
  if (from === null) return []
  const start = from
  const paved = tiles.gapTo(walks, 3)
  const trod = tiles.gapTo(land.ways.filter((w) => w.kind === 'track' || w.kind === 'stream'), 3)
  // Open ground a player would not choose to cross creeping: under a burning lamp, on a building's or an airfield's level.
  const bare = new Uint8Array(tiles.cols * tiles.rows)
  for (const l of land.lamps) if (l.on) tiles.over({ min: l.at, max: l.at }, 9, (k, p) => { if (distance(l.at, p) < 9) bare[k] = 1 })
  for (const c of land.clearings) if (c.radius > 6) tiles.over({ min: c.at, max: c.at }, c.radius, (k, p) => { if (distance(c.at, p) < c.radius) bare[k] = 1 })
  for (const b of land.pads) tiles.over(b.box, 0, (k) => { bare[k] = 1 })
  const going = (price: (k: number, p: Vec2) => number) => ({ keep: 0.5, room: 1.4, price, within: (_: number, p: Vec2) => inside(zone.box, p, 70) })
  const quick = going((k) => (paved[k]! < 0.8 ? 1 : 5))
  const hidden = going((k) => (paved[k]! < 0.8 ? 4 : trod[k]! < 0.8 ? 1 : 1.7) * (bare[k] === 1 ? 3 : 1))
  /** The way by these prices; where there is no room to keep off every lip, the way there is. */
  const by = (goals: readonly Vec2[], how: typeof quick): Vec2[] | null => route(tiles, start, goals, how) ?? route(tiles, start, goals, { ...how, keep: 0.02 })
  const out: { kind: 'quick' | 'hidden' | 'risk'; at: Vec2[] }[] = []
  const nearest = (p: Vec2): (typeof hatches)[number] => hatches.reduce((a, b) => (distance(b.hatch!.gate.outside, p) < distance(a.hatch!.gate.outside, p) ? b : a))

  // ---- quick: the walk to the yard's way down, and across it to a gate
  const heads = cuts.heads.filter((h) => h.zone === z)
  const byWalk = by(heads.map((h) => h.at), quick)
  if (byWalk !== null) {
    const head = byWalk[byWalk.length - 1]!
    const down = cuts.ways.find((w) => (w.kind === 'steps' || w.id.startsWith('ramp:')) && onto(w.at, head).d < 3.5)!
    const foot = down.at[0]!
    const p = nearest({ x: foot[0], z: foot[1] })
    out.push({ kind: 'quick', at: [...byWalk, { x: foot[0], z: foot[1] }, ...below(tiles, land, cuts, { x: foot[0], z: foot[1] }, p.hatch!.gate.outside), p.hatch!.gate.outside] })
  }
  // ---- hidden: between the banks to a drain or a chute, else to the way down that is farthest from the walk's
  const into = drains.into.filter((d) => d.zone === z)
  const drain = into.find((d) => land.crossings.some((c) => c.id === `drain:${d.pen}`)) ?? null
  if (drain !== null) {
    const found = by([drain.from], hidden)
    const pipe = land.crossings.find((c) => c.id === `drain:${drain.pen}`)!
    const ditch = land.ways.find((w) => w.id === `ditch:${drain.pen}`)!
    const hatch = hatches.find((p) => p.id === drain.pen)!.hatch!
    if (found !== null) out.push({ kind: 'hidden', at: [...found, ...[...ditch.at].reverse().map(([x, q]) => ({ x, z: q })), pipe.a, pipe.b, ...below(tiles, land, cuts, pipe.b, hatch.at)] })
  } else {
    const down = heads.filter((h) => h.kind === 'steps')
    const found = by((down.length > 0 ? down : heads).map((h) => h.at), hidden)
    if (found !== null) out.push({ kind: 'hidden', at: found })
  }
  // ---- risk: over the guests' wall and through the pen to its hatch; with no such wall, the keepers' road
  let best: { at: Vec2[]; metres: number } | null = null
  for (const p of hatches) {
    const sides = land.haha.find((h) => h.pen === p.id)?.sides ?? []
    for (const side of sides) {
      const { out: o } = SIDES.find((s) => s.side === side)!
      const goals = [0.2, 0.35, 0.5, 0.65, 0.8].map((t) => along(p.box, side, t, o, 1.4)).filter((q) => tiles.clear[tiles.at(q)]! > 0.2)
      const found = by(goals, hidden)
      if (found === null) continue
      const edge = found[found.length - 1]!
      const drop = add(edge, scale(o, -3.2))
      const at = [...found, drop, ...below(tiles, land, cuts, drop, p.hatch!.at)]
      const metres = at.reduce((s, q, i) => (i === 0 ? 0 : s + distance(at[i - 1]!, q)), 0)
      if (best === null || metres < best.metres) best = { at, metres }
    }
  }
  if (best === null) {
    const roads = cuts.ways.filter((w) => w.id.startsWith(`road:${z}:`))
    for (const w of roads) {
      const mid = w.at[Math.floor(w.at.length / 2)]!
      const goals = SIDES.map((s) => add({ x: mid[0], z: mid[1] }, scale(s.out, w.half + 1.4))).filter((q) => outOfCuts(cuts, q) > 0.6 && tiles.clear[tiles.at(q)]! > 0.4)
      const found = by(goals, hidden)
      if (found === null) continue
      const p = nearest({ x: mid[0], z: mid[1] })
      best = { at: [...found, { x: mid[0], z: mid[1] }, ...below(tiles, land, cuts, { x: mid[0], z: mid[1] }, p.hatch!.gate.outside)], metres: 0 }
      break
    }
  }
  if (best !== null) out.push({ kind: 'risk', at: best.at })
  return out.map((w) => ({ ...w, at: overBridges(land, w.at) })).map((w) => ({ kind: w.kind, at: w.at.filter((p, i) => i === 0 || distance(p, w.at[i - 1]!) > 0.05) }))
}

/** A line of squares over a footbridge goes on at its end and off at its other, down its middle. */
function overBridges(land: LandLevel, line: readonly Vec2[]): Vec2[] {
  let out = [...line]
  for (const c of land.crossings) {
    if (c.kind !== 'deck') continue
    const l = distance(c.a, c.b)
    const u = { x: (c.b.x - c.a.x) / l, z: (c.b.z - c.a.z) / l }
    const along = (p: Vec2): number => (p.x - c.a.x) * u.x + (p.z - c.a.z) * u.z
    const on = (p: Vec2): boolean => along(p) > -1.2 && along(p) < l + 1.2 && Math.abs((p.x - c.a.x) * u.z - (p.z - c.a.z) * u.x) < c.half + 0.6
    const first = out.findIndex(on)
    if (first === -1) continue
    let last = first
    while (last + 1 < out.length && on(out[last + 1]!)) last++
    // Only one gone over from end to end: not one passed by.
    if (Math.abs(along(out[last]!) - along(out[first]!)) < l * 0.6) continue
    const ends = along(out[last]!) > along(out[first]!) ? [add(c.a, scale(u, -0.8)), c.a, c.b, add(c.b, scale(u, 0.8))] : [add(c.b, scale(u, 0.8)), c.b, c.a, add(c.a, scale(u, -0.8))]
    out = [...out.slice(0, first), ...ends, ...out.slice(last + 1)]
  }
  return out
}

/** How far a walker keeps from the edge of a cut he does not mean to drop into. */
const LIP = 0.6

/** What a walker on the ground goes round, near a zone: what stands, and every cut but where a bridge goes over it. */
function walked(site: Site, land: LandLevel, cuts: Cuts, solids: ColliderSet, box: Site['bounds']): Tiles {
  const t = new Tiles(site.bounds)
  const near = (p: Vec2): boolean => inside(box, p, 80)
  for (const c of solids.colliders) {
    const b = shapeBounds(c.shape)
    // A fence is thinner than the squares are wide: held off by enough that no step goes through it from one to the next.
    const thin = c.shape.kind === 'wall' && c.shape.thickness < 0.6 ? 0.9 : 0
    if (near(middleOf(b)) && !/^(fence|gate):/.test(c.id)) t.solid(b, (p) => signedDistance(c.shape, p).distance - thin)
  }
  // Round a viewing deck, whose stair and booth fill half of what its legs stand round.
  for (const b of decksOf(solids.colliders)) if (near(middleOf(b))) t.solid(b, (p) => outOfBox(b, 0, p.x, p.z))
  for (const s of land.stands) if (!isThick(s) && near(s.at)) {
    const by = s.half ?? 0
    t.solid({ min: { x: s.at.x - by, z: s.at.z - by }, max: { x: s.at.x + by, z: s.at.z + by } }, (p) => distance(p, s.at) - by * 0.8 - s.radius)
  }
  for (const p of land.things) {
    const b = LAND.things[p.asset]
    if (b !== null && near(p.at)) t.solid({ min: { x: p.at.x - b.half, z: p.at.z - b.half }, max: { x: p.at.x + b.half, z: p.at.z + b.half } }, (q) => distance(q, p.at) - b.half * 0.8 - b.radius)
  }
  for (const l of land.lamps) if (near(l.at)) t.solid({ min: l.at, max: l.at }, (q) => distance(q, l.at) - LAND.post)
  for (const r of land.runs) if (r.kind === 'hedge' && near(r.a)) t.solid({ min: { x: Math.min(r.a.x, r.b.x), z: Math.min(r.a.z, r.b.z) }, max: { x: Math.max(r.a.x, r.b.x), z: Math.max(r.a.z, r.b.z) } }, (p) => fromSegment([r.a.x, r.a.z], [r.b.x, r.b.z], p) - r.half - 0.5)
  for (const p of cuts.pits) if (near(middleOf(p.box))) t.solid(p.box, (q) => outOfBox(p.box, p.round, q.x, q.z) - LIP)
  for (const w of cuts.ways) for (let i = 0; i + 1 < w.at.length; i++) {
    const [a, b] = [w.at[i]!, w.at[i + 1]!]
    if (!near({ x: a[0], z: a[1] })) continue
    t.solid({ min: { x: Math.min(a[0], b[0]), z: Math.min(a[1], b[1]) }, max: { x: Math.max(a[0], b[0]), z: Math.max(a[1], b[1]) } }, (p) => fromSegment(a, b, p) - w.half - LIP)
  }
  for (const c of land.crossings) if (c.kind === 'deck' && near(c.a)) {
    // Over it, and a step before and after it.
    const u = scale({ x: c.b.x - c.a.x, z: c.b.z - c.a.z }, 1.6 / distance(c.a, c.b))
    const [a, b] = [add(c.a, scale(u, -1)), add(c.b, u)]
    t.over({ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } }, 1, (k, p) => { if (fromSegment([a.x, a.z], [b.x, b.z], p) < 1.1) t.clear[k] = Math.max(t.clear[k]!, 1) })
  }
  return t
}

const cellarMemo = new WeakMap<LandLevel, Tiles>()

/** The way over a cut's own floor, round what stands in it. */
function below(_: Tiles, land: LandLevel, cuts: Cuts, from: Vec2, to: Vec2): Vec2[] {
  let t = cellarMemo.get(land)
  if (t === undefined) {
    t = new Tiles(land.bounds)
    t.clear.fill(0)
    for (const p of cuts.pits) t.over(p.box, 0, (k, q) => { t!.clear[k] = Math.max(t!.clear[k]!, -outOfBox(p.box, p.round, q.x, q.z)) })
    for (const w of cuts.ways) for (let i = 0; i + 1 < w.at.length; i++) {
      const [a, b] = [w.at[i]!, w.at[i + 1]!]
      t.over({ min: { x: Math.min(a[0], b[0]), z: Math.min(a[1], b[1]) }, max: { x: Math.max(a[0], b[0]), z: Math.max(a[1], b[1]) } }, w.half, (k, q) => { t!.clear[k] = Math.max(t!.clear[k]!, w.half - fromSegment(a, b, q)) })
    }
    for (const s of land.stands) if (!isThick(s)) {
      const by = s.half ?? 0
      t.over({ min: s.at, max: s.at }, by + s.radius + 2, (k, q) => { t!.clear[k] = Math.max(0, Math.min(t!.clear[k]!, distance(q, s.at) - by * 0.8 - s.radius)) })
    }
    cellarMemo.set(land, t)
  }
  return route(t, from, [to], { keep: 0.5, room: 1.5 }) ?? [from, to]
}
