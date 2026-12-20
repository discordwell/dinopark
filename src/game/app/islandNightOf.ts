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
import { LOST_AT_CUT, LOST_LINE } from '../../core/view/fbWords.ts'
import { H, W, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import type { NightReport } from '../../core/frontback/morning.ts'
import { ZONE_CELLS } from '../../core/island/night.ts'
import { LAND_WORD } from '../island/islandWords.ts'
import { NIGHT_PLACE } from '../move/moveWords.ts'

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
  return { island: islandMorningAfter(island, night, report), lost: islandLostLines(island, night, report.fallen) }
}

/**
 * Each man lost in the night, where he fell, by the island's own places (round twenty-four, step 2): the plane, the
 * control room, the airstrip, or a zone's station by its land; fbView's lostLines says the zoo's ("the Shelter").
 */
export function islandLostLines(island: Island, night: IslandNight, fallen: NightReport['fallen']): string[] {
  const park: FbPark = night.park
  return fallen.map((f) => {
    const b = park.buildings.find((x) => x.id === f.building)
    const place = !b ? NIGHT_PLACE.control : b.kind === 'visitorCenter' || b.kind === 'lab' ? NIGHT_PLACE.airstrip : b.kind === 'control' || b.kind === 'shelter' ? NIGHT_PLACE[b.kind] : (b.kind === 'station' ? NIGHT_PLACE.station : NIGHT_PLACE.keeperYard)(LAND_WORD[landAt(island, night, b.corner)])
    // R160: one the cut took before the night's first frame was on no card of the night; the morning says when.
    return f.cut ? LOST_AT_CUT(f.name, place) : LOST_LINE(f.name, place)
  })
}

/** The land of the island's zone a cell of the night's site stands in. */
function landAt(island: Island, night: IslandNight, cell: number): Island['zones'][number]['terrain'] {
  const x = night.block.x + Math.min(Math.floor(xOf(cell) / ZONE_CELLS.w), Math.floor(W / ZONE_CELLS.w) - 1)
  const y = night.block.y + Math.min(Math.floor(yOf(cell) / ZONE_CELLS.h), Math.floor(H / ZONE_CELLS.h) - 1)
  return island.zones.find((z) => z.x === x && z.y === y)!.terrain
}
