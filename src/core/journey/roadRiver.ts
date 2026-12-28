/** The river a road of the night goes over once on its way (R340): its bed from one edge of the ground to another, and where it runs under an arm. Pure. */
import { AS_PRINTED as A } from '../data/journey.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import type { Rng } from '../rng.ts'
import { ROAD_GROUND } from './asPrinted.ts'
import type { Lies } from './roadLies.ts'
import { evenly, offLine, pointAlong, unit } from './roadLine.ts'

const side = (v: Vec2): Vec2 => ({ x: -v.z, z: v.x })

/** Every place an arm goes over the river, once each. */
export function bridgesOf(lines: readonly (readonly Vec2[])[], river: readonly Vec2[]): Lies['bridges'] {
  const out: { at: Vec2; along: Vec2 }[] = []
  for (const line of lines) for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < river.length; j++) {
    const [a, b, c, d] = [line[i]!, line[i + 1]!, river[j]!, river[j + 1]!]
    const [r, s] = [sub(b, a), sub(d, c)]
    const cross = r.x * s.z - r.z * s.x
    if (Math.abs(cross) < 1e-9) continue
    const ac = sub(c, a)
    const t = (ac.x * s.z - ac.z * s.x) / cross, u = (ac.x * r.z - ac.z * r.x) / cross
    if (t < 0 || t > 1 || u < 0 || u > 1) continue
    const at = add(a, scale(r, t))
    if (!out.some((o) => distance(o.at, at) < 16)) out.push({ at, along: unit(r) })
  }
  return out
}

/** The part of a line that lies on the ground. */
export function onGround(line: readonly Vec2[]): Vec2[] {
  const { min, max } = ROAD_GROUND
  return line.filter((p) => p.x >= min.x - 4 && p.x <= max.x + 4 && p.z >= min.z - 4 && p.z <= max.z + 4)
}

const OUT = [40, 110, 200, 300, 420] as const

/**
 * R437: the river across a road that turns as the paper has it, over the straightest place near `share` of the length asked for. A road turns back on itself now, so to each hand the bed leans the way in which it
 * comes nearest to no other part of it: it runs along beside none, and where it must go under an arm it goes straight under.
 */
export function riverAcross(rng: Rng, lines: readonly (readonly Vec2[])[], corners: readonly number[], near: number, gates: readonly Vec2[]): readonly Vec2[] {
  const first = lines[0]!, R = A.river
  const tries = Array.from({ length: 2 * R.tries + 1 }, (_, k) => near + (k % 2 === 0 ? -1 : 1) * Math.ceil(k / 2) * R.step)
  const off = (s: number): number => Math.min(...corners.map((c) => Math.abs(c - s))), s = tries.find((t) => off(t) >= R.offCorner) ?? tries.reduce((a, b) => (off(b) > off(a) ? b : a))
  const at = pointAlong(first, s), over = side(at.along)
  const arm = (hand: 1 | -1): Vec2[] => {
    const wild = OUT.map((d) => (rng.next() - 0.5) * (18 + d * 0.16)), beds = R.leans.map((lean) => OUT.map((d, i) => add(add(at.at, scale(over, d * hand)), scale(at.along, wild[i]! + lean * Math.max(0, d - OUT[0])))))
    const costs = beds.map((bed, i) => {
      const line = onGround(evenly([at.at, add(at.at, scale(over, 9 * hand)), ...bed], 12, 2)), by = bridgesOf(lines, line.slice(2))
      let cost = Math.abs(R.leans[i]!) * 2
      // Straight under what it goes under; and nowhere along beside a road, or by a gate.
      for (const b of by) { const m = offLine(line, b.at).along, u = pointAlong(line, m).along; cost += 6 + 40 * Math.max(0, Math.abs(u.x * b.along.x + u.z * b.along.z) - 0.5) }
      line.slice(3).forEach((p) => { if (by.every((b) => distance(b.at, p) > 40)) { const d = Math.min(...lines.map((l) => offLine(l, p).d)); if (d < R.clear) cost += (R.clear - d) / 12 } for (const g of gates) if (distance(g, p) < R.gates) cost += 4 })
      return cost
    })
    return beds[costs.indexOf(Math.min(...costs))]!
  }
  const left = arm(-1), right = arm(1)
  return onGround(evenly([...left.reverse(), add(at.at, scale(over, -9)), at.at, add(at.at, scale(over, 9)), ...right], 6, 2))
}
