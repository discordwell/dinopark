/** What the handbook says of the zoo's last year once the assistant has found the island (handbookSays.ts Stage): what its council pays for, while he can still earn it. */
import { RUN_CLOSING } from '../data/running.ts'
import { LANDING } from '../data/theMove.ts'
import { count, inWords, lines, millions, percent, points, table, type Stage } from './handbookSays.ts'

export const FOUND_STAGE: Stage = {
  parts: [],
  more: { 'the-zoos-last-year': lines(
    points(`Once the island is found, ${percent(RUN_CLOSING.fadesAMonth)} fewer guests come each month.`),
    table(['The island council pays', 'Up to', 'All of it with'], ['In any case', millions(LANDING.leastM), ''], ['For your best month', millions(LANDING.best.m), `${count(LANDING.best.to)} guests`], ['For the farewell month', millions(LANDING.goodbye.m), `${count(LANDING.goodbye.to)} guests`], ['For good looks', millions(LANDING.looks.m), '']),
    `*Good looks*: pens with a clear view, ${inWords(LANDING.looks.stops)} different sights by their paths or a look of their own, open rides, late openings.`) },
}
