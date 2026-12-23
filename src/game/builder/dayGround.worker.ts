/** The ground a night would have, for the day to show (dayGround.ts): cut as the night is cut, its land laid, read as banks and drops. Off the page's own thread. */
import type { Seed } from '../../contract/ids.ts'
import type { Area } from '../../core/areas/state.ts'
import { NO_BRED } from '../../core/areas/bred.ts'
import { areaNight, cutArea, type Cuttable } from '../../core/areas/night.ts'
import { landUnder } from '../../core/breach/oneNight.ts'
import { nightOf } from '../../core/frontback/night.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { reliefOf, type Relief } from '../../core/view/dayRelief.ts'

/** A park, or an area of an island as it stands. */
export type GroundOf = { readonly seed: number; readonly park: FbPark } | { readonly seed: number; readonly area: Area }
export interface GroundAsk { readonly id: string; readonly turn: number; readonly of: GroundOf }
export interface GroundAnswer { readonly id: string; readonly turn: number; readonly relief: Relief | null }

function reliefUnder(of: GroundOf): Relief | null {
  if ('park' in of) {
    const land = landUnder(nightOf(of.park, of.seed as Seed).act)
    return land && reliefOf(land, of.park)
  }
  // The rest of the island has no part in this area's ground, nor what has been bred.
  const isle: Cuttable = { seed: of.seed, areas: [of.area], bred: NO_BRED }
  const cut = cutArea(isle, of.area.id), land = cut && landUnder(cut.act)
  return land && reliefOf(land, of.area.site, areaNight(isle, of.area.id)!.state.stands?.flatMap((s) => s.cells))
}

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
