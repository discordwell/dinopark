/**
 * What people do who have just come off a ride: they do not go straight on. Where the player has laid something by its stairs, beds, trees, a statue,
 * they walk about in it and stand before a thing or two; where he has not, some stay at the foot of the stairs and watch the
 * next one go. A garden that lies off every walk had nobody in it (the first fresh player of the coaster: "I was waiting for somebody to walk through it").
 * The rules keep only which pieces and until when; where a party is meanwhile follows from that, for whoever draws it.
 */
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { RUN_GUESTS, RUN_STROLL as STROLL } from '../data/running.ts'
import { hypot2 } from '../geom/exactMath.ts'
import { KIND, cellOf, isPath, xOf, yOf, type FbPark } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { SCENERY, type SceneryKind } from '../data/scenery.ts'

/** Which pieces a party goes to, in their order (none: it stands by the stairs), and the tick it set out. */
export interface Stroll { readonly from: number; readonly pieces: readonly number[] }
interface Spot { readonly x: number; readonly z: number }

/** Metres a party walks in a tick: as on the walks. */
const PACE = M / RUN_GUESTS.ticksACell
const SEEN: ReadonlySet<SceneryKind> = new Set<SceneryKind>(['flowers', 'trees', 'statue', 'fountain', 'topiary', 'bench', 'arch'])

const foot = (door: number): Spot => ({ x: (xOf(door) + 0.5) * M, z: (yOf(door) + 0.5) * M })
/** Whether one can walk straight from one place to another: over free ground and paths, not through water, rock, a wood or a fence. */
export function openTo(park: FbPark, a: Spot, b: Spot): boolean {
  const n = Math.max(1, Math.ceil(hypot2(b.x - a.x, b.z - a.z) / 4))
  for (let i = 0; i <= n; i++) {
    const c = cellOf(Math.floor((a.x + ((b.x - a.x) * i) / n) / M), Math.floor((a.z + ((b.z - a.z) * i) / n) / M))
    if (c < 0 || !(isPath(park.kind[c]!) || (park.kind[c] === KIND.free && park.terrain[c] === 'open'))) return false
  }
  return true
}
/** Where one stands to look at a piece: before it, on the side one comes from. */
function before(piece: { readonly kind: SceneryKind; readonly x: number; readonly z: number }, from: Spot): Spot {
  const d = Math.max(1e-6, hypot2(from.x - piece.x, from.z - piece.z)), out = 3 * Math.max(...SCENERY[piece.kind].spots) + 1.6
  return { x: piece.x + ((from.x - piece.x) / d) * out, z: piece.z + ((from.z - piece.z) / d) * out }
}

const gardens = new WeakMap<FbPark, Map<number, readonly number[]>>()
/** The pieces beside a ride's stairs that one can walk to over the grass, the nearest first. */
export function gardenBy(park: FbPark, door: number): readonly number[] {
  let of = gardens.get(park)
  if (!of) gardens.set(park, (of = new Map()))
  let out = of.get(door)
  if (!out) {
    const from = foot(door)
    out = (park.decor ?? []).filter((p) => SEEN.has(p.kind)).map((p) => ({ id: p.id, kind: p.kind, ...middleOf(p) })).map((p) => ({ ...p, d: hypot2(p.x - from.x, p.z - from.z) }))
      .filter((p) => p.d <= STROLL.within && openTo(park, from, before(p, from))).sort((a, b) => a.d - b.d || a.id - b.id).map((p) => p.id)
    of.set(door, out)
  }
  return out
}

/** The way of a stroll, corner by corner from the stairs and back to them. */
function wayOf(park: FbPark, door: number, pieces: readonly number[]): readonly Spot[] {
  const out = [foot(door)]
  for (const id of pieces) {
    const p = park.decor?.find((q) => q.id === id)
    if (p) out.push(before({ kind: p.kind, ...middleOf(p) }, out.at(-1)!))
  }
  return [...out, out[0]!]
}
const lengths = (way: readonly Spot[]): readonly number[] => way.slice(1).map((b, i) => hypot2(b.x - way[i]!.x, b.z - way[i]!.z))

/** What party `id` does by the stairs at `door`, with so many ticks to spare; null: it goes straight on. `ticks`: how long it stays. */
export function strollFor(park: FbPark, door: number, id: number, spare: number): { readonly pieces: readonly number[]; readonly ticks: number } | null {
  const all = gardenBy(park, door)
  if (!all.length) return id % STROLL.watchers === 0 && spare >= STROLL.watches ? { pieces: [], ticks: STROLL.watches } : null
  // Each party its own, spread over what there is; what stands by itself is gone to by more of them than one bed of many.
  const single = all.filter((p) => { const k = park.decor!.find((q) => q.id === p)!.kind; return k !== 'flowers' && k !== 'trees' })
  const many = Array.from({ length: 1 + (id % STROLL.most) }, (_, i) => (i === 0 && single.length && id % 2 ? single[id % single.length]! : all[(id * 7 + i * 13) % all.length]!))
  for (let n = many.length; n > 0; n--) {
    const pieces = [...new Set(many.slice(0, n))], way = wayOf(park, door, pieces)
    if (!way.every((b, i) => i === 0 || openTo(park, way[i - 1]!, b))) continue
    const ticks = Math.ceil(lengths(way).reduce((a, b) => a + b, 0) / PACE) + STROLL.stands * pieces.length
    if (ticks <= spare) return { pieces, ticks }
  }
  return null
}

/** Where a party is on its stroll, `now` in ticks: on the ground in metres, and the way it looks; `walks`: between two places. */
export function strollAt(park: FbPark, door: number, stroll: Stroll, now: number): { readonly x: number; readonly z: number; readonly dx: number; readonly dz: number; readonly walks: boolean } {
  if (!stroll.pieces.length) {
    // On the grass beside the foot of the stairs, looking up at the ride.
    const at = foot(door), ride = [[0, -1], [1, 0], [0, 1], [-1, 0]].find(([x, y]) => { const c = cellOf(xOf(door) + x!, yOf(door) + y!); return c >= 0 && park.kind[c] === KIND.building }) ?? [0, -1]
    return { x: at.x, z: at.z, dx: ride[0]!, dz: ride[1]!, walks: false }
  }
  const way = wayOf(park, door, stroll.pieces), long = lengths(way)
  let t = Math.max(0, now - stroll.from)
  for (const [i, m] of long.entries()) {
    const a = way[i]!, b = way[i + 1]!, ticks = m / PACE, dx = (b.x - a.x) / Math.max(1e-6, m), dz = (b.z - a.z) / Math.max(1e-6, m)
    if (t < ticks) return { x: a.x + (b.x - a.x) * (t / ticks), z: a.z + (b.z - a.z) * (t / ticks), dx, dz, walks: true }
    t -= ticks
    if (i < long.length - 1) { if (t < STROLL.stands) return { x: b.x, z: b.z, dx, dz, walks: false }; t -= STROLL.stands }
  }
  return { ...way[0]!, dx: 0, dz: 1, walks: false }
}
