/**
 * A game that outlives an update (R337). A save holds the zoo, the island or the night as it stands, and never only what was done:
 * whoever changes a rule changes what comes next and not what is there. This folder writes that down and reads it back, whichever
 * version wrote it:
 *
 *   shape.ts                     how a value is written and read, field by field
 *   parkShape, runShape, isleShape   the shapes of all that is kept of the zoo and of the island
 *   this file                    what was read, made to fit today's rules
 *   zooKeep.ts, isleKeep.ts      a zoo, an island opened; the night is ../save.ts and nightKeep.ts
 *
 * WHAT A BUILDER DOES WHEN HE CHANGES SOMETHING THAT IS KEPT
 *
 *   a number of a rule, or a rule's code      Nothing. The zoo goes on by the new one. (The stamp and the editions still tell whether a log
 *                                             can be played again; they no longer throw anything away.)
 *   a new field in a kept type                `tsc` fails in the shape until it is named there. Write `later(shape, what an older game had)`,
 *                                             or `maybe(shape)` for an optional one. Never a bare shape: every older game would lose the thing.
 *   a field gone                              Take its line out of the shape.
 *   a field renamed, or meaning another thing One more in `KEPT`, and the thing's second word: `thing({ ... }, (raw, from) => (from < 2 ? { ...raw, new: raw.old } : raw))`.
 *   an animal, a building or a piece gone     Take it out of its table. Whoever had one is given back what it was worth, and told.
 *   the size a thing takes, a heart's ground  Nothing. What no longer stands where it stood is stood again there, or given back and told (`fitted`).
 *   the size of the site, a square's meaning  The one thing nothing here can answer: turn every square into today's in the second word of the park.
 *
 * Then `pnpm vitest run src/core/keep`: old.test.ts opens a game of every version kept in old/ and plays it on. It also fails when a shape is
 * another than the last one kept there and says what to run (`node tools/keep-old.ts`), so that the next builder's change is tried on
 * a game of yours.
 */
import { SCENERY } from '../data/scenery.ts'
import { BUILDING_SIDE, FB_BUILDING, FB_FENCE, FB_SPECIES } from '../data/frontBack.ts'
import { act, lifted, type Action } from '../frontback/actions.ts'
import { hasKeepers } from '../frontback/rules.ts'
import { KIND, N, doorOf, doorSquare, isLane, penEnds, sideOf, squareCells, type FbPark, type FbPen } from '../frontback/park.ts'
import { ledBelow } from '../frontback/ways.ts'
import { readingOf } from '../frontback/rides.ts'
import { pieceM } from './parkShape.ts'
import { worthOf, type Reading } from './shape.ts'

/** The version of what is written: one more only where a shape's second word needs to know (see above). 2: a month in place of a day (R441, dated.ts). */
export const KEPT = 2

/** What could not stay as it was, and what came back for it, $M; `crated`: an animal, unhurt, that is in a crate by the road. */
export interface Gone {
  readonly what: 'animal' | 'building' | 'gondola' | 'coaster' | 'piece' | 'resort' | 'range' | 'nursery' | 'lookout'
  readonly name: string | null
  readonly backM: number
  readonly crated?: true
}

/** A reading that keeps count of what today's game has no more. */
export function counting(from: number): Reading & { readonly gone: Gone[] } {
  const gone: Gone[] = []
  return { from, gone, lost: (what, raw) => { const name = (raw as { name?: unknown } | null)?.name; gone.push({ what: what as Gone['what'], name: typeof name === 'string' ? name : null, backM: worthOf(raw) }) } }
}
export const backOf = (gone: readonly Gone[]): number => gone.reduce((m, g) => m + g.backM, 0)

/** Money an act may never run out of. */
const RICH = 1e9
/** The park as the acts take it, whatever hour of the game it is, and what of the outcome is the ground's. */
const does = (park: FbPark, lent: (p: FbPark) => FbPark, action: Action): FbPark | null => {
  const out = act({ ...lent(park), cashM: RICH, attack: null, over: false }, action)
  if (!out.ok) return null
  const { pens, buildings, kind, owner, pathParent, laneParent, below, walks, byHand, decor, lines, coasters } = out.park
  return { ...park, pens, buildings, kind, owner, pathParent, laneParent, ...(below ? { below } : {}), ...(walks ? { walks } : {}), ...(byHand ? { byHand } : {}), ...(decor ? { decor } : {}), ...(lines ? { lines } : {}), ...(coasters ? { coasters } : {}) }
}

