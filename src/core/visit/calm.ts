/**
 * Everybody at home on a calm night (R444): each in its own pen or on its own range, most of them asleep, the others on their feet, who turn their heads after whoever comes to their fence.
 * And one keeper, who goes round by the walks with a lamp in his hand.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { Actor } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell, Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState, SpeciesId } from '../../contract/park.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { lineReach } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import * as exact from '../geom/exactMath.ts'
import { actorId, cellCentreWorld } from '../ids.ts'
import { createRng } from '../rng.ts'

/** Those of a range that nobody has named: of which kind, how many, and where. */
export interface HerdHere { readonly kind: SpeciesId; readonly n: number; readonly cells: readonly number[] }
/** Of a hundred, so many sleep; the most of a herd that are there to see; metres from one to the next; metres round the middle a herd lies in. */
const CALM = { sleep: 62, most: 16, apart: 5.5, round: 26 } as const
/** Metres from which one on its feet looks at him, and radians a second it turns. */
const LOOKS = { from: 34, turns: 0.9 } as const

/** Room for an animal so large to lie there: nothing that stands, and no water. */
function room(level: BreachLevel, park: Pick<ParkState, 'terrain'>, at: Vec2, r: number): boolean {
  const m = level.cellWorldMetres, cell = Math.floor(at.z / m) * SITE.width + Math.floor(at.x / m)
  if (park.terrain[cell] === 'water') return false
  const y = groundAt(level, at)
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, way = { x: exact.cos(a), z: exact.sin(a) }, to = { x: at.x + way.x * r, z: at.z + way.z * r }
    if (Math.abs(groundAt(level, to) - y) > r * 0.45 || lineReach(level, { ...at, y: y + 0.7 }, way, 0, r, (c) => c.blocksMove, false) < r) return false
  }
  return true
}

export function calmActors(level: BreachLevel, park: ParkState, herds: readonly HerdHere[] = []): Actor[] {
  const rng = createRng(level.seed * 53 + 17), out: Actor[] = [], m = level.cellWorldMetres
  const lies = (kind: SpeciesId, at: Vec2, pen: Actor['pen'], i: number): void => {
    const sleeps = rng.int(100) < CALM.sleep
    out.push({ id: actorId(out.length), kind, at, facing: rng.next() * 2 * Math.PI, mode: 'home', timer: 0, rounds: -1, pack: null, pen, cause: null, penned: sleeps ? 'lies' : i % 3 === 0 ? 'eats' : 'listens' })
  }
  /** A free place among these squares, the nearest to `by` of a few tried, and apart from whoever is there. */
  const place = (cells: readonly number[], kind: SpeciesId, by: Vec2 | null, round: number): Vec2 | null => {
    const [, , long] = assetSpec(SPECIES[kind].asset).size, r = Math.max(1.4, long * 0.45)
    let best: Vec2 | null = null
    for (let i = 0; i < 60; i++) {
      const c = cells[rng.int(cells.length)]!, mid = cellCentreWorld(c as SiteCell, m), at = { x: mid.x + (rng.next() - 0.5) * m * 0.86, z: mid.z + (rng.next() - 0.5) * m * 0.86 }
      if ((by !== null && distance(at, by) > round) || out.some((a) => distance(a.at, at) < CALM.apart + r) || !room(level, park, at, r)) continue
      if (by === null) return at
      if (best === null || distance(at, by) < distance(best, by)) best = at
    }
    return best
  }
  for (const a of level.animals) { const at = place(a.cells, a.species, null, 0); if (at) lies(a.species, at, a.pen, out.length) }
  for (const h of herds) {
    const middle = place(h.cells, h.kind, null, 0)
    for (let i = 0; middle !== null && i < Math.min(CALM.most, h.n); i++) { const at = place(h.cells, h.kind, middle, CALM.round); if (at) lies(h.kind, at, null, i) }
  }
  return out
}

/** One that sleeps hears him from so near, metres; and does so again only once he has been so far away. */
const HEARS = { from: 13, again: 20 } as const
/** Its head: seconds in which it comes up, till when it stays so, and by when it lies again. */
const HEAD = { up: 1.3, stays: 6, down: 8.2 } as const
/** How far it has lifted it, 0 to 1. */
export function headUp(a: Pick<Actor, 'heardHim'>, tick: number): number {
  if (a.heardHim === undefined) return 0
  const t = (tick - a.heardHim) / TICK_HZ, k = t < HEAD.up ? t / HEAD.up : t < HEAD.stays ? 1 : Math.max(0, (HEAD.down - t) / (HEAD.down - HEAD.stays))
  return k * k * (3 - 2 * k)
}

