/**
 * The straight stretches of his own keepers' tunnels (land/place/below.ts), as a hall's passage is (HallWay), for what happens in a tunnel at night (tunnelHappens.ts). Until 2026-12-30 a passage of 40 to 150 metres led to every hall; since
 * then a hall lies six metres behind its door, and the long way there goes through the tunnels he dug himself. What was written for a tunnel came in none of them: no knocks, no telephone, no dark that comes toward him. Pure.
 */
import type { PenId } from '../../contract/ids.ts'
import type { LandBelow, LandPoint } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { HallWay } from '../../contract/room.ts'
import { LAND } from '../data/land.ts'
import { HAPPENS } from '../data/tunnelHappens.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'

const ways = new WeakMap<LandBelow, readonly HallWay[]>()
/** Those long enough for anything to happen in, each from the end that lies nearer to an arch: by that he comes. `id`: no pen's, and no hall's way. */
export function hisWays(level: Pick<BreachLevel, 'land'>): readonly HallWay[] {
  const dug = level.land?.below
  if (dug === undefined) return []
  const had = ways.get(dug)
  if (had !== undefined) return had
  const runs: { readonly a: Vec2; readonly b: Vec2 }[] = []
  for (const along of ['x', 'z'] as const) {
    const on = along === 'x' ? 0 : 1, across = 1 - on, lines = new Map<number, [number, number][]>(), of = (p: LandPoint, k: number): number => (k === 0 ? p[0] : p[1])
    for (const { a, b } of dug.tunnels) { const line = Math.round(of(a, across) * 10); if (Math.abs(of(a, across) - of(b, across)) < 0.05 && Math.abs(of(a, on) - of(b, on)) > 0.05) lines.set(line, [...(lines.get(line) ?? []), [Math.min(of(a, on), of(b, on)), Math.max(of(a, on), of(b, on))]]) }
    for (const [line, pieces] of lines) {
      let now: [number, number] | null = null
      const ends = (): void => { if (now !== null && now[1] - now[0] >= HAPPENS.first + HAPPENS.end) { const at = (u: number): Vec2 => (on === 0 ? { x: u, z: line / 10 } : { x: line / 10, z: u }); runs.push({ a: at(now[0]), b: at(now[1]) }) } }
      for (const [from, to] of pieces.sort((p, q) => p[0] - q[0])) { if (now !== null && from <= now[1] + 0.05) now = [now[0], Math.max(now[1], to)]; else { ends(); now = [from, to] } }
      ends()
    }
  }
  const off = (p: Vec2): number => Math.min(Infinity, ...dug.mouths.map((m) => distance(m.at, p)))
  const made = runs.map(({ a, b }, k): HallWay => { const [from, to] = off(a) <= off(b) ? [a, b] : [b, a]; return { id: (-1 - k) as PenId, door: { at: from, facing: 0, before: from }, mouth: from, at: to } })
  ways.set(dug, made)
  return made
}

/** Whether a tunnel's wall runs whole beside a place of it for so far to either side: no other tunnel, no door and no arch is there. `side`: the way to it, a unit step. */
export function wallBeside({ walls }: Pick<LandBelow, 'walls'>, p: Vec2, side: Vec2, half = 0.8): boolean {
  const at = add(p, scale(side, LAND.tunnel.half)), along = { x: -side.z, z: side.x }
  return [-half, 0, half].every((m) => { const q = add(at, scale(along, m)); return walls.some(({ a, b }) => { const l = Math.max(1e-6, distance(a, b)), u = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }, s = (q.x - a.x) * u.x + (q.z - a.z) * u.z; return s > -0.05 && s < l + 0.05 && Math.abs((q.x - a.x) * u.z - (q.z - a.z) * u.x) < 0.1 }) })
}
