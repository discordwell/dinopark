/** Every leg of the night across one scripted island, in his own order (R339): each area as he comes to it and the road out of it. As finish.ts lays them: its age goes by its number. */
import type { BreachAct } from '../../src/contract/game.ts'
import type { FieldKind, Goal, Journey } from '../../src/contract/journey.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { leftAs } from '../../src/core/journey/gates.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'

export const legsOfIsland = (seed: number, player: IslePlayer = 'sensible'): ReturnType<typeof legsOfIsle> => legsOfIsle(playIsle(seed, landingZoo(seed), player, [9, 24, 16][seed % 3]!, { desk: 'good' }).isle)

/** `bare`: its roads without what R434 lays on their open land. `had`: each area is laid before the road out of it, so that whoever of his stands OUT there is on that road, and what he comes by on a road, on his way to the first gate it leads to, as this says, the next one knows of. */
export function* legsOfIsle(isle: Isle, { bare = false, had }: { readonly bare?: boolean; readonly had?: (road: BreachLevel, to: Goal) => readonly FieldKind[] } = {}): Generator<readonly [leg: string, lay: () => BreachAct]> {
  let j = cutJourney(isle)?.act.journey
  while (j !== undefined) {
    const at: Journey = j, area = at.seen.at(-1)!, once = (of: Journey): (() => BreachAct) => { let act: BreachAct | undefined; return () => (act ??= layLeg(isle, of)) }, here = once(at)
    yield [area, here]
    const past = had === undefined ? at.past : [...at.past, leftAs(here(), area)], next: Journey = legAfter(isle, { ...at, done: [...at.done, area], past }, 'road')
    const road: Journey = bare && next.leg.kind === 'road' ? { ...next, leg: { ...next.leg, road: { ...next.leg.road, field: undefined } } } : next, [to] = goalsOf(road), out = once(road)
    yield [`road from ${area}`, out]
    const field = had === undefined || to === undefined ? road.field : [...(road.field ?? []), ...had(out().level, to)]
    j = to === undefined || to === 'town' ? undefined : legAfter(isle, field === undefined ? road : { ...road, field }, to)
  }
}
