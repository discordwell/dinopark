/**
 * Unit `scripted`. The scripted players of section 4's example parks (the careful first-timer, the
 * thrill-seeker, the twist-aware player) as plans a bot can carry out with builder commands.
 */
import type { MemberId } from '../../contract/ids.ts'
import type { StandingOrders } from '../../contract/operations.ts'
import type { SpeciesId } from '../../contract/park.ts'

export type Persona = 'careful' | 'thrillSeeker' | 'twistAware'

export interface PersonaPlan {
  readonly persona: Persona
  /** The demo species for the seed act. */
  readonly demo: SpeciesId
  readonly orders: StandingOrders
  /** Members it names for risky acts, in order. */
  readonly riskyMembers: readonly MemberId[]
  /** 0.3 to 0.7, the breach bot's aim and caution (table 3.8). */
  readonly skill: number
}
