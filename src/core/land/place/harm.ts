/**
 * What an animal has done to what he built (R445, R452; the owner, 2026-12-27: "Where it doesn't, this is because of dinosaur activity and the player character will scribble over it with their pen once
 * they're close enough to see it"): three to five an area, each changing where one can walk, with its cause to be seen: a pen's fence lies broken, a footbridge of his walks is down in the lane, a tree
 * of the wood beside it lies torn out across a walk, a length of the broken pen's wire was dragged over one. Near the pens that broke. What of it shuts anything off is not done (breach/oneNight.ts). The same night, the same harm.
 */
import type { LandCrossing, LandHarm, LandLevel, LandStand, LandThing, LandWay } from '../../../contract/land.ts'
import { HARM } from '../../data/land.ts'
import { collidersIn, type ColliderSet } from '../../geom/colliders.ts'
import { atan2 } from '../../geom/exactMath.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { alongWay, hash } from '../ground.ts'
import { outOfCuts, type Cuts } from './cuts.ts'
import { resampled } from './net.ts'
import { fromSegment } from './route.ts'
import { inside, middleOf, type Site, type SitePen } from './site.ts'

const brokenOf = (site: Site): readonly SitePen[] => site.pens.filter((p) => !p.whole)
/** How many things lie on his ways, beside the pens that are broken. */
const onWays = (site: Site): number => Math.max(HARM.ways.least, Math.min(HARM.ways.most, HARM.all - brokenOf(site).length))
/** The nearer to a pen that broke the likelier, and a throw of the dice. */
const worth = (site: Site, seed: number, p: Vec2, k: number): number => -Math.min(200, ...brokenOf(site).map((q) => distance(middleOf(q.box), p))) + HARM.dice * hash(Math.round(p.x) + k * 131 + (seed & 1023), Math.round(p.z))
/** Clear of the ground that is kept for what the night does, and of the gate he leaves by. */
const clear = (site: Site, gate: Vec2, p: Vec2): boolean => distance(p, gate) > HARM.offGate && site.spots.every((s) => distance(s.at, p) > s.radius + 2) && !site.kept.some((b) => inside(b, p, 6))

/** The footbridge of his walks that is down: over the river, whose banks are walked anywhere, or over a lane with a stair up on either side of it near by. */
export function bridgeDown(site: Site, cuts: Cuts, walks: readonly LandWay[], crossings: readonly LandCrossing[], gate: Vec2, seed: number): LandCrossing | undefined {
  const can = crossings.filter((c) => {
    if (!walks.some((w) => w.kind === 'walk' && c.id.startsWith(`${w.id}:`)) || distance(c.a, c.b) > HARM.bridge.long) return false
    const mid = scale(add(c.a, c.b), 0.5), lane = cuts.ways.find((w) => w.id.startsWith('road:') && alongWay(w, mid.x, mid.z).d < w.half)
    if (!clear(site, gate, mid)) return false
    if (lane === undefined) return outOfCuts(cuts, mid) > 0
    const heads = cuts.ways.flatMap((w) => (w.kind === 'steps' && w.id.startsWith(`steps:${lane.id}:`) ? [{ x: w.at.at(-1)![0], z: w.at.at(-1)![1] }] : [])).filter((h) => distance(h, mid) < HARM.bridge.stair)
    const side = (h: Vec2): number => (h.x - mid.x) * (c.b.x - c.a.x) + (h.z - mid.z) * (c.b.z - c.a.z)
    return heads.some((h) => side(h) > 0) && heads.some((h) => side(h) < 0)
  })
  return can.sort((a, b) => worth(site, seed, b.a, 1) - worth(site, seed, a.a, 1))[0]
}
export const bridgeHarm = (c: LandCrossing): LandHarm => ({ id: `bridge:${c.id}`, what: 'bridge', seen: [c.a, c.b], a: c.a, b: c.b, deck: c })

/** Each of these walks ends where the bridge began, and goes on beyond it. */
export function walksBroken(walks: readonly LandWay[], c: LandCrossing): LandWay[] {
  return walks.flatMap((w) => {
    if (!c.id.startsWith(`${w.id}:`)) return [w]
    const i = w.at.findIndex(([x, z]) => distance({ x, z }, c.a) < 1e-3), [from, to] = [w.at.slice(0, i + 1), w.at.slice(i + 1)]
    return i < 0 ? [w] : [{ ...w, at: from }, { ...w, id: `${w.id}:on`, at: to }].filter((x) => x.at.length > 1)
  })
}

