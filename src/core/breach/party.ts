/**
 * Unit `breach-core`. R44, R55, R62: the detail with you as people on the ground. Members walk close
 * behind you and closer when you stand still. While one is that close and a hunter or a small one
 * sees the two of you, the companion clock runs: past its first mark the animals that see you shadow
 * you and hiss, at its second every animal near is hostile. To stop it, keep moving, or leave the
 * detail waiting at a station's door (use on them there; use again and they come).
 */
import type { Actor, BreachState, CompanionClock, CompanionSignal, PartyMember, PlayerState, TrailPoint } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { MemberId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { COMPANION, PLAYER } from '../data/breach.ts'
import { SITE, TICK_SECONDS } from '../data/scale.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { levelColliders } from '../../level/geometry.ts'
import { heldAt, sightMetres } from './sight.ts'
import { refugeDark } from './power.ts'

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
 * the one ahead (the first toward you) until within `followMetres` of them, or `stillMetres` while
 * you stand still (R62). A member who has just joined starts where you stand. Inside a station or
 * underground they are with you. Round six, step 7 (a reading of R55's "stay too close for too long"):
 * while you hold a relay's breaker (`working`) the members keep watch `followMetres` off you, stepping
 * back to it, so the hold the night requires does not itself run the companion clock; standing with
 * them anywhere else still does. (Before: holding a relay that compies watched, the member closed to
 * 2 m, the clock warned at 6 s and broke at 12, and a 45 s hold took the skilled player 4.7 minutes of
 * walking off the clock, thrill seed 20261217.)
 */
export function stepParty(b: BreachState, player: PlayerState, walking: boolean, working = false): { party: PartyMember[]; trail: TrailPoint[] } {
  if (player.inside !== null || player.underground !== null) return gather(b.withYou, player, b.trail)
  const last = b.trail.at(-1)
  const trail =
    last === undefined || distance(last.at, player.at) >= COMPANION.trailStepMetres
      ? [...b.trail, { seq: (last?.seq ?? 0) + 1, at: player.at }].slice(-COMPANION.trailPoints)
      : [...b.trail]
  const gap = walking || working ? COMPANION.followMetres : COMPANION.stillMetres
  const party: PartyMember[] = []
  for (const member of b.withYou) {
    const was = b.party.find((p) => p.member === member) ?? { member, at: player.at, facing: player.yaw, next: (trail.at(-1)?.seq ?? 0) + 1 }
    const leader = party.at(-1)?.at ?? player.at
    const followed = follow(was, leader, trail, gap)
    party.push(working ? keepWatch(followed, player.at) : followed)
  }
  return { party, trail }
}

/** A member closer to you than `followMetres` steps straight back from you to it, at a member's pace. */
function keepWatch(m: PartyMember, you: Vec2): PartyMember {
  const d = distance(m.at, you)
  if (d >= COMPANION.followMetres) return m
  const step = Math.min(COMPANION.followMetres - d, COMPANION.memberSpeed * TICK_SECONDS)
  // Straight back from you; standing on you, back along the way you face.
  const dir = d > 1e-9 ? { x: (m.at.x - you.x) / d, z: (m.at.z - you.z) / d } : { x: Math.sin(m.facing), z: Math.cos(m.facing) }
  return { ...m, at: { x: m.at.x + dir.x * step, z: m.at.z + dir.z * step } }
}

function follow(m: PartyMember, leader: Vec2, trail: readonly TrailPoint[], gap: number): PartyMember {
  let at = m.at
  let next = Math.max(m.next, trail[0]?.seq ?? m.next)
  let budget = COMPANION.memberSpeed * TICK_SECONDS
  let facing = m.facing
  while (budget > 1e-9 && distance(at, leader) > gap) {
    const point = trail.find((p) => p.seq === next)
    const to = point?.at ?? leader
    const gap = distance(at, to)
    // `+ 0` turns atan2's -0 (due north) into 0: JSON writes -0 as 0, and state must round-trip.
    if (gap > 1e-9) facing = Math.atan2(-(to.x - at.x), -(to.z - at.z)) + 0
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

/**
 * R62: whether a hunter or a small one (`COMPANION.watchers`) sees you and the member together:
 * it stands within a hunter's sight of you (R59) and has a clear line to you both. A held animal
 * watches nothing.
 */
export function seenTogether(level: BreachLevel, actors: readonly Actor[], player: PlayerState, member: Vec2, lit: boolean): boolean {
  const reach = sightMetres(player, lit)
  const colliders = levelColliders(level)
  return actors.some(
    (a) =>
      a.mode !== 'dead' &&
      (COMPANION.watchers as readonly string[]).includes(a.kind) &&
      !(a.pack === null && heldAt(level, a)) &&
      distance(a.at, player.at) <= reach &&
      lineOfSight(colliders, a.at, player.at) &&
      lineOfSight(colliders, a.at, member),
  )
}

/**
 * R44, R55, R62: the clock one tick on. It runs while a member stands within `closeMetres` of you
 * above ground and a watcher sees the two of you, and runs back otherwise. Reaching `breakSeconds`
 * signals a break and starts it again from nothing. Round five, step 4 (a reading of the owner's
 * "starts shadowing you and hissing a warning. Then you fucking die"): once it warns, it runs back
 * only while no animal it warned sees you. The warned shadow you, so walking off the members is not
 * enough: get out of their sight (a station, a tunnel, a wall, or crouched in the dark, where they see
 * 9 m and shadow at 10) or the next time you stand with your detail it breaks.
 */
export function tickClock(level: BreachLevel, b: BreachState, player: PlayerState, party: readonly PartyMember[], lit: boolean): { clock: CompanionClock; signal: CompanionSignal | null } {
  const above = player.inside === null && player.underground === null
  const running = above && party.some((p) => distance(p.at, player.at) <= COMPANION.closeMetres && seenTogether(level, b.actors, player, p.at, lit))
  const was = b.companion
  const watched = above && !running && was.stage === 'warning' && warnedSees(level, b, player, lit)
  const seconds = running ? was.seconds + TICK_SECONDS : watched ? was.seconds : Math.max(0, was.seconds - COMPANION.backRate * TICK_SECONDS)
  if (seconds >= COMPANION.breakSeconds - 1e-9) return { clock: { ...was, seconds: 0, stage: 'quiet', breaks: was.breaks + 1 }, signal: { stage: 'break', at: player.at } }
  const warning = seconds >= COMPANION.warnSeconds - 1e-9
  return { clock: { ...was, seconds, stage: warning ? 'warning' : 'quiet' }, signal: warning ? { stage: 'warning', at: player.at } : null }
}

/** Step 4: an animal the companion's warning turned sees you. */
function warnedSees(level: BreachLevel, b: BreachState, player: PlayerState, lit: boolean): boolean {
  const reach = sightMetres(player, lit)
  const colliders = levelColliders(level)
  return b.actors.some((a) => {
    const att = b.attention[a.id]
    return a.mode !== 'dead' && att?.state === 'warning' && att.by === 'companion' && distance(a.at, player.at) <= reach && lineOfSight(colliders, a.at, player.at)
  })
}

/** The nearest point of a station's cell to `at`: where you stand at its door. */
function doorOf(level: BreachLevel, station: SiteCell, at: Vec2): Vec2 {
  const m = level.cellWorldMetres
  const x0 = (station % SITE.width) * m
  const z0 = Math.floor(station / SITE.width) * m
  return { x: Math.min(x0 + m, Math.max(x0, at.x)), z: Math.min(z0 + m, Math.max(z0, at.z)) }
}

/**
 * R62: use pressed at a station's door (outside it, within use range of its walls). With a member
 * of the detail in reach, the detail with you waits there; with nobody with you and members waiting
 * there, they come out to you. A held use counts once.
 */
export function waitOrCome(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const player = b.player
  if (player.inside !== null || player.underground !== null) return b
  const station = level.stations.find((s) => distance(doorOf(level, s.cell, player.at), player.at) <= PLAYER.useRangeMetres)?.cell
  if (station === undefined) return b
  const there = b.waiting.find((w) => w.station === station)
  if (b.party.some((p) => distance(p.at, player.at) <= PLAYER.useRangeMetres)) {
    for (const member of b.withYou) events.push({ kind: 'memberWaits', member, station })
    const waiting = there ? b.waiting.map((w) => (w === there ? { ...w, members: [...w.members, ...b.withYou] } : w)) : [...b.waiting, { station, members: [...b.withYou] }]
    return { ...b, withYou: [], party: [], waiting }
  }
  // R74: the detail waiting in a station with no power yet stays in it.
  if (b.withYou.length > 0 || there === undefined || there.members.length === 0 || refugeDark(level, b.relaysOn, station)) return b
  const door = doorOf(level, station, player.at)
  const next = (b.trail.at(-1)?.seq ?? 0) + 1
  for (const member of there.members) events.push({ kind: 'memberJoined', member, station })
  return {
    ...b,
    withYou: [...there.members],
    party: there.members.map((member) => ({ member, at: door, facing: player.yaw, next })),
    waiting: b.waiting.map((w) => (w === there ? { ...w, members: [] } : w)),
  }
}
