/**
 * The island's roads (docs/design/13, "From zone to zone"): they run on the lines of the grid between squares nobody owns, from the landing to the halt of every zone and to the town, each the
 * shortest way there. Where a zone lies beside the line the road keeps off its fence. Between two zones that touch there is no road: his path crosses there (`hidden` stretches, which the
 * night's map follows and the day does not draw). All of it follows from which squares are whose, by day and by night alike. Metres of the island. Pure.
 */
import type { Goal } from '../../contract/journey.ts'
import { SQUARE_M, TOWN, kindOf, type HeartId } from '../data/areas.ts'
import { GRID, SQUARE_CELLS, squareAt, squareIs } from '../data/squares.ts'
import { add, distance, lerp, scale, type Vec2 } from '../geom/vec2.ts'
import { blockOf, gapOf, holders, siteAt, wholeZone, type ZoneOn } from './zones.ts'

const CELL_M = SQUARE_M / SQUARE_CELLS
/** How far a road's middle keeps off a fence, metres; and how far a zone's own few steps of road go from there up toward its gate. Without them two ways from a zone parted at the gate itself, and a road of the night could not turn as the map has it (journey/asPrinted.ts). */
const OFF = 18, UP = 8
/** What a stretch of a road costs besides its metres: through where two zones touch, which it does only where there is no other way; along the sea. */
const COST = { hidden: 3000, sea: 40, open: 8, /** A turn: of two ways about as long the one with fewer, for a road of the night takes no more than a few (journey/asPrinted.ts), and nobody lays one in steps. */ turn: 120 } as const
/** The road's last stretch leads straight up to the town's gate, from the west. */
const TO_TOWN = { from: { i: 9, j: 4 }, at: { i: 10, j: 4 } } as const

export interface Road { readonly line: readonly Vec2[]; /** It runs where two zones touch: nobody drives there. */ readonly hidden: boolean }
export interface IsleWays {
  readonly zones: readonly ZoneOn[]
  /** Every stretch of road, each corner of one that another begins at a corner of both. */
  readonly roads: readonly Road[]
  /** Where the road comes to a zone, or to the town's gate. */
  halt(of: Goal): Vec2
  /** The way by the roads from one to another. */
  between(from: Goal, to: Goal): readonly Vec2[]
  /** Beside a halt's road, on ground nobody owns: the tall thing before its gate, and where somebody sits by it of an evening. */
  mark(of: Goal): Vec2
  sits(of: Goal): Vec2
  /** The garden's arch over the road before the town's gate. */
  readonly beforeTown: Vec2
  /** Farther out before it, clear of both: what belongs to that land by day (data/field.ts FIELD_HOME). */
  field(of: Goal): Vec2
  /** Steps a guest goes from one zone to the other: none within one, one to the next. */
  steps(from: HeartId, to: HeartId): number
}

const COLS = GRID.w + 1
const node = (i: number, j: number): number => j * COLS + i
const nodeAt = (n: number): Vec2 => ({ x: (n % COLS) * SQUARE_M, z: Math.floor(n / COLS) * SQUARE_M })

/** The outside of a zone's halt: the line of the grid it stands on, by its two corners, how far along it, and the way out. */
function haltLine(z: ZoneOn): { readonly a: number; readonly b: number; readonly t: number; readonly out: Vec2 } {
  const { x, y, turn } = z.halt, b = blockOf(z.id), mid = { x: b.x + (x + 1) / SQUARE_CELLS, y: b.y + (y + 1) / SQUARE_CELLS }
  if (turn === 'south' || turn === 'north') {
    const j = Math.round(turn === 'south' ? b.y + y / SQUARE_CELLS : b.y + (y + 2) / SQUARE_CELLS), i = Math.min(GRID.w - 1, Math.max(0, Math.floor(mid.x)))
    return { a: node(i, j), b: node(i + 1, j), t: mid.x - i, out: { x: 0, z: turn === 'south' ? -1 : 1 } }
  }
  const i = Math.round(turn === 'east' ? b.x + x / SQUARE_CELLS : b.x + (x + 2) / SQUARE_CELLS), j = Math.min(GRID.h - 1, Math.max(0, Math.floor(mid.y)))
  return { a: node(i, j), b: node(i, j + 1), t: mid.y - j, out: { x: turn === 'east' ? -1 : 1, z: 0 } }
}

