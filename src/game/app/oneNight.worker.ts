/** The one night laid off the page's own thread (cutNight.ts): its ground, houses, rounds and map take some seconds, and the page goes on drawing meanwhile. */
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { layAnyway } from '../../core/journey/layAnyway.ts'
import { layingOf } from '../../core/journey/legs.ts'
import { postsOf } from '../../core/breach/posts.ts'
import { breachScenery, warmAllLeads } from '../../core/view/firstPersonView.ts'
import type { SceneryView } from '../../contract/view.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { openNight } from '../../core/keep/nightKeep.ts'
import { buffersOf, nightMade, type NightMade } from '../../core/ground/made.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import { cutArea, type Cuttable } from '../../core/areas/night.ts'
import type { HeartId } from '../../core/data/areas.ts'
import type { Isle } from '../../core/areas/state.ts'
import { layVisit, type VisitKind } from '../../core/visit/lay.ts'
import { printOf } from '../../core/save.ts'
import { toldHere } from '../../core/data/told.ts'

/** A cut to lay the night on, an area of an island to cut it on, or a leg of the journey over one (R339); and the night that was left on it (`encodeNight`'s text). */
export type LayAsk = ({ readonly cut: BreachAct; readonly built?: MapSource; readonly how?: Laying } | { readonly isle: Isle; readonly area: HeartId; /** He only visits it (R444). */ readonly visit: VisitKind } | { readonly isle: Cuttable; readonly area: HeartId } | { readonly isle: Cuttable; readonly journey: Journey }) & { readonly left?: string }
/** What the page says to the worker: lay this and hand it over; lay it and keep it (`ahead`) until it is asked for; or hand over what is kept, which it knows to be what it wants (`kept`). */
export type LayWord = { readonly ask: LayAsk; readonly ahead?: true } | { readonly kept: true }

/** The night, and what was worked out of it that the page then has not to work out again in its first frame: its ground, the posts on it, all that stands there. */
export interface Laid { readonly night: BreachAct | null; readonly made: (NightMade & { readonly posts: readonly Vec2[]; readonly scenery: SceneryView; /** The words its signs' numbers stand for (data/told.ts). */ readonly told: readonly string[] }) | null }

/** Said when what was to be laid ahead lies there. */
export const LIES_READY = 'ready'

const thread = self as unknown as { onmessage: ((e: MessageEvent<LayWord>) => void) | null; postMessage(laid: Laid | typeof LIES_READY, hand?: ArrayBuffer[]): void }

/** What a night is laid from, by all that is read of it: an island goes on all day and the night on it is the same, unless somebody built. */
function laidFrom(ask: LayAsk): { readonly of: unknown; readonly lay: () => BreachAct } {
  if ('cut' in ask) return { of: ask, lay: () => withOneNight(ask.cut, { built: ask.built, how: ask.how }) }
  if ('visit' in ask) return { of: ask, lay: () => layVisit(ask.isle, ask.area, ask.visit) }
  const { isle, left } = ask
  const cut = cutArea(isle, 'journey' in ask ? ask.journey.areas[0]! : ask.area)
  if (cut === null) throw new Error('the night has no such area')
  const { act, park: built } = cut
  if ('area' in ask) return { of: [act, built, left], lay: () => withOneNight(act, { built }) }
  // The first area of the journey stands as its own cut does, with those of the island's hunters that come (R427); of any other leg the whole island is read.
  const { journey } = ask
  return { of: [act, built, left, journey, journey.leg.kind === 'area' && journey.seen.length === 1 ? (layingOf(isle, journey).his ?? null) : isle], lay: () => layAnyway(isle, journey, left !== undefined) }
}

let kept: { readonly print: string | null; readonly laid: Laid } | null = null
function laidNow(ask: LayAsk, ahead: boolean): void {
  const { of, lay } = laidFrom(ask), print = ahead || kept !== null ? printOf(of) : null
  if (kept !== null && kept.print === print) return
  kept = null
  const laid = lay(), night = ask.left === undefined ? laid : openNight(ask.left, laid)
  if (night !== null) warmAllLeads(night.level)
  const made = night === null ? null : { ...nightMade(night.level), posts: postsOf(night), scenery: breachScenery(night.level, night.park, night.risk), told: toldHere() }
  kept = { print, laid: { night, made } }
}
thread.onmessage = ({ data }) => {
  if ('ask' in data) laidNow(data.ask, data.ahead === true)
  if ('ahead' in data) return thread.postMessage(LIES_READY)
  const { laid } = kept!
  kept = null
  thread.postMessage(laid, laid.made === null ? [] : buffersOf(laid.made))
}
