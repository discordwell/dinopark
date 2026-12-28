/**
 * Where those who sat by the island's roads have their places (R432; journey/camps.ts), for the night, which finds there what they left, and for what he had set for them there (roadThings.ts). By day they are about on his land since
 * 2026-12-28, with the others who have something of their own to do (13 "People"; running/folk.ts), and nobody sits by a road. And the painter's picture: some while after the big night it is done and hangs on his wall.
 */
import type { Camp } from '../../contract/journey.ts'
import { CAMPS, CAMP_TURNS, turnNow } from '../data/camps.ts'
import { areasOfTheNight } from '../journey/areas.ts'
import { campsOf } from '../journey/camps.ts'
import { areaOf, type Isle } from './state.ts'

/** Where each of them has its place: where the night had them, once that has been; but none before a zone he has sold. */
export const campsAt = (isle: Isle): readonly Camp[] => (isle.camps ?? campsOf(areasOfTheNight(isle))).filter((c) => c.by === 'town' || areaOf(isle, c.by) !== undefined)
/** The island as it wakes from the big night, with their places as that night had them: whatever he builds from then on, they stay where they were. */
export const withCamps = (isle: Isle, was: Isle): Isle => ({ ...isle, camps: campsOf(areasOfTheNight(was)) })

/** Whether the painter was at his picture on a turn after the night, by the island's own order: on the first he is back, and then every few. */
function paints(seed: number, turn: number, came: number): boolean {
  const n = CAMP_TURNS.length, first = (turn + seed) % n, { of, on } = CAMPS.alone, since = turn + 1 - came, back = CAMPS.back.easel
  return since === back || (since > back && (CAMP_TURNS[first] === 'easel' || ((turn + seed) % of !== on && CAMP_TURNS[(first + 2) % n] === 'easel')))
}
/** Whether the finished picture is to hang on his wall by now, if it does not yet. */
export function pictureHangs(isle: Isle): boolean {
  const { after, hangs } = CAMPS.picture, now = turnNow(isle), came = isle.big?.came ?? null
  if (came === null || now < came || !campsAt(isle).some((c) => c.kind === 'easel')) return false
  const done = Array.from({ length: now - came }, (_, i) => came + i).filter((t) => paints(isle.seed, t, came))[after - 1]
  return done !== undefined && now - done <= hangs
}
