/**
 * What he gave in the zoo's last year, as it turns up on the island (R373, areas/given.ts): who is here, or what has come, where there is something of it to see.
 * Each says who it is by what he was told of them in the zoo (runWords.ts OFFER_SAYS). Nobody writes how an animal fares elsewhere (R443).
 */
import type { Given } from '../areas/state.ts'
import type { GoneTo } from '../frontback/left.ts'

/** Null: nothing of it is to be seen. */
type Comes = ((name: string) => string) | null
/** By who asked first of its kind, and who asked after. */
const COMES: Readonly<Record<Given['kind'], readonly [Comes, ...Comes[]]>> = {
  buyer: [null], company: [null], park: [null], order: [null],
  sign: [(n) => `The engaged couple is here to see ${n}.`],
  film: [(n) => `${n}’s film is out.`, null],
  museum: [(n) => `New in Garden: a gold statue of ${n} from the museum.`],
  class: [(n) => `The school class is here to see ${n}.`, (n) => `The old couple is here to see ${n}.`],
  camp: [(n) => `The campers are here to see ${n}.`, (n) => `The choir is here to see ${n}.`],
}
/** Where one he made something of lives now, for the card of the place it left. */
export const LIVES: Readonly<Record<GoneTo['kind'], readonly [string, ...string[]]>> = {
  buyer: ['with the rancher', 'with the shipping man'],
  company: ['at the small zoo', 'at the farm park'],
  park: ['at a lakeside park', 'at a mountain park', 'at a prairie park'],
  order: ['with the buyer'],
}
export const livesNow = (to: GoneTo): string => LIVES[to.kind][to.nth % LIVES[to.kind].length]!
export const givenComes = (g: Given, name: string): string | null => { const of = COMES[g.kind]; return of[Math.min(g.nth, of.length - 1)]?.(name) ?? null }