interface Lies { readonly harm: LandHarm; readonly stand: LandStand; readonly felled?: string }
/** The ground before a thing that lies across a walk, on either side: it hides what is under and behind itself. `along` the walk, a unit step. */
const before = (at: Vec2, along: Vec2): readonly Vec2[] => [1, -1].map((s) => add(at, scale(along, s * HARM.before)))
/** What lies over his walks, with the bridge that is `down` already: the tree and the wire. */
export function overWalks(site: Site, land: LandLevel, cuts: Cuts, solids: ColliderSet, gate: Vec2, seed: number, down: LandCrossing | undefined): readonly Lies[] {
  const walks = land.ways.filter((w) => w.kind === 'walk'), T = HARM.tree, out: Lies[] = []
  /** Whether a length lies on level ground with nothing of his under it but the walk. */
  const free = (a: Vec2, b: Vec2, wide: number, but?: string): boolean => {
    const n = Math.ceil(distance(a, b)), mid = scale(add(a, b), 0.5), r = distance(a, b) / 2 + wide
    if (!clear(site, gate, mid)) return false
    for (let i = 0; i <= n; i++) if (outOfCuts(cuts, add(a, scale(sub(b, a), i / n))) < wide + 0.6) return false
    const off = (p: Vec2, by: number): boolean => fromSegment([a.x, a.z], [b.x, b.z], p) > wide + by
    return collidersIn(solids, { min: { x: mid.x - r, z: mid.z - r }, max: { x: mid.x + r, z: mid.z + r } }, (c) => c.blocksMove).every((c) => [a, mid, b].every((p) => signedDistance(c.shape, p).distance > wide + 0.5)) &&
      land.things.every((t) => off(t.at, 1.2)) && land.lamps.every((l) => off(l.at, 0.4)) && land.stands.every((s) => s.id === but || off(s.at, s.radius + (s.half ?? 0) + 0.3)) &&
      land.crossings.every((c) => off(c.a, 4) && off(c.b, 4)) && [...land.ways.filter((w) => w.kind === 'steps'), ...land.ways.filter((w) => w.kind === 'stream')].every((w) => alongWay(w, mid.x, mid.z).d > r + w.half)
  }
  /** The nearest place of a walk's middle. */
  const onWalk = (p: Vec2): { readonly at: Vec2; readonly d: number } | null => {
    let best: { at: Vec2; d: number } | null = null
    for (const w of walks) for (let i = 1; i < w.at.length; i++) {
      const [ax, az] = w.at[i - 1]!, [bx, bz] = w.at[i]!, l = (bx - ax) * (bx - ax) + (bz - az) * (bz - az), t = l === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l)), at = { x: ax + (bx - ax) * t, z: az + (bz - az) * t }, d = distance(at, p)
      if (best === null || d < best.d) best = { at, d }
    }
    return best
  }
  const apart = (p: Vec2): boolean => [...out.map((o) => o.stand.at), ...(down === undefined ? [] : [scale(add(down.a, down.b), 0.5)])].every((q) => distance(q, p) > HARM.apart)
  const tree = (): Lies | null => {
    const can = land.stands.flatMap((s): Lies[] => {
      if (!s.id.startsWith('tree:day:')) return []
      const on = onWalk(s.at)
      if (on === null || on.d < T.off[0] || on.d > T.off[1] || !apart(on.at)) return []
      const u = scale(sub(on.at, s.at), 1 / on.d), a = add(on.at, scale(u, -T.long / 2)), b = add(on.at, scale(u, T.long / 2))
      if (!free(a, b, T.radius, s.id)) return []
      const stand: LandStand = { id: `harm:${s.id}`, kind: 'log', at: on.at, half: T.long / 2, radius: T.radius, top: T.top, yaw: atan2(-u.z, u.x) }
      return [{ stand, felled: s.id, harm: { id: `tree:${s.id}`, what: 'tree', seen: before(on.at, { x: -u.z, z: u.x }), a: add(on.at, scale(u, -4)), b: add(on.at, scale(u, 4)), stand: stand.id } }]
    })
    return can.sort((p, q) => worth(site, seed, q.stand.at, 2) - worth(site, seed, p.stand.at, 2))[0] ?? null
  }
  const wire = (): Lies | null => {
    const near = brokenOf(site), W = HARM.wire
    const can = walks.flatMap((w) => resampled(w.at.map(([x, z]) => ({ x, z })), 3).slice(1).flatMap((p, i, line): Lies[] => {
      const from = line[i - 1] ?? line[i + 1], pen = near.find((q) => { const o = { x: Math.max(q.box.min.x - p.x, p.x - q.box.max.x, 0), z: Math.max(q.box.min.z - p.z, p.z - q.box.max.z, 0) }, d = Math.max(o.x, o.z); return d > W.off[0] && d < W.off[1] })
      if (from === undefined || pen === undefined || !apart(p)) return []
      const l = distance(from, p) || 1, along = scale(sub(p, from), 1 / l), over = { x: -along.z, z: along.x }, [a, b] = [add(p, scale(over, -W.half)), add(p, scale(over, W.half))]
      if (!free(a, b, 1.2)) return []
      const stand: LandStand = { id: `harm:wire:${w.id}`, kind: 'place', place: 'tangle', at: p, ...W.body, yaw: atan2(-over.z, over.x) }
      return [{ stand, harm: { id: `wire:${w.id}`, what: 'wire', seen: before(p, along), a: add(p, scale(over, -4)), b: add(p, scale(over, 4)), stand: stand.id } }]
    }))
    return can.sort((p, q) => worth(site, seed, q.stand.at, 3) - worth(site, seed, p.stand.at, 3))[0] ?? null
  }
  // By turns, so that no two areas of a night have the same; and a second tree where there is nothing else.
  const turns = (seed & 1) === 0 ? [tree, wire, tree] : [wire, tree, tree]
  for (const next of turns) if ((down === undefined ? 0 : 1) + out.length < onWays(site)) { const one = next(); if (one !== null) out.push(one) }
  return out
}

