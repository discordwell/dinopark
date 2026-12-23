/** The one night laid off the page's own thread (cutNight.ts): its ground, houses, rounds and map take some seconds, and the page goes on drawing meanwhile. */
import type { BreachAct } from '../../contract/game.ts'
import type { MapSource } from '../../contract/paper.ts'
import { nightLeft, withOneNight } from '../../core/breach/oneNight.ts'
import { layLeg } from '../../core/journey/legs.ts'
import type { Journey, Laying } from '../../contract/journey.ts'
import type { Cuttable } from '../../core/areas/night.ts'

/** A cut to lay the night on, or a night that was left. */
export type LayAsk = { readonly cut: BreachAct; readonly built?: MapSource; readonly how?: Laying } | { readonly saved: string } | { readonly isle: Cuttable; readonly journey: Journey; readonly from: Pick<BreachAct, 'version' | 'seed' | 'park' | 'risk'> }

const thread = self as unknown as { onmessage: ((e: MessageEvent<LayAsk>) => void) | null; postMessage(night: BreachAct | null): void }
thread.onmessage = ({ data }) => thread.postMessage('saved' in data ? nightLeft(data.saved) : 'isle' in data ? layLeg(data.isle, data.journey, data.from) : withOneNight(data.cut, { built: data.built, how: data.how }))
