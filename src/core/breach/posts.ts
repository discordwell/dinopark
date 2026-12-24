/** Round twenty (look's 14:57Z): the posts cover.ts reads, from the view's own scenery and frame. */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import type { Vec2 } from '../geom/vec2.ts'

const memo = new WeakMap<BreachLevel, readonly Vec2[]>()

/** The posts as the worker that laid the night found them. */
export const postsMade = (level: BreachLevel, posts: readonly Vec2[]): void => void memo.set(level, posts)

/** The posts on `act`'s ground: drawn as `prop.lamp`, keyed `lamp:<cell>`, `lamp:station:<cell>` or `banner:<n>`. */
export function postsOf(act: BreachAct): readonly Vec2[] {
  const known = memo.get(act.level)
  if (known !== undefined) return known
  const standing = [...breachScenery(act.level, act.park, act.risk).entities, ...breachView(act, []).entities]
  const posts = standing.filter((e) => e.asset === 'prop.lamp' && (e.key.startsWith('banner:') || (e.key.startsWith('lamp:') && !e.key.startsWith('lamp:way:')))).map((e) => ({ x: e.at.x, z: e.at.z }))
  memo.set(act.level, posts)
  return posts
}
