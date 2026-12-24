/**
 * Where a glass tunnel could go (R351), for the hand to propose: every way through a place from one free square outside it to another,
 * and of those the one the player points at. A gondola's is a straight line between two mouths; a coaster's is laid of the track's own
 * pieces, and with it come the pieces that take the track down to the mouth.
 */
import { TUNNEL } from '../data/tunnel.ts'
import type { Refusal } from './actions.ts'
import { SHAPES, endOf, lineOf, longOf } from './coaster.ts'
import { overOf } from './coasterAct.ts'
import { goesOn, headOf, wayDown, type Half } from './coasterWay.ts'
import { cableFault, postFault, reaches } from './lineAct.ts'
import { postAt } from './line.ts'
import { towersToward } from './lineWay.ts'
import { H, KIND, W, cellOf, xOf, yOf, type FbPark, type LinePost, type TrackNode, type Way8 } from './park.ts'
import { mouthWay, placesOf, takesMouth, tunnelIn, type Place } from './tunnel.ts'

type At = { readonly x: number; readonly y: number }
const gap = (a: At, b: At): number => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
const midOf = (c: number): At => ({ x: xOf(c) + 0.5, y: yOf(c) + 0.5 })
/** Squares off a place the pointer may be and still mean it. */
const NEAR = 1.6
/** The place under the pointer, or a step from it: somebody's home before a pool. */
export function placeBy(park: FbPark, at: At): Place | null {
  const places = placesOf(park), under = places.get(cellOf(Math.floor(at.x), Math.floor(at.y)))
  if (under) return under
  let best: Place | null = null, d = NEAR
  for (let y = Math.floor(at.y - NEAR); y <= at.y + NEAR; y++) for (let x = Math.floor(at.x - NEAR); x <= at.x + NEAR; x++) {
    const c = cellOf(x, y), p = c < 0 ? undefined : places.get(c)
    if (!p) continue
    const dx = Math.max(x - at.x, 0, at.x - x - 1), dy = Math.max(y - at.y, 0, at.y - y - 1), off = Math.sqrt(dx * dx + dy * dy) + (p.lives ? 0 : 0.8)
    if (off < d) { d = off; best = p }
  }
  return best
}

/** Free squares beside a place where a mouth can stand, those within reach of `about` only: a river is long. */
function mouthsBy(park: FbPark, place: Place, about: At, own: number): number[] {
  const out: number[] = [], r = TUNNEL.most + 2
  for (let y = Math.max(0, Math.floor(about.y - r)); y <= Math.min(H - 1, about.y + r); y++) for (let x = Math.max(0, Math.floor(about.x - r)); x <= Math.min(W - 1, about.x + r); x++) {
    const c = cellOf(x, y)
    if (place.cells.has(c) || !takesMouth(park, c, own)) continue
    let by = false
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = cellOf(x + dx, y + dy); if (n >= 0 && place.cells.has(n)) by = true }
    if (by) out.push(c)
  }
  return out
}

/** Why nothing can go through a place at all, or null. */
export function placeFault(park: FbPark, place: Place | null, cell: number, own: number): Refusal | null {
  if (!place) return { code: 'glass', why: 'none', cell }
  if (place.kind !== 'water' && tunnelIn(park, place.key, own)) return { code: 'glass', why: 'taken', cell }
  return null
}

// ------------------------------------------------------------------ a cable's

