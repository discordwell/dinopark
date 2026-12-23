/** The one night laid off the page's own thread (cutNight.ts): its ground, houses, rounds and map take some seconds, and the page goes on drawing meanwhile. */
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import { nightLeft, withOneNight } from '../../core/breach/oneNight.ts'

/** A cut to lay the night on, or a night that was left. */
export type LayAsk = { readonly cut: BreachAct; readonly built?: MapSource } | { readonly saved: string }

const thread = self as unknown as { onmessage: ((e: MessageEvent<LayAsk>) => void) | null; postMessage(night: BreachAct | null): void }
thread.onmessage = ({ data }) => thread.postMessage('saved' in data ? nightLeft(data.saved) : withOneNight(data.cut, { built: data.built }))
