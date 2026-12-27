/**
 * Whether anybody gets from the inside of a gate of the night to its outside but through it (597), asked of the ground as it is laid, on a finer grid than the walking net's and with more than his body can do: he
 * squeezes through a gap of three hands, gets up on whatever bears him and is no higher than his chest over what he stands on (HEIGHTS.past), over sills and banks, lets himself off anything, creeps through a drain.
 * So what it calls shut is shut; a way round it finds is worth walking by hand. For the tests and tools/play/gates.ts.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { standsAbout, topOf } from '../breach/pastThings.ts'
import { HEIGHTS } from '../data/ground.ts'
import { gapTo, shapeBounds, type Collider } from '../geom/shapes.ts'
import { add, distance, forward, right, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { groundOf, onCrossing, surfaceAt } from '../land/ground.ts'
import { sillsOf } from '../ground/sills.ts'
import { isBore, isEdge, worldOf } from '../ground/world.ts'
import { heightOn } from '../../level/built.ts'

export interface GateAt { readonly at: Vec2; readonly yaw: number }
export interface Round {
  /** Whether there is a way round it, shut; and whether there is one through it, open. */
  readonly round: boolean
  readonly opens: boolean
  /** The way round, from inside to outside, and how far aside of its middle that goes over the gate's own line. */
  readonly way: readonly Vec2[]
  readonly over: readonly number[]
  /** The grid it was asked on: per cell whether something no higher than he climbs stands there, and whether he comes there from inside. */
  readonly cell: number
  readonly cols: number
  readonly rows: number
  readonly origin: Vec2
  readonly stops: Uint8Array
  readonly seen: Uint8Array
}

const CELL = 0.25
/** Half of the narrowest gap he is let through, metres; how high he gets up at once; how much room over his feet he needs. */
const BY = { slim: 0.17, up: Math.max(HEIGHTS.past.upTo, 1.65), tall: HEIGHTS.you.crouch } as const
/** So far inside and outside the gate's line he is asked for, and how near is there. */
const FAR = { inside: 10, outside: 10, near: 2.5 } as const
/** The opening between a gate's piers. */
const HALF = 6.3

