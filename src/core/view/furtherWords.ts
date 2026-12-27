/**
 * What the zoo's parties say when their ask was met before its day (core/running/further.ts, R406): what they would come to see, in their own voice, and
 * in plain figures what it pays; and what they say when they have been. Whoever takes the money is told nothing more of it.
 */
import { ROUNDS, type PartyId } from '../data/frontBack.ts'
import { shows } from '../running/further.ts'
import type { Further, Run, Want } from '../running/state.ts'
import { LETTER } from './fbWords.ts'
import { nameOf } from './runView.ts'

const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
const word = (n: number): string => NUMBER[n] ?? String(n)
const sum = (m: number): string => `$${Math.round(m * 10) / 10}M`

interface About { readonly day: number; readonly n: number; /** The animal that is alone. */ readonly who: string }
interface Voice {
  readonly asks: (x: About) => string
  /** By that evening, for more. */
  readonly if: (x: About) => string
  readonly there: (x: About) => string
  readonly not: (x: About) => string
  /** On the row under the clock, and in the assistant's mouth. */
  readonly row: (x: About) => string
  readonly wants: (x: About) => string
}
const VOICE: Readonly<Record<Want['kind'], Voice>> = {
  kinds: {
    asks: ({ day, n }) => `We have hatched ${word(n)} kinds, and never seen one of them with people about. We should like to come on day ${day}, and see all ${word(n)}.`,
    if: ({ n }) => `if all ${word(n)} kinds are here`,
    there: ({ n }) => `All ${word(n)}, and people waving at them. One of us had to sit down.`,
    not: () => 'One of them was not there. We have seen the others, and it was a good day.',
    row: ({ n }) => `All ${word(n)} kinds`,
    wants: ({ n }) => `to see all ${word(n)} kinds`,
  },
  close: {
    asks: ({ day }) => `We have only ever looked down at them, through glass. On day ${day} we should like to stand before one. It comes to the rail for water, for shade and for a post to scratch on.`,
    if: () => 'if one of them has all three at its rail',
    there: () => 'It came up to the rail and breathed on us. Nobody has washed since.',
    not: () => 'It stayed at the back. We waved.',
    row: () => 'Pool, shade and post at one rail',
    wants: () => 'to stand before one, with a pool, shade and a post at its rail',
  },
  each: {
    asks: ({ day }) => `We have a list. Water, shade and a post to scratch on, for every one of them. We could come round with it on day ${day}.`,
    if: () => 'if every one of them has all three at its rail',
    there: () => 'There is a tick in every box. That has not happened to us before.',
    not: () => 'Not every box has its tick. They are well all the same, and that is what we have written.',
    row: () => 'Pool, shade and post at every rail',
    wants: () => 'to see a pool, shade and a post at every rail',
  },
  kin: {
    asks: ({ day, who }) => `Everybody here is fed, and we are pleased. But ${who} has nobody of its own kind to look at. We could come on day ${day}, and see whether it still has not.`,
    if: ({ who }) => `if ${who} can see another of its kind`,
    there: ({ who }) => `${who} has somebody to call to. We put the list away and listened.`,
    not: ({ who }) => `${who} is still by itself. It ate well while we were there.`,
    row: ({ who }) => `Another of its kind for ${who} to see`,
    wants: ({ who }) => `to see whether ${who} has company of its own kind`,
  },
  ride: {
    asks: ({ day, n }) => `We do not walk. We sit. Show us ${word(n)} kinds from one ride, and on day ${day} we come and sit in it.`,
    if: ({ n }) => `if one ride shows ${word(n)} kinds`,
    there: ({ n }) => `${word(n).charAt(0).toUpperCase()}${word(n).slice(1)} kinds, and we never left our seats. We went round twice.`,
    not: ({ n }) => `A pleasant ride. We counted, and it was not ${word(n)}. The lunch was very good.`,
    row: ({ n }) => `${word(n).charAt(0).toUpperCase()}${word(n).slice(1)} kinds from one ride`,
    wants: ({ n }) => `to see ${word(n)} kinds from one ride`,
  },
  dusk: {
    asks: ({ day, n }) => `Anybody can fill a park at noon. On day ${day} we come at seven in the evening, as the lamps are lit, and we should like to find ${n} people still here.`,
    if: ({ n }) => `if ${n} are still here at seven`,
    there: () => 'It was dark, and nobody wanted to go home. Nor did we.',
    not: () => 'By seven most of them had gone home, and so did we.',
    row: ({ n }) => `${n} still here at seven`,
    wants: ({ n }) => `to find ${n} people still here at seven`,
  },
}

