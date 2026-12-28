import { Cut, define, instance } from '../kit.ts'
import { shaftSky } from '../halls/a-common.ts'
import { rainfall } from '../halls/a-high.ts'
import { drawn, hall } from '../halls/index.ts'
import { laterOf } from '../halls/later/index.ts'
import type { LaterRoom } from '../halls/later/seam.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import type { Press } from '../ink.ts'
import { BASIN } from '../../../../core/data/halls.ts'

/** How high over the floor the grate of the high land's shaft lies. */
const GRATE = 7.7
const ON_UP = 100

// An area's own keepers' hall (R354; ../halls/seam.ts): floor, ceiling and what is fixed in it, one mesh. Its lamps go by the clock and by what stands over its shaft.
// From `ON_UP` on the variant is that of the high land's with a shaft going on up from it (R402): the sky is at the top of that.
export default define('keeper.own.hall', (press, given) => {
  const variant = given % ON_UP, m = new Cut(press), later = laterOf(variant)
  if (later !== undefined) return small(press, m, later)
  hall.shell(m, drawn(variant))
  if (drawn(variant) === 'high' && given < ON_UP) m.at([0, 0, BASIN.z], 0, () => shaftSky(m, 7.81))
  const root = m.finish(false)
  if (drawn(variant) !== 'high') return instance(root, { idle: 1, on: 1 }, () => {})
  // What comes to the grate over the shaft: from one side of it, till its head is over the middle.
  const l = new Cut(press)
  hall.looks(l)
  const head = l.finish(false)
  // R418: and the rain it takes from the basin, by degrees: the fewer streaks, the farther over it is.
  const r = new Cut(press)
  rainfall(r)
  const rain = r.finish(false)
  root.add(head, rain)
  return instance(root, { idle: 1, on: 1 }, (clip, t) => { const over = clip === 'on' ? t : 0; head.visible = over > 0; head.position.set(-2.6 * (1 - over), GRATE - 0.12, BASIN.z); rain.visible = over < 0.6; rain.scale.set(1 - over, 1, 1) })
}, (clip, t, variant) => (laterOf(variant % ON_UP)?.lamps(clip === 'on' ? 0 : t) ?? hall.shellLamps(drawn(variant % ON_UP), clip === 'on' ? 0 : t, clip === 'on' ? t : 0)).map((l) => [...l]))

/** R448, R449: the small room under a later zone of a kind (../halls/later), and what stirs in it by the clock. */
function small(press: Press, m: Cut, { shell, stirs }: LaterRoom): AssetInstance {
  shell(m)
  const root = m.finish(false)
  if (stirs === undefined) return instance(root, { idle: 1 })
  const part = new Cut(press)
  stirs.draw(part)
  const it = part.finish(false)
  it.position.set(...stirs.at)
  root.add(it)
  stirs.pose(it, 0)
  return instance(root, { idle: 1 }, (_clip, seconds) => stirs.pose(it, seconds))
}
