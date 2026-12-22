/**
 * Which night the game cuts to (docs/design/round-13/one-night.md). The one night (`&way=map&night=one` on the test page) is built and stands ready
 * here; until the coordinating session changes the default the game's own cut plays the night it has. This file is the whole of the
 * change: `ONE_NIGHT_AT_THE_CUT` true, and the zoo's cut (main.ts), the running zoo's (running/runDay.ts) and a night saved in the browser are all the one
 * night. Undo: false. Off, nothing of it is loaded.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import type { LayAgain } from '../../core/save.ts'

export const ONE_NIGHT_AT_THE_CUT = false as boolean

export interface CutNight {
  /** The night the cut made, as the game plays it. */
  lay(cut: BreachAct, built?: FbPark): BreachAct
  /** How a saved one is laid again (src/core/save.ts); none where the game plays the night as it was. */
  readonly again?: LayAgain
}

/** Fetched once, before anything can cut to it. */
export async function cutNight(on = ONE_NIGHT_AT_THE_CUT): Promise<CutNight> {
  if (!on) return { lay: (cut) => cut }
  const { withOneNight, oneNightAgain } = await import('../../core/breach/oneNight.ts')
  return { lay: (cut, built) => withOneNight(cut, { built }), again: oneNightAgain }
}
