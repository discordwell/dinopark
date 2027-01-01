/**
 * The town's paper wants one of them on its first page tomorrow (R411). It is asked on the morning on which nobody writes to the zoo: the player says which, and
 * may give it a line of his own. It is printed with the next morning's post, hangs at the gate from then on, and is what the Ministry pins to its letter. It pays nothing
 * and brings nobody. Left alone, the paper takes the one most people went to see the day before.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { PLATE_MAX } from '../data/scenery.ts'
import { penById, type FbPark, type FbPen } from '../frontback/park.ts'
import type { Run } from './state.ts'

/** Who is on it. Kept as it was: the page hangs there whatever becomes of the animal. */
export interface OnPage { readonly pen: number; readonly name: string; readonly species: SpeciesId; readonly line: string }
export interface FirstPage {
  /** The day of the park, from 1, on which the paper asked. */
  readonly on: number
  readonly of?: OnPage
  /** The day it was printed; absent: not yet. */
  readonly printed?: number
  /** The paper chose: nobody told it. */
  readonly own?: true
}
/** Letters a line of his own has: as a plate (R362). */
export const PAGE_MAX = PLATE_MAX

const onPage = (pen: FbPen, line: string): OnPage => ({ pen: pen.id, name: pen.name, species: pen.species, line })

/** A morning without a letter: the paper writes, in the same month as the keepers ask; there is one such month since R468, and till then it waited for the second. Once in a zoo's life. */
export function pageMorning(run: Run): void {
  if (run.page || run.stage !== 'rounds' || !run.park.pens.length) return
  run.page = { on: run.park.day + 1 }
}
/** It can be said yet: until the next morning's post. */
export const pageAsks = (run: Pick<Run, 'page'>): boolean => run.page !== undefined && run.page.printed === undefined

/** That one, with that line under it. Again as often as he likes, till it is printed. */
export function pageOf(run: Run, pen: number, line: string): boolean {
  const p = penById(run.park, pen), said = line.replace(/\s+/g, ' ').trim()
  if (!pageAsks(run) || !p || said.length > PAGE_MAX) return false
  run.page = { on: run.page!.on, of: onPage(p, said) }
  return true
}

/** The one most people went to see yesterday; of two the one who has stood there longer. */
const favourite = (park: FbPark, looked: (pen: number) => number): FbPen | undefined => park.pens.reduce<FbPen | undefined>((a, p) => (a && looked(a.id) >= looked(p.id) ? a : p), undefined)

/** With the next morning's post it is out. */
export function pagePrinted(run: Run): void {
  if (!pageAsks(run) || run.park.day + 1 <= run.page!.on) return
  const past = run.past.at(-1), of = run.page!.of ?? ((p) => p && onPage(p, ''))(favourite(run.park, (pen) => past?.pens.get(pen)?.looked ?? 0))
  // With nobody left in the zoo there is no page.
  run.page = of ? { ...run.page!, of, printed: run.park.day + 1, ...(run.page!.of ? {} : { own: true as const }) } : undefined
}