/** A tick of theirs: whoever is on its feet and near him turns to him, and one that sleeps lifts its head as he goes by. */
export function calmTick(actors: readonly Actor[], him: Vec2, tick: Tick): Actor[] {
  const seconds = 1 / TICK_HZ
  return actors.map((a) => {
    if (a.penned === 'lies') {
      const off = distance(a.at, him)
      if (a.heardHim === undefined) return off < HEARS.from ? { ...a, heardHim: tick } : a
      if (off <= HEARS.again || headUp(a, tick) > 0) return a
      const { heardHim: _heard, ...sleeps } = a
      return sleeps
    }
    if (a.penned !== 'listens' || distance(a.at, him) > LOOKS.from) return a
    const to = exact.atan2(a.at.x - him.x, a.at.z - him.z), off = exact.atan2(exact.sin(to - a.facing), exact.cos(to - a.facing)), by = LOOKS.turns * seconds
    return Math.abs(off) < 0.02 ? a : { ...a, facing: a.facing + Math.max(-by, Math.min(by, off)) }
  })
}

// ---------------------------------------------------------------- the keeper

/** Metres a second he goes, and of every so many seconds how long he stands and looks. */
const ROUND = { pace: 1.15, every: 40, stands: 9 } as const
const ways = new WeakMap<BreachLevel, readonly Vec2[]>()
/** The squares he goes by: the walk the level leads its visitors, there and back. */
const wayOf = (level: BreachLevel): readonly Vec2[] => {
  let way = ways.get(level)
  if (!way) { const there = level.tour.cells.map((c) => cellCentreWorld(c, level.cellWorldMetres)); ways.set(level, (way = [...there, ...there.slice(1, -1).reverse()])) }
  return way
}
/** He stops for somebody so near him, metres, turns to him, and nods between those seconds, no word said; and does not again for so long. */
const GREETS = { from: 4.6, stands: 3, nods: [1, 1.9], bows: 0.2, again: 45 } as const
/** A tick of his. */
export function keeperTick(level: BreachLevel, was: BreachAct['keeper'], him: Vec2, tick: Tick): NonNullable<BreachAct['keeper']> {
  const { seconds, greets } = was ?? { seconds: tick / TICK_HZ, greets: undefined }, since = greets === undefined ? Infinity : (tick - greets) / TICK_HZ
  if (since < GREETS.stands) return was!
  const k = since > GREETS.again ? keeperNow(level, seconds) : null
  return k !== null && distance(k.at, him) < GREETS.from ? { seconds, greets: tick } : { seconds: seconds + 1 / TICK_HZ, ...(greets === undefined ? {} : { greets }) }
}
/** How far he bows his head to him now, radians; null: he goes his round. */
export function greeting(keeper: BreachAct['keeper'], tick: number): number | null {
  const t = keeper?.greets === undefined ? Infinity : (tick - keeper.greets) / TICK_HZ, [from, to] = GREETS.nods
  return t >= GREETS.stands ? null : t < from || t > to ? 0 : GREETS.bows * exact.sin(((t - from) / (to - from)) * Math.PI)
}

/** Where he is at a time of the night, the way he goes, and whether he stands. Null where there is no walk. */
export function keeperNow(level: BreachLevel, seconds: number): { readonly at: Vec2; readonly yaw: number; readonly stands: boolean; readonly walked: number } | null {
  const way = wayOf(level)
  if (way.length < 2) return null
  const turns = Math.floor(seconds / ROUND.every), into = seconds - turns * ROUND.every, goes = ROUND.every - ROUND.stands, walked = (turns * goes + Math.min(goes, into)) * ROUND.pace
  const long = way.reduce((n, p, i) => n + distance(p, way[(i + 1) % way.length]!), 0)
  let s = walked % long
  for (let i = 0; i < way.length; i++) {
    const a = way[i]!, b = way[(i + 1) % way.length]!, d = distance(a, b)
    if (s <= d || i === way.length - 1) { const t = d > 0 ? s / d : 0; return { at: { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, yaw: exact.atan2(-(b.x - a.x), -(b.z - a.z)), stands: into > goes, walked } }
    s -= d
  }
  return null
}
