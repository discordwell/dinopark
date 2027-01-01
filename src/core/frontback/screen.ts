/**
 * What would hide the works from a pen's guests (R289): the fewest pieces of a hedge, or where a hedge is too low of a
 * wall, that shut out what they see now. The assistant points at it the first time guests mind; the scripted players lay it.
 */
import { LOOKS, SCENERY, SPOT, type SceneryKind } from '../data/scenery.ts'
import { act, type Action, type Put } from './actions.ts'
import { likeIt } from './brought.ts'
import { reading } from './hand.ts'
import { eyesAt, hides, lookedAt, meets, type Body, type Point3 } from './hides.ts'
import { W, H, openTo, penEnds, xOf, yOf, type FbPark } from './park.ts'
import { SW, hasCome, refusedAt, spotAt, sxOf, syOf } from './pieces.ts'

type Decor = Extract<Action, { readonly type: 'decor' }>

const kept = new WeakMap<Uint8Array, { readonly decor: FbPark['decor']; readonly round: number; readonly shed: FbPark['shed']; readonly of: Map<number, Decor | null> }>()
/** The act that would hide the works from pen `id`'s guests, or null: they see none, or nothing would. Remembered while the ground stays as it is, whatever the purse holds. */
export function screenFor(park: FbPark, id: number): Decor | null {
  let known = kept.get(park.kind)
  if (!known || known.decor !== park.decor || known.round !== openTo(park) || known.shed !== park.shed) kept.set(park.kind, (known = { decor: park.decor, round: openTo(park), shed: park.shed, of: new Map() }))
  const { of } = known
  let out = of.get(id)
  if (out === undefined) of.set(id, (out = (['hedge', 'wall', 'trees'] as const).filter((k) => hasCome(park, k)).map((k) => rowOf(park, id, k)).find((a) => a !== null) ?? null))
  return out
}

const prices = new WeakMap<Decor, number>()
/** The same as something to say and to lay at one press: how many of what, and what they cost with what lies free. */
export interface Between { readonly kind: Screen; readonly n: number; readonly priceM: number; readonly row: Decor }
export function betweenFor(park: FbPark, id: number): Between | null {
  const row = screenFor(park, id)
  if (!row) return null
  const { brought: _, ...bought } = park, n = row.put.length
  let priceM = prices.get(row)
  if (priceM === undefined) { const out = act({ ...bought, cashM: 1e6 }, row); prices.set(row, (priceM = out.ok ? out.priceM : 0)) }
  // Those that came along from the zoo are laid first, and cost nothing.
  return { kind: row.put[0]!.kind as Screen, n, priceM: (priceM * Math.max(0, n - (likeIt(park.brought, row.put[0]!)?.n ?? 0))) / n, row }
}

/** What that row is of: a hedge, or where a hedge is too low, a wall or trees. */
export type Screen = 'hedge' | 'wall' | 'trees'
/** What would hide the works from pen `id`'s guests; null where nothing would, or they see none. */
export const screenKind = (park: FbPark, id: number): Screen | null => (screenFor(park, id)?.put[0]?.kind as Screen | undefined) ?? null
/** The pen whose guests mind the works and what would hide them, for the assistant to name; null where none do, or nothing would. */
export function screenWanted(park: FbPark): { readonly pen: string; readonly kind: Screen; readonly n: number } | null {
  for (const p of reading(park).pens) {
    const row = p.lack === 'eye' ? screenFor(park, p.pen.id) : null
    if (row) return { pen: p.pen.name, kind: row.put[0]!.kind as Screen, n: row.put.length }
  }
  return null
}

/** Spots of cells this far from the platform are tried: what stands beyond the works hides nothing. */
const AROUND = 2

