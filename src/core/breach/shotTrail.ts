/** Where the night's animals stood in the last quarter second (BreachState.shotTrail): a round meets one there too (R135), and one that has not moved in it treads no ground. */
import type { BreachState } from '../../contract/breach.ts'
import { AMMO } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'

/** The trail with this tick's animals at its head. */
export const trailOn = (b: Pick<BreachState, 'actors' | 'shotTrail'>): NonNullable<BreachState['shotTrail']> => [b.actors, ...(b.shotTrail ?? [])].slice(0, Math.round(AMMO.trailSeconds * TICK_HZ))
