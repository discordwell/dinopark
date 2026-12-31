/**
 * R377: where they went after the last of the night's sensors (data/tide.ts), laid with the ground: in the last area their trails over his ways to its gate, all one way, a run of wire beside that gate with the bay they went over,
 * and the place one of them stands; on the road to the town their trails along it, till they leave it a little before the town, and what they left lying. What of it is there before the last sensor is out (the wire) has its body
 * from the first; the rest is seen from then on (breach/tide.ts). Pure, from the level alone.
 */
import { onFoot } from '../breach/roomPlace.ts'
import type { PrintOf, TideLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'
import { SPECIES } from '../data/species.ts'
import { TIDE } from '../data/tide.ts'
import { collidersIn } from '../geom/colliders.ts'
import * as exact from '../geom/exactMath.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { openBetween } from '../ground/sight.ts'
import { BY_THE_WAYS, fitOf, footingOf, onwardTo, openNear, type Gait } from '../ground/ways.ts'
import { groundAt, worldOf } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { createRng, type Rng } from '../rng.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { metresOf, offLine, pointAlong, unit } from './roadLine.ts'

type Kind = SpeciesId | PackSpecies
const printOf = (kind: Kind): PrintOf => (kind === 'velociraptor' ? 'raptor' : kind === 'dilophosaurus' ? 'crested' : kind === 'tyrannosaurus' ? 'king' : 'heavy')

/** Who hunts on this ground, the commonest first, and then its heavy ones, those that are out of their pens. */
function kindsOf(level: BreachLevel): readonly Kind[] {
  const n = new Map<Kind, number>()
  for (const p of level.packs) if (p.species !== 'compy') n.set(p.species, (n.get(p.species) ?? 0) + 1)
  const heavy = level.animals.filter((a) => a.state !== 'held' && a.away !== true && ['large', 'gentle'].includes(SPECIES[a.species].breach.role.kind) && !n.has(a.species)).map((a): Kind => a.species)
  return [...[...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k]) => k), ...new Set([...(level.bigOne === undefined || n.has(level.bigOne.species) ? [] : [level.bigOne.species]), ...heavy])]
}
const isHeavy = (k: Kind): boolean => k !== 'velociraptor' && k !== 'dilophosaurus'

