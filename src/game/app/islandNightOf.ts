/**
 * The island day's night and morning (07 step 10, round twenty-three), the part with no page in it: the night an
 * island at its cut makes, and the island its morning after leaves. islandDay.ts plays them behind main.ts's switch.
 *
 * Stand-ins, each until its own lane builds the real one:
 * - The night is the test door's island night (`?islandcut=`, round twenty): core's islandNight on the island's 2 by 2
 *   block, cut as the reference parks are (testing/cut.ts cutAt), not 07 section 11's night over the whole island.
 * - The way out is the built night's only one, the shelter's door (the plane's on the island): NightReport.way is
 *   never 'town' here, as the built night has no town.
 * - The report is the built night's (nightReportOf on the block's FbPark): the pens broken, the dead by home, the men lost.
 */
import type { BreachAct, EndingCard } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Seed } from '../../contract/ids.ts'
import { nightReportOf } from '../../core/frontback/night.ts'
import { islandMorningAfter } from '../../core/island/morning.ts'
import { islandNight, type IslandNight } from '../../core/island/night.ts'
import type { Island } from '../../core/island/state.ts'
import { newRisk } from '../../core/park/newPark.ts'
import { cutAt } from '../../core/testing/cut.ts'
import { lostLines } from '../../core/view/fbView.ts'

export interface IslandCutNight {
  /** The island's block as a night's park (core's islandNight). */
  readonly night: IslandNight
  /** The night's first state, at the cut. */
  readonly act: BreachAct
}

/** The night an island at its cut makes (the test door's `?islandcut=` night, on this island). */
export function islandCutNight(island: Island): IslandCutNight {
  if (!island.cut) throw new Error('islandCutNight: the island has not been cut')
  const night = islandNight(island)
  const { act } = cutAt({ version: 1, act: 'build', seed: island.seed as Seed, park: night.state, risk: newRisk(), round: 'seriesA' })
  return { night, act }
}

/** The island the night leaves (core's islandMorningAfter on the built night's report), and the card's line for each of the lost. */
export function islandMorningOf(island: Island, night: IslandNight, level: BreachLevel, card: EndingCard): { readonly island: Island; readonly lost: readonly string[] } {
  const report = nightReportOf(night.park, level, card)
  return { island: islandMorningAfter(island, night, report), lost: lostLines({ ...night.park, fallen: report.fallen }) }
}
