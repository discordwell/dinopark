/**
 * 06 rule 2, a ground: open ground on a parcel, fenced, gated, joined to the path, holding a herd or a
 * pack bought by the head. Core round nine builds only what the three test parks need (the owner,
 * 2026-12-19: "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park."):
 * a ground as data, laid on a park by `layGround`, read by the cut, by `siteOf` and by `nightOf`. No act
 * lays one and no rule says what it earns by day: those are the design round's.
 */
import { PEN_FACTS } from '../data/economy.ts'
import { FB_SPECIES, GROUND_NAMES, MAMMOTHS, OPEN_GROUND, STARS, type FenceKind, type GroundUse } from '../data/frontBack.ts'
import { FENCES } from '../data/parts.ts'
import { SPECIES } from '../data/species.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { PenOut } from './cut.ts'
import { emptyPens } from './left.ts'
import { KIND, N, W, cheb, doorOf, draftOf, inParcel, isLane, isPath, isSolid, xOf, type Draft, type FbGround, type FbPark } from './park.ts'
import { fieldOf, layRoute, routeTo, stepsFrom } from './ways.ts'

/** A ground as the night reads it: one of the park's, or the mammoths' herd once landed. */
export interface Ground {
  readonly id: number
  readonly use: GroundUse
  readonly species: SpeciesId | 'mammoth'
  readonly head: number
  readonly name: string
  readonly cells: readonly number[]
  /** Null for the herd: its ground has no fence of a pen's kinds (04 8). */
  readonly fence: FenceKind | null
  readonly front: number
  readonly back: number
}

/** Every ground the park has, the mammoths' first once they have landed. */
export function groundsOf(park: FbPark): Ground[] {
  const herd: Ground[] = park.herd
    ? [{ id: park.herd.id, use: 'herd', species: 'mammoth', head: MAMMOTHS.animals, name: GROUND_NAMES.herd, cells: park.herd.cells, fence: null, front: park.herd.front, back: park.herd.back }]
    : []
  return [...herd, ...park.grounds]
}

/**
 * A ground's two gates: the cells beside it the path and the lane reach cheapest (the back kept more
 * than STARS.unspoiltCells from the front where it can be, so its own lane spoils no view), each laid at
 * its price as any pen's ends are (04 3.2). -1 where no way can reach, and the back without `lane`.
 */
export function layGates(draft: Draft, cells: readonly number[], lane = true): { front: number; back: number } {
  const ground = new Set(cells)
  const edge: number[] = []
  for (const c of cells) {
    const x = xOf(c)
    for (const n of [c - W, c + 1, c + W, c - 1]) {
      if (n < 0 || n >= draft.kind.length || Math.abs(xOf(n) - x) > 1 || ground.has(n) || edge.includes(n)) continue
      if (!inParcel(draft, n) || draft.terrain[n] === 'ridge' || isSolid(draft.kind[n]!)) continue
      edge.push(n)
    }
  }
  edge.sort((a, b) => a - b)
  const end = (mode: 'path' | 'lane', avoid: number): number => {
    const field = fieldOf(draft, mode)
    const far = (c: number): boolean => avoid < 0 || cheb(c, avoid) > STARS.unspoiltCells
    let top = -1
    for (const c of edge) {
      if (c === avoid || field.dist[c] === Infinity) continue
      if (top < 0 || (far(c) && !far(top)) || (far(c) === far(top) && field.dist[c]! < field.dist[top]! - 1e-9)) top = c
    }
    if (top < 0) return -1
    const route = routeTo(draft, mode, field, top)!
    layRoute(draft, mode, field, route.cells)
    draft.cashM -= route.priceM
    return top
  }
  const front = end('path', -1)
  return { front, back: lane ? end('lane', front) : -1 }
}

/** The park with a ground laid on `cells`: fenced (OPEN_GROUND.fence), its gate and the path to it laid, no keeper gate, `head` of `species` on it. */
export function layGround(park: FbPark, spec: { readonly use: FbGround['use']; readonly species: SpeciesId; readonly head: number; readonly cells: readonly number[] }): FbPark {
  const draft = draftOf(park)
  const id = draft.nextId++
  for (const c of spec.cells) { draft.kind[c] = KIND.pen; draft.owner[c] = id }
  // Only its gate is laid: no keeper lane, so the park's lanes (and the pens they feed) stay as the player left them.
  const { front, back } = layGates(draft, spec.cells, false)
  draft.grounds.push({ id, use: spec.use, species: spec.species, head: spec.head, name: GROUND_NAMES[spec.use], cells: [...spec.cells].sort((a, b) => a - b), fence: OPEN_GROUND.fence, front, back })
  return draft
}

