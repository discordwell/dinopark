/** What the island council's money goes by (R373, running/council.ts), as the assistant says it through the closing year and the last card sums it up. */
import type { Worth } from '../data/scenery.ts'
import { ofDay, tickAt } from '../running/clock.ts'
import { councilOf, type Council, type Liked } from '../running/council.ts'
import type { Run } from '../running/state.ts'
import { SIGHT_CALLED, of } from './lineWords.ts'
import { packSays } from './runView.ts'

const PIECE_IS: Readonly<Record<Worth, string>> = { ...SIGHT_CALLED, statue: 'the statue' }
const guests = (n: number): string => n.toLocaleString('en-US')
const likedIs = (l: Liked): string => (l.what === 'walk' ? `${PIECE_IS[l.piece]} on the way to ${l.name}` : l.what === 'look' ? `the look of ${of(l.name)} pen` : l.name)
function missedIs({ missed: m, best }: Pick<Council, 'missed' | 'best'>): string {
  switch (m?.what) {
    case 'works': return `From ${of(m.name)} rail you see our lanes and yards.`
    case 'bare': return `There is nothing to stop for on the way to ${m.name}.`
    case 'few': return `On the way to ${m.name} there is ${PIECE_IS[m.piece]}, and little else to stop for.`
    case 'plain': return `${of(m.name)} pen looks like any other.`
    case 'ride': return 'There is nothing here to ride.'
    case 'full': return `How it looks, they could not ask for more. Our best day brought ${guests(best)} guests: only a fuller one would be worth more.`
    case undefined: return 'There is nothing I would change.'
  }
}
const sum = (c: Council): string => `$${c.m.toFixed(1)}M`

export const COUNCIL_SAYS = {
  /** The assistant, the first time anybody speaks of the money: after his "I'm looking into other options", months ahead of the move. */
  first: 'Whoever takes us in will come and see this place first. What they pay goes by our best day, by who comes to say goodbye, and by how it all looks.',
  /** Every forenoon after that, while there is no island. */
  today: (c: Council, bare = false): string => `If they came to see us today, they would pay ${sum(c)}.${bare ? '' : ` ${missedIs(c)}`}`,
  /** The council's people have been, the morning the island is named; and every forenoon after it. */
  been: (c: Council): string => `The council’s people came to see us.${c.liked ? ` They liked ${likedIs(c.liked)} best.` : ''} ${missedIs(c)}`,
  still: (c: Council, bare = false): string => `The council pays ${sum(c)} as we stand, and looks once more the day we go.${bare ? '' : ` ${missedIs(c)}`}`,
  /** On the last card, beside the sum: whose it is and what for. */
  paidFor: (c: Council): string => {
    // Most often the fullest day is the one on which the town came to say goodbye.
    const days = c.goodbye === c.best ? [`${guests(c.best)} guests in one day, to say goodbye`] : [`${guests(c.best)} guests on our best day`, ...(c.goodbye ? [`${guests(c.goodbye)} who came to say goodbye`] : [])]
    const all = [...days, ...(c.liked ? [likedIs(c.liked)] : [])]
    return `from the island council, for ${all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0]}`
  },
} as const
/** The advisor while the Ministry's letter lies there, not opened: something to want for the day it has. */
export const LETTER_WAITS = (best: number): string => `The letter can wait a day. Our best day brought ${guests(best)} guests. What would beat that?`

/** The hour from which the assistant's own line of the closing year is the packing's again. */
const PACKS_FROM = tickAt(13)
/** What the assistant says in the closing year while nothing presses: in the forenoon what the zoo would bring and what is missing, then what can still be made for the crossing. */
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
  const packs = ofDay(run.tick) >= PACKS_FROM ? packSays(run) : ''
  if (packs) return packs
  const c = councilOf(run)
  return COUNCIL_SAYS[run.move!.said.includes('lease') ? 'still' : 'today'](c, said(c, run.park.day, told))
}