/** Trails side by side across a place, `on` the way they went (a unit step): the prints that fall on open ground. */
function trails(level: BreachLevel, kinds: readonly Kind[], at: Vec2, on: Vec2, rng: Rng, many: number, trodden = 0): TideLevel['prints'][number][] {
  const side = { x: -on.z, z: on.x }, set = worldOf(level).set, hunts = kinds.filter((k) => !isHeavy(k)), heavy = kinds.filter(isHeavy)
  const open = (p: Vec2): boolean => collidersIn(set, { min: { x: p.x - 0.3, z: p.z - 0.3 }, max: { x: p.x + 0.3, z: p.z + 0.3 } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance > 0.2 || (c.band !== undefined && (c.band.from > groundAt(level, p) + 0.5 || c.band.to < groundAt(level, p) + 0.1))) && !['water', 'thicket'].includes(footingOf(level, p, groundAt(level, p)))
  // Where most of them went the ground itself is trodden up, a piece of it after another.
  const M = TIDE.prints.many, ground = Array.from({ length: trodden }, (_, k) => {
    const p = add(add(at, scale(on, (k - (trodden - 1) / 2) * M.stride)), scale(side, (rng.next() - 0.5) * 2 * M.apart))
    return { at: p, facing: exact.atan2(on.x, on.z) + (rng.next() - 0.5) * 0.2, of: 'many' as const }
  }).filter((p) => open(p.at))
  return [...ground, ...Array.from({ length: many }, (_, i) => {
    // Two of a pair beside each other; the third is one of the heavy ones, where there are any out.
    const of = printOf(i === 2 && heavy.length > 0 ? heavy[rng.int(heavy.length)]! : (hunts[rng.int(Math.max(1, hunts.length))] ?? 'velociraptor')), P = TIDE.prints[of]
    const off = TIDE.trails.aside[i % TIDE.trails.aside.length]! + (rng.next() - 0.5) * 0.7, begins = (rng.next() - 0.5) * 3 - (P.count * P.stride) / 2, turns = (rng.next() - 0.5) * 0.16
    const way = unit(add(on, scale(side, turns))), across = { x: -way.z, z: way.x }
    return Array.from({ length: P.count }, (_, k) => {
      const p = add(add(add(at, scale(side, off)), scale(way, begins + k * P.stride)), scale(across, (k % 2 === 0 ? 1 : -1) * P.apart))
      return { at: p, facing: exact.atan2(way.x, way.z) + (k % 2 === 0 ? 1 : -1) * 0.09, of }
    }).filter((p) => open(p.at))
  }).flat()]
}

/** The way a person walks from `from` to `to`, a point every few metres; empty where there is none. */
export function walked(level: BreachLevel, from: Vec2, to: Vec2, by: Gait = BY_THE_WAYS): Vec2[] {
  const spot = (p: Vec2): { x: number; z: number; y: number } => ({ x: p.x, z: p.z, y: groundAt(level, p) })
  const out: Vec2[] = [], goal = spot(to)
  for (let p = spot(from), k = 0; k < 260; k++) {
    const on = onwardTo(level, p, goal, 10, by)
    if (on === null) return []
    if (on.metres < 3 || distance(on.aim, p) < 0.5) break
    out.push({ x: on.aim.x, z: on.aim.z })
    p = on.aim
  }
  return [...out, to]
}

/** Which thing of the land a body is of: its id there; null: it is none of the land's own. */
const ofTheLand = (id: string): string | null => (/^(seen:)?land:(?!lamp)/.test(id) ? id.replace(/^(seen:)?land:(thing:)?/, '').split('#')[0]! : null)
interface Site { readonly found: Pick<TideLevel, 'wire' | 'stands'>; readonly clears: ReadonlySet<string>; readonly score: number }

/** The night's last area: which side of its gate the wire stands on, which bay lies flat, where the one stands, and what of the land's own planting and furniture makes room for both. */
function byTheGate(level: BreachLevel, kinds: readonly Kind[], ways: readonly (readonly Vec2[])[]): Site {
  const way = level.way!, set = worldOf(level).set, W = TIDE.wire, long = 8, gateY = groundAt(level, way.town.gate.at)
  /** What stands in a strip, by the land's ids; null: something that stays. */
  const inTheWay = (a: Vec2, b: Vec2, room: number): ReadonlySet<string> | null => {
    const out = new Set<string>()
    for (const c of collidersIn(set, { min: { x: Math.min(a.x, b.x) - room, z: Math.min(a.z, b.z) - room }, max: { x: Math.max(a.x, b.x) + room, z: Math.max(a.z, b.z) + room } }, (c) => c.blocksMove && !/^(way:(gate|wall)|seen:way:gate)/.test(c.id))) {
      const id = ofTheLand(c.id)
      if (id === null) return null
      out.add(id)
    }
    return out
  }
  const fit = fitOf(kinds.includes('dilophosaurus') ? 'dilophosaurus' : 'velociraptor'), tried: Site[] = [], walls = level.geometry.colliders.filter((c) => c.id.startsWith('way:wall:'))
  for (const hand of [1, -1]) {
    const at = (across: number, out: number): Vec2 => fromGateFrame(way, hand * across, out), bays: { at: Vec2; facing: number }[] = [], clears = new Set<string>()
    for (let i = 0; i < W.bays; i++) {
      const [a, b] = [at(W.from + i * long, 0), at(W.from + (i + 1) * long, 0)], has = inTheWay(a, b, W.clear)
      if (has === null || (i > 0 && has.size > 2)) break
      for (const id of has) clears.add(id)
      const u = sub(b, a)
      bays.push({ at: scale(add(a, b), 0.5), facing: exact.atan2(-u.z, u.x) })
    }
    const over = Math.min(1, bays.length - 1), mid = W.from + (Math.max(0, over) + 0.5) * long, goes = [at(mid, 2), at(mid, -3), at(mid + 4, -16), at(mid + 14, -TIDE.one.beyond)]
    // 597: the gate stands in a wall. On the hand where that runs across their way out they did not go.
    if (goes.slice(1).some((q, i) => walls.some((c) => { const p = goes[i]!, n = Math.ceil(distance(p, q)); return Array.from({ length: n + 1 }, (_, k) => add(p, scale(sub(q, p), k / n))).some((v) => signedDistance(c.shape, v).distance < 0.6) }))) continue
    // Some strides open before it and behind it, for who goes over.
    const run = bays.length === 0 ? null : inTheWay(at(mid, 5), at(mid, -6), 0.5)
    for (const id of run ?? []) clears.add(id)
    const wire = bays.length === 0 ? {} : { wire: { bays, over } }, from: Vec2[] = []
    for (const w of ways) for (const m of [36, 30, 24, 18]) if (metresOf(w) > m) { const q = pointAlong(w, metresOf(w) - m).at; if (from.every((p) => distance(p, q) > 3)) from.push(q) }
    for (const aside of TIDE.one.stands.aside) for (const before of TIDE.one.stands.before) {
      const want = at(aside, before), its = inTheWay(want, want, 1), spot = its === null || its.size > 2 ? null : its.size > 0 ? { ...want, y: groundAt(level, want) } : openNear(level, fit, { ...want, y: groundAt(level, want) }, 1.6)
      if (its === null || spot === null || Math.abs(spot.y - gateY) > 2.6) continue
      // Seen by whoever comes by any of the ways, its legs too, the sooner the better: best of all up on the bank, black before the sky.
      const seen = from.reduce((n, p) => n + (openBetween(level, p, spot, 2.2) ? 0.4 : 0) + (openBetween(level, p, spot, 0.9) ? 0.6 : 0), 0) / Math.max(1, from.length)
      tried.push({ found: { ...wire, stands: { at: { x: spot.x, z: spot.z }, goes } }, clears: new Set([...clears, ...its]), score: seen * 14 + Math.max(-1, Math.min(2, spot.y - gateY)) + bays.length * 1.5 - (clears.size + its.size) * 0.5 - Math.abs(aside - 10) * 0.15 - Math.abs(before - 12) * 0.12 })
    }
    if (bays.length > 0) tried.push({ found: wire, clears, score: bays.length - 100 })
  }
  return tried.sort((a, b) => b.score - a.score)[0] ?? { found: {}, clears: new Set(), score: 0 }
}

/** The ground without those things of the land's own. */
function without(level: BreachLevel, clears: ReadonlySet<string>): BreachLevel {
  if (clears.size === 0 || level.land === undefined) return level
  const { land } = level
  return { ...level, land: { ...land, stands: land.stands.filter((s) => !clears.has(s.id)), things: land.things.filter((t) => !clears.has(t.id)) }, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => { const id = ofTheLand(c.id); return id === null || !clears.has(id) }) } }
}

