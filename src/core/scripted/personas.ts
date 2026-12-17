/**
 * Unit `scripted`. The scripted players of section 8's example parks (the careful first-timer, the
 * thrill-seeker, the twist-aware player) as plans a bot can carry out with builder commands.
 */
import type { StandingOrders } from '../../contract/operations.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { CAREFUL, THRILL_SEEKER, TWIST_AWARE, type ParkPlan } from '../../testing/parks.ts'
import type { FollowerPlan } from './followerBot.ts'

/** Section 8's three players, who build their own parks. */
export type PlanPersona = 'careful' | 'thrillSeeker' | 'twistAware'
/** R67: the advisor-follower, with each of its walk's two shapes. */
export type Follower = 'followerLinear' | 'followerSprawling'
export type Persona = PlanPersona | Follower

export const PERSONAS: readonly Persona[] = ['careful', 'thrillSeeker', 'twistAware', 'followerLinear', 'followerSprawling']

export const isFollower = (persona: Persona): persona is Follower => persona === 'followerLinear' || persona === 'followerSprawling'

export interface PersonaPlan {
  readonly persona: Persona
  /** Section 8's park this persona builds, read off the document's map (src/testing/parks.ts). */
  readonly park: ParkPlan
  /** Section 8's other parks, tried in order on a site where no shift or mirror of its own fits. */
  readonly fallbackParks: readonly ParkPlan[]
  /** The demo species for the seed act: the plan's first pen. */
  readonly demo: SpeciesId
  readonly orders: StandingOrders
  /** R39: where it sits by temperament: by the headline's pen, where no pen can be seen, or where its plan put the command center. */
  readonly seat: 'near' | 'far' | 'stay'
  /** 0.3 to 0.7, the breach bot's aim and caution (table 3.8). */
  readonly skill: number
  /** r92: what it chooses at the strongpoint when its park is past the contain line. */
  readonly atStrongpoint: 'contain' | 'escape'
  /** R27: pens (indexes into `park.pens`) it digs a keeper tunnel to from the lab (r16), beyond section 8's map. */
  readonly keeperTunnels?: readonly number[]
  /**
   * R75: how it spends Series B, once its own plan is built: by the hand, weighed by this taste
   * (src/core/scripted/firstTimerBot.ts), or not at all (null or absent: it opens as it stands).
   */
  readonly seriesB?: 'daring' | 'careful' | null
}

const plan = (persona: Persona, park: ParkPlan, rounds: StandingOrders['rounds'], seat: PersonaPlan['seat'], skill: number, atStrongpoint: 'contain' | 'escape', seriesB: PersonaPlan['seriesB'], keeperTunnels: readonly number[] = []): PersonaPlan => {
  return {
    persona,
    park,
    fallbackParks: [THRILL_SEEKER, TWIST_AWARE, CAREFUL].filter((p) => p !== park),
    demo: park.pens[0]?.species ?? 'stegosaurus',
    orders: { rounds, station: 'nearest', rebuild: [] },
    seat,
    skill,
    atStrongpoint,
    keeperTunnels,
    seriesB,
  }
}

/**
 * Section 6's standing orders (R9): the greedy thrill-seeker stuns everything, the twist-aware
 * player kills what is strength 3 and stuns the rest, the careful first-timer stuns (the console's
 * humane default). Skill: the first-timer aims worst, the twist-aware player best. At the
 * strongpoint the greedy thrill-seeker goes back to contain for the whole stake; the others take
 * the helicopter (section 8: the twist-aware player gives up the contain ending). R39: the thrill-seeker
 * sits by its headline and the careful first-timer where no pen is seen; the twist-aware player, who
 * knows the night starts in the seat, stays in the one its plan put down, so its keeper tunnel still saves it a walk.
 */
export const PERSONA_PLANS: Readonly<Record<PlanPersona, PersonaPlan>> = {
  // R75: the careful player keeps its Series B in the bank, so its park can still miss the bell; the
  // thrill-seeker spends it on what scares guests most.
  careful: plan('careful', CAREFUL, 'stun', 'far', 0.3, 'escape', null),
  thrillSeeker: plan('thrillSeeker', THRILL_SEEKER, 'stun', 'near', 0.5, 'contain', 'daring'),
  // R27: one scripted park builds a keeper tunnel, so the underground is played: the twist-aware
  // player digs one from the lab to its T. rex pen, a way under its headline's ground.
  // R75: the twist-aware player, who knows a night follows, spends Series B on views and no more predators.
  twistAware: plan('twistAware', TWIST_AWARE, 'stunUnlessStrength3', 'stay', 0.7, 'escape', 'careful', [2]),
}

/** How a player answers the console and plays the breach, whoever built the park. */
export interface PlayStyle {
  readonly orders: StandingOrders
  readonly skill: number
  readonly atStrongpoint: 'contain' | 'escape'
}

/**
 * R67: the advisor-follower builds only what the advisor asks (src/core/scripted/followerBot.ts),
 * answers the console as it comes (stun, the nearest team: the console's defaults) and plays the
 * breach as the first-timer does.
 */
export const FOLLOWERS: Readonly<Record<Follower, PlayStyle & { readonly follower: FollowerPlan }>> = {
  followerLinear: { follower: { shape: 'linear', demo: null }, orders: { rounds: 'stun', station: 'nearest', rebuild: [] }, skill: 0.3, atStrongpoint: 'escape' },
  followerSprawling: { follower: { shape: 'sprawling', demo: null }, orders: { rounds: 'stun', station: 'nearest', rebuild: [] }, skill: 0.3, atStrongpoint: 'escape' },
}

export const playStyleOf = (persona: Persona): PlayStyle => (isFollower(persona) ? FOLLOWERS[persona] : PERSONA_PLANS[persona])
