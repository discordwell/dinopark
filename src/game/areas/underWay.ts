/**
 * What goes by him: a question about one of his own at the second speed (day-7, D356: "Three eggs, and we can raise one of them. Hold them to the lamp" went by, and the nurse chose), and a press
 * on a map that is still on its way to where he will build (D379: a pen for $5.2M on the wrong spot).
 */
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { calls } from '../../core/areas/looksFor.ts'
import { areaOf, type Happened, type Isle } from '../../core/areas/state.ts'
import type { IslandView } from './areasScene.ts'

/** Whether he is asked something about an animal of his now: eggs to choose one from, that he is called to; somebody who writes about one. The clock goes back to its first speed for it. */
export function asksHim(isle: Isle, h: Happened): boolean {
  if (h.kind === 'party') return h.how === 'comes' && h.party.who.length > 0
  const clutch = h.kind === 'laid' ? areaOf(isle, h.area)?.brood?.clutches.find((c) => c.key === h.key) : undefined
  return clutch !== undefined && clutch.eggs.length > clutch.keep && calls(isle, clutch)
}

/** Metres of ground that may still go by under the pointer when he presses: less than half a square, for the last of a glide is slow, and he sees where it ends. */
const NEARLY = M * 0.4
/** Whether the map is so far from where it glides to that what he pressed on is not where it will be. */
export const onItsWay = (view: IslandView, to: IslandView | null): boolean => to !== null && Math.hypot(to.x - view.x, to.z - view.z) + Math.abs(to.half - view.half) > NEARLY
export const ON_ITS_WAY = 'The map was still moving. Press again.'