/** What the last area has of it: for a level whose sensor is the last (`nobody`), once its ways are laid. */
export function withTide(given: BreachLevel, by: Gait = BY_THE_WAYS): BreachLevel {
  const { way, rooms } = given, room = rooms?.find((r) => r.silence === 'nobody')
  if (way === undefined || room === undefined || given.land === undefined) return given
  const gate = way.town.gate.at, kinds = kindsOf(given), rng = createRng(given.seed).fork('tide'), T = TIDE.trails
  // From outside the keeper's gate of each pen; what lies within it is that pen's own.
  const ways = room.pens.map((h) => { const out = walked(given, onFoot(h).outside, way.town.at, by); return out.length > 1 ? out : walked(given, h.gate.inside, way.town.at, by) })
  const { found, clears } = byTheGate(given, kinds, ways.filter((w) => w.length > 1)), level = without(given, clears), at: { readonly at: Vec2; readonly on: Vec2; readonly left: number }[] = []
  const put = (line: readonly Vec2[], s: number): void => {
    const q = pointAlong(line, s)
    if (s > 0 && at.every((p) => distance(p.at, q.at) > T.apart)) at.push({ at: q.at, on: q.along, left: metresOf(line) - s })
  }
  // From the gate back along each way, the ground they have in common once; and one a little past the gate of each pen he may come up in.
  for (const w of ways) if (w.length > 1) for (const m of T.fromGate) if (metresOf(w) - m > T.fromLid) put(w, metresOf(w) - m)
  room.pens.forEach((_, i) => { const w = ways[i]!; if (w.length > 1) put(w, Math.min(metresOf(w) * 0.5, T.fromLid)) })

  const prints = at.flatMap((p) => trails(level, kinds, p.at, p.on, rng, p.left < 60 ? 2 : 1, p.left < 60 ? 4 : p.left < 140 ? 3 : 2))
  // The last of them leave his way for the wire, and lie beyond it.
  const { wire, stands } = found
  if (wire !== undefined) {
    const mid = wire.bays[wire.over]!.at, out = unit(sub(fromGateFrame(way, 0, -1), fromGateFrame(way, 0, 0))), before = add(mid, scale(out, -4)), from = way.town.at, to = unit(sub(before, from))
    if (distance(from, before) > 6) prints.push(...trails(level, kinds, add(from, scale(to, distance(from, before) * 0.55)), to, rng, 2))
    prints.push(...trails(level, kinds, before, out, rng, 3, 4), ...trails(level, kinds, add(mid, scale(out, 5)), out, rng, 2, 2))
  }
  const middle = room.mast.at, goes = unit(sub(fromGateFrame(way, 0, -1), fromGateFrame(way, 0, 0)))
  const tide: TideLevel = { prints, left: [], way: [middle, gate, add(gate, scale(goes, 300))], kinds, ...(wire === undefined ? {} : { wire }), ...(stands === undefined ? {} : { stands }) }
  const bodies = (wire?.bays ?? []).map((b, i): Collider => {
    const u = { x: exact.cos(b.facing) * 4, z: -exact.sin(b.facing) * 4 }, y = groundAt(level, b.at)
    return { id: wireBay(i), shape: { kind: 'wall', a: sub(b.at, u), b: add(b.at, u), thickness: 0.3 }, blocksMove: true, blocksSight: false, band: { from: y - 1.5, to: y + 2.9 } }
  })
  return { ...level, tide, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...bodies] } }
}
/** The body of a bay of the wire by the gate. */
export const wireBay = (i: number): string => `tide:wire:${i}`

