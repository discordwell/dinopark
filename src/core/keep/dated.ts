/**
 * Games kept from before a month was a month (R441, KEPT 2). Their clock is the same, 1,080 ticks to what was a day, so a zoo of day N stands in its Nth
 * month and goes on. What differs is written anew as it is read: the dates cut under a statue, the letter that opens itself on a day, and who came in the
 * last month, which nobody had counted.
 */
import { MONTH_TICKS, dateOf, ofMonth } from '../running/clock.ts'
import { runs } from './shape.ts'

type Raw = Readonly<Record<string, unknown>>
/** The months an island from before then is taken to have behind it: what a zoo and its closing year came to. */
export const BEFORE_ISLE = 16
/** And the month in which such a zoo's closing year began, for what was dated by that year alone. */
const CLOSING = 9

/** `Day 4`, `Month 3` and `Day 7 of the island` as dates. */
export function dated(when: string): string {
  const isle = /^Day (\d+) of the island$/.exec(when), day = /^Day (\d+)$/.exec(when), month = /^Month (\d+)$/.exec(when)
  return isle ? dateOf(BEFORE_ISLE + Number(isle[1]) - 1) : day ? dateOf(Number(day[1]) - 1) : month ? dateOf(CLOSING + Number(month[1]) - 1) : when
}
/** A moment of an animal's with its date as today's calendar has it. */
export const momentDated = (raw: Raw, from: number): Raw => (from < 2 && typeof raw.when === 'string' ? { ...raw, when: dated(raw.when) } : raw)

/** The letter that lies there opened itself on the morning of a day. */
export const sealedDated = (raw: Raw, from: number): Raw => (from < 2 && typeof raw.opensOn === 'number' ? { ...raw, opensAt: (raw.opensOn - 1) * MONTH_TICKS } : raw)

/** On an island the next letter came on the morning of a day, and lay in the save as that day's. */
export function isleDated(raw: Raw, from: number): Raw {
  const letter = raw.letter as Raw | undefined
  return from < 2 && typeof letter?.from === 'number' && typeof raw.day === 'number' && letter.from > raw.day && !letter.waits ? { ...raw, letter: { ...letter, at: letter.from * MONTH_TICKS } } : raw
}

/** So many people still there at seven in the evening are so many at one moment. */
export const wantDated = (raw: unknown, from: number): unknown => (from < 2 && (raw as Raw | null)?.kind === 'dusk' ? { ...(raw as Raw), kind: 'inside' } : raw)

/** Those who had come today so far, spread over the month that runs, and yesterday's over what of theirs is not a month ago yet. */
export function cameDated(raw: Raw, from: number): Raw {
  if (from >= 2 || typeof raw.tick !== 'number') return raw
  const counted = (t: unknown): number => { const n = (t as { counted?: unknown } | undefined)?.counted; return typeof n === 'number' ? n : 0 }
  const now = ofMonth(raw.tick) + 1, today = counted(raw.today), before = Math.round((Array.isArray(raw.past) ? counted(raw.past.at(-1)) : 0) * (1 - now / MONTH_TICKS))
  const cameAt = new Uint16Array(MONTH_TICKS)
  for (let i = 0; i < today; i++) cameAt[Math.floor((now * i) / today)]!++
  for (let i = 0; i < before; i++) cameAt[now + Math.floor(((MONTH_TICKS - now) * i) / before)]!++
  return { ...raw, came: today + before, cameAt: runs(cameAt) }
}
