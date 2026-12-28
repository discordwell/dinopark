/** The printed ways of the island between its areas' halts (data/isleRoads.ts), and what leaves them on the way. Pure. */
import type { Goal, PrintedRoad } from '../../contract/journey.ts'
import { KINDS, TOWN } from '../data/areas.ts'
import { haltAt, isleRoads } from '../data/isleRoads.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { alongRoads } from '../paper/isle.ts'
import { metresOf } from './roadLine.ts'

/** The plan's roads, with those of these zones that have a place of their own (R449). */
const roadsTo = (goals: readonly Goal[]): readonly (readonly Vec2[])[] => isleRoads(goals).map((l) => l.map(([x, z]) => ({ x, z })))
export const haltOf = (g: Goal): Vec2 => (g === 'town' ? { x: TOWN.x - 160, z: TOWN.z } : { x: haltAt(g)[0], z: haltAt(g)[1] })
/** The way by the island's roads from one area's halt to another's, or to the town. */
export const wayBetween = (from: Goal, to: Goal): readonly Vec2[] => alongRoads(roadsTo([from, to]), haltOf(from), haltOf(to))

/** So much of a road that leaves is what he strikes out on the paper, metres of the island. */
const SHOWN = 130
const PLAN: readonly Goal[] = [...KINDS, 'town']
const headed = (from: Vec2, to: Vec2): number => { const d = sub(to, from); return exact.atan2(d.z, d.x) }
const apart = (a: number, b: number): number => { const d = a - b; return Math.abs(exact.atan2(exact.sin(d), exact.cos(d))) }

/** A road that leaves a printed way and that none of `ways` takes: where, metres along the way, how it goes off (radians from east to south), and how the way itself comes to that place and goes on; the places it leads to, the nearest first (`to`); and the first of it as it is printed. */
export interface Branch { readonly m: number; readonly way: number; readonly goes: number; readonly comes: number; readonly on: number; readonly to: Goal; readonly leads: readonly Goal[]; readonly printed: PrintedRoad }

/** Every road that leaves any of the ways between their ends and that none of them takes, with the nearest gate it leads to; `goals`: the places the ways go between. */
export function branchesOf(ways: readonly (readonly Vec2[])[], goals: readonly Goal[]): readonly Branch[] {
  const out: Branch[] = [], known = new Set<string>(), roads = roadsTo(goals)
  // The steps the ways take, from any place of theirs: a road that one of them goes along is none that is shut.
  const taken = (p: Vec2, a: number): boolean => ways.some((w) => w.some((q, i) => distance(p, q) < 0.5 && [w[i - 1], w[i + 1]].some((o) => o !== undefined && apart(headed(p, o), a) < 0.1)))
  ways.forEach((way, k) => way.forEach((p, i) => {
    if (i === 0 || i === way.length - 1 || known.has(`${p.x},${p.z}`)) return
    known.add(`${p.x},${p.z}`)
    const goes = roads.flatMap((r) => r.flatMap((q, n): number[] => {
      const next = r[n + 1]
      if (distance(p, q) < 0.5) return [r[n - 1], next].flatMap((o) => (o === undefined ? [] : [headed(p, o)]))
      return next !== undefined && distance(p, next) >= 0.5 && Math.abs(distance(q, p) + distance(p, next) - distance(q, next)) < 0.5 ? [headed(p, q), headed(p, next)] : []
    })).filter((a, n, all) => !taken(p, a) && all.findIndex((b) => apart(a, b) < 0.1) === n)
    for (const a of goes) {
      const all = PLAN.map((to) => ({ to, by: alongRoads(roads, p, haltOf(to)) })).filter(({ by }) => by.length > 1 && distance(by[0]!, p) < 0.5 && apart(headed(by[0]!, by[1]!), a) < 0.1).sort((x, y) => metresOf(x.by) - metresOf(y.by)), near = all[0]
      if (near !== undefined) out.push({ m: metresOf(way.slice(0, i + 1)), way: k, goes: a, comes: headed(way[i - 1]!, p), on: headed(p, way[i + 1]!), to: near.to, leads: all.map((g) => g.to), printed: { from: p, to: add(p, scale(sub(near.by[1]!, p), Math.min(1, SHOWN / distance(p, near.by[1]!)))) } })
    }
  }))
  return out
}
