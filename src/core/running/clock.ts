/** The running day's clock (R245): ticks to days, hours and light. Pure arithmetic on RUN_CLOCK. */
import { RUN_ARRIVALS, RUN_CLOCK } from '../data/running.ts'

/** Ticks of the open day, dawn to nightfall, and of a whole day with its night. */
export const OPEN_TICKS = (RUN_CLOCK.night - RUN_CLOCK.dawn) * RUN_CLOCK.hourTicks
export const DAY_TICKS = OPEN_TICKS + RUN_CLOCK.nightTicks

/** The tick of the day an hour of the open day falls on. */
export const tickAt = (hour: number): number => Math.round((hour - RUN_CLOCK.dawn) * RUN_CLOCK.hourTicks)

export const GATE_FROM = tickAt(RUN_CLOCK.gateFrom)
export const GATE_TO = tickAt(RUN_CLOCK.gateTo)
export const CLOSES = tickAt(RUN_CLOCK.closes)

/** Whole days gone by at `tick`: the park's own `day`. */
export const daysAt = (tick: number): number => Math.floor(tick / DAY_TICKS)
/** The tick within its day. */
export const ofDay = (tick: number): number => tick % DAY_TICKS

/** The day a clock on the wall would name, from 1: the next one from midnight on, though the gate opens only at dawn (breeds-1: "Day 8, 3 am" the night after day 8). */
export const dayNamed = (tick: number): number => Math.floor(tick / DAY_TICKS) + 1 + (ofDay(tick) >= OPEN_TICKS && hourAt(tick) < RUN_CLOCK.dawn ? 1 : 0)

/** The hour on the zoo's clock, 0 to 24, at a tick (fractions allowed, for the screen between ticks). */
export function hourAt(tick: number): number {
  const t = tick % DAY_TICKS
  if (t < OPEN_TICKS) return RUN_CLOCK.dawn + t / RUN_CLOCK.hourTicks
  const nightHours = 24 - RUN_CLOCK.night + RUN_CLOCK.dawn
  return (RUN_CLOCK.night + ((t - OPEN_TICKS) / RUN_CLOCK.nightTicks) * nightHours) % 24
}

const weightAt = (hour: number): number => {
  for (let i = 1; i < RUN_ARRIVALS.length; i++) {
    const [a, wa] = RUN_ARRIVALS[i - 1]!, [b, wb] = RUN_ARRIVALS[i]!
    if (hour >= a && hour <= b) return wa + ((wb - wa) * (hour - a)) / (b - a)
  }
  return 0
}

/** The share of a day's guests that come in at each tick of the day; the shares of a whole day add to one. */
export const ARRIVAL_SHARE: readonly number[] = (() => {
  const raw = Array.from({ length: DAY_TICKS }, (_, t) => (t >= GATE_FROM && t < GATE_TO ? weightAt(RUN_CLOCK.dawn + t / RUN_CLOCK.hourTicks) : 0))
  const sum = raw.reduce((n, w) => n + w, 0)
  return raw.map((w) => w / sum)
})()

/** The rides start a little before the gate opens and stand from nightfall to the morning: the ticks they run in a day. */
const RIDES_FROM = GATE_FROM - 30
export const RIDE_TICKS = OPEN_TICKS - RIDES_FROM
/** Ticks the rides have run by `tick`; fractions pass through, for the screen between ticks. */
export function lineClock(tick: number): number {
  const day = Math.floor(tick / DAY_TICKS)
  return day * RIDE_TICKS + Math.min(RIDE_TICKS, Math.max(0, tick - day * DAY_TICKS - RIDES_FROM))
}
/** The tick at which the rides have gone on for so many more of their own ticks than at this one, over the end of their day into the next (R444: beside a man on his feet they go at their own speed, while the island's clock nearly stands). */
export function ridesOn(tick: number, more: number): number {
  const clock = lineClock(tick) + more, day = Math.floor(clock / RIDE_TICKS)
  return more <= 0 ? tick : day * DAY_TICKS + RIDES_FROM + clock - day * RIDE_TICKS
}
/** The tick of the rides' own day at a tick of the clock's day. */
export const rideTickOf = (tickOfDay: number): number => tickOfDay - RIDES_FROM
/** Of those, the ones in which a train still sets out for a last time: it is home when the gate has shut and everybody turns for home. */
export const RIDES_TILL = CLOSES - RIDES_FROM + 20

/** A day of the park (park.day as it stood that day) as the zoo's calendar has it: by its number, and by its month in the closing year. */
export const calledDay = (run: { readonly park: { readonly day: number }; readonly move: { readonly month: number } | null }, day: number): string => {
  const month = run.move === null ? 0 : run.move.month + 1 - (run.park.day - day)
  return month > 0 ? `Month ${month}` : `Day ${day + 1}`
}
