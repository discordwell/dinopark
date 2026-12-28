/** What the island council's money goes by (R373, running/council.ts), as the assistant says it through the closing year and the last card sums it up. */
import type { Worth } from '../data/scenery.ts'
import { months, ofMonth } from '../running/clock.ts'
import { councilOf, type Council, type Liked } from '../running/council.ts'
import type { Run } from '../running/state.ts'
import { SIGHT_CALLED, of } from './lineWords.ts'
import { packSays } from './runView.ts'

const PIECE_IS: Readonly<Record<Worth, string>> = { ...SIGHT_CALLED, statue: 'the statue' }
const guests = (n: number): string => n.toLocaleString('en-US')
const likedIs = (l: Liked): string => (l.what === 'walk' ? `${PIECE_IS[l.piece]} on the path to ${l.name}` : l.what === 'look' ? `the look of ${of(l.name)} pen` : l.name)
function missedIs({ missed: m, best }: Pick<Council, 'missed' | 'best'>): string {
  switch (m?.what) {
    case 'works': return `For more money: hide the staff areas at ${of(m.name)} pen.`
    case 'bare': return `For more money: add statues, fountains or arches by the path to ${m.name}.`
    case 'few': return `On the way to ${m.name} there is only ${PIECE_IS[m.piece]}.`
    case 'plain': return `For more money: give ${of(m.name)} pen its own look.`
    case 'ride': return 'For more money: open a ride.'
    case 'full': return `For more money: over ${guests(best)} guests in one month.`
    case undefined: return ''
  }
}
const sum = (c: Council): string => `$${c.m.toFixed(1)}M`

export const COUNCIL_SAYS = {
  /** The assistant, the first time anybody speaks of the money: after his "I'm looking into other options", months ahead of the move. */
  first: 'You will be paid for moving: more for a busy, good-looking zoo.',
  /** In the first part of every month after that, while there is no island. */
  now: (c: Council, bare = false): string => `Moving now brings ${sum(c)}. ${bare ? '' : missedIs(c)}`.trim(),
  /** The council's people have been, as the island is named; and in the first part of every month after it. */
  been: (c: Council): string => `${c.liked ? `The island council liked ${likedIs(c.liked)} best.` : 'The island council visited your zoo.'} ${missedIs(c)}`.trim(),
  still: (c: Council, bare = false): string => `The council pays ${sum(c)} if you move now. ${bare ? '' : missedIs(c)}`.trim(),
  /** On the last card, beside the sum: whose it is and what for. */
  paidFor: (c: Council): string => {
    // Most often the fullest month is the one in which the town came to say goodbye.
    const days = c.goodbye === c.best ? [`${guests(c.best)} guests in one month, to say goodbye`] : [`${guests(c.best)} guests in your best month`, ...(c.goodbye ? [`${guests(c.goodbye)} guests at the farewell`] : [])]
    const all = [...days, ...(c.liked ? [likedIs(c.liked)] : [])]
    return `from the island council, for ${all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0]}`
  },
} as const
/** The tick of a month from which the assistant's own line of the closing year is the packing's again. */
const PACKS_FROM = months(0.4)
/** What the assistant says in the closing year while nothing presses: first in the month what the zoo would bring and what is missing, then what can still be made for the crossing. */
/** What has been said to be missing, and in which month first: once, and again only where something has changed (day-4, D130: four times of Rook's pen, "a nag"). */
export type Told = Map<string, number>
/** Whether what is missing was said in another month already. */
function said({ missed }: Pick<Council, 'missed'>, day: number, told: Told): boolean {
  if (!missed) return false
  const key = JSON.stringify(missed), first = told.get(key)
  if (first === undefined) told.set(key, day)
  return first !== undefined && first !== day
}
export function closingSays(run: Run, told: Told = new Map()): string {
  if ((run.move?.month ?? 0) === 0) return packSays(run)
  const packs = ofMonth(run.tick) >= PACKS_FROM ? packSays(run) : ''
  if (packs) return packs
  const c = councilOf(run)
  return COUNCIL_SAYS[run.move!.said.includes('lease') ? 'still' : 'now'](c, said(c, run.park.day, told))
}
