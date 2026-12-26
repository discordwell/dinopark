/**
 * What he gave in the zoo's last year, as it turns up on the island (R373, areas/given.ts): what the assistant says the morning it does, what hangs of it
 * in the hotel's hall from then on, and what is said at the animal's rail. Each says who it is by what he was told of them in the zoo (runWords.ts OFFER_SAYS).
 */
import type { Given } from '../areas/state.ts'
import type { GoneTo } from '../frontback/left.ts'

interface Words {
  readonly comes: (name: string) => string
  readonly hall: (name: string) => string
  readonly rail?: (name: string) => string
}
/** By who asked first of its kind, and who asked after. */
const SAYS: Readonly<Record<Given['kind'], readonly [Words, ...Words[]]>> = {
  buyer: [
    { comes: (n) => `A card from the rancher up north. ${n} has the whole hill, and stands at the gate at six every evening.`, hall: (n) => `the rancher’s card of ${n} on its hill` },
    { comes: (n) => `The boat that brings our feed has a new name on it: ${n}. The shipping man painted it himself.`, hall: (n) => `a picture of the boat called ${n}` },
  ],
  company: [
    { comes: (n) => `The small zoo upstate writes. Theirs has eaten since the day ${n} came, and the two are never apart.`, hall: (n) => `a picture of ${n} and its friend upstate` },
    { comes: (n) => `The twins have sent a drawing. It is ${n}, their own one, and a great deal of hay.`, hall: (n) => `the twins’ drawing of ${n}` },
  ],
  sign: [{ comes: (n) => `The two with ${n}’s old sign over their door are married. They are here for the week after, and asked for ${n} before their room.`, hall: (n) => `a wedding, under ${n}’s old sign`, rail: (n) => `It was ${n} who heard you say yes.` }],
  film: [
    { comes: (n) => `The film is out, and ${n} is on every poster. People ask for it at the desk.`, hall: (n) => `the poster of ${n}’s film`, rail: () => 'That is the one from the film!' },
    { comes: (n) => `The record is out, with ${n} behind the band. The bar plays nothing else.`, hall: (n) => `the record with ${n} on the cover`, rail: (n) => `${n} is taller than on the record.` },
  ],
  museum: [{ comes: (n) => `The town museum has had ${n} cast once more, in gold, and sent it after us. It waits in the Garden.`, hall: (n) => `the museum’s hall, with ${n} in the middle` }],
  class: [
    { comes: (n) => `Class 3b is here, all twenty-six of them. They asked for nothing but the way to ${n}.`, hall: (n) => `a drawing of ${n} by all of class 3b`, rail: (n) => `We drew you every Friday, ${n}!` },
    { comes: (n) => `The old couple who came to ${n} every day are at the hotel. They have brought their own chairs.`, hall: (n) => `the old couple’s picture with ${n}`, rail: (n) => `There you are, ${n}. It was a long way.` },
  ],
  // One he made something of and sold (R391): the parks that took them; and whoever wrote to the island for one.
  park: [
    { comes: (n) => `The park by the lakes writes. ${n} has a meadow down to the water, and comes when the keeper’s girl whistles.`, hall: (n) => `the park by the lakes, with ${n} at the water` },
    { comes: (n) => `A picture of ${n}, from the park over the mountains. It lies in the sun, and somebody has painted its name on the gate.`, hall: (n) => `${n} asleep in the sun, over the mountains` },
    { comes: (n) => `The park on the plain writes. ${n} was shy for a week. Now it walks along the fence with the school bus every morning.`, hall: (n) => `${n} and the school bus` },
  ],
  order: [
    { comes: (n) => `Whoever asked for one like ${n} has written. It arrived well, ate at once, and has the best view of the house.`, hall: (n) => `${n} in its new home` },
    { comes: (n) => `A picture of ${n} has come, with a ribbon round it. They had a party when it arrived.`, hall: (n) => `the party for ${n}` },
    { comes: (n) => `They write that ${n} knows its new name by now, and still turns round when somebody says the old one.`, hall: (n) => `a letter about ${n}` },
  ],
  camp: [
    { comes: (n) => `The forty with their tents have found us, and brought friends. They ask if ${n} still likes to be sung to.`, hall: (n) => `forty tents by ${n}’s fence, at night`, rail: () => 'It knows our song!' },
    { comes: (n) => `The choir is at the hotel. Nobody ever listened to them as ${n} did, they say.`, hall: (n) => `the choir, with ${n} looking on`, rail: (n) => `Shall we, for ${n}?` },
  ],
}
const wordsOf = (g: Pick<Given, 'kind' | 'nth'>): Words => { const of = SAYS[g.kind]; return of[g.kind === 'park' || g.kind === 'order' ? g.nth % of.length : Math.min(g.nth, of.length - 1)]! }
/** Where one he made something of lives now, for the card of the place it left. */
export const LIVES: Readonly<Record<GoneTo['kind'], readonly [string, ...string[]]>> = {
  buyer: ['with the rancher up north', 'by the sea, with the shipping man'],
  company: ['at the small zoo upstate', 'with the twins, on their farm'],
  park: ['at the park by the lakes', 'at the park over the mountains', 'at the park on the plain'],
  order: ['with whoever wrote for it'],
}
export const livesNow = (to: GoneTo): string => LIVES[to.kind][to.nth % LIVES[to.kind].length]!
export const givenComes = (g: Given, name: string): string => wordsOf(g).comes(name)
export const givenRail = (g: Given, name: string): string | null => wordsOf(g).rail?.(name) ?? null
/** The hotel's card, once something hangs there. */
export const hallSays = (all: readonly { readonly given: Given; readonly name: string }[]): string => {
  const things = all.map((x) => wordsOf(x.given).hall(x.name))
  return `In its hall: ${things.length > 1 ? `${things.slice(0, -1).join(', ')} and ${things.at(-1)}` : things[0] ?? ''}.`
}
