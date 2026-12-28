/** What the night stands about an area for its story, which one who only visits does not meet (R444). */
import type { BreachAct } from '../../contract/game.ts'
import type { EntityView, SceneryView } from '../../contract/view.ts'
import { KEPT } from '../data/houses/kept.ts'

/** The wall with the gate to the roads, the levers and lights of what has to be done there, the opening's things. */
const STORY = /^(way:|relay:|opening:|held:|unasked|left:|cable:lever)/
/** And on a calm night what an escape has left lying: jeeps and crates on their sides, rounds, a fence down, a body in a house. */
const ESCAPE = /^(prop\d*:(jeep|crate)|loose:|ground:\d+:(broken|spoor)|built:.*:carcass:)/

export const notHere = (kind: NonNullable<BreachAct['visit']>, key: string): boolean => STORY.test(key) || (kind === 'calm' && ESCAPE.test(key))

/** His houses are whole. */
const asKept = (e: EntityView): EntityView => (e.asset === 'built.house' ? { ...e, variant: (e.variant ?? 0) + KEPT } : e)

/** The night's scenery without it, and without the lit names of its gates; on a calm night as he keeps it, and nothing burns anywhere. */
export function visitScenery<S extends SceneryView>(kind: NonNullable<BreachAct['visit']>, s: S): S {
  const stays = s.entities.filter((e) => !notHere(kind, e.key))
  return {
    ...s, ...(kind === 'calm' ? { calm: true as const, smoke: [] } : {}), entities: kind === 'calm' ? stays.map(asKept) : stays, gateNames: [],
  }
}
