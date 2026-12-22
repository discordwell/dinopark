/** The land of a park as it stands (dayLand.ts), laid off the page's own thread: the park at a cut today, its one night, its land. */
import type { Seed } from '../../contract/ids.ts'
import type { LandLevel } from '../../contract/land.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { nightOf } from '../../core/frontback/night.ts'
import type { FbPark } from '../../core/frontback/park.ts'

export interface DayLandAsk {
  readonly turn: number
  readonly park: FbPark
  readonly seed: number
}
export interface DayLandAnswer {
  readonly turn: number
  readonly land: LandLevel | null
}

const thread = self as unknown as { onmessage: ((e: MessageEvent<DayLandAsk>) => void) | null; postMessage(answer: DayLandAnswer): void }
thread.onmessage = ({ data }) => {
  let land: LandLevel | null = null
  try {
    land = withOneNight(nightOf(data.park, data.seed as Seed).act).level.land ?? null
  } catch {
    // A park no night can be cut from yet (no pen, no way in) has no land to show.
  }
  thread.postMessage({ turn: data.turn, land })
}
