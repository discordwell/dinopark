/**
 * R386: where a road parts, the name of each arm's end stands in lit letters at that arm's own mouth, turned to whoever comes to the fork (playtest day-4, 4086 to 4107: "Drove past the turn to the stables
 * twice: nothing on the road itself says TURN HERE ... reversing in the rain like my dad on holiday"; far-7: "the signs are too small to read at speed"). A signpost's letters are a hand high: from the
 * jeep they are read at some eight metres, with the fork behind him. These are read from before the place where he chooses. No arrow and no word more than the gate at the far end has: the name on
 * the left stands by the way to the left. From how the road lies alone. Pure.
 */
import type { RoadTurn } from '../../contract/journey.ts'
import { gateName, ROAD_LIES } from '../data/journey.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import type { Kept } from './roadLand.ts'
import type { Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong, unit } from './roadLine.ts'

const T = ROAD_LIES.turns
const right = (d: Vec2): Vec2 => ({ x: -d.z, z: d.x })

/** How wide a name stands, metres, at this size (skyNames.ts `lettered`: five dots a letter and a gap of 1.7). */
export const nameWide = (text: string): number => (text.length * 6.7 - 1.7) * T.dot

export function layTurns(spec: Pick<RoadSpec, 'to' | 'names'>, lies: Lies, kept: readonly Kept[]): readonly RoadTurn[] {
  const { fork, lines } = lies
  if (fork === null || lines.length < 2) return []
  const trunk = offLine(lines[0]!, fork).along, from = pointAlong(lines[0]!, Math.max(0, trunk - T.read)).at, look = unit(sub(fork, from)), aside = right(look)
  /** The way to a place as it lies before him, radians to the right. */
  const bears = (p: Vec2): number => { const d = sub(p, from); return exact.atan2(d.x * aside.x + d.z * aside.z, d.x * look.x + d.z * look.z) }
  // From the left to the right, as the arms go off.
  const order = lines.map((l, arm) => ({ arm, way: bears(pointAlong(l, trunk + 40).at) })).sort((a, b) => a.way - b.way || a.arm - b.arm), out: RoadTurn[] = []
  for (const { arm } of order) {
    const line = lines[arm]!, half = nameWide(gateName(spec.to[arm]!, spec.names)) / 2
    let best: { readonly turn: RoadTurn; readonly cost: number } | undefined
    for (let s = T.past[0]; s <= T.past[1]; s += 2) for (const hand of [-1, 1] as const) for (let o = ROAD_LIES.half + half + 0.8; o < ROAD_LIES.half + half + 8; o += 1) {
      const q = pointAlong(line, Math.min(metresOf(line) - 20, trunk + s)), at = add(q.at, scale(right(q.along), hand * o)), face = unit(sub(from, at)), across = right(face)
      const span = [-1, -0.5, 0, 0.5, 1].map((k) => add(at, scale(across, k * (half + 0.4))))
      if (!span.every((p) => lines.every((l) => offLine(l, p).d > ROAD_LIES.half + 0.7) && offLine(lies.river, p).d > ROAD_LIES.river.half + 1.5 && kept.every((k) => distance(k.at, p) > k.radius + 0.4))) continue
      // Its own arm is the one nearest to it, and as he sees them no name stands before another nor on the wrong side of one.
      const mine = offLine(line, at).d, [left, to] = [bears(span[4]!), bears(span[0]!)].sort((a, b) => a - b) as [number, number]
      if (lines.some((l, k) => k !== arm && offLine(l, at).d < mine + 0.5)) continue
      const last = out.at(-1)
      if (last !== undefined && left < last.to + 0.03) continue
      const cost = s * 0.5 + o * 0.6 + Math.abs(bears(at)) * 12
      if (best === undefined || cost < best.cost) best = { turn: { arm, at, yaw: exact.atan2(face.x, face.z), half, to }, cost }
    }
    if (best !== undefined) out.push(best.turn)
  }
  return out
}

/**
 * The ground they take: their two feet, as much round the letters as keeps a tree out of them, and the lines along which he reads them as he comes to the fork, where nothing is set down that he would
 * have to look through (measured on 20 roads: what stood on the verge hid some of every other name; the ground hid none).
 */
export const keptByTurns = (turns: readonly RoadTurn[], lies: Pick<Lies, 'lines' | 'fork'>): Kept[] => turns.flatMap((t) => {
  const line = lies.lines[0]!, trunk = lies.fork === null ? 0 : offLine(line, lies.fork).along, feet = feetOf(t), sees: Kept[] = []
  for (const before of T.clears) for (const to of [feet[0], t.at, feet[1]]) {
    const from = pointAlong(line, Math.max(0, trunk - before)).at, far = distance(from, to), step = scale(unit(sub(to, from)), 2)
    for (let m = 1; 2 * m < far; m++) { const at = add(from, scale(step, m)); if (lies.lines.every((l) => offLine(l, at).d > ROAD_LIES.half)) sees.push({ at, radius: 1 }) }
  }
  return [...feet.map((at) => ({ at, radius: 1.2 })), { at: t.at, radius: Math.max(2.6, t.half * 0.8) }, ...sees]
})
/** Where a name's two posts stand. */
export const feetOf = (t: Pick<RoadTurn, 'at' | 'yaw' | 'half'>): readonly [Vec2, Vec2] => { const along = { x: exact.cos(t.yaw), z: -exact.sin(t.yaw) }; return [add(t.at, scale(along, -t.half * 0.8)), add(t.at, scale(along, t.half * 0.8))] }
