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

const CELL = 0.25
/** Half of the narrowest gap he is let through, metres; how high he gets up at once on to a thing, and on to a bank or a cut's edge (564); how much room over his feet he needs. */
const BY = { slim: 0.17, up: HEIGHTS.past.upTo, bank: 1.62, tall: HEIGHTS.you.crouch } as const

/** A height he can stand at over a cell, and how far below it he may be to get up there. */
interface Stand { readonly y: number; readonly up: number; readonly foot?: number }
/** The ground on its grid: per cell whether something he does not climb stands there; and whether he comes to a cell. */
export interface Grid { readonly cell: number; readonly cols: number; readonly rows: number; readonly origin: Vec2; readonly stops: Uint8Array }
/** What is asked of it: `shut` stops him where it holds, `gone` stands nowhere, and by `holes` he goes under the earth. */
interface Ask { readonly from: Vec2; readonly to: Vec2; readonly near: number; readonly shut?: (p: Vec2) => boolean; readonly gone?: (c: Collider) => boolean; readonly holes?: boolean; /** No farther from where he sets out than this, metres. */ readonly within?: number }
interface Went { /** Null: he does not come there. */ readonly way: readonly Vec2[] | null; readonly seen: Uint8Array }
interface Asked extends Grid { readonly goes: (ask: Ask) => Went }

const asked = new WeakMap<BreachLevel, Asked>()
function askedOf(level: BreachLevel): Asked {
  const had = asked.get(level)
  if (had !== undefined) return had
  const w = worldOf(level), { min, max } = level.geometry.bounds, cols = Math.ceil((max.x - min.x) / CELL), rows = Math.ceil((max.z - min.z) / CELL), cells = cols * rows
  const at = (k: number): Vec2 => ({ x: min.x + ((k % cols) + 0.5) * CELL, z: min.z + (Math.floor(k / cols) + 0.5) * CELL })
  const each = (b: Bounds, by: number, visit: (k: number) => void): void => {
    const [i0, i1] = [Math.max(0, Math.floor((b.min.x - by - min.x) / CELL)), Math.min(cols - 1, Math.floor((b.max.x + by - min.x) / CELL))]
    const [j0, j1] = [Math.max(0, Math.floor((b.min.z - by - min.z) / CELL)), Math.min(rows - 1, Math.floor((b.max.z + by - min.z) / CELL))]
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * cols + i)
  }
  // ---- what stands over each cell, as linked lists
  const solids: Collider[] = [], head = new Int32Array(cells).fill(-1), what: number[] = [], next: number[] = [], stops = new Uint8Array(cells), sills = sillsOf(w)
  const climbed = (c: Collider): boolean => isEdge(c) || standsAbout(c) || sills.has(c)
  for (const c of w.set.colliders) {
    if (!c.blocksMove || isBore(c) || c.lets === 'person') continue
    const n = solids.push(c) - 1, low = climbed(c)
    each(shapeBounds(c.shape), BY.slim, (k) => { const p = at(k); if (gapTo(c.shape, p.x, p.z) >= BY.slim) return; what.push(n); next.push(head[k]!); head[k] = what.length - 1; if (!low) stops[k] = 1 })
  }
  const floors = new Map<number, number[]>(), floor = (k: number, y: number): void => { const had = floors.get(k); if (had === undefined) floors.set(k, [y]); else had.push(y) }
  for (const s of w.surfaces) each(s.box, 0, (k) => { const y = heightOn(s, at(k)); if (y !== -Infinity) floor(k, y) })
  /** In a drain only its own walls are about him: always free. */
  const bored = new Map<number, number>()
  for (const c of w.land?.land.crossings ?? []) each({ min: { x: Math.min(c.a.x, c.b.x), z: Math.min(c.a.z, c.b.z) }, max: { x: Math.max(c.a.x, c.b.x), z: Math.max(c.a.z, c.b.z) } }, c.half, (k) => { const p = at(k); if (onCrossing(c, p.x, p.z) === null) return; if (c.kind === 'deck') floor(k, c.upper); else bored.set(k, c.lower) })
  const land = level.land === undefined ? null : groundOf(level.land), earth = (k: number): number => { if (land === null) return 0; const p = at(k); return surfaceAt(land, p.x, p.z) }

  const goes = ({ from, to, near, shut, gone, holes = true, within = Infinity }: Ask): Went => {
    /** Where he can stand over a cell, each height once; a cell is asked when he first comes to it. */
    const heights = new Map<number, readonly Stand[]>()
    const standing = (k: number): readonly Stand[] => {
      const known = heights.get(k)
      if (known !== undefined) return known
      const p = at(k), all: Collider[] = []
      for (let n = head[k]!; n !== -1; n = next[n]!) { const c = solids[what[n]!]!; if (gone === undefined || !gone(c)) all.push(c) }
      const free = (y: number): boolean => all.every((c) => c.band !== undefined && (c.band.to <= y + HEIGHTS.step + 0.02 || topOf(c) <= y + 0.02 || c.band.from >= y + BY.tall))
      const ys = shut?.(p) === true ? [] : [
        ...[earth(k), ...(floors.get(k) ?? [])].map((y): Stand => ({ y, up: BY.bank })),
        // From the ground: as high as it is over its own foot, for a floor that swells ends a step before the wall round it.
        ...all.filter(isEdge).map((c): Stand => ({ y: topOf(c), up: BY.bank, foot: earth(k) })),
        ...all.filter((c) => !isEdge(c) && climbed(c)).map((c): Stand => ({ y: topOf(c), up: BY.up })),
      ].filter(({ y }, i, them) => Number.isFinite(y) && them.findLastIndex((o) => o.y === y) === i && free(y))
      const bore = holes ? bored.get(k) : undefined
      if (bore !== undefined) ys.push({ y: bore, up: BY.bank })
      ys.sort((a, b) => a.y - b.y)
      heights.set(k, ys)
      return ys
    }
    // Each height over a cell he has stood at, a bit for each of them; the cell he first came from.
    const been = new Uint16Array(cells), seen = new Uint8Array(cells), came = new Int32Array(cells).fill(-1), queue: number[] = []
    const comes = (m: number, k: number, y: number): void => {
      const walks = k !== -1 && y < earth(k) + 0.01
      standing(m).forEach((q, n) => { if (q.y > (walks && q.foot !== undefined ? Math.min(y, q.foot) : y) + q.up || (been[m]! & (1 << n)) !== 0) return; if (seen[m] === 0) { seen[m] = 1; came[m] = k } been[m]! |= 1 << n; queue.push(m, q.y) })
    }
    each({ min: from, max: from }, near, (k) => { if (distance(at(k), from) < near) comes(k, -1, (standing(k)[0]?.y ?? 0) - BY.bank + 0.1) })
    let end = -1
    for (let h = 0; h < queue.length; h += 2) {
      const k = queue[h]!, y = queue[h + 1]!, i = k % cols
      if (end === -1 && distance(at(k), to) < near) end = k
      for (const m of [i > 0 ? k - 1 : -1, i < cols - 1 ? k + 1 : -1, k - cols, k + cols]) if (m >= 0 && m < cells && (within === Infinity || distance(at(m), from) < within)) comes(m, k, y)
    }
    if (end === -1) return { way: null, seen }
    const way: Vec2[] = []
    for (let k = end; k !== -1; k = came[k]!) way.push(at(k))
    return { way: way.reverse(), seen }
  }
  const all: Asked = { cell: CELL, cols, rows, origin: min, stops, goes }
  asked.set(level, all)
  return all
}

