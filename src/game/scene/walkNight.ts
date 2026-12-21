/**
 * The walk and the meadow at night, laid as the day lays them (art/left's 'What the day left behind',
 * art/crowd's 'The ice cream walk', art/land's meadow; src/game/builder/walkLife.ts and island.ts): the
 * same runs, the same reservations and the same seed, so the benches you saw by day hold the bag that
 * fell, the kiosk stands with its shutter half down and the flags hang still where they flew, and the
 * meadow's flowers grow where they grew. A piece that would stand in a fixture only the night has (a
 * relay's box, its cable's lamp, a station's door) is left out, never moved, so the layout stays the day's.
 */
import type { EntityView, MeadowView, SceneryView } from '../../contract/view.ts'
import { meadowFlowers } from '../builder/island.ts'
import { besideLife, walkLife } from '../builder/walkLife.ts'

/**
 * `standing` is the night's scenery; `laid` the day's pieces as the night leaves them, with the meadow's flowers. Which
 * of the walk's pieces stand, and which banner posts come down beside a standing kiosk, is the rules' (`life`, the
 * scenery's, src/core/view/walkLife.ts `nightLife`): ruling S (R212) gives the kiosks, parasols, flags and Pip signs
 * bodies, so what is drawn here is what stops you.
 */
export function walkNight(site: { readonly width: number; readonly height: number; readonly cellWorldMetres: number }, meadow: MeadowView, given: readonly EntityView[], life: NonNullable<SceneryView['life']>): { standing: EntityView[]; laid: EntityView[] } {
  const flowers = besideLife(meadowFlowers(site, meadow), walkLife(site, meadow).day)
  const down = new Set(life.down)
  const standing = given.filter((e) => !down.has(e.key))
  const laid = [...life.laid, ...flowers].map((e) => ({ ...e, key: `night:${e.key}` }))
  return { standing, laid }
}
