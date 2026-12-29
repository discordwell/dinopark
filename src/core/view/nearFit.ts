/**
 * What is in the way of what is held, for the plan to redden, and the nearest ground that would take it: beside every refusal, so that a
 * place somebody has set his heart on is moved a few squares and not hunted for (day-1, steps 153 to 190: nine refusals for a
 * diplodocus by the river). The best ground there is stays gold (goodSpot.ts); this is the ground nearest to where he points.
 */
import { hypot2 } from '../geom/exactMath.ts'
import type { Refusal } from '../frontback/actions.ts'
import { KIND, TURNS, cheb, groundTakes, isSolid, penById, squareCells, xOf, yOf, type FbPark, type Turn } from '../frontback/park.ts'
import { litFor, richOf } from './bestTurn.ts'
import { cornerAt, fitCorners, sideOfHeld, type Held } from './fbView.ts'
import { goodSpot } from './goodSpot.ts'
import { NEAR_FIT } from './runWords.ts'

export interface NearFit { readonly cells: readonly number[]; /** Squares from where it is held now, on the larger axis. */ readonly off: number; readonly fed: boolean }

const isPen = (park: FbPark, held: Held): boolean => (held.kind === 'part' ? held.part.type === 'pen' : held.kind === 'moving' && penById(park, held.id) !== undefined)
/** The nearest place that takes it, turned any of these ways; one where keepers would feed it before one a few squares nearer where they would not. Null where nothing takes it. */
export function nearFit(park: FbPark, held: Held, cell: number, turns: readonly Turn[] = TURNS): NearFit | null {
  const rich = richOf(park), side = sideOfHeld(rich, held), want = cornerAt(cell, side), fed = new Set(litFor(rich, held, turns).near)
  let best: (NearFit & { readonly far: number }) | null = null
  for (const corner of new Set(turns.flatMap((t) => fitCorners(rich, held, t)))) {
    const cells = squareCells(corner, side)!, feeds = cells.every((c) => fed.has(c)), off = cheb(corner, want)
    const far = hypot2(xOf(corner) - xOf(want), yOf(corner) - yOf(want)) + (feeds ? 0 : UNFED)
    if (!best || far < best.far) best = { cells, off, fed: feeds, far }
  }
  return best
}
/** Squares further he would go for ground it is fed on. */
const UNFED = 6

/** Every square under it that cannot take it, for the plan to redden: the one the rules name first is seldom all of them. */
export function blockedUnder(park: FbPark, held: Held, corner: number): number[] {
  const own = held.kind === 'moving' ? held.id : -1
  return (squareCells(corner, sideOfHeld(park, held)) ?? []).filter((c) => !groundTakes(park.terrain[c]!, isPen(park, held)) || (park.kind[c] !== KIND.free && park.owner[c] !== own))
}

const STANDS: ReadonlySet<Refusal['code']> = new Set(['occupied', 'ground', 'wood', 'house', 'low', 'tall', 'glass'])
/** What a ride in hand would stand on or strike, all the squares it has: they are reddened, for the line beside the hand says only that something is in the way. */
export function struck(park: FbPark, fault: Refusal): number[] {
  if (!STANDS.has(fault.code) || !('cell' in fault) || fault.cell < 0) return []
  const { cell } = fault, owner = park.owner[cell]!
  return isSolid(park.kind[cell]!) && owner >= 0 ? [...park.owner.keys()].filter((c) => park.owner[c] === owner && park.kind[c] === park.kind[cell]) : [cell]
}
/** Whether the nearest is the best there is as well, which is gold already. */
export function isGold(park: FbPark, held: Held, near: NearFit): boolean {
  const species = held.kind === 'part' && held.part.type === 'pen' ? held.part.species : null, gold = species ? goodSpot(park, species) : null
  return gold?.fed === true && gold.corner === near.cells[0]
}
/** Under a refusal: the nearest ground that would do, or that there is none. */
export const nearSays = (park: FbPark, held: Held, near: NearFit | null, golden = true): string => (near ? NEAR_FIT.at(near.off, golden && isGold(park, held, near) ? 'gold' : 'white') : NEAR_FIT.none)
