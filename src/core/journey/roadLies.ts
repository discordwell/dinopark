/**
 * How a road lies (R340, R437; docs/design/12 section 4): its gates, its fork, its bends, the river it crosses and the roads that leave it and are shut, from its spec alone. It turns as the printed map
 * has it (asPrinted.ts); between two corners it bends a little, by its seed. Pure.
 */
import type { Goal, RoadEnd, RoadSpec, StubBy } from '../../contract/journey.ts'
import { AS_PRINTED as A, ROAD_LIES } from '../data/journey.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { createRng, type Rng } from '../rng.ts'
import { shapeOf, type Laid } from './asPrinted.ts'
import { laidByChance } from './byChance.ts'
import { wayBetween } from './isleWays.ts'
import { evenly, metresOf, offLine, unit, yawAlong } from './roadLine.ts'
import { bridgesOf, riverAcross } from './roadRiver.ts'
import { stubsOn } from './roadStubs.ts'

export { ROAD_GROUND } from './asPrinted.ts'

/** Metres along an arm on the ground, and the metres along its printed way they stand for, corner by corner from the gate he comes out of to the arm's own. */
export type Print = readonly (readonly [ground: number, paper: number])[]

/** A road of the paper's that leaves this one and leads nowhere he can go tonight: on which arm and how far along it, where it leaves its middle, the way it goes, how far to where it is shut; the place its board names; and what shuts it. */
export interface Stub { readonly arm: number; readonly along: number; readonly at: Vec2; readonly out: Vec2; readonly far: number; readonly to: Goal; readonly by: StubBy }

export interface Lies {
  readonly ends: readonly RoadEnd[]
  readonly fork: Vec2 | null
  /** Each arm from the gate he comes out of, a point every few metres. */
  readonly lines: readonly (readonly Vec2[])[]
  /** R437: how each of them goes with its printed way; absent, by length alone: a road begun before it. */
  readonly prints?: readonly Print[]
  /** R437: the roads that leave it and are shut tonight. */
  readonly stubs: readonly Stub[]
  /** The river's bed, from one edge of the ground to another; it runs under every arm. */
  readonly river: readonly Vec2[]
  /** Where it runs under them. */
  readonly bridges: readonly { readonly at: Vec2; readonly along: Vec2 }[]
}

const across = (v: Vec2): Vec2 => ({ x: -v.z, z: v.x })

/** A straight part between two corners with small bends in it, by turns to either hand: what lies between its ends. */
function bending(rng: Rng, a: Vec2, b: Vec2): Vec2[] {
  const long = distance(a, b), u = unit(sub(b, a)), n = Math.floor(long / A.bends.every)
  let hand = rng.next() < 0.5 ? 1 : -1
  return Array.from({ length: n }, (_, i) => {
    const off = (A.bends.off[0] + (A.bends.off[1] - A.bends.off[0]) * rng.next()) * hand
    hand = -hand
    return add(add(a, scale(u, (long * (i + 0.5 + 0.24 * (rng.next() - 0.5))) / n)), scale(across(u), off))
  })
}

/** A part of a road through its corners. */
const through = (rng: Rng, corners: readonly Vec2[]): Vec2[] => corners.flatMap((c, i) => (i === 0 ? [c] : [...bending(rng, corners[i - 1]!, c), c]))

export function roadLies(spec: RoadSpec): Lies {
  if (spec.byChance === true) return laidByChance(spec)
  const rng = createRng(spec.seed).fork('road'), ways = spec.to.map((to) => wayBetween(spec.from, to)), { start, trunk, arms } = shapeOf(spec.from, spec.to, ways)
  const ends: RoadEnd[] = [{ at: start.at, yaw: yawAlong(start.inward), to: null }, ...arms.map((a, i): RoadEnd => ({ at: a.corners.at(-1)!.at, yaw: yawAlong(a.inward), to: spec.to[i]! }))]
  const fork = trunk.at(-1)?.at ?? null, out = add(start.at, scale(start.inward, A.square_))
  const before = fork === null ? [] : [start.at, ...through(rng.fork('trunk'), [out, ...trunk.map((c) => c.at)])]
  const lines = arms.map((a, i) => {
    const r = rng.fork(`arm:${i}`), gate = a.corners.at(-1)!.at, into = add(gate, scale(a.inward, A.square_)), own = [...a.corners.slice(0, -1).map((c) => c.at), into]
    if (fork === null) return evenly([start.at, ...through(r, [out, ...own]), gate], 4)
    // It leaves the fork by a bend no wider than a jeep needs, so that it goes through the fork and not past it.
    const near = (to: Vec2): Vec2 => add(fork, scale(unit(sub(to, fork)), Math.min(A.fork.bend, distance(fork, to) * 0.45))), last = before.at(-2)!
    return evenly([...before.slice(0, -1), near(last), fork, near(own[0]!), ...through(r, [near(own[0]!), ...own]).slice(1), gate], 4)
  })
  const prints = lines.map((line, i) => printOf(line, [start, ...trunk, ...arms[i]!.corners]))
  // Before the fork, or in the middle of a road that has none, so that whoever goes along it crosses it once.
  const first = lines[0]!, parts = fork === null ? null : offLine(first, fork).along, corners = [...prints[0]!.slice(1, -1).map(([m]) => m)]
  const river = riverAcross(rng.fork('river'), lines, corners, parts === null ? metresOf(first) * 0.5 : parts * 0.58, ends.map((e) => e.at))
  const laid = { ends, fork, lines, prints, river, bridges: bridgesOf(lines, river) }
  return { ...laid, stubs: stubsOn(spec, laid, ways) }
}

/** Where each corner came to lie along the line as it is rounded, with the paper's metres it stands for. */
function printOf(line: readonly Vec2[], corners: readonly Laid[]): Print {
  const out: [number, number][] = [[0, 0]], long = metresOf(line)
  for (const c of corners.slice(1, -1)) { const { along } = offLine(line, c.at); if (along > out.at(-1)![0] + 4 && along < long - 4) out.push([along, c.m]) }
  return [...out, [long, corners.at(-1)!.m]]
}

/** The metres of the paper's way that a place along an arm stands for, and the other way round. */
const between = (print: Print, m: number, from: 0 | 1): number => {
  const to = from === 0 ? 1 : 0
  let i = 1
  while (i + 1 < print.length && print[i]![from] < m) i++
  const [a, b] = [print[i - 1]!, print[i]!]
  return a[to] + ((m - a[from]) / Math.max(1e-6, b[from] - a[from])) * (b[to] - a[to])
}
export const onPaper = (print: Print, ground: number): number => between(print, ground, 0)
export const onTheGround = (print: Print, paper: number): number => between(print, paper, 1)
