/**
 * 2026-12-30: "Walk all round" for one animal took up squares in other corners of its zone: a tyrannosaur went hungry (island 25), two pens were too far to walk to (island 20), and guests got no more round
 * two others (island 10). Squares lay there that nothing hung on, left as land was bought or a yard dug a shorter way, and they were in use.
 */
import { expect, it } from 'vitest'
import type { Action } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import type { FbPark } from '../frontback/park.ts'
import { walkTo } from '../running/sights.ts'
import { playIsle } from './play.ts'
import { LENT_M, lent, onSite } from './site.ts'
import type { Area } from './state.ts'
import { landingZoo } from './zoo.ts'

interface Has { readonly name: string; readonly fed: boolean; readonly round: boolean; readonly walk: number; readonly rests: number }
const hasOf = (site: FbPark): Map<number, Has> => new Map(reading(site).pens.map((p) => [p.pen.id, { name: p.pen.name, fed: p.kept, round: p.allRound, walk: walkTo(site, p.pen.id), rests: p.walk.rests }]))
/** What the others have no more once this is done. */
function takenBy(area: Area, day: number, action: Action, pen: number): string[] {
  const out = onSite(area, action, day)
  if (!out.ok) return []
  const was = hasOf(lent(area, day, LENT_M)), is = hasOf(lent(out.area, day, LENT_M))
  return [...was].flatMap(([id, w]) => {
    const n = id === pen ? undefined : is.get(id)
    // The walk to one that is sold goes with it, and others may have gone that way. A bench that is in the way of a walk makes a long one longer.
    return n ? [...(w.fed && !n.fed ? [`${w.name} is hungry`] : []), ...(w.round && !n.round ? [`nobody gets round ${w.name}`] : []), ...(action.type !== 'sell' && w.rests === n.rests && n.walk < w.walk - 1e-6 ? [`${w.name} is farther to walk to`] : [])] : []
  })
}

it.each([[10, 'sensible', 16, 'tunnel'], [20, 'sensible', 6, 'tunnel'], [25, 'squares', 11, 'tunnel'], [6, 'sensible', 16, 'back']] as const)('an act on one animal takes nothing from another (island %i)', (seed, player, days, keepers) => {
  const { isle } = playIsle(seed, landingZoo(seed), player, days, { breeds: seed % 2 ? 'none' : 'goal', keepers }), taken: string[] = []
  let done = 0
  for (const area of isle.areas) for (const { id, name } of area.site.pens) for (const type of ['round', 'tunnel', 'sell'] as const) {
    done++
    for (const what of takenBy(area, isle.day, { type, id }, id)) taken.push(`${type} ${name} in ${area.id}: ${what}`)
  }
  expect(done).toBeGreaterThan(20)
  expect(taken).toEqual([])
}, 240_000)
