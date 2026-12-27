/** Where an area's pens have their hatches (core/areas/hatches.ts), off the page's own thread. */
import { hatchesOf, type PenWays } from '../../core/areas/hatches.ts'
import type { GroundOf } from '../../core/areas/relief.ts'

export interface HatchAsk { readonly key: string; readonly of: GroundOf }
export interface HatchAnswer { readonly key: string; readonly ways: readonly PenWays[] }

const thread = self as unknown as { onmessage: ((e: MessageEvent<HatchAsk>) => void) | null; postMessage(answer: HatchAnswer): void }
thread.onmessage = ({ data: { key, of } }) => {
  let ways: readonly PenWays[] = []
  try {
    ways = hatchesOf(of)
  } catch {
    // Ground no night can be cut from has none.
  }
  thread.postMessage({ key, ways })
}
