/**
 * The walk and the meadow at night, laid as the day lays them (art/left's 'What the day left behind',
 * art/crowd's 'The ice cream walk', art/land's meadow; src/game/builder/walkLife.ts and island.ts): the
 * same runs, the same reservations and the same seed, so the benches you saw by day hold the bag that
 * fell, the kiosk stands with its shutter half down and the flags hang still where they flew, and the
 * meadow's flowers grow where they grew. A piece that would stand in a fixture only the night has (a
 * relay's box, its cable's lamp, a station's door) is left out, never moved, so the layout stays the day's.
 */
import type { EntityView, MeadowView, SceneryView } from '../../contract/view.ts'
import { insideOutline } from '../../core/breach/wayBodies.ts'
import { DRESSING, LEFT_NIGHT } from '../../core/data/look.ts'
import { meadowFlowers } from '../builder/island.ts'
import { besideLife, walkLife } from '../builder/walkLife.ts'

/**
 * `standing` is the night's scenery; `laid` the day's pieces as the night leaves them. A kiosk at night is lit
 * (prop.ices casts its own pool), so a banner post the survey put up within `DRESSING.banner.clearOfPool` of a
 * standing kiosk comes down and the kiosk stays: round nine's debt, the survey (dressing.ts bannerPosts) runs
 * in the rules' view, which never sees the walk's kiosks.
 */
/**
 * Map night round four (the coordinating session's ruling O, R208): and none of the walk's life inside `clear`
 * (SceneryView.clearAtNight: in front of the town gate's names under the map's night), where bunting and its two
 * swallowtails stood 7 m before the lintel's name on compact and exposed.
 */
export function walkNight(site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }, meadow: MeadowView, given: readonly EntityView[], clear: SceneryView['clearAtNight'] = []): { standing: EntityView[]; laid: EntityView[] } {
  const life = walkLife(site, meadow)
  const flowers = besideLife(meadowFlowers(site, meadow), life.day)
  const isFixture = (e: EntityView) => !e.asset.startsWith('ground.') && !e.asset.startsWith('plant.') && !e.asset.startsWith('tile.') && !e.asset.startsWith('fence.')
  const isBanner = (e: EntityView) => e.key.startsWith('banner:')
  const clearOf = (fixtures: readonly EntityView[]) => (p: EntityView) => fixtures.every((e) => Math.hypot(e.at.x - p.at.x, e.at.z - p.at.z) > LEFT_NIGHT.clearMetres)
  // The kiosks that stand clear of every fixture but the banners, each a pool of its own.
  const kiosks = life.night.filter((e) => e.asset === 'prop.ices').filter(clearOf(given.filter((e) => isFixture(e) && !isBanner(e))))
  const standing = given.filter((e) => !isBanner(e) || kiosks.every((k) => Math.hypot(k.at.x - e.at.x, k.at.z - e.at.z) >= DRESSING.banner.clearOfPool))
  const outside = (p: EntityView) => clear.every((o) => !insideOutline(o, p.at))
  const laid = [...life.night.filter(clearOf(standing.filter(isFixture))).filter(outside), ...flowers].map((e) => ({ ...e, key: `night:${e.key}` }))
  return { standing, laid }
}
