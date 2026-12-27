/**
 * What the page knows of where the pens have their hatches (core/areas/hatches.ts, R428): asked of the night's rules beside the page, one question at a time, about a second
 * each. Two things ask: the area in view as it stands, and the area as it would be with the pen in his hand where he holds it; the hand comes first.
 */
import type { PenWays } from '../../core/areas/hatches.ts'
import type { GroundOf } from '../../core/areas/relief.ts'
import type { Area } from '../../core/areas/state.ts'
import { groundShape } from './areasScene.ts'
import type { HatchAnswer, HatchAsk } from './hatches.worker.ts'

export interface Hatches {
  /** Those of an area as it stands, the last known until what stands there now is; null: nothing known yet. Called each frame, or it is not asked. */
  standing(of: GroundOf): readonly PenWays[] | null
  /** Of one pen in an area as it would be; undefined: not known yet, null: it would have none. */
  held(of: GroundOf, pen: number): PenWays | null | undefined
  dispose(): void
}
/** Seconds a place in the hand has to be the same before it is asked about. */
const RESTS = 0.12
/** So many answers are kept: he goes back and forth over the same ground. */
const KEEPS = 60

/** `worker`: made as the first question is asked. */
export function createHatches(worker: () => Pick<Worker, 'postMessage' | 'terminate'> & { onmessage: ((e: MessageEvent<HatchAnswer>) => void) | null }, now: () => number = () => performance.now() / 1000): Hatches {
  let w: ReturnType<typeof worker> | null = null, asked: string | null = null
  const known = new Map<string, readonly PenWays[]>(), last = new Map<string, readonly PenWays[]>(), areaKeys = new WeakMap<Area, string>()
  let stands: HatchAsk | null = null, hand: { readonly ask: HatchAsk; readonly since: number } | null = null
  const keyOf = ({ area }: GroundOf): string => {
    let k = areaKeys.get(area)
    // His rides' posts and tunnels stand in the night's way too.
    if (k === undefined) areaKeys.set(area, (k = `${area.id}|${groundShape(area)}|${[...area.site.lines ?? [], ...area.site.coasters ?? []].map((r) => `${r.id}:${JSON.stringify(r).length}`).join()}`))
    return k
  }
  const next = (): void => {
    if (asked !== null) return
    const ask = hand && !known.has(hand.ask.key) && now() - hand.since >= RESTS ? hand.ask : stands && !known.has(stands.key) ? stands : null
    if (!ask) return
    if (!w) {
      w = worker()
      w.onmessage = ({ data: { key, ways } }) => {
        asked = null
        known.set(key, ways)
        if (known.size > KEEPS) known.delete(known.keys().next().value!)
        next()
      }
    }
    asked = ask.key
    w.postMessage(ask)
  }
  return {
    standing(of) {
      const key = keyOf(of), ways = known.get(key)
      stands = { key, of }
      if (ways) last.set(of.area.id, ways)
      else next()
      return ways ?? last.get(of.area.id) ?? null
    },
    held(of, pen) {
      const key = keyOf(of)
      if (hand?.ask.key !== key) hand = { ask: { key, of }, since: now() }
      const ways = known.get(key)
      if (!ways) { next(); return undefined }
      return ways.find((p) => p.pen === pen) ?? null
    },
    dispose() { w?.terminate() },
  }
}