/** The cells a ground for `head` animals takes (OPEN_GROUND.cellsPerHead). */
export const groundSize = (head: number): number => Math.ceil(head * OPEN_GROUND.cellsPerHead)

/**
 * Where a ground of `size` cells fits on land nothing stands on: open or forest ground in the parcel, not a
 * way, not `avoid`. From every such cell the nearest free cells (the larger axis, then the cell's number),
 * joined side by side, until there are `size`. Every such piece, best first: one beside the guest path
 * before one that is not (its gate needs no new way), then the most compact, then the first cell.
 */
export function freeGrounds(park: FbPark, size: number, avoid: ReadonlySet<number> = new Set()): number[][] {
  const free = (c: number): boolean => park.kind[c] === KIND.free && (park.terrain[c] === 'open' || park.terrain[c] === 'forest') && inParcel(park, c) && !avoid.has(c)
  const beside = (c: number): number[] => [c - W, c + 1, c + W, c - 1].filter((n) => n >= 0 && n < N && Math.abs(xOf(n) - xOf(c)) <= 1)
  const found: { cells: number[]; spread: number; onPath: boolean; s: number }[] = []
  const seen = new Set<string>()
  for (let s = 0; s < N; s++) {
    if (!free(s)) continue
    const taken = new Set([s])
    const cells = [s]
    while (cells.length < size) {
      let next = -1
      for (const c of cells) for (const n of beside(c)) {
        if (taken.has(n) || !free(n)) continue
        if (next < 0 || cheb(n, s) < cheb(next, s) || (cheb(n, s) === cheb(next, s) && n < next)) next = n
      }
      if (next < 0) break
      taken.add(next)
      cells.push(next)
    }
    if (cells.length < size) continue
    cells.sort((a, b) => a - b)
    const key = cells.join(',')
    if (seen.has(key)) continue
    seen.add(key)
    found.push({ cells, spread: cells.reduce((t, c) => t + cheb(c, s), 0), onPath: cells.some((c) => beside(c).some((n) => isPath(park.kind[n]!))), s })
  }
  return found.sort((a, b) => Number(b.onPath) - Number(a.onPath) || a.spread - b.spread || a.s - b.s).map((f) => f.cells)
}

/** Who is out of a fence when the lights go (see `PenOut`): a pen's animal, or a ground's. */
export function outOf(species: SpeciesId, fence: FenceKind, hungry: boolean, broken: boolean): PenOut {
  const sp = SPECIES[species].breach
  const strength = sp.strength + (hungry ? PEN_FACTS.hungryStrength : 0)
  const ties = FENCES[1].ties
  return broken || fence === 'electric' ? 'out' : fence === 'moat' ? 'held'
    : strength > ties || (strength === ties && sp.getsOutOnTie) ? 'out' : strength === ties ? 'tie' : 'held'
}

/**
 * A ground at the cut (06 rule 2; grounds.ts): its cells (open ground the night walks), its fence on their
 * edge, its gate on the path and its keeper gate on the lane, and what lives on it, out as a pen's animal
 * is (the mammoths' herd is never out: no rule yet makes them a night's animal).
 */
export interface CutGround {
  readonly id: number
  readonly use: GroundUse
  readonly species: SpeciesId | 'mammoth'
  readonly name: string
  readonly head: number
  readonly cells: readonly number[]
  readonly fence: FenceKind | null
  readonly front: number
  readonly back: number
  /** Its animals are hunters: the night's raptors. */
  readonly hunter: boolean
  readonly out: PenOut
  /** No keeper with food reaches its back gate. */
  readonly hungry: boolean
  /** Broken in an earlier night and not yet mended (04 8.5). */
  readonly broken: boolean
}

/** Every ground as the cut gives it. */
export function groundsAtCut(park: FbPark): CutGround[] {
  const yards = park.buildings.filter((b) => b.kind === 'lab' || b.kind === 'yard').map(doorOf)
  const steps = stepsFrom(park, yards, isLane)
  // A place nobody lives in any more (left.ts) is no animal's ground at night, as on the island (areas/night.ts).
  const left = new Set(emptyPens(park).map((g) => g.id))
  return groundsOf(park).filter((g) => !left.has(g.id)).map((g): CutGround => {
    const broken = park.broken.includes(g.id)
    if (g.species === 'mammoth') return { ...g, hunter: false, out: 'held', hungry: false, broken }
    const ks = g.back >= 0 ? steps[g.back]! : -1
    const hungry = !(ks >= 0 && ks <= FB_SPECIES[g.species].reach)
    return { ...g, hunter: FB_SPECIES[g.species].tags.includes('hunter'), out: outOf(g.species, g.fence ?? 'wire', hungry, broken), hungry, broken }
  })
}
