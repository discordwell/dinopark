/** What the night stands about an area for its story, which one who only visits does not meet (R444). */
import type { BreachAct } from '../../contract/game.ts'
import type { SceneryView } from '../../contract/view.ts'

/** The wall with the gate to the roads, the levers and lights of what has to be done there, the opening's things. */
const STORY = /^(way:|relay:|opening:|held:|unasked|left:|cable:lever)/
/** And on a calm night what an escape has left lying: jeeps and crates on their sides, rounds, a fence down. */
const ESCAPE = /^(prop\d*:(jeep|crate)|loose:|ground:\d+:(broken|spoor))/

export const notHere = (kind: NonNullable<BreachAct['visit']>, key: string): boolean => STORY.test(key) || (kind === 'calm' && ESCAPE.test(key))

/** The night's scenery without it, and without the lit names of its gates. */
export const visitScenery = <S extends SceneryView>(kind: NonNullable<BreachAct['visit']>, s: S): S => ({
  ...s, ...(kind === 'calm' ? { calm: true as const, smoke: [] } : {}), entities: s.entities.filter((e) => !notHere(kind, e.key)), ...('gateNames' in s ? { gateNames: [] } : {}),
  ...('signposts' in s ? { signposts: (s as { readonly signposts?: readonly { readonly place?: string }[] }).signposts?.filter((p) => p.place !== 'town' && p.place !== 'airfield') } : {}),
})
