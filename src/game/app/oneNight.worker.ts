/** The one night laid off the page's own thread (cutNight.ts): its ground, houses, rounds and map take some seconds, and the page goes on drawing meanwhile. */
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { layLeg } from '../../core/journey/legs.ts'
import { postsOf } from '../../core/breach/posts.ts'
import { breachScenery, warmAllLeads } from '../../core/view/firstPersonView.ts'
import type { SceneryView } from '../../contract/view.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { openNight } from '../../core/keep/nightKeep.ts'
import { buffersOf, nightMade, type NightMade } from '../../core/ground/made.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import type { Cuttable } from '../../core/areas/night.ts'

/** A cut to lay the night on, or a leg of the journey over an island (R339); and the night that was left on it (`encodeNight`'s text). */
export type LayAsk = ({ readonly cut: BreachAct; readonly built?: MapSource; readonly how?: Laying } | { readonly isle: Cuttable; readonly journey: Journey }) & { readonly left?: string }

/** The night, and what was worked out of it that the page then has not to work out again in its first frame: its ground, the posts on it, all that stands there. */
export interface Laid { readonly night: BreachAct | null; readonly made: (NightMade & { readonly posts: readonly Vec2[]; readonly scenery: SceneryView }) | null }

const thread = self as unknown as { onmessage: ((e: MessageEvent<LayAsk>) => void) | null; postMessage(laid: Laid, hand: ArrayBuffer[]): void }
thread.onmessage = ({ data }) => {
  const laid = 'isle' in data ? layLeg(data.isle, data.journey) : withOneNight(data.cut, { built: data.built, how: data.how })
  const night = data.left === undefined ? laid : openNight(data.left, laid)
  if (night !== null) warmAllLeads(night.level)
  const made = night === null ? null : { ...nightMade(night.level), posts: postsOf(night), scenery: breachScenery(night.level, night.park, night.risk) }
  thread.postMessage({ night, made }, made === null ? [] : buffersOf(made))
}