/** The pens whose fence lies broken, side by side: what is no more of each. Seen by the ground before it, for the pen behind it may lie deep. */
export const penHarm = (site: Site): LandHarm[] => brokenOf(site).flatMap(({ id, box: { min, max } }) => ([
  ['north', { x: min.x, z: min.z }, { x: max.x, z: min.z }, { x: 0, z: -1 }], ['east', { x: max.x, z: min.z }, { x: max.x, z: max.z }, { x: 1, z: 0 }],
  ['south', { x: min.x, z: max.z }, { x: max.x, z: max.z }, { x: 0, z: 1 }], ['west', { x: min.x, z: min.z }, { x: min.x, z: max.z }, { x: -1, z: 0 }],
] as const).map(([side, a, b, out]): LandHarm => ({ id: `pen:${id}:${side}`, what: 'pen', pen: id, a, b, seen: [0.2, 0.5, 0.8].map((t) => add(add(a, scale(sub(b, a), t)), scale(out, HARM.before))) })))

/** What did it, to be seen beside each thing that lies on his ways: the ground torn up by a heavy one at a bridge and a tree, what was dragged along at a wire; on the side of the pen that broke. */
export function marksOf(site: Site, harm: readonly LandHarm[]): LandThing[] {
  const from = brokenOf(site).map((p) => middleOf(p.box)), near = (p: Vec2): number => Math.min(...from.map((q) => distance(p, q)))
  return harm.flatMap((h): LandThing[] => {
    if (h.what === 'pen') return []
    const mid = scale(add(h.a, h.b), 0.5), l = distance(h.a, h.b), u = scale(sub(h.b, h.a), 1 / l), along = h.what === 'bridge' ? u : { x: -u.z, z: u.x }, off = h.what === 'bridge' ? l / 2 + HARM.marks : HARM.marks + 0.8
    const [p, q] = [add(mid, scale(along, off)), add(mid, scale(along, -off))], at = near(p) <= near(q) ? p : q
    return [{ id: `${h.id}:marks`, asset: 'prop.spoor', at, facing: atan2(at.x - mid.x, at.z - mid.z), variant: h.what === 'wire' ? 1 : 3 }]
  })
}