export const FURTHER_WORDS = {
  /** On the strip, until the post comes. */
  open: 'More?',
  now: (m: number): string => `Send the ${sum(m)}`,
  come: (day: number): string => `Come on day ${day}`,
  back: (m: number): string => `No, send the ${sum(m)}`,
  coming: (day: number): string => `They come on day ${day}.`,
  /** Under the stamp, once he has asked them to. */
  brings: 'They keep the money till they come.',
} as const

const aboutOf = (run: Pick<Run, 'park'>, f: Further): About => ({ day: f.by, n: 'n' in f.want ? f.want.n : 0, who: f.want.kind === 'kin' ? nameOf(run.park, f.want.pen) || 'the last one' : '' })
const partyOf = (f: Further): PartyId => ROUNDS[f.round]!.partyId
/** "the investors come". */
const theyCome = (f: Further): string => { const { from } = LETTER[partyOf(f)]; return `${from.charAt(0).toLowerCase()}${from.slice(1)} ${partyOf(f) === 'welfare' ? 'comes' : 'come'}` }

export interface FurtherView {
  readonly says: string
  /** What each answer pays, and when. */
  readonly terms: string
  readonly now: string
  /** Null once he has asked them to come: then the one button takes it back. */
  readonly come: string | null
}
/** The question under a stamp, for as long as he can answer it; else null. */
export function furtherView(run: Run): FurtherView | null {
  const f = run.further
  if (!f || f.round !== run.park.round || run.letterAt === null || f.shown !== undefined) return null
  const x = aboutOf(run, f), pays = `They pay ${sum(f.moreM)} the morning after, ${VOICE[f.want.kind].if(x)}, and ${sum(f.elseM)} if not.`
  return f.goes ? { says: FURTHER_WORDS.coming(f.by), terms: pays, now: FURTHER_WORDS.back(f.nowM), come: null }
    : { says: VOICE[f.want.kind].asks(x), terms: pays, now: FURTHER_WORDS.now(f.nowM), come: FURTHER_WORDS.come(f.by) }
}

export interface FurtherRow { readonly day: number; readonly what: string; readonly has: string; readonly there: boolean; readonly title: string }
let rowKept: { readonly of: Run['park']; readonly further: Further; readonly dusk: number | undefined; readonly day: number; readonly row: FurtherRow } | null = null
/** Whom he has asked to come, till they have been: the row under the clock. Asked for at every frame, and worked out anew when something of it has changed. */
export function furtherRow(run: Run): FurtherRow | null {
  const f = run.further
  if (!f?.goes || f.shown !== undefined) return null
  if (rowKept?.of !== run.park || rowKept.further !== f || rowKept.dusk !== run.today.dusk || rowKept.day !== run.past.length) rowKept = { of: run.park, further: f, dusk: run.today.dusk, day: run.past.length, row: rowOf(run, f) }
  return rowKept.row
}
function rowOf(run: Run, f: Further): FurtherRow {
  const x = aboutOf(run, f), { has, of } = shows(run, f.want), last = run.past.at(-1)?.dusk
  const now = f.want.kind === 'dusk' ? run.today.dusk ?? last ?? 0 : has
  return { day: f.by, what: VOICE[f.want.kind].row(x), has: f.want.kind === 'kin' ? (has ? '✓' : '') : `${now} of ${of}`, there: has >= of, title: `${LETTER[partyOf(f)].from}: ${sum(f.moreM)} the morning after, ${VOICE[f.want.kind].if(x)}, and ${sum(f.elseM)} if not.` }
}

/** The assistant, while nothing else is to be done: who comes, for what, and whether it is there. */
export function furtherStill(run: Run): string | null {
  const row = furtherRow(run), f = run.further
  if (!row || !f) return null
  const who = theyCome(f), x = aboutOf(run, f)
  return row.there ? `${who.charAt(0).toUpperCase()}${who.slice(1)} on day ${f.by}, and what they want to see is here.` : `${who.charAt(0).toUpperCase()}${who.slice(1)} on day ${f.by}, ${VOICE[f.want.kind].wants(x)}.`
}

/** They have been: what they say of it, and what comes with the next post. */
export const furtherSaid = (run: Pick<Run, 'park'>, f: Further): { readonly party: PartyId; readonly from: string; readonly says: string; readonly pays: string } => ({
  party: partyOf(f), from: LETTER[partyOf(f)].from, says: VOICE[f.want.kind][f.shown ? 'there' : 'not'](aboutOf(run, f)), pays: `+${sum(f.shown ? f.moreM : f.elseM)} with the next post`,
})
