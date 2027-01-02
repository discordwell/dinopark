/** The running clock (R245, R441): ticks to months, the date a person reads, and the light. Pure arithmetic on RUN_CLOCK. */
import { EVENING_TIMES, RUN_CLOCK } from '../data/running.ts'

/** Ticks of a month. Nothing shorter has a name in the game. */
export const MONTH_TICKS = RUN_CLOCK.monthTicks
/** Ticks so many months last; for a share of one, the tick of its month it falls on. */
export const months = (n: number): number => Math.round(n * MONTH_TICKS)
/** Whole months gone by at `tick`: the park's own `day`, as it has been called in it and in every save since a month was a day. */
export const monthsAt = (tick: number): number => Math.floor(tick / MONTH_TICKS)
/** The tick within its month. */
export const ofMonth = (tick: number): number => tick % MONTH_TICKS
/** What these three were called while a month was a day. They go with the rename through all files, a commit of its own once the other work of these weeks has landed. */
export { MONTH_TICKS as DAY_TICKS, ofMonth as ofDay, monthsAt as daysAt }
/** Whether so much of its month is over just now. */
export const isAt = (tick: number, share: number): boolean => ofMonth(tick) === months(share)
/** The last tick of a month: what is due by the end of it is judged. */
export const isLast = (tick: number): boolean => ofMonth(tick) === MONTH_TICKS - 1

/** What is asked again and again while a month runs is asked at these ticks. */
const STEP_TICKS = MONTH_TICKS / RUN_CLOCK.steps
export const isStep = (tick: number): boolean => tick % STEP_TICKS === 0

/** The months of the names of a year. */
const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const
/** A month by its name alone, counted from the first of the zoo. */
export const monthOf = (month: number): string => NAMES[(RUN_CLOCK.opensIn + month) % NAMES.length]!
/** The same by its number, from 1, as a letter's date and an evening's are counted: `by June`. */
export const monthNamed = (n: number): string => monthOf(n - 1)
/** The date, and nothing smaller: time counts in months (the owner, 2026-12-27; 13-the-park-builder.md: `June, year 2`) */
export const dateOf = (month: number): string => `${monthOf(month)}, year ${Math.floor((RUN_CLOCK.opensIn + month) / NAMES.length) + 1}`

/** The hour of day whose light lies on the park, all year. */
export const DAYLIGHT = EVENING_TIMES.light[0][1]
/** The tick of its month at which the light of an evening he has called begins to go. */
export const FALLS = months(EVENING_TIMES.falls)
/** The hour whose light lies on the park at a tick (fractions allowed, for the screen between ticks): always the same, but in a month with an evening of his (`evening`), whose last third it falls in, and it is day again as the next begins. */
export function lightAt(tick: number, evening: boolean): number {
  const at = ofMonth(tick) / MONTH_TICKS, { light } = EVENING_TIMES
  if (!evening || at < light[0][0]) return DAYLIGHT
  for (let i = 1; i < light.length; i++) {
    const [a, from] = light[i - 1]!, [b, to] = light[i]!
    if (at < b) return (from + ((to - from) * (at - a)) / (b - a)) % 24
  }
  return DAYLIGHT
}
