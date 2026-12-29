/**
 * How a road lies (R340, R437; docs/design/12 section 4): its gates, its fork, its bends, the river it crosses and the roads that leave it and are shut, from its spec alone. It turns as the printed map
 * has it (asPrinted.ts); between two corners it bends a little, by its seed. Pure.
 */
import type { RoadEnd, RoadSpec, RoadStub } from '../../contract/journey.ts'
import { AS_PRINTED as A, ROAD_LIES } from '../data/journey.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import type { Print } from '../paper/print.ts'
import { createRng, type Rng } from '../rng.ts'
import { shapeOf, type Laid } from './asPrinted.ts'
import { laidByChance } from './byChance.ts'
import { wayBetween } from './place.ts'
import { evenly, metresOf, offLine, unit, yawAlong } from './roadLine.ts'
import { bridgesOf, riverAcross } from './roadRiver.ts'
import { stubsOn } from './roadStubs.ts'

export { ROAD_GROUND } from './asPrinted.ts'

/** A road of the paper's that leaves this one and leads nowhere he can go tonight: on which arm, and how far along it. */
export interface Stub extends RoadStub { readonly arm: number; readonly along: number }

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

/** To which hand one turns at `b` on the way from `a` to `c`. */
const handAt = (a: Vec2, b: Vec2, c: Vec2): 1 | -1 => ((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x) >= 0 ? 1 : -1)

/**
 * A part of a road through its corners, with small bends between them by turns to either hand. Those next to a corner lie to the hand to which it turns: so it is felt as the turn it is, and nothing before it
 * looks like one. `sets`: to which hand it leans as it sets out.
 */
function through(rng: Rng, corners: readonly Vec2[], sets: 1 | -1 | null = null): Vec2[] {
  return corners.flatMap((b, i) => {
    if (i === 0) return [b]
    const a = corners[i - 1]!, long = distance(a, b), u = unit(sub(b, a)), n = Math.floor(long / A.bends.every), any = rng.next() < 0.5 ? 1 as const : -1 as const
    const first = i > 1 ? handAt(corners[i - 2]!, a, b) : sets, last = i + 1 < corners.length ? handAt(a, b, corners[i + 1]!) : null
    const mids = Array.from({ length: n }, (_, k): Vec2 => {
      const hand = k === 0 && i === 1 && sets !== null ? sets : k === n - 1 && last !== null ? last : k === 0 && first !== null ? first : (k % 2 === 0 ? 1 : -1) * (first ?? any), off = (A.bends.off[0] + (A.bends.off[1] - A.bends.off[0]) * rng.next()) * hand
      return add(add(a, scale(u, (long * (k + 0.5 + 0.24 * (rng.next() - 0.5))) / n)), scale(across(u), off))
    })
    return [...mids, b]
  })
}

export function roadLies(spec: RoadSpec): Lies {
  if (spec.byChance === true) return laidByChance(spec)
  const ways = spec.to.map((to) => wayBetween(spec, to)), shape = shapeOf(spec.from, spec.to, ways, spec.laidBy === undefined)
  // One there is no room for lies as roads did before, and the ring goes along it by length: a night is never without its road.
  if (shape === null) return laidByChance(spec)
  const rng = createRng(spec.seed).fork('road'), { start, trunk, arms } = shape
  const ends: RoadEnd[] = [{ at: start.at, yaw: yawAlong(start.inward), to: null }, ...arms.map((a, i): RoadEnd => ({ at: a.corners.at(-1)!.at, yaw: yawAlong(a.inward), to: spec.to[i]! }))]
  const fork = trunk.at(-1)?.at ?? null, out = add(start.at, scale(start.inward, A.square_))
  const before = fork === null ? [] : [start.at, ...through(rng.fork('trunk'), [out, ...trunk.map((c) => c.at)])]
  const lines = arms.map((a, i) => {
    const r = rng.fork(`arm:${i}`), gate = a.corners.at(-1)!.at, into = add(gate, scale(a.inward, A.square_)), own = [...a.corners.slice(0, -1).map((c) => c.at), into]
    if (fork === null) return evenly([start.at, ...through(r, [out, ...own]), gate], 4)
    // It leaves the fork by a bend no wider than a jeep needs, so that it goes through the fork and not past it.
    const near = (to: Vec2): Vec2 => add(fork, scale(unit(sub(to, fork)), Math.min(A.fork.bend, distance(fork, to) * 0.45))), last = before.at(-2)!
    // The outermost arms lean away from the others.
    const others = arms.flatMap((o, k) => (k === i ? [] : [handAt(own[0]!, fork, add(fork, sub(fork, o.corners[0]!.at)))])), away = others.every((h) => h === 1) ? -1 : others.every((h) => h === -1) ? 1 : null
    // Up to where the arms begin to part it is one road, point for point: laid out for each arm in steps of its own they lay some millimetres apart, and which arm a thing by it was on went by chance.
    return [...evenly([...before.slice(0, -1), near(last)], 4), ...evenly([near(last), fork, near(own[0]!), ...through(r, [near(own[0]!), ...own], away).slice(1), gate], 4).slice(1)]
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