function laid(zones: readonly ZoneOn[]): IsleWays {
  const whose = holders(zones), own = (x: number, y: number): HeartId | undefined => { const q = squareAt(x, y); return q < 0 ? undefined : whose.get(q) }
  const free = (x: number, y: number): boolean => { const q = squareAt(x, y); return q >= 0 && squareIs(q) === 'land' && !whose.has(q) }
  // Each corner of the grid stands off the fences round it, so that every road that comes to it does.
  const at = Array.from({ length: COLS * (GRID.h + 1) }, (_, n): Vec2 => {
    const i = n % COLS, j = Math.floor(n / COLS), has = (x: number, y: number): boolean => own(x, y) !== undefined
    const [nw, ne, sw, se] = [has(i - 1, j - 1), has(i, j - 1), has(i - 1, j), has(i, j)], p = nodeAt(n)
    const west = nw || sw, east = ne || se, north = nw || ne, south = sw || se
    // Two that only meet at the corner leave no side to go to: the road goes through between them.
    if ((nw && se && !ne && !sw) || (ne && sw && !nw && !se)) return p
    const x = west === east ? 0 : west ? OFF : -OFF, z = north === south ? 0 : north ? OFF : -OFF
    // Of three, the free one is the way round.
    const only = [nw, ne, sw, se].filter(Boolean).length === 3
    return only ? { x: p.x + (nw && sw ? OFF : -OFF), z: p.z + (nw && ne ? OFF : -OFF) } : { x: p.x + x, z: p.z + z }
  })
  // The lines of the grid that can bear a road, and what each costs.
  interface Side { readonly to: number; readonly m: number; readonly hidden: boolean; readonly runs: Runs }
  /** Along the island, across it, or the few steps up to a gate, where one turns in any case. */
  type Runs = 'east' | 'south' | 'up'
  const sides = new Map<number, Side[]>(), keyOf = (a: number, b: number): string => `${Math.min(a, b)}:${Math.max(a, b)}`, hides = new Set<string>()
  const link = (a: number, b: number, m: number, hidden: boolean, runs: Runs): void => { for (const [p, q] of [[a, b], [b, a]] as const) sides.set(p, [...(sides.get(p) ?? []), { to: q, m, hidden, runs }]) }
  const halts = new Map<string, { readonly n: number; readonly t: number }[]>(), out = new Map<Goal, Vec2>(), nodeOf = new Map<Goal, number>(), onRoad = new Map<Goal, Vec2>(), places = [...at]
  for (const z of zones) {
    // Where its own steps of road leave the line, and their end, the halt.
    const h = haltLine(z), n = places.length, foot = lerp(at[h.a]!, at[h.b]!, Math.max(0.04, Math.min(0.96, h.t)))
    places.push(foot, add(foot, scale(h.out, -UP)))
    halts.set(keyOf(h.a, h.b), [...(halts.get(keyOf(h.a, h.b)) ?? []), { n, t: h.a < h.b ? h.t : 1 - h.t }])
    out.set(z.id, h.out)
    onRoad.set(z.id, foot)
    nodeOf.set(z.id, n + 1)
  }
  const side = (a: number, b: number, one: readonly [number, number], two: readonly [number, number]): void => {
    const [p, q] = [free(...one), free(...two)], mine = own(...one) !== undefined || own(...two) !== undefined, here = halts.get(keyOf(a, b)) ?? []
    // A line with no free ground on either side bears none, but where zones lie on both, or a halt is on it.
    const hidden = !p && !q
    if (hidden && !mine) return
    if (hidden && own(...one) !== undefined && own(...one) === own(...two) && here.length === 0) return
    if (hidden) hides.add(keyOf(a, b))
    for (const { n } of here) {
      if (hidden) hides.add(keyOf(n, n + 1))
      link(n, n + 1, UP, hidden, 'up')
    }
    const sea = [one, two].some(([x, y]) => squareIs(squareAt(x, y)) === 'sea'), stops = [a, ...[...here].sort((h, k) => h.t - k.t).map((h) => h.n), b]
    for (let i = 1; i < stops.length; i++) {
      const m = distance(places[stops[i - 1]!]!, places[stops[i]!]!)
      if (hidden) hides.add(keyOf(stops[i - 1]!, stops[i]!))
      link(stops[i - 1]!, stops[i]!, m * (1 + (sea ? COST.sea : p && q ? COST.open : 0) / SQUARE_M) + (hidden ? COST.hidden * (m / SQUARE_M) : 0), hidden, b === a + 1 ? 'east' : 'south')
    }
  }
  for (let j = 0; j <= GRID.h; j++) for (let i = 0; i < GRID.w; i++) side(node(i, j), node(i + 1, j), [i, j - 1], [i, j])
  for (let j = 0; j < GRID.h; j++) for (let i = 0; i <= GRID.w; i++) side(node(i, j), node(i, j + 1), [i - 1, j], [i, j])
  // The town: up to its gate from the west, whoever owns what is beside it.
  const town = places.length, [near, gate] = [node(TO_TOWN.from.i, TO_TOWN.from.j), node(TO_TOWN.at.i, TO_TOWN.at.j)]
  places.push({ x: TOWN.x - 160, z: TOWN.z })
  nodeOf.set('town', town)
  sides.set(near, [...(sides.get(near) ?? []), { to: town, m: 2 * SQUARE_M, hidden: false, runs: 'east' }])
  sides.set(town, [{ to: near, m: 2 * SQUARE_M, hidden: false, runs: 'east' }])

  // The shortest way from the first zone, the landing, to everywhere.
  const root = zones[0] === undefined ? near : nodeOf.get(zones[0].id)!, cost = new Map([[root, 0]]), back = new Map<number, number>(), came = new Map<number, Runs>(), open = new Set([root]), done = new Set<number>()
  while (open.size > 0) {
    let n = -1
    for (const o of open) if (n < 0 || cost.get(o)! < cost.get(n)!) n = o
    open.delete(n)
    done.add(n)
    for (const s of sides.get(n) ?? []) {
      const before = came.get(n) ?? 'up', c = cost.get(n)! + s.m + (before !== 'up' && s.runs !== 'up' && before !== s.runs ? COST.turn : 0)
      if (done.has(s.to) || c >= (cost.get(s.to) ?? Infinity) - 1e-9) continue
      cost.set(s.to, c)
      came.set(s.to, s.runs)
      back.set(s.to, n)
      open.add(s.to)
    }
  }
  /** From somewhere up to the landing. */
  const up = (n: number): number[] => { const way = [n]; for (let b = back.get(n); b !== undefined; b = back.get(b)) way.push(b); return way }
  /** From the corner before the town, off a fence there as it may be, to the middle of its gate, and in. */
  const straight: Vec2 = { x: TOWN.x - 218, z: TOWN.z }, turns: Vec2 = { x: straight.x - 90, z: at[gate]!.z }
  const pointsOf = (way: readonly number[]): Vec2[] => way.flatMap((n, i) => (n === town && i === 0 && way[1] === near ? [places[town]!, straight, turns] : i > 0 && way[i - 1] === near && n === town ? [turns, straight, places[town]!] : [places[n]!]))
  const roads: Road[] = [], had = new Set<number>([root])
  for (const goal of [...nodeOf.keys()]) {
    const way = up(nodeOf.get(goal)!), end = way.findIndex((n) => had.has(n))
    if (end <= 0) { had.add(way[0]!); continue }
    const mine = way.slice(0, end + 1)
    for (const n of mine) had.add(n)
    // One line for each run of stretches that are seen, or not.
    let run = [mine[0]!]
    const isHidden = (i: number): boolean => hides.has(keyOf(mine[i - 1]!, mine[i]!))
    for (let i = 1; i < mine.length; i++) {
      if (i > 1 && isHidden(i) !== isHidden(i - 1)) { roads.push({ line: pointsOf(run), hidden: isHidden(i - 1) }); run = [mine[i - 1]!] }
      run.push(mine[i]!)
    }
    roads.push({ line: pointsOf(run), hidden: isHidden(mine.length - 1) })
  }
  /** Over the road's last stretch, on the town's own ground, which begins 240 m west of its middle: what lies before that may be his. */
  const beforeTown: Vec2 = { x: TOWN.x - 212, z: TOWN.z }
  const haltOf = (g: Goal): Vec2 => { const n = nodeOf.get(g); if (n === undefined) throw new Error(`no road to ${g}`); return places[n]! }
  /** On free ground before the halt: straight out from its road; for one shut in by others, before the nearest of its sides that is not. */
  const before = (g: Goal, metres: number, aside: number): Vec2 => {
    // Beside its arch and not beyond it, where the gate stands.
    if (g === 'town') return add(beforeTown, { x: 2, z: metres + 6 })
    const z = zones.find((q) => q.id === g)!, h = onRoad.get(g)!, o = out.get(g)!, p = add(h, scale(o, 40)), q = { x: Math.floor(p.x / SQUARE_M), y: Math.floor(p.z / SQUARE_M) }
    // Along the road toward the middle of its square, so that no road that crosses there runs over it.
    const along = (v: number): number => (((v % SQUARE_M) + SQUARE_M) % SQUARE_M < SQUARE_M / 2 ? aside : -aside)
    if (free(q.x, q.y)) return add(h, o.x === 0 ? { x: along(h.x), z: o.z * metres } : { x: o.x * metres, z: along(h.z) })
    const s = siteAt(z.id)
    let best: { readonly d: number; readonly at: Vec2 } | null = null
    for (const sq of z.squares) for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      const [x, y] = [sq % GRID.w, Math.floor(sq / GRID.w)]
      if (!free(x + dx, y + dz)) continue
      const m = { x: (x + 0.5 + dx * 0.5) * SQUARE_M, z: (y + 0.5 + dz * 0.5) * SQUARE_M }, d = distance(m, h)
      if (best === null || d < best.d) best = { d, at: add(m, { x: dx * (OFF + metres) + (dx === 0 ? aside : 0), z: dz * (OFF + metres) + (dz === 0 ? aside : 0) }) }
    }
    return best?.at ?? { x: s.x + CELL_M, z: s.z + CELL_M }
  }
  return {
    zones, roads, beforeTown,
    halt: haltOf,
    between(from, to) {
      const a = up(nodeOf.get(from)!), b = up(nodeOf.get(to)!), meet = a.find((n) => b.includes(n))
      if (meet === undefined) return [haltOf(from), haltOf(to)]
      return pointsOf([...a.slice(0, a.indexOf(meet) + 1), ...b.slice(0, b.indexOf(meet)).reverse()])
    },
    mark: (g) => before(g, 30, 34),
    sits: (g) => before(g, 16, 18),
    field: (g) => before(g, 66, 80),
    steps(from, to) {
      if (from === to) return 0
      const [a, b] = [from, to].map((id) => (zones.find((z) => z.id === id) ?? wholeZone(id)).squares) as [readonly number[], readonly number[]]
      return 1 + Math.floor(gapOf(a, b) / 2)
    },
  }
}

const known = new Map<string, IsleWays>()
const keyOf = (zones: readonly ZoneOn[]): string => zones.map((z) => `${z.id}:${z.squares.join('.')}:${z.halt.x}.${z.halt.y}.${z.halt.turn}`).join('|')
/** The roads of an island with these zones, the landing first. */
export function waysOf(zones: readonly ZoneOn[]): IsleWays {
  const key = keyOf(zones)
  let out = known.get(key)
  if (out === undefined) {
    if (known.size > 60) known.clear()
    known.set(key, (out = laid(zones)))
  }
  return out
}
/** Those of an island where only the names of its zones are known, with whichever else is asked of: each a whole block, the landing among them. */
export function waysAmong(ids: readonly Goal[]): IsleWays {
  const all = new Set<HeartId>(['landing', ...ids.filter((id): id is HeartId => id !== 'town')])
  return waysOf([...all].map(wholeZone))
}
/** Whose a tall thing before a gate is: its kind, or the town's. */
export const markOf = (g: Goal): ReturnType<typeof kindOf> | 'town' => (g === 'town' ? g : kindOf(g))