export interface GateAt { readonly at: Vec2; readonly yaw: number }
export interface Round {
  /** Whether there is a way round it, shut; and whether there is one through it, open. */
  readonly round: boolean
  readonly opens: boolean
  /** The way round, from inside to outside, and how far aside of its middle that goes over the gate's own line. */
  readonly way: readonly Vec2[]
  readonly over: readonly number[]
  readonly grid: Grid
  /** Per cell of it whether he comes there from inside. */
  readonly seen: Uint8Array
}

/** So far inside and outside a great gate's line he is asked for, and how near is there; half the opening between its piers. */
const GREAT = { off: 10, near: 2.5, half: 6.3 } as const

/** An area's great gate, a road's or the town's. */
export function goesRound(level: BreachLevel, { at, yaw }: GateAt, within = Infinity): Round {
  const grid = askedOf(level), f = forward(yaw), r = right(yaw), into = (p: Vec2): number => { const d = sub(p, at); return d.x * f.x + d.z * f.z }, across = (p: Vec2): number => { const d = sub(p, at); return d.x * r.x + d.z * r.z }
  const ask = { from: add(at, scale(f, GREAT.off)), to: add(at, scale(f, -GREAT.off)), near: GREAT.near, within }
  const shut = grid.goes({ ...ask, shut: (p) => Math.abs(across(p)) < GREAT.half && Math.abs(into(p)) < 0.4 }), way = shut.way ?? [], over: number[] = []
  for (let i = 1; i < way.length; i++) if (into(way[i - 1]!) > 0 !== into(way[i]!) > 0) over.push(across(way[i]!))
  // The leaves, and whatever else stands between the piers.
  return { round: shut.way !== null, opens: grid.goes({ ...ask, gone: (c) => /gate/.test(c.id) && gapTo(c.shape, at.x, at.z) < 0.6 }).way !== null, way, over, grid, seen: shut.seen }
}

/**
 * Each keepers' gate whose pen stands whole, its big gate with it: the way by which one gets out of that pen round both of them, but by what is laid to be gone by (the stile over its fence, a drain, a feed chute).
 * None of a stall: that is a room of a house, with the house's own doors and windows, and its gate a half door he gets over.
 */
export function roundPens(level: BreachLevel): { readonly pen: number; readonly at: Vec2; readonly way: readonly Vec2[] | null }[] {
  const grid = askedOf(level), laid = [...(level.stiles ?? []).map((s) => ({ at: s.at, by: 9 })), ...(level.land?.runs ?? []).filter((r) => r.kind === 'chute').map((r) => ({ at: scale(add(r.a, r.b), 0.5), by: distance(r.a, r.b) / 2 + 1 }))]
  return (level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => h.fence === 'whole' && h.hold !== 'out' && h.stall === undefined).map((h) => ({ pen: h.pen as number, at: h.gate.at, way: grid.goes({ from: h.gate.inside, to: h.gate.outside, near: 0.9, holes: false, shut: (p) => laid.some((l) => distance(l.at, p) < l.by) }).way }))
}