/** The road to the town with their trail on it. */
export function tideOnRoad(level: BreachLevel): BreachLevel {
  const { road } = level
  if (road === undefined || !road.spec.to.includes('town') || level.land === undefined) return level
  const line = road.lines[road.spec.to.indexOf('town')]!, long = metresOf(line), kinds = kindsOf(level), rng = createRng(level.seed).fork('tide'), T = TIDE.trails, R = TIDE.road
  const huts = level.stations.map((s) => offLine(line, cellCentreWorld(s.cell, level.cellWorldMetres))), leaves = long - R.leaves
  // They leave it on the side where no hut stands near.
  const hand = huts.some((h) => h.hand === 1 && Math.abs(h.along - leaves) < 70) ? -1 : huts.some((h) => h.hand === -1 && Math.abs(h.along - leaves) < 70) ? 1 : rng.next() < 0.5 ? 1 : -1
  const places: number[] = [...T.onRoad]
  for (let s = T.onRoad.at(-1)! + T.roadEvery; s < leaves - 8; s += T.roadEvery * (0.75 + 0.5 * rng.next())) places.push(s)
  const prints = places.filter((s) => s < leaves - 8).flatMap((s) => { const q = pointAlong(line, s); return trails(level, kinds, q.at, q.along, rng, 1 + rng.int(2), 2 + rng.int(3)) })
  const turn = pointAlong(line, leaves), side = scale({ x: -turn.along.z, z: turn.along.x }, hand), off = unit(add(scale(turn.along, 0.45), side))
  prints.push(...trails(level, kinds, turn.at, unit(add(turn.along, scale(side, 0.5))), rng, 3, 4), ...R.aside.flatMap((m) => trails(level, kinds, add(turn.at, scale(off, m)), off, rng, m < 25 ? 3 : 2, m < 40 ? 3 : 1)))
  const set = worldOf(level).set, L = TIDE.left, left = (['kill', 'toy'] as const).flatMap((what): TideLevel['left'][number][] => {
    const room = L[what].room
    for (const share of L[what].at) for (const aside of L[what].aside) {
      const q = pointAlong(line, leaves * share), at = add(q.at, scale({ x: -q.along.z, z: q.along.x }, aside))
      if (huts.every((h) => Math.abs(h.along - leaves * share) > 22) && collidersIn(set, { min: { x: at.x - room, z: at.z - room }, max: { x: at.x + room, z: at.z + room } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, at).distance > room)) return [{ what, at, facing: exact.atan2(q.along.x, q.along.z) + (rng.next() - 0.5) * 1.6 }]
    }
    return []
  })
  const bodies = left.filter((x) => x.what === 'kill').map((x): Collider => { const y = groundAt(level, x.at); return { id: 'tide:kill', shape: { kind: 'circle', center: x.at, radius: L.kill.radius }, blocksMove: true, blocksSight: false, band: { from: y - 0.5, to: y + L.kill.high } } })
  const tide: TideLevel = { prints, left, way: [...line.filter((p) => offLine(line, p).along < leaves), turn.at, add(turn.at, scale(off, 60)), add(turn.at, scale(off, 220))], kinds }
  return { ...level, tide, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...bodies] } }
}