export function goesRound(level: BreachLevel, gate: GateAt, outside: number = FAR.outside): Round {
  const w = worldOf(level), { min, max } = level.geometry.bounds, cols = Math.ceil((max.x - min.x) / CELL), rows = Math.ceil((max.z - min.z) / CELL), cells = cols * rows
  const at = (k: number): Vec2 => ({ x: min.x + ((k % cols) + 0.5) * CELL, z: min.z + (Math.floor(k / cols) + 0.5) * CELL })
  const f = forward(gate.yaw), r = right(gate.yaw), across = (p: Vec2): number => { const d = sub(p, gate.at); return d.x * r.x + d.z * r.z }, into = (p: Vec2): number => { const d = sub(p, gate.at); return d.x * f.x + d.z * f.z }
  const each = (b: Bounds, by: number, visit: (k: number) => void): void => {
    const [i0, i1] = [Math.max(0, Math.floor((b.min.x - by - min.x) / CELL)), Math.min(cols - 1, Math.floor((b.max.x + by - min.x) / CELL))]
    const [j0, j1] = [Math.max(0, Math.floor((b.min.z - by - min.z) / CELL)), Math.min(rows - 1, Math.floor((b.max.z + by - min.z) / CELL))]
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * cols + i)
  }
  // ---- what stands over each cell, as linked lists
  const solids: Collider[] = [], head = new Int32Array(cells).fill(-1), what: number[] = [], next: number[] = [], stops = new Uint8Array(cells), sills = sillsOf(w)
  const climbed = (c: Collider): boolean => isEdge(c) || standsAbout(c) || sills.has(c)
  for (const c of w.set.colliders) {
    if (!c.blocksMove || isBore(c) || (c.lets === 'person')) continue
    const n = solids.push(c) - 1, low = climbed(c)
    each(shapeBounds(c.shape), BY.slim, (k) => { const p = at(k); if (gapTo(c.shape, p.x, p.z) >= BY.slim) return; what.push(n); next.push(head[k]!); head[k] = what.length - 1; if (!low) stops[k] = 1 })
  }
  const floors = new Map<number, number[]>(), floor = (k: number, y: number): void => { const had = floors.get(k); if (had === undefined) floors.set(k, [y]); else had.push(y) }
  for (const s of w.surfaces) each(s.box, 0, (k) => { const y = heightOn(s, at(k)); if (y !== -Infinity) floor(k, y) })
  /** In a drain only its own walls are about him: always free. */
  const bored = new Map<number, number>()
  for (const c of w.land?.land.crossings ?? []) each({ min: { x: Math.min(c.a.x, c.b.x), z: Math.min(c.a.z, c.b.z) }, max: { x: Math.max(c.a.x, c.b.x), z: Math.max(c.a.z, c.b.z) } }, c.half, (k) => { const p = at(k); if (onCrossing(c, p.x, p.z) === null) return; if (c.kind === 'deck') floor(k, c.upper); else bored.set(k, c.lower) })

  /** The leaves, and whatever else stands between the piers. */
  const inGate = (c: Collider): boolean => /gate/.test(c.id) && gapTo(c.shape, gate.at.x, gate.at.z) < 0.6
  const land = level.land === undefined ? null : groundOf(level.land), flood = (open: boolean): { readonly from: Int32Array; readonly seen: Uint8Array; readonly end: number } => {
    /** Where he can stand over a cell, each height once; a cell is asked when he first comes to it. */
    const heights = new Map<number, readonly number[]>()
    const standing = (k: number): readonly number[] => {
      const had = heights.get(k)
      if (had !== undefined) return had
      const p = at(k), all: Collider[] = []
      for (let n = head[k]!; n !== -1; n = next[n]!) { const c = solids[what[n]!]!; if (!open || !inGate(c)) all.push(c) }
      const plugged = !open && Math.abs(across(p)) < HALF && Math.abs(into(p)) < 0.4
      const free = (y: number): boolean => all.every((c) => c.band !== undefined && (c.band.to <= y + HEIGHTS.step + 0.02 || topOf(c) <= y + 0.02 || c.band.from >= y + BY.tall))
      const ys = plugged ? [] : [...new Set([land === null ? 0 : surfaceAt(land, p.x, p.z), ...(floors.get(k) ?? []), ...all.filter((c) => climbed(c)).map(topOf)])].filter((y) => Number.isFinite(y) && free(y))
      const bore = bored.get(k)
      if (bore !== undefined) ys.push(bore)
      ys.sort((a, b) => a - b)
      heights.set(k, ys)
      return ys
    }
    // Each height over a cell he has stood at, a bit for each of them; the cell he first came from.
    const been = new Uint16Array(cells), seen = new Uint8Array(cells), from = new Int32Array(cells).fill(-1), queue: number[] = []
    const comes = (m: number, k: number, y: number): void => standing(m).forEach((q, n) => { if (q > y + BY.up || (been[m]! & (1 << n)) !== 0) return; if (seen[m] === 0) { seen[m] = 1; from[m] = k } been[m]! |= 1 << n; queue.push(m, q) })
    const start = add(gate.at, scale(f, FAR.inside)), out = add(gate.at, scale(f, -outside))
    each({ min: start, max: start }, FAR.near, (k) => { if (distance(at(k), start) < FAR.near && into(at(k)) > 2) comes(k, -1, (standing(k)[0] ?? 0) - BY.up + 0.1) })
    let end = -1
    for (let h = 0; h < queue.length; h += 2) {
      const k = queue[h]!, y = queue[h + 1]!, i = k % cols
      if (end === -1 && distance(at(k), out) < FAR.near && into(at(k)) < -2) end = k
      for (const m of [i > 0 ? k - 1 : -1, i < cols - 1 ? k + 1 : -1, k - cols, k + cols]) if (m >= 0 && m < cells) comes(m, k, y)
    }
    return { from, seen, end }
  }
  const shut = flood(false), way: Vec2[] = [], over: number[] = []
  for (let k = shut.end; k !== -1; k = shut.from[k]!) way.push(at(k))
  way.reverse()
  for (let i = 1; i < way.length; i++) if (into(way[i - 1]!) > 0 !== into(way[i]!) > 0) over.push(across(way[i]!))
  return { round: shut.end !== -1, opens: flood(true).end !== -1, way, over, cell: CELL, cols, rows, origin: min, stops, seen: shut.seen }
}
