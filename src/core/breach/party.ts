/**
 * Unit `breach-core`. R44, R55: the detail with you as people on the ground. Members walk your trail
 * a few metres apart by themselves; standing close to one is your own doing. While one is within a
 * few metres and an animal has you in sight, the companion clock runs: past its first mark the
 * animals that see you shadow you and hiss, at its second every animal near is hostile.
 */
import type { Actor, BreachState, CompanionClock, CompanionSignal, PartyMember, PlayerState, TrailPoint } from '../../contract/breach.ts'
import type { MemberId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { COMPANION } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { levelColliders } from '../../level/geometry.ts'

export const QUIET: CompanionClock = { seconds: 0, stage: 'quiet', breaks: 0 }

/** Every member with you standing where you stand, the trail begun again there (a station, a tunnel, a reload). */
export function gather(withYou: readonly MemberId[], player: PlayerState, trail: readonly TrailPoint[]): { party: PartyMember[]; trail: TrailPoint[] } {
  const seq = (trail.at(-1)?.seq ?? 0) + 1
  return {
    party: withYou.map((member) => ({ member, at: player.at, facing: player.yaw, next: seq })),
    trail: [{ seq, at: player.at }],
  }
}

/**
 * One tick of the party: a trail point a metre you walk, then each member walks the trail toward
 * the one ahead (the first toward you) until within `followMetres` of them. A member who has just
 * joined starts where you stand. Inside a station or underground they are with you.
 */
export function stepParty(b: BreachState, player: PlayerState): { party: PartyMember[]; trail: TrailPoint[] } {
  if (player.inside !== null || player.underground !== null) return gather(b.withYou, player, b.trail)
  const last = b.trail.at(-1)
  const trail =
    last === undefined || distance(last.at, player.at) >= COMPANION.trailStepMetres
      ? [...b.trail, { seq: (last?.seq ?? 0) + 1, at: player.at }].slice(-COMPANION.trailPoints)
      : [...b.trail]
  const party: PartyMember[] = []
  for (const member of b.withYou) {
    const was = b.party.find((p) => p.member === member) ?? { member, at: player.at, facing: player.yaw, next: (trail.at(-1)?.seq ?? 0) + 1 }
    const leader = party.at(-1)?.at ?? player.at
    party.push(follow(was, leader, trail))
  }
  return { party, trail }
}

function follow(m: PartyMember, leader: Vec2, trail: readonly TrailPoint[]): PartyMember {
  let at = m.at
  let next = Math.max(m.next, trail[0]?.seq ?? m.next)
  let budget = COMPANION.memberSpeed * TICK_SECONDS
  let facing = m.facing
  while (budget > 1e-9 && distance(at, leader) > COMPANION.followMetres) {
    const point = trail.find((p) => p.seq === next)
    const to = point?.at ?? leader
    const gap = distance(at, to)
    if (gap > 1e-9) facing = Math.atan2(-(to.x - at.x), -(to.z - at.z))
    if (gap <= budget) {
      at = to
      budget -= gap
      if (point === undefined) break
      next += 1
    } else {
      at = { x: at.x + ((to.x - at.x) / gap) * budget, z: at.z + ((to.z - at.z) / gap) * budget }
      budget = 0
    }
  }
  return { ...m, at, next, facing }
}

/** Whether a living animal within `cells` of `at` has it in sight (R55: "any animal can see them"). */
export function seenByAnimal(level: BreachLevel, actors: readonly Actor[], at: Vec2, cells: number): boolean {
  const reach = cells * level.cellWorldMetres
  const colliders = levelColliders(level)
  return actors.some((a) => a.mode !== 'dead' && distance(a.at, at) <= reach && lineOfSight(colliders, a.at, at))
}

/**
 * R55: the clock one tick on. It runs while a member stands within `closeMetres` of you above ground
 * and an animal sees you, and runs back otherwise. Reaching `breakSeconds` signals a break and starts
 * it again from nothing.
 */
export function tickClock(level: BreachLevel, b: BreachState, player: PlayerState, party: readonly PartyMember[]): { clock: CompanionClock; signal: CompanionSignal | null } {
  const above = player.inside === null && player.underground === null
  const close = above && party.some((p) => distance(p.at, player.at) <= COMPANION.closeMetres)
  const running = close && seenByAnimal(level, b.actors, player.at, COMPANION.seenCells)
  const was = b.companion
  const seconds = running ? was.seconds + TICK_SECONDS : Math.max(0, was.seconds - COMPANION.backRate * TICK_SECONDS)
  if (seconds >= COMPANION.breakSeconds - 1e-9) return { clock: { seconds: 0, stage: 'quiet', breaks: was.breaks + 1 }, signal: { stage: 'break', at: player.at } }
  const warning = seconds >= COMPANION.warnSeconds - 1e-9
  return { clock: { ...was, seconds, stage: warning ? 'warning' : 'quiet' }, signal: warning ? { stage: 'warning', at: player.at } : null }
}
