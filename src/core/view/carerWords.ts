/**
 * What there is to read of the six keepers (R410): who looks after which animal, and what is so of that animal. Nothing of what one of them feels and nothing of himself (R442, R443):
 * what each is like is seen, where he sits and what lies by him (game/running/sixByDay.ts). By day none of it points to the night. In the order of ROSTER (data/risk.ts).
 */
import { ROSTER } from '../data/risk.ts'
import { hourAt } from '../running/clock.ts'
import type { FbPen } from '../frontback/park.ts'
import type { Run } from '../running/state.ts'
import { clockText } from './runWords.ts'

export const CARERS = {
  /** The assistant, that morning, in place of "Nobody wants anything today": a click goes to them. */
  there: (yard: boolean): string => `The keepers at ${yard ? 'the yard' : 'the lab'} want an animal each to look after.`,
  /** One of them, over their heads. */
  asks: 'Who looks after which animal?',
  /** Whoever of them is pressed. */
  asked: 'Which animal is mine?',
  /** As the last one has somebody. */
  done: 'Every animal has a keeper now.',
  /** On an animal's card. */
  by: 'Looked after by',
  /** The same for one that has nobody yet. */
  nobody: 'Who looks after it?',
  /** One who is pressed, and has nothing to tell of his animal. */
  mine: (animal: string): string => `I look after ${animal}.`,
} as const

/** That nothing is wrong with one that goes for its fence (R387): by whoever looks after it. */
export const wellSays = (who: number | undefined, name: string): string => `${ROSTER[who ?? -1] ?? 'A keeper'}: “${name} is well.”`

/** What has happened to an animal that its keeper can tell, on its card: that it was out, or that its fence held it. Empty where neither was; null while nobody looks after it. */
export function carerSays(run: Pick<Run, 'park' | 'holds'>, pen: FbPen): { readonly name: string; readonly text: string } | null {
  const name = ROSTER[pen.carer ?? -1], out = pen.had?.findLast((h) => h.what === 'out'), held = run.holds?.findLast((h) => h.pen === pen.id)
  if (name === undefined) return null
  return { name, text: out ? `${pen.name} got out on ${out.when.replace(/^D/, 'd')}.` : held ? `The fence stopped ${pen.name} at ${clockText(hourAt(held.tick))}.` : '' }
}
/** The same of one of them who is pressed: `pen`, the animal he stands by, or the first of his. */
export function keeperSays(run: Pick<Run, 'park' | 'holds'>, pen: FbPen | undefined): { readonly who: string; readonly text: string } | null {
  const says = pen && carerSays(run, pen)
  return says ? { who: says.name, text: says.text || CARERS.mine(pen.name) } : null
}
