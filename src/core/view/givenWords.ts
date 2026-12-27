/**
 * What he gave in the zoo's last year, as it turns up on the island (R373, areas/given.ts): who is here, or what has come, where there is something of it to see; and what hangs of it
 * in the hotel's hall from then on. Each says who it is by what he was told of them in the zoo (runWords.ts OFFER_SAYS). Nobody writes how an animal fares elsewhere (R443).
 */
import type { Given } from '../areas/state.ts'
import type { GoneTo } from '../frontback/left.ts'

interface Words {
  /** Null: nothing of it is to be seen but the picture in the hall. */
  readonly comes: ((name: string) => string) | null
  readonly hall: (name: string) => string
}
const picture = { comes: null, hall: (n: string) => `a picture of ${n}` }
/** By who asked first of its kind, and who asked after. */
const SAYS: Readonly<Record<Given['kind'], readonly [Words, ...Words[]]>> = {
  buyer: [picture], company: [picture], park: [picture], order: [picture],
  sign: [{ comes: (n) => `The two with ${n}’s old sign are here to see it.`, hall: (n) => `a wedding under ${n}’s old sign` }],
  film: [{ comes: (n) => `The film with ${n} is out, and more guests come for it.`, hall: (n) => `the poster of ${n}’s film` }, { comes: null, hall: (n) => `the record with ${n} on the cover` }],
  museum: [{ comes: (n) => `The museum sent a gold statue of ${n}: it is in the Garden.`, hall: (n) => `the museum’s hall, with ${n}` }],
  class: [{ comes: (n) => `Class 3b is here to see ${n}.`, hall: (n) => `a drawing of ${n} by class 3b` }, { comes: (n) => `The old couple with their chairs are here to see ${n}.`, hall: (n) => `the old couple with ${n}` }],
  camp: [{ comes: (n) => `The forty with their tents are here to see ${n}.`, hall: (n) => `forty tents by ${n}’s fence` }, { comes: (n) => `The choir is here to see ${n}.`, hall: (n) => `the choir with ${n}` }],
}
const wordsOf = (g: Pick<Given, 'kind' | 'nth'>): Words => { const of = SAYS[g.kind]; return of[Math.min(g.nth, of.length - 1)]! }
/** Where one he made something of lives now, for the card of the place it left. */
export const LIVES: Readonly<Record<GoneTo['kind'], readonly [string, ...string[]]>> = {
  buyer: ['with the rancher', 'with the shipping man'],
  company: ['at the small zoo', 'at the farm park'],
  park: ['at the park by the lakes', 'at the park in the mountains', 'at the park on the plain'],
  order: ['with whoever wrote for it'],
}
export const livesNow = (to: GoneTo): string => LIVES[to.kind][to.nth % LIVES[to.kind].length]!
export const givenComes = (g: Given, name: string): string | null => wordsOf(g).comes?.(name) ?? null
/** The hotel's card, once something hangs there. */
export const hallSays = (all: readonly { readonly given: Given; readonly name: string }[]): string => {
  const things = all.map((x) => wordsOf(x.given).hall(x.name))
  return `In its hall: ${things.length > 1 ? `${things.slice(0, -1).join(', ')} and ${things.at(-1)}` : things[0] ?? ''}.`
}
