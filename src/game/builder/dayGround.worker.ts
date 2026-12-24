/** The ground with height of a place as it stands (core/areas/relief.ts), off the page's own thread. */
import { reliefUnder, type GroundOf } from '../../core/areas/relief.ts'
import type { Relief } from '../../core/view/dayRelief.ts'

export interface GroundAsk { readonly id: string; readonly turn: number; readonly of: GroundOf }
export interface GroundAnswer { readonly id: string; readonly turn: number; readonly relief: Relief | null }


const thread = self as unknown as { onmessage: ((e: MessageEvent<GroundAsk>) => void) | null; postMessage(answer: GroundAnswer, moved: Transferable[]): void }
thread.onmessage = ({ data: { id, turn, of } }) => {
  let relief: Relief | null = null
  try {
    relief = reliefUnder(of)
  } catch {
    // Ground no night can be cut from yet (no pen, no way in) is level.
  }
  thread.postMessage({ id, turn, relief }, relief ? [relief.height.buffer as ArrayBuffer] : [])
}
