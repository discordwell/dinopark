/** The zones of an island's night as they are laid, for a test that wants one with something in it; and he alone there, put somewhere and sent on by his keys. */
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import * as exact from '../geom/exactMath.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { goalsOf } from '../journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../journey/legs.ts'
import { firstWith } from './isleWith.ts'

/** Each when it is asked for; an island with tunnels, on its eighteenth day. */
const kept = new Map<number, readonly (() => BreachAct)[]>()
export function zonesOf(n: number): readonly (() => BreachAct)[] {
  let zones = kept.get(n)
  if (zones !== undefined) return zones
  const { isle } = playIsle(n, landingZoo(n), 'sensible', 18, { keepers: 'tunnel' }), out: (() => BreachAct)[] = []
  let j = cutJourney(isle)?.act.journey
  while (j !== undefined) {
    const at = j
    let act: BreachAct | undefined
    out.push(() => (act ??= layLeg(isle, at)))
    const road = legAfter(isle, { ...at, done: [...at.done, at.seen.at(-1)!] }, 'road'), [to] = goalsOf(road)
    j = to === undefined || to === 'town' ? undefined : legAfter(isle, road, to)
  }
  kept.set(n, (zones = out))
  return zones
}
/** The first zone that has something, from an island where it was last found. */
export const zoneWith = <T>(from: number, has: (act: BreachAct) => T | null): { readonly act: BreachAct; readonly it: T } =>
  firstWith(from, (n) => { for (const lay of zonesOf(n)) { const act = lay(), it = has(act); if (it !== null) return { act, it } } return null })

/** He alone on that night, put somewhere, his face toward a place. */
export function put(act: BreachAct, at: Spot, to: Vec2): BreachAct {
  const { feet: _f, up: _u, fell: _g, ...you } = act.breach.player
  return { ...act, breach: { ...act.breach, opening: null, armed: true, phase: 'crossing', doorSince: null, holding: null, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), headline: { ...act.breach.headline, phase: 'away' }, player: { ...you, at: { x: at.x, z: at.z }, feet: at.y, yaw: exact.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: 0, stance: 'walk', underground: null, inside: null } } }
}
export function goes(act: BreachAct, seconds: number, how: Partial<FirstPersonInput> | ((t: number) => Partial<FirstPersonInput>)): BreachAct {
  for (let t = 0; t < seconds * 30; t++) {
    const next = advanceBreach(act, { ...IDLE_INPUT, ...(typeof how === 'function' ? how(t) : how) })
    if (!next.ok || next.state.act !== 'breach') return act
    act = next.state
  }
  return act
}
export const on = (level: BreachLevel, p: Vec2): Spot => ({ ...p, y: groundAt(level, p) })
