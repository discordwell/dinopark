/**
 * What the zoo's parties ask when their ask was met before its day (core/running/further.ts, R406): what they would come to see and when, what it pays, and, when they have been, whether they saw it.
 */
import { ROUNDS, type PartyId } from '../data/frontBack.ts'
import { monthNamed } from '../running/clock.ts'
import { shows } from '../running/further.ts'
import type { Further, Run, Want } from '../running/state.ts'
import { LETTER } from './fbWords.ts'
import { nameOf } from './runView.ts'

const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
const word = (n: number): string => NUMBER[n] ?? String(n)
const sum = (m: number): string => `$${Math.round(m * 10) / 10}M`

interface About { readonly day: number; readonly n: number; /** The animal that is alone. */ readonly who: string }
interface Voice {
  /** By that evening, for more. */
  readonly if: (x: About) => string
  /** On the row under the clock, and in the assistant's mouth. */
  readonly row: (x: About) => string
  readonly wants: (x: About) => string
}
const VOICE: Readonly<Record<Want['kind'], Voice>> = {
  kinds: {
    if: ({ n }) => `if all ${word(n)} kinds are here`,
    row: ({ n }) => `All ${word(n)} kinds of animals`,
    wants: ({ n }) => `to see all ${word(n)} kinds of animals`,
  },
  close: {
    if: () => 'if one of them has all three',
    row: () => 'Pool, shade tree and scratching post at one pen',
    wants: () => 'to see a pool, shade tree and scratching post at one pen’s front',
  },
  each: {
    if: () => 'if every one of them has all three',
    row: () => 'Pool, shade tree and scratching post at every pen',
    wants: () => 'to see a pool, shade tree and scratching post at every pen’s front',
  },
  kin: {
    if: ({ who }) => `if ${who} can see another of its kind`,
    row: ({ who }) => `Another of its kind that ${who} can see`,
    wants: ({ who }) => `to see ${who} near another of its kind`,
  },
  ride: {
    if: ({ n }) => `if one ride shows ${word(n)} kinds`,
    row: ({ n }) => `${word(n).charAt(0).toUpperCase()}${word(n).slice(1)} kinds from one ride`,
    wants: ({ n }) => `to see ${word(n)} kinds of animals from one ride`,
  },
  inside: {
    if: ({ n }) => `if ${n} people are here at once`,
    row: ({ n }) => `${n} guests at once`,
    wants: ({ n }) => `to see ${n} guests here at once`,
  },
}

export const FURTHER_WORDS = {
  /** On the strip, until the post comes. */
  open: 'Extra goal',
  now: (m: number): string => `Take ${sum(m)} now`,
  come: (month: number): string => `Come in ${monthNamed(month)}`,
  back: (m: number): string => `Take ${sum(m)} now`,
  coming: (month: number): string => `They come at the end of ${monthNamed(month)}.`,
  /** What they would come for. */
  asks: (month: number, wants: string): string => `They can come at the end of ${monthNamed(month)} ${wants}.`,
  /** What came of it. */
  saw: 'They saw what they wanted.',
  not: 'They did not see what they wanted.',
  /** Under the stamp, once he has asked them to. */
  brings: 'They keep the money till they come.',
} as const

const aboutOf = (run: Pick<Run, 'park'>, f: Further): About => ({ day: f.by, n: 'n' in f.want ? f.want.n : 0, who: f.want.kind === 'kin' ? nameOf(run.park, f.want.pen) || 'an animal now gone' : '' })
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
  const x = aboutOf(run, f), pays = `They pay ${sum(f.moreM)} ${VOICE[f.want.kind].if(x)}, else ${sum(f.elseM)}.`
  return f.goes ? { says: FURTHER_WORDS.coming(f.by), terms: pays, now: FURTHER_WORDS.back(f.nowM), come: null }
    : { says: FURTHER_WORDS.asks(f.by, VOICE[f.want.kind].wants(x)), terms: pays, now: FURTHER_WORDS.now(f.nowM), come: FURTHER_WORDS.come(f.by) }
}

export interface FurtherRow { readonly day: number; readonly what: string; readonly has: string; readonly there: boolean; readonly title: string }
let rowKept: { readonly of: Run['park']; readonly further: Further; readonly most: number | undefined; readonly day: number; readonly row: FurtherRow } | null = null
/** Whom he has asked to come, till they have been: the row under the clock. Asked for at every frame, and worked out anew when something of it has changed. */
export function furtherRow(run: Run): FurtherRow | null {
  const f = run.further
  if (!f?.goes || f.shown !== undefined) return null
  if (rowKept?.of !== run.park || rowKept.further !== f || rowKept.most !== run.today.most || rowKept.day !== run.past.length) rowKept = { of: run.park, further: f, most: run.today.most, day: run.past.length, row: rowOf(run, f) }
  return rowKept.row
}
function rowOf(run: Run, f: Further): FurtherRow {
  const x = aboutOf(run, f), { has, of } = shows(run, f.want)
  return { day: f.by, what: VOICE[f.want.kind].row(x), has: f.want.kind === 'kin' ? (has ? '✓' : '') : `${has} of ${of}`, there: has >= of, title: `${LETTER[partyOf(f)].from}: ${sum(f.moreM)} ${VOICE[f.want.kind].if(x)}, else ${sum(f.elseM)}.` }
}

/** The assistant, while nothing else is to be done: who comes, for what, and whether it is there. */
export function furtherStill(run: Run): string | null {
  const row = furtherRow(run), f = run.further
  if (!row || !f) return null
  const who = theyCome(f), x = aboutOf(run, f)
  return row.there ? '' : `${who.charAt(0).toUpperCase()}${who.slice(1)} at the end of ${monthNamed(f.by)} ${VOICE[f.want.kind].wants(x)}.`
}

/** They have been: what they say of it, and what comes with the next post. */
export const furtherSaid = (f: Further): { readonly party: PartyId; readonly from: string; readonly says: string; readonly pays: string } => ({
  party: partyOf(f), from: LETTER[partyOf(f)].from, says: FURTHER_WORDS[f.shown ? 'saw' : 'not'], pays: `+${sum(f.shown ? f.moreM : f.elseM)} next month`,
})
