/**
 * What the zoo's parties ask when their ask was met before its day (core/running/further.ts, R406): what they would come to see and when, what it pays, and, when they have been, whether they saw it.
 */
import { ROUNDS, type PartyId } from '../data/frontBack.ts'
import { monthNamed } from '../running/clock.ts'
import { isThere, shows } from '../running/further.ts'
import type { Further, Run, Want } from '../running/state.ts'
import { LETTER } from './fbWords.ts'
import { nameOf } from './runView.ts'

const sum = (m: number): string => `$${Math.round(m * 10) / 10}M`

interface About { readonly day: number; readonly n: number; /** The animal that is alone. */ readonly who: string }
interface Voice {
  /** On the row under the clock, and in the assistant's mouth. */
  readonly row: (x: About) => string
  readonly wants: (x: About) => string
}
const VOICE: Readonly<Record<Want['kind'], Voice>> = {
  kinds: {
    row: ({ n }) => `All ${n} kinds of animals`,
    wants: ({ n }) => `to see all ${n} kinds of animals`,
  },
  close: {
    row: () => 'Pool, shade tree and scratching post at one pen',
    wants: () => 'to see a pool, shade tree and scratching post at one pen’s front',
  },
  each: {
    row: () => 'Pool, shade tree and scratching post at every pen',
    wants: () => 'to see a pool, shade tree and scratching post at every pen’s front',
  },
  kin: {
    row: ({ who }) => `Another of its kind that ${who} can see`,
    wants: ({ who }) => `to see ${who} near another of its kind`,
  },
  ride: {
    row: ({ n }) => `${n} kinds of animals seen from one ride`,
    wants: ({ n }) => `to see ${n} kinds of animals from one ride`,
  },
  inside: {
    row: ({ n }) => `${n} guests at once`,
    wants: ({ n }) => `to see ${n} guests here at once`,
  },
}

export const FURTHER_WORDS = {
  /** On the strip, until the post comes. */
  open: 'Extra goal',
  now: (m: number): string => `Take ${sum(m)}`,
  come: 'Invite them',
  coming: (month: number, wants: string): string => `They come at the end of ${monthNamed(month)} ${wants}.`,
  pays: (moreM: number, elseM: number): string => `They pay ${sum(moreM)} if they see it, else ${sum(elseM)}.`,
  /** What they would come for. */
  asks: (month: number, wants: string): string => `They can come at the end of ${monthNamed(month)} ${wants}.`,
  /** What came of it. */
  saw: 'They saw what they wanted.',
  not: 'They did not see what they wanted.',
  /** On the stamp, once he has asked them to. */
  brings: 'They keep the money till they come.',
  /** How much of it is there. */
  ready: (has: number, of: number, pens: boolean): string => `${has} of ${of}${pens ? ' pens ready' : ''}`,
} as const

const aboutOf = (run: Pick<Run, 'park'>, f: Further): About => ({ day: f.by, n: 'n' in f.want ? f.want.n : 0, who: f.want.kind === 'kin' ? nameOf(run.park, f.want.pen) || 'an animal now gone' : '' })
const partyOf = (f: Further): PartyId => ROUNDS[f.round]!.partyId
/** "the investors come". */
const theyCome = (f: Further): string => { const { from } = LETTER[partyOf(f)]; return `${from.charAt(0).toLowerCase()}${from.slice(1)} ${partyOf(f) === 'welfare' ? 'comes' : 'come'}` }

export interface FurtherView {
  readonly says: string
  /** What each answer pays, and when. */
  readonly terms: string
  /** What takes the money in place of the visit; null once it is too late for that. */
  readonly now: string | null
  /** Null once he has asked them to come: then the one button takes it back. */
  readonly come: string | null
  /** How much of it is there, once they are to come. */
  readonly has: string | null
}
/**
 * What a party would come to see: the question under a stamp for as long as he can answer it, and once he has asked them to come, until they have been. It had gone with the next letter, one to four months before they
 * came, and three of four players took the visit for gone: one had every pen ready, bought two animals more, and got $18M for $32M (2027-01-01).
 */
export function furtherView(run: Run): FurtherView | null {
  const f = run.further, open = f?.round === run.park.round && run.letterAt !== null
  if (!f || f.shown !== undefined || !(f.goes || open)) return null
  const x = aboutOf(run, f), wants = VOICE[f.want.kind].wants(x), terms = FURTHER_WORDS.pays(f.moreM, f.elseM), now = open ? FURTHER_WORDS.now(f.nowM) : null
  return f.goes ? { says: FURTHER_WORDS.coming(f.by, wants), terms, now, come: null, has: hasOf(run, f) } : { says: FURTHER_WORDS.asks(f.by, wants), terms, now, come: FURTHER_WORDS.come, has: null }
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
function hasOf(run: Run, { want }: Further): string {
  const { has, of } = shows(run, want)
  return want.kind === 'kin' ? (has ? '✓' : '') : FURTHER_WORDS.ready(has, of, want.kind === 'each')
}
function rowOf(run: Run, f: Further): FurtherRow {
  const x = aboutOf(run, f)
  return { day: f.by, what: VOICE[f.want.kind].row(x), has: hasOf(run, f), there: isThere(run, f.want), title: `${LETTER[partyOf(f)].from}. ${FURTHER_WORDS.pays(f.moreM, f.elseM)}` }
}

/** The assistant, while nothing else is to be done: who comes, for what, and whether it is there. */
export function furtherStill(run: Run): string | null {
  const row = furtherRow(run), f = run.further
  if (!row || !f) return null
  const who = theyCome(f), x = aboutOf(run, f)
  return row.there ? '' : `${who.charAt(0).toUpperCase()}${who.slice(1)} at the end of ${monthNamed(f.by)} ${VOICE[f.want.kind].wants(x)}.`
}

/**
 * They have been: what they say of it, and what it brings; `paid`: whether that is there. They come as a month ends and it is paid early in the next one: "+$48M next month" stood on their letter in that very month
 * and for two months after, and was waited for (2027-01-01).
 */
export const furtherSaid = (f: Further, paid: boolean): { readonly party: PartyId; readonly from: string; readonly says: string; readonly pays: string } => ({
  party: partyOf(f), from: LETTER[partyOf(f)].from, says: FURTHER_WORDS[f.shown ? 'saw' : 'not'], pays: `+${sum(f.shown ? f.moreM : f.elseM)}${paid ? '' : ' this month'}`,
})
