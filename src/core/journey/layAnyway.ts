/**
 * The legs of the night for him who plays it: one that throws as it is laid does not end his night (2026-12-31: a resort of island 1109 could not be cut, and whoever went in at its gate was back over his island by day, his night gone).
 * It is laid once more without what stands there for pleasure or to be looked at (`layLeg`'s `bare`). Where that throws too, a zone lies locked tonight: he is on the road that goes on from its gate, which rattles behind him, and he says
 * what he says of a locked gate (gates.ts `lockedBehind`). In place of a road he comes to where it leads. What was wrong stands in `park.unsaid`, for the page's console (app/cutNight.ts). The tools and the scripted players lay theirs by
 * `layLeg`, and hear of it. Pure: the same island and journey fail the same way each time.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { Cuttable } from '../areas/night.ts'
import { nightMade } from '../ground/made.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { layLeg, legAfter } from './legs.ts'

/** `left`: a night was left on this leg, which goes on upon its own ground and no other. */
export function layAnyway(isle: Cuttable, j: Journey, left = false): BreachAct {
  const { leg } = j, name = leg.kind === 'area' ? leg.area : `the road from ${leg.road.from}`, wrong: string[] = []
  let act: BreachAct | null = null, why: unknown
  for (const bare of [false, true]) {
    try {
      act = layLeg(isle, j, bare)
      // And what the page needs of it in its first frame.
      nightMade(act.level)
      breachScenery(act.level, act.park, act.risk)
      break
    } catch (e) {
      act = null
      why = e
      wrong.push(`${bare ? `${name}, laid bare` : name}: ${String((e as Error).stack ?? e)}`)
    }
  }
  const next = act === null && !left ? pastIt(isle, j) : null
  if (next !== null) act = layAnyway(isle, next)
  if (act === null) throw why
  return wrong.length === 0 ? act : { ...act, park: { ...act.park, unsaid: [...wrong, ...(act.park.unsaid ?? [])] } }
}

/** The journey on the leg after one that cannot be laid; null: there is none, for it is his first, or the road to the town. */
function pastIt(given: Cuttable, j: Journey): Journey | null {
  const { leg } = j, isle = { ...given, day: given.day ?? 0 }
  if (leg.kind === 'road') { const to = leg.road.to[0]!; return to === 'town' ? null : legAfter(isle, j, to) }
  if (j.seen.length === 1) return null
  const on = legAfter(isle, { ...j, done: [...j.done, leg.area] }, 'road')
  return on.leg.kind === 'road' ? { ...on, leg: { ...on.leg, locked: leg.area } } : on
}