/** Whether a thing has the squares today's rules give it, all of them and no other. */
export function hasIts(park: FbPark, id: number, squares: readonly number[] | null): boolean {
  if (!squares || squares.some((c) => park.owner[c] !== id)) return false
  let has = 0
  for (let c = 0; c < N; c++) if (park.owner[c] === id) has++
  return has === squares.length
}
/** Whether the way laid at a gate or a door leads home. */
export function leads(parent: Int16Array, from: number): boolean {
  for (let c = from, n = 0; c >= 0 && n < N; n++) {
    if (parent[c] === -1) return true
    c = parent[c]!
  }
  return false
}

export interface Fitted {
  readonly park: FbPark
  readonly gone: readonly Gone[]
  /** Animals whose pens no longer stand: the caller's to pay for or to crate. */
  readonly pens: readonly FbPen[]
  /** Something was stood again or taken away: whoever is on his feet may stand on nothing. */
  readonly stirred: boolean
}

/**
 * A park read from a save, with whatever does not stand by today's rules stood again where it was, or taken up. `lent`: an area of the
 * island as its acts see it (areas/site.ts). One that stands as it should comes back as it went in.
 */
export function fitted(read: FbPark, lent: (p: FbPark) => FbPark = (p) => p): Fitted {
  const gone: Gone[] = [], pens: FbPen[] = []
  let park = read
  // A ride today's rules cannot run comes down before anything is asked of the park: all of them are read with it.
  const rides = (['lines', 'coasters'] as const).flatMap((of) => (read[of] ?? []).map((r) => ({ of, r })))
  for (const { of, r } of rides) {
    if (reads(lent(park), r.id)) continue
    park = lifted({ ...park, [of]: park[of]!.filter((x) => x.id !== r.id) }, r.id)
    gone.push({ what: of === 'lines' ? 'gondola' : 'coaster', name: r.name, backM: r.costM })
  }
  // The squares of what the reading has dropped already.
  const ids = new Set([...park.pens, ...park.buildings, ...park.plots, ...park.grounds, ...(park.herd ? [park.herd] : []), ...(park.lines ?? []), ...(park.coasters ?? [])].map((x) => x.id))
  for (const id of new Set(park.owner)) if (id >= 0 && id < HEARTS_FROM && !ids.has(id)) park = lifted(park, id)
  for (const p of read.pens) {
    const { front, back } = penEnds(p), stands = hasIts(park, p.id, squareCells(p.corner, sideOf(p)))
    // One that no keeper reaches has no staff path, and is opened without one: it had been laid one of 13 squares for nothing (a newcomer's zoo, 2027-01-02).
    if (stands && leads(park.pathParent, front) && (!hasKeepers(park) || p.tunnel || !isLane(park.kind[back] ?? KIND.free) || leads(park.laneParent, back))) continue
    const again = does(park, lent, { type: 'move', id: p.id, corner: p.corner, turn: p.turn })
    if (again) park = again
    else if (!stands) { park = lifted(park, p.id); pens.push(p) }
  }
  for (const b of read.buildings) {
    if (b.kind === 'visitorCenter' || b.kind === 'lab') continue
    const stands = hasIts(park, b.id, squareCells(b.corner, BUILDING_SIDE))
    if (stands && leads(park.laneParent, doorOf(b)) && (!b.tunnel || (park.below !== undefined && leads(park.below, doorOf(b))))) continue
    const again = does(park, lent, { type: 'move', id: b.id, corner: b.corner, turn: b.turn })
    if (again) park = again
    else if (!stands) { park = lifted(park, b.id); gone.push({ what: 'building', name: b.kind, backM: FB_BUILDING[b.kind].priceM }) }
  }
  const stirred = park !== read
  if (stirred) {
    const { lineBack: _l, coasterBack: _c, chalk: _k, sold: _s, ...rest } = park, here = new Set(park.pens.map((p) => p.id)), left = new Set(park.decor?.map((d) => d.id))
    park = { ...rest, broken: park.broken.filter((id) => here.has(id)) }
    for (const d of read.decor ?? []) if (!left.has(d.id)) gone.push({ what: 'piece', name: d.kind in SCENERY ? d.kind : null, backM: pieceM(d) })
  }
  return { park, gone, pens, stirred }
}
/** Ids from here up are a heart's own pieces (areas/site.ts PIECE_ID): the island sees to them. */
const HEARTS_FROM = 9000

function reads(park: FbPark, id: number): boolean {
  try { return !!readingOf(park, id) } catch { return false }
}

/** What an animal whose pen is gone is worth, where it is not kept: all that was paid for it and its fence. */
export const penM = (p: FbPen): number => FB_SPECIES[p.species].priceM + FB_FENCE[p.fence].priceM
