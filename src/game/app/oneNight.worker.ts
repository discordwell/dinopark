/** The one night laid off the page's own thread (cutNight.ts): its ground, houses, rounds and map take some seconds, and the page goes on drawing meanwhile. */
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { openNight } from '../../core/keep/nightKeep.ts'

/** A cut to lay the night on, and the night that was left on it (`encodeNight`'s text). */
export interface LayAsk { readonly cut: BreachAct; readonly built?: MapSource; readonly left?: string }

const thread = self as unknown as { onmessage: ((e: MessageEvent<LayAsk>) => void) | null; postMessage(night: BreachAct | null): void }
thread.onmessage = ({ data: { cut, built, left } }) => {
  const laid = withOneNight(cut, { built })
  thread.postMessage(left === undefined ? laid : openNight(left, laid))
}
