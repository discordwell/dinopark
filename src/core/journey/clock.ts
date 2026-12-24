/** The seconds between two legs of the journey (R339): how dark it is, and when the next may begin. Small, for the page's app asks it every frame. */
import type { BreachAct } from '../../contract/game.ts'
import { LEG_GATE } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'

/** How dark it is before his eyes between the legs, 0 to 1: as he goes on from the gate that has shut behind him, and until he has come on into the next. */
export function veilOf(act: BreachAct): number {
  const { journey: j, breach: b } = act
  if (j === undefined) return 0
  const ramp = (t: number, [from, to]: readonly [number, number]): number => Math.max(0, Math.min(1, (t - from) / (to - from)))
  if (j.through !== undefined) return j.through.goes === undefined ? 0 : ramp((b.tick - j.through.goes) / TICK_HZ, LEG_GATE.darkens)
  return (j.before as number) === 0 ? 0 : 1 - ramp(b.tick / TICK_HZ, LEG_GATE.clears)
}

/** Whether he is through the leg's gate, has gone on from it and it is dark: the next leg may begin. */
export function legOver(act: BreachAct): boolean {
  const goes = act.journey?.through?.goes
  return goes !== undefined && act.breach.tick - goes >= Math.round(LEG_GATE.darkens[1] * TICK_HZ)
}
