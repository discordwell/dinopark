/** Round eleven, the built world (src/contract/levels.ts): its lamps in the world, and whose light you stand in. */
import type { BreachLevel } from '../../contract/level.ts'
import type { PlanLamp } from '../../contract/levels.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { clearSight, placed, planOf, worldOf } from '../../level/built.ts'

export interface BuiltLamp extends PlanLamp {
  readonly key: string
}

const memo = new WeakMap<BreachLevel, readonly BuiltLamp[]>()

/** Every lamp of the houses, where it hangs in the world. */
export function builtLamps(level: BreachLevel): readonly BuiltLamp[] {
  let lamps = memo.get(level)
  if (lamps === undefined) {
    lamps = (level.levels?.houses ?? []).flatMap((h) => (planOf(h).lamps ?? []).map((l, i) => ({ ...l, at: placed(h, l.at), key: `${h.key}:${i}` })))
    memo.set(level, lamps)
  }
  return lamps
}

/** Whether a person with feet at `feet` stands in the light of a lamp that burns: within its reach, nothing between it and his chest. */
export function builtLit(level: BreachLevel, at: Vec2, feet: number): boolean {
  return builtLamps(level).some((l) => l.on && l.y > feet && l.y < feet + 6 && distance(l.at, at) <= l.reach && clearSight(worldOf(level), { x: l.at.x, y: l.y - 0.2, z: l.at.z }, { x: at.x, y: feet + 0.9, z: at.z }))
}