function rowOf(park: FbPark, id: number, kind: Extract<SceneryKind, 'hedge' | 'wall' | 'trees'>): Decor | null {
  const read = reading(park).pens.find((p) => p.pen.id === id)
  if (!read?.spoiledBy.length) return null
  const { front } = penEnds(read.pen), eyes = eyesAt(front, read.pen.turn)
  /** Every look at the works that nothing stops yet, with the works it is of. */
  const looks: { readonly of: number; readonly from: Point3; readonly to: Point3 }[] = []
  for (const cell of read.spoiledBy) for (const from of eyes) for (const to of lookedAt(park, cell)) if (!hides(park, from, to)) looks.push({ of: cell, from, to })
  const allowed = Math.floor(eyes.length * 4 * LOOKS.glimpse + 1e-9)
  const left = new Map(read.spoiledBy.map((c) => [c, looks.filter((l) => l.of === c).length]))
  const body = SCENERY[kind].body!, half = SPOT.metres / 2
  // What each free spot would stop, laid along either way.
  const spots: { readonly spot: number; readonly stops: readonly number[] }[] = []
  const x0 = Math.max(0, xOf(front) - AROUND), x1 = Math.min(W - 1, xOf(front) + AROUND), y0 = Math.max(0, yOf(front) - AROUND), y1 = Math.min(H - 1, yOf(front) + AROUND)
  for (let y = y0 * SPOT.aCell; y < (y1 + 1) * SPOT.aCell; y++) for (let x = x0 * SPOT.aCell; x < (x1 + 1) * SPOT.aCell; x++) {
    const spot = spotAt(x, y)
    if (refusedAt(park, { kind, spot, turn: 'south' })) continue
    const mx = x * SPOT.metres + half, mz = y * SPOT.metres + half, d = body.d / 2
    const boxes: Omit<Body, 'is'>[] = [{ x0: mx - half, x1: mx + half, z0: mz - d, z1: mz + d, from: 0, to: body.to }, { x0: mx - d, x1: mx + d, z0: mz - half, z1: mz + half, from: 0, to: body.to }]
    const stops = boxes.map((b) => looks.flatMap((l, i) => (meets(b, l.from, l.to) >= 0 ? [i] : []))).reduce((a, b) => (b.length > a.length ? b : a))
    if (stops.length) spots.push({ spot, stops })
  }
  const gone = new Set<number>(), chosen: number[] = []
  /** Some look slips past a corner as the row really stands: on until every one of them is stopped. */
  let all = false
  const act_ = (): Decor => ({ type: 'decor', put: chosen.map((spot): Put => ({ kind, spot, turn: turnAt(spot, chosen), look: 0, ink: 0 })), take: [] })
  // The spot that stops most of what is still seen, one after another, beside those chosen where it is all one.
  while (chosen.length < 16) {
    let best: (typeof spots)[number] | null = null, most = 0
    for (const s of spots) {
      if (chosen.includes(s.spot)) continue
      let n = 0
      for (const i of s.stops) if (!gone.has(i) && (all || left.get(looks[i]!.of)! > allowed)) n++
      if (!n) continue
      if (chosen.some((c) => Math.abs(sxOf(c) - sxOf(s.spot)) + Math.abs(syOf(c) - syOf(s.spot)) === 1)) n += 0.5
      if (n > most) { most = n; best = s }
    }
    if (!best) break
    chosen.push(best.spot)
    for (const i of best.stops) if (!gone.has(i)) { gone.add(i); left.set(looks[i]!.of, left.get(looks[i]!.of)! - 1) }
    if ([...left.values()].every((n) => n <= allowed)) {
      // As it would really stand, joined to what is beside it.
      const rich = { ...park, cashM: 1e6 }, out = act(rich, act_())
      if (out.ok && !reading(out.park).pens.find((p) => p.pen.id === id)!.spoiledBy.length) return act_()
      all = true
    }
  }
  return null
}
/** Along its neighbours: a hedge alone lies across the look, which the joins see to as soon as there are two. */
const turnAt = (spot: number, chosen: readonly number[]): Put['turn'] => (chosen.includes(spot - SW) || chosen.includes(spot + SW) ? 'east' : 'south')

