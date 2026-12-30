/** The ground a night would have, for the day to show (game/builder/dayGround.ts): cut as the night is cut, its land laid, read as banks and drops. */
import type { Laying } from '../../contract/journey.ts'
import { groundUnder } from '../breach/oneNight.ts'
import { kindOf } from '../data/areas.ts'
import { buildingsOf, cellOf, xOf, yOf } from '../frontback/park.ts'
import { underArches } from '../frontback/staffWay.ts'
import { reliefOf, type Relief } from '../view/dayRelief.ts'
import { NO_BRED } from './bred.ts'
import { areaNight, cutArea, type Cuttable } from './night.ts'
import type { Area } from './state.ts'

/** An area of an island as it stands. */
export interface GroundOf { readonly seed: number; readonly area: Area }

/** Null where the ground is level. The riders' way lies as flat as a walk does: under a bank it could not be seen, nor could who rides it (isle-4b: $7.9M of trail, and only its bridges showed). */
export function reliefUnder({ seed, area }: GroundOf): Relief | null {
  // The rest of the island has no part in this area's ground, nor what has been bred.
  const isle: Cuttable = { seed, areas: [area], bred: NO_BRED }
  const cut = cutArea(isle, area.id), { land, cable } = cut ? groundUnder(cut.act, asFirstLaid(area)) : { land: undefined, cable: undefined }
  const relief = land ? reliefOf(land, area.site, [...(areaNight(isle, area.id)!.state.stands?.flatMap((s) => s.cells) ?? []), ...(area.ride ?? []), ...roundTheDome(area), ...underArches(area.site)]) : null
  return relief && cable !== undefined ? { ...relief, cable } : relief
}
/** An area's night as its first leg lays it: his chair is on the landing alone, and every other is come to by road (journey/byRoad.ts). */
export const asFirstLaid = (area: Area): Laying => ({ halls: 1, hall: kindOf(area.id), late: 0, ...(buildingsOf(area.site, 'control').length > 0 ? { chair: true as const } : {}) })
/** The squares about the command center: a band of light lies on them, and the banks had cut pieces out of it (D291, "a purple band with square holes", named three times). */
export const roundTheDome = ({ site }: Pick<Area, 'site'>): readonly number[] =>
  buildingsOf(site, 'control').flatMap(({ corner }) => [-1, 0, 1, 2].flatMap((dy) => [-1, 0, 1, 2].map((dx) => cellOf(xOf(corner) + dx, yOf(corner) + dy)))).filter((c) => c >= 0)
