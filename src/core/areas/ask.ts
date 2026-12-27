/**
 * What the open letter asks, set as it is opened (R378): by what is here then, so that nobody meets it by letting the island run. Who is no further than a beginner has
 * LETTERS' own number and its days; who is ahead is asked for a step beyond what is here, by a date that is on the strip of days, and paid as much more as he is asked.
 */
import { ASK, LETTERS } from '../data/areas.ts'
import { staying } from './ownDay.ts'
import { readIsle } from './reading.ts'
import type { Isle } from './state.ts'

/** To the next five: a number people say. */
const five = (n: number): number => Math.ceil(n / 5 - 1e-9) * 5
const between = (n: number, [a, b]: readonly [number, number]): number => Math.max(0, Math.min(1, (b - n) / (b - a)))

/** How many are here, or would be by the next planes as the island stands. */
const comesTo = (isle: Isle): number => Math.max(staying(isle), readIsle(isle).guests)

/** The island with its letter's ask set, on the day it is opened: the landing, or the morning after the last was decided. */
export function asksNow(isle: Isle): Isle {
  const l = LETTERS[isle.letter.open]
  if (!l) return isle
  const day = isle.day + 1, here = comesTo(isle), { beginner, landing } = ASK, first = isle.day === 0
  /** How far he is ahead of a beginner on that day, 0 to 1. */
  const ahead = first ? 0 : Math.min(1, Math.max(0, here / (beginner.from + beginner.aDay * day) - 1) / beginner.ahead)
  const step = ASK.least + (ASK.more + ASK.new * between(day, ASK.newDays) - ASK.least) * ahead
  const ask = Math.max(l.ask, five(first ? Math.min(landing.most, l.ask + Math.max(0, isle.cashM - landing.overM) * landing.aM) : here * step))
  // The further ahead the nearer its date: asked for thirty more, one who was a little ahead had eight days for what he does in two (played by hand, 2026-12-25).
  const is = ask <= l.ask ? 0 : first ? 1 : ahead, days = Math.round(l.days + ((first ? landing.days : ASK.days) - l.days) * is)
  // The day it is opened on is the first of them.
  return { ...isle, letter: { ...isle.letter, by: isle.day + days, ask, paysM: Math.round(l.paysM * Math.min(ASK.pays.most, (ask / l.ask) * (1 + (ASK.pays.over - 1) * is))) } }
}
