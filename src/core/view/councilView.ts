/** What the island council's money goes by (R373, running/council.ts), as the assistant says it through the closing year and the last card sums it up. */
import type { Worth } from '../data/scenery.ts'
import { months, ofMonth } from '../running/clock.ts'
import { councilOf, type Council, type Liked } from '../running/council.ts'
import type { Run } from '../running/state.ts'
import { SIGHT_CALLED, of } from './lineWords.ts'
import { packSays } from './runView.ts'

const PIECE_IS: Readonly<Record<Worth, string>> = { ...SIGHT_CALLED, statue: 'the statue' }
const guests = (n: number): string => n.toLocaleString('en-US')
const likedIs = (l: Liked): string => (l.what === 'walk' ? `${PIECE_IS[l.piece]} on the path to ${l.name}` : l.what === 'look' ? `${of(l.name)} pen` : l.name)
function missedIs({ missed: m, best }: Pick<Council, 'missed' | 'best'>): string {
  switch (m?.what) {
    case 'works': return `hide staff areas at ${of(m.name)} pen`
    case 'bare': case 'few': return `decorate the path to ${m.name}`
    case 'plain': return `style ${of(m.name)} pen`
    case 'ride': return 'open a ride'
    case 'full': return `over ${guests(best)} guests in a month`
    case undefined: return ''
  }
}
const sum = (c: Council): string => `$${c.m.toFixed(1)}M`

export const COUNCIL_SAYS = {
  /** The assistant, the first time anybody speaks of the money: after his line `nothingGreat` (theMove.ts), months ahead of the move. */
  first: 'You will be paid for moving: more for a busy, good-looking zoo.',
  /** In the first part of every month after that: what is still missing, and where nothing is or that was said (`bare`), the sum. Both at once did not fit the bar. `early`: he has not heard of an island yet; then as the button calls it (moveWords.ts `leave`). */
  now: (c: Council, bare = false, early = false): string => { const more = bare ? '' : missedIs(c); return more ? `For more money when you move: ${more}.` : `${early ? 'Close the zoo' : 'Move to the island'} now: +${sum(c)}.` },
  /** The council's people have been, as the island is named. */
  been: (c: Council): string => `${c.liked ? `The island council liked ${likedIs(c.liked)} best.` : 'The island council visited your zoo.'}`,
  /** On the last card, beside the sum: whose it is and what for. How many came stands over it. */
  paidFor: (c: Council): string => {
    const all = ['your best month', ...(c.goodbye ? ['the farewell'] : []), ...(c.liked ? [likedIs(c.liked)] : [])]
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
  return COUNCIL_SAYS.now(c, said(c, run.park.day, told), !run.move?.said.includes('lease'))
}
