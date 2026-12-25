/**
 * R377: where they went after the night's last siren (data/tide.ts), laid with the ground: in the last area their trails over his ways to its gate, all one way, a run of wire beside that gate with the bay they went over,
 * and the place one of them stands; on the road to the town their trails along it, till they leave it a little before the town, and what they left lying. What of it is there before the siren stands (the wire) has its body
 * from the first; the rest is seen from then on (breach/tide.ts). Pure, from the level alone.
 */
import type { PrintOf, TideLevel } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'
import { SPECIES } from '../data/species.ts'
import { TIDE } from '../data/tide.ts'
import { collidersIn } from '../geom/colliders.ts'
import * as exact from '../geom/exactMath.ts'
import type { Collider } from '../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { openBetween } from '../ground/sight.ts'
import { fitOf, footingOf, onwardTo, openNear } from '../ground/ways.ts'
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
function trails(level: BreachLevel, kinds: readonly Kind[], at: Vec2, on: Vec2, rng: Rng, many: number): TideLevel['prints'][number][] {
  const side = { x: -on.z, z: on.x }, set = worldOf(level).set, hunts = kinds.filter((k) => !isHeavy(k)), heavy = kinds.filter(isHeavy)
  const open = (p: Vec2): boolean => collidersIn(set, { min: { x: p.x - 0.3, z: p.z - 0.3 }, max: { x: p.x + 0.3, z: p.z + 0.3 } }, (c) => c.blocksMove).length === 0 && !['water', 'thicket'].includes(footingOf(level, p, groundAt(level, p)))
  return Array.from({ length: many }, (_, i) => {
    // Two of a pair beside each other; the third is one of the heavy ones, where there are any out.
    const of = printOf(i === 2 && heavy.length > 0 ? heavy[rng.int(heavy.length)]! : (hunts[rng.int(Math.max(1, hunts.length))] ?? 'velociraptor')), P = TIDE.prints[of]
    const off = TIDE.trails.aside[i % TIDE.trails.aside.length]! + (rng.next() - 0.5) * 0.7, begins = (rng.next() - 0.5) * 3 - (P.count * P.stride) / 2, turns = (rng.next() - 0.5) * 0.16
    const way = unit(add(on, scale(side, turns))), across = { x: -way.z, z: way.x }
    return Array.from({ length: P.count }, (_, k) => {
      const p = add(add(add(at, scale(side, off)), scale(way, begins + k * P.stride)), scale(across, (k % 2 === 0 ? 1 : -1) * P.apart))
      return { at: p, facing: exact.atan2(way.x, way.z) + (k % 2 === 0 ? 1 : -1) * 0.09, of }
    }).filter((p) => open(p.at))
  }).flat()
}

/** The way a person walks from `from` to `to`, a point every few metres; empty where there is none. */
function walked(level: BreachLevel, from: Vec2, to: Vec2): Vec2[] {
  const spot = (p: Vec2): { x: number; z: number; y: number } => ({ x: p.x, z: p.z, y: groundAt(level, p) })
  const out: Vec2[] = [], goal = spot(to)
  for (let p = spot(from), k = 0; k < 160; k++) {
    const on = onwardTo(level, p, goal, 4)
    if (on === null) return []
    if (on.metres < 3 || distance(on.aim, p) < 0.5) break
    out.push({ x: on.aim.x, z: on.aim.z })
    p = on.aim
  }
  return [...out, to]
}