/** The two mouths, and the towers to the first of them, that bring a cable from `last` through the place at the pointer; or why none does. */
export function mouthsTo(park: FbPark, last: LinePost, at: At, high: boolean, own: number, already: readonly LinePost[]): { readonly add: readonly LinePost[] } | Refusal {
  const cell = cellOf(Math.floor(at.x), Math.floor(at.y)), place = placeBy(park, at), no = placeFault(park, place, cell, own)
  if (no || !place) return no!
  const mouths = mouthsBy(park, place, at, own).filter((c) => !postFault(park, { what: 'mouth', cell: c }, own, already)), from = postAt(last), found: { a: number; b: number; rank: number }[] = []
  let long = false
  for (const a of mouths) for (const b of mouths) {
    if (a === b) continue
    const p = midOf(a), q = midOf(b), l = gap(p, q)
    if (l < 2 || l > TUNNEL.most + 2.5) continue
    // Nearest the pointer, and rather in on the side the cable comes from.
    const t = Math.min(1, Math.max(0, ((at.x - p.x) * (q.x - p.x) + (at.y - p.y) * (q.y - p.y)) / (l * l))), off = gap(at, { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
    if (off > 2) continue
    let inside = 0, clear = true
    const way = mouthWay(a, b)
    for (let i = 1; i < way.length && clear; i++) {
      const c = cellOf(Math.floor((way[i]!.x + way[i - 1]!.x) / 2), Math.floor((way[i]!.y + way[i - 1]!.y) / 2))
      if (place.cells.has(c)) inside += way[i]!.s - way[i - 1]!.s
      else if (c !== a && c !== b && !(park.kind[c] === KIND.free || (own >= 0 && park.owner[c] === own))) clear = false
    }
    if (!clear || inside < Math.min(1.5, l * 0.4)) continue
    if (inside > TUNNEL.most) { long = true; continue }
    if (l > 8 + 1e-9) continue
    found.push({ a, b, rank: off * 2.2 + gap(from, p) * 0.5 - gap(from, q) * 0.22 + (l - inside) * 0.35 })
  }
  found.sort((x, y) => x.rank - y.rank || x.a - y.a || x.b - y.b)
  for (const { a, b } of found.slice(0, 24)) {
    const A: LinePost = { what: 'mouth', cell: a }, B: LinePost = { what: 'mouth', cell: b }
    if (reaches(last, A) && !cableFault(park, last, A)) return { add: [A, B] }
  }
  for (const { a, b } of found.slice(0, 6)) {
    const A: LinePost = { what: 'mouth', cell: a }, B: LinePost = { what: 'mouth', cell: b }, way = towersToward(park, last, A, high, own, [...already, B])
    if (way) return { add: [...way, A, B] }
  }
  return { code: 'glass', why: found.length ? 'reach' : long ? 'long' : 'mouth', cell }
}

/** The squares a mouth can stand on by the home at the pointer. */
export function waysAcross(park: FbPark, at: At, own: number): readonly number[] {
  const place = placeBy(park, at)
  return place && !placeFault(park, place, 0, own) ? mouthsBy(park, place, at, own) : []
}

// ------------------------------------------------------------------ a track's

/** A way through a place laid of the track's pieces: the node at its mouth, and those in the glass, the last outside again. */
interface Run { readonly mouth: TrackNode; readonly glass: readonly TrackNode[]; readonly line: readonly At[]; readonly long: number }
const runsKept = new WeakMap<FbPark, Map<string, readonly Run[]>>()
const PIECES = 3
function runsThrough(park: FbPark, place: Place, about: At, own: number): readonly Run[] {
  let of = runsKept.get(park)
  if (!of) runsKept.set(park, (of = new Map()))
  const key = `${place.key}:${own}:${place.cells.size > 36 ? `${Math.floor(about.x)},${Math.floor(about.y)}` : ''}`
  let out = of.get(key)
  if (out) return out
  const all: Run[] = [], middle = place.cells.size > 36 ? about : [...place.cells].reduce<At>((a, c) => ({ x: a.x + (xOf(c) + 0.5) / place.cells.size, y: a.y + (yOf(c) + 0.5) / place.cells.size }), { x: 0, y: 0 })
  for (const c of mouthsBy(park, place, middle, own)) for (let w = 0; w < 8; w++) {
    const mouth: TrackNode = { cell: c, way: w as Way8, up: 0 }, best = new Map<string, number>()
    const go = (from: TrackNode, glass: readonly TrackNode[], long: number, line: readonly At[]): void => {
      for (const shape of SHAPES[from.way]!) {
        const flat = endOf(from, shape), whole = long + longOf(from.way, shape)
        if (!flat || whole > TUNNEL.most + 1.6) continue
        const points = lineOf(from, shape, 0), last = place.cells.has(flat.cell) ? null : takesMouth(park, flat.cell, own)
        if (last === false || (last === null && glass.length + 1 >= PIECES)) continue
        const over = overOf(points)
        if (!over.every((o) => place.cells.has(o.cell) || o.cell === c || (last && o.cell === flat.cell))) continue
        const k = `${flat.cell}:${flat.way}`
        if ((best.get(k) ?? Infinity) <= whole + 1e-9) continue
        best.set(k, whole)
        const on = [...glass, { ...flat, glass: true as const }], way = [...line, ...points.filter((_, i) => i % 3 === 0)]
        if (last) { if (flat.cell !== c && whole - 1 <= TUNNEL.most + 1e-6 && whole >= 2) all.push({ mouth, glass: on, line: way, long: whole }) } else go({ ...flat, up: 0 }, on, whole, way)
      }
    }
    go(mouth, [], 0, [])
  }
  of.set(key, (out = all))
  return out
}
/** The squares a tunnel through the place at the pointer can come out on, for the plan to ring. */
export function waysOut(park: FbPark, at: At, own: number): readonly number[] {
  const place = placeBy(park, at)
  return place && !placeFault(park, place, 0, own) ? [...new Set(runsThrough(park, place, at, own).map((r) => r.glass.at(-1)!.cell))] : []
}
/** The pieces that bring a track down to the ground, through the place at the pointer and out of it; or why none do. */
export function glassTo(park: FbPark, h: Half, at: At): readonly TrackNode[] | Refusal {
  const own = h.of ?? -1, cell = cellOf(Math.floor(at.x), Math.floor(at.y)), place = placeBy(park, at), no = placeFault(park, place, cell, own)
  if (no || !place) return no!
  if (place.kind !== 'water' && [...h.before, ...h.after].some((n) => n.glass && place.cells.has(n.cell))) return { code: 'glass', why: 'taken', cell }
  const head = midOf(headOf(h).cell), inside = place.cells.has(cell), runs = runsThrough(park, place, at, own)
  const ranked = runs.map((r) => {
    const out = midOf(r.glass.at(-1)!.cell), off = inside ? r.line.reduce((d, p) => Math.min(d, gap(p, at)), Infinity) : gap(out, at)
    // Where he points; then by the plainest way to it and through it.
    return { r, rank: off * 2.4 + gap(head, midOf(r.mouth.cell)) * 0.55 - gap(head, out) * 0.12 + r.glass.length * 0.3 + r.long * 0.05 }
  }).filter((x) => x.rank < Infinity).sort((a, b) => a.rank - b.rank)
  const tried = new Map<string, readonly TrackNode[] | null>()
  for (const { r } of ranked) {
    const key = `${r.mouth.cell}:${r.mouth.way}`
    let down = tried.get(key)
    if (down === undefined) {
      if (tried.size >= 14) continue
      tried.set(key, (down = wayDown(park, h, r.mouth)))
    }
    if (!down) continue
    const add = [...down, ...r.glass], next: Half = { ...h, before: [...h.before, ...add] }
    if (goesOn(park, next, 1)) return add
  }
  return { code: 'glass', why: runs.length ? 'reach' : 'mouth', cell }
}
