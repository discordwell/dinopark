/**
 * What the open letter asks, set as it is opened (R378): by what is here then, so that nobody meets it by letting the island run. Who is no further than a beginner has
 * LETTERS' own number and its days; who is ahead is asked for a step beyond what is here, by a date that is on the strip of days, and paid as much more as he is asked.
 */
import { ASK, LETTERS } from '../data/areas.ts'
import { readIsle } from './reading.ts'
import type { Isle } from './state.ts'

/** To the next five: a number people say. */
const five = (n: number): number => Math.ceil(n / 5 - 1e-9) * 5
const between = (n: number, [a, b]: readonly [number, number]): number => Math.max(0, Math.min(1, (b - n) / (b - a)))

/** How many are here, or would be by the next planes as the island stands. */
const comesTo = (isle: Isle): number => Math.max(isle.guests, readIsle(isle).guests)

/** The island with its letter's ask set, on the day it is opened: the landing, or the morning after the last was decided. */
export function asksNow(isle: Isle): Isle {
  const l = LETTERS[isle.letter.open]
  if (!l) return isle
  const day = isle.day + 1, here = comesTo(isle), { beginner, landing } = ASK
  const first = isle.day === 0, ahead = !first && here > beginner.from + beginner.aDay * day
  const asks = first ? Math.min(landing.most, l.ask + Math.max(0, isle.cashM - landing.overM) * landing.aM) : here * (ahead ? ASK.more + ASK.new * between(day, ASK.newDays) : ASK.least)
  const ask = Math.max(l.ask, five(asks))
  const times = ask / l.ask, more = ask > l.ask && (ahead || first)
  // LETTERS' days count the one it is opened on.
  return { ...isle, letter: { ...isle.letter, by: day + (more && !first ? ASK.days : l.days - 1), ask, paysM: Math.round(l.paysM * Math.min(ASK.pays.most, more ? times * ASK.pays.over : times)) } }
}