/** The night's last area: which side of its gate the wire stands on, which bay lies flat, and where the one stands. */
function byTheGate(level: BreachLevel, kinds: readonly Kind[], ways: readonly (readonly Vec2[])[]): Pick<TideLevel, 'wire' | 'stands'> {
  const way = level.way!, set = worldOf(level).set, W = TIDE.wire, long = 8
  const free = (a: Vec2, b: Vec2, room: number): boolean => collidersIn(set, { min: { x: Math.min(a.x, b.x) - room, z: Math.min(a.z, b.z) - room }, max: { x: Math.max(a.x, b.x) + room, z: Math.max(a.z, b.z) + room } }, (c) => c.blocksMove && !/^(way:gate|seen:way:gate)/.test(c.id)).length === 0
  const fit = fitOf(kinds.includes('dilophosaurus') ? 'dilophosaurus' : 'velociraptor'), tried: { readonly found: Pick<TideLevel, 'wire' | 'stands'>; readonly score: number }[] = []
  for (const hand of [1, -1]) {
    const bays: { at: Vec2; facing: number }[] = []
    for (let i = 0; i < W.bays; i++) {
      const a = fromGateFrame(way, hand * (W.from + i * long), 0), b = fromGateFrame(way, hand * (W.from + (i + 1) * long), 0)
      if (!free(a, b, W.clear)) break
      const at = scale(add(a, b), 0.5), u = sub(b, a)
      bays.push({ at, facing: exact.atan2(-u.z, u.x) })
    }
    if (bays.length === 0) continue
    // Past the bay they went over the ground is open for some strides, and so it is before it.
    const over = [0, 1].find((i) => i < bays.length && free(fromGateFrame(way, hand * (W.from + (i + 0.5) * long), 4), fromGateFrame(way, hand * (W.from + (i + 0.5) * long), 1.5), 0.4) && free(fromGateFrame(way, hand * (W.from + (i + 0.5) * long), -8), fromGateFrame(way, hand * (W.from + (i + 0.5) * long), -1.5), 0.4)) ?? 0
    const mid = W.from + (over + 0.5) * long, beyond = (m: number, aside: number): Vec2 => fromGateFrame(way, hand * (mid + aside), -m)
    const from = ways.map((w) => w.find((_, i) => { const left = metresOf(w.slice(i)); return left < 33 && left > 20 })).filter((p): p is Vec2 => p !== undefined)
    for (const [aside, before] of TIDE.one.stands) {
      const want = fromGateFrame(way, hand * aside, before), at = openNear(level, fit, { ...want, y: groundAt(level, want) }, 2)
      if (at === null || !free(at, at, 0.8) || Math.abs(at.y - groundAt(level, way.town.gate.at)) > 1.4) continue
      // Seen by whoever comes by any of the ways, and as near its place as may be.
      const seen = from.filter((p) => openBetween(level, p, at, 1.4)).length
      tried.push({ found: { wire: { bays, over }, stands: { at: { x: at.x, z: at.z }, goes: [beyond(-1.6, 0), beyond(3, 0.4), beyond(16, 5), beyond(TIDE.one.beyond, 16)] } }, score: seen * 10 - distance(at, want) - TIDE.one.stands.findIndex((x) => x[0] === aside) })
    }
    tried.push({ found: { wire: { bays, over } }, score: bays.length - 100 })
  }
  return tried.sort((a, b) => b.score - a.score)[0]?.found ?? {}
}

/** What the last area has of it: for a level whose siren is the last (`nobody`), once its ways are laid. */
export function withTide(level: BreachLevel): BreachLevel {
  const { way, rooms } = level, room = rooms?.find((r) => r.siren === 'nobody')
  if (way === undefined || room === undefined || level.land === undefined) return level
  const gate = way.town.gate.at, kinds = kindsOf(level), rng = createRng(level.seed).fork('tide'), T = TIDE.trails
  const ways = room.hatches.map((h) => walked(level, h.at, way.town.at)).filter((w) => w.length > 1)
  const found = byTheGate(level, kinds, ways), at: { readonly at: Vec2; readonly on: Vec2; readonly left: number }[] = []
  const put = (line: readonly Vec2[], s: number): void => {
    const q = pointAlong(line, s)
    if (s > 0 && at.every((p) => distance(p.at, q.at) > T.apart)) at.push({ at: q.at, on: q.along, left: metresOf(line) - s })
  }
  // From the gate back along each way, the ground they have in common once; and one a little past the gate of each pen he may come up in.
  for (const w of ways) for (const m of T.fromGate) if (metresOf(w) - m > T.fromLid) put(w, metresOf(w) - m)
  room.hatches.forEach((h, i) => { const w = ways[i]; if (w !== undefined) put(w, offLine(w, h.gate.at).along + T.fromLid) })
  const prints = at.flatMap((p) => trails(level, kinds, p.at, p.on, rng, p.left < 60 ? 3 : 1 + rng.int(3)))
  // The last of them leave his way for the wire, and lie beyond it.
  const { wire, stands } = found
  if (wire !== undefined) {
    const mid = wire.bays[wire.over]!.at, out = unit(sub(fromGateFrame(way, 0, -1), fromGateFrame(way, 0, 0))), before = add(mid, scale(out, -4)), from = way.town.at, to = unit(sub(before, from))
    if (distance(from, before) > 6) prints.push(...trails(level, kinds, add(from, scale(to, distance(from, before) * 0.55)), to, rng, 2))
    prints.push(...trails(level, kinds, before, out, rng, 3), ...trails(level, kinds, add(mid, scale(out, 5)), out, rng, 2))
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
  const prints = places.filter((s) => s < leaves - 8).flatMap((s) => { const q = pointAlong(line, s); return trails(level, kinds, q.at, q.along, rng, 2 + rng.int(2)) })
  const turn = pointAlong(line, leaves), side = scale({ x: -turn.along.z, z: turn.along.x }, hand), off = unit(add(scale(turn.along, 0.45), side))
  prints.push(...trails(level, kinds, turn.at, unit(add(turn.along, scale(side, 0.5))), rng, 3), ...R.aside.flatMap((m) => trails(level, kinds, add(turn.at, scale(off, m)), off, rng, m < 25 ? 3 : 2)))
  const tide: TideLevel = { prints, left: [], way: [...line.filter((p) => offLine(line, p).along < leaves), turn.at, add(turn.at, scale(off, 60)), add(turn.at, scale(off, 220))], kinds }
  return { ...level, tide }
}
