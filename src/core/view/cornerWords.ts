/**
 * What guests say of a corner that is all of a piece (R350): what they see, by what lies on it, and never a number. The zoo has its own of each ground and the island others, and what has been said of one is not said again
 * within ten days (day-7, D398: "'There are icicles on the roof!' of the town, word for word on the island: half a twin").
 */
import { wearOf, type Corners } from '../frontback/corners.ts'
import type { FbPen } from '../frontback/park.ts'

type Says = (name: string) => string
/** `first`: as somebody comes into it in its new clothes, aloud (game/running/aloud.ts); `later`: of one who is asked there. */
interface Lines { readonly first: readonly Says[]; readonly later: readonly Says[] }
interface Both { readonly zoo: Lines; readonly isle: Lines }
const all = (...lines: readonly string[]): readonly Says[] => lines.map((l) => () => l)
/** By the ground its paving is of, 0 the animal's own. */
const GROUND_SAYS: readonly Both[] = [
  {
    zoo: { first: [(n) => `It’s all in ${n}’s colours, right down to the lamps.`, (n) => `Everything here goes with ${n}.`], later: [(n) => `Somebody has painted the whole street to go with ${n}.`, (n) => `It looks as if ${n} had chosen it all.`] },
    isle: { first: [(n) => `Look, even the path is wearing ${n}’s colours.`, (n) => `You could find ${n} from here with your eyes half shut.`], later: [(n) => `Whoever did this likes ${n} very much.`, (n) => `My kitchen does not match this well. And there is no ${n} in it.`] },
  },
  {
    zoo: { first: all('There’s grass on the roof!', 'Even the lamp has leaves on it.'), later: all('Do they mow the roof, do you think?', 'It smells of rain here.') },
    isle: { first: all('Look up! The roof is growing.', 'That lamp looks as if somebody had planted it.'), later: all('Who waters the roof?', 'I want a roof like that. My wife says no.') },
  },
  {
    zoo: { first: all('Little red tiles, all the way along!', 'It’s as if we’d gone somewhere hot.'), later: all('I only step on every second tile. Watch.', 'All it wants now is an ice cream.') },
    isle: { first: all('Red tiles! I feel warmer already.', 'This is where I would put my chair.'), later: all('We had tiles like these on our honeymoon.', 'I began to count the tiles. I got to two hundred.') },
  },
  {
    zoo: { first: all('A straw roof! Like at the beach.', 'I’ve got sand in my shoes already.'), later: all('Somebody should sell coconuts here.', 'I could take my shoes off and stay.') },
    isle: { first: all('Look, they have thatched it!', 'More sand! I had only just got it out of my shoes.'), later: all('There ought to be a hammock here.', 'My hat is made of the same stuff as that roof.') },
  },
  {
    zoo: { first: all('Flowers hanging off the lamps!', 'It’s all purple here. Can we stay?'), later: all('My aunt would move in here.', 'Purple is my colour. I have always said so.') },
    isle: { first: all('Smell that! It is the lamps.', 'Purple, as far as you can see.'), later: all('Take one of me under the flowers.', 'I am going to paint our door this colour.') },
  },
  {
    zoo: { first: all('Snow on the lamps!', 'There are icicles on the roof!'), later: all('Is it real snow?', 'I should have brought my scarf.') },
    isle: { first: all('Look, winter! They have kept a piece of it.', 'I touched it. It is cold. I touched it again.'), later: all('My glasses have steamed up.', 'We came all this way to get out of the snow.') },
  },
]
const LAMP_SAYS: Readonly<Partial<Record<number, readonly [zoo: string, isle: string]>>> = {
  3: ['Red lamps! It’s like a party.', 'Red lamps. I feel like dancing.'], 5: ['Purple lamps! Who thought of that?', 'I did not know that lamps came in purple.'], 6: ['Even the lamps are blue.', 'Blue lamps. Everybody looks like a fish.'],
}
/** Days within which nothing of this is said twice; and on which of them an asked guest has which of his lines, the last of the lamps. */
export const AGAIN = 10
const ON = [1, 4, 7] as const

/** The corner a guest is in and its lines there; null where the walk is as walks come. */
function linesAt(corners: Corners, cell: number, isle: boolean): { readonly pen: FbPen; readonly ground: number; readonly lines: Lines | null; readonly lamp: string | null } | null {
  const pen = corners.get(cell)?.pen
  if (!pen?.look?.walk) return null
  const lamp = LAMP_SAYS[pen.look.walk.lamps ?? 0]?.[isle ? 1 : 0] ?? null, worn = wearOf(pen, 'roof') ?? wearOf(pen, 'paving')
  return worn || lamp ? { pen, ground: worn ? worn.ground : -1, lines: worn ? GROUND_SAYS[worn.ground]![isle ? 'isle' : 'zoo'] : null, lamp } : null
}

/**
 * What one who walks here says of the corner he is in, as he is asked; null on most days, for each line has its one day in ten, and where two corners are of one ground, its one corner.
 */
export function cornerSays(corners: Corners, cell: number, on: { readonly day: number; readonly isle: boolean }): string | null {
  const at = linesAt(corners, cell, on.isle), k = ON.findIndex((d) => d === on.day % AGAIN)
  if (!at || k < 0) return null
  // One corner of each ground has it, another ten days later.
  const one = new Map<FbPen, number>()
  for (const [c, { pen }] of corners) if (!one.has(pen)) one.set(pen, c)
  const same = [...one].filter(([, c]) => { const o = linesAt(corners, c, on.isle); return o !== null && (k === 2 ? o.lamp === at.lamp : o.ground === at.ground) }).map(([p]) => p).sort((a, b) => a.id - b.id)
  if (same[Math.floor(on.day / AGAIN) % same.length] !== at.pen) return null
  return k === 2 ? at.lamp : at.lines?.later[k]?.(at.pen.name) ?? null
}
/** What the first one says who comes into it in its new clothes: of its two lines the first that nobody has said of late (`said`); null where both have been. */
export function cornerFirst(corners: Corners, cell: number, isle: boolean, said: (text: string) => boolean): string | null {
  const at = linesAt(corners, cell, isle)
  return at?.lines?.first.map((l) => l(at.pen.name)).find((t) => !said(t)) ?? (at && !at.lines && at.lamp && !said(at.lamp) ? at.lamp : null)
}
