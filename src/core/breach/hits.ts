/**
 * Unit `breach-core`. The detail as lives, 05 rule 3 (round twelve, over r84's rolls, r86's reloads and
 * R91's feeding): each lethal hit is taken by a member with you, in view (R108, R123), who dies and takes
 * a pack animal that struck with him; the next window is longer (`FODDER.pounce.afterManSeconds`). With
 * nobody left with you, the hit lands on you and the night begins again at the door, whole (R129 (2)).
 */
import type { Actor, AnimalTickResult, BreachEvent, BreachState, Hit } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ActorId, MemberId } from '../../contract/ids.ts'
import { COMPANION, PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { moveCircle } from '../geom/move.ts'
import { levelColliders } from '../../level/geometry.ts'
import { doorSnapshot } from './start.ts'

/** 05 rule 3: every landed hit costs the member who has been with you longest; with nobody with you, it lands on you. */
export function resolveHits(state: BreachState, level: BreachLevel, hits: AnimalTickResult['hits']): { readonly state: BreachState; readonly events: readonly BreachEvent[] } {
  let next = state
  const events: BreachEvent[] = []
  // R23: a member takes at most one hit in a tick.
  const hitThisTick = new Set<MemberId>()
  for (const landing of hits) {
    // r84: the member who has been with you longest takes it; R23: the next one if they took one this tick.
    const member = next.withYou.find((m) => !hitThisTick.has(m))
    if (member === undefined) {
      // R129 (2): with nobody with you, it lands on you; the caller begins the night again. Nothing else lands.
      const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: 'player', died: true, by: landing.by }
      events.push({ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: next.player.at, yaw: next.player.yaw } })
      return { state: { ...next, hits: [...next.hits, hit] }, events }
    }
    // R123 (actors 09:29Z, 09:37Z): between you and the animal: a pack animal is moved on past him
    // (onMember); one that is not stays where it struck, and he falls `busyMetres` short of it.
    const striker = landing.by === 'headline' ? undefined : next.actors[landing.by]
    const short = Math.max(0, distance(next.player.at, landing.at) - COMPANION.busyMetres)
    const fell = fellAt(level, next, landing.at, striker?.pack != null ? COMPANION.stepInMetres : Math.min(COMPANION.stepInMetres, short))
    const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: member, died: true, by: landing.by, fell }
    events.push({ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: next.player.at, yaw: next.player.yaw } })
    hitThisTick.add(member)
    next = {
      ...next,
      actors: landing.by === 'headline' ? next.actors : next.actors.map((a) => (a.id === landing.by ? onMember(level, next, a, fell.at) : a)),
      hits: [...next.hits, hit],
      withYou: next.withYou.filter((m) => m !== member),
      dead: [...next.dead, member],
      // 05 rule 3: the next window is longer.
      longerWindow: true,
    }
  }
  return { state: next, events }
}

/**
 * R123, 05 rule 3: a pack animal that struck dies with the member who stepped in: it stands
 * `COMPANION.busyMetres` beyond where he falls, on his far side from you, facing him, for the scene, and
 * drops as the scene ends.
 */
function onMember(level: BreachLevel, b: BreachState, a: Actor, fell: Vec2): Actor {
  if (a.pack === null) return a
  const out = sub(fell, b.player.at)
  const gap = Math.hypot(out.x, out.z)
  const dir = gap > 0 ? scale(out, 1 / gap) : forward(b.player.yaw)
  const at = moveCircle(levelColliders(level), fell, scale(dir, COMPANION.busyMetres), level.geometry.agentRadius).position
  const back = sub(fell, at)
  return { ...a, at, facing: Math.atan2(-back.x, -back.z), mode: 'feeding', timer: 0, busy: { seconds: COMPANION.sceneSeconds, dies: true } }
}

/** R123: whether a member stepped in within the scene before `tick`: nothing lands on you then. */
export function shielded(b: Pick<BreachState, 'hits' | 'tick'>): boolean {
  const last = b.hits.findLast((h) => h.takenBy !== 'player')
  return last !== undefined && b.tick - last.tick < Math.round(COMPANION.sceneSeconds * TICK_HZ)
}

/**
 * Where a member who dies taking a hit falls: `metres` (COMPANION.stepInMetres, or less when what struck stands nearer) from you toward what struck
 * (straight ahead when it struck from where you stand), short of anything solid; facing back to where you stood.
 */
function fellAt(level: BreachLevel, b: BreachState, by: Vec2, metres: number): { readonly at: Vec2; readonly yaw: number } {
  const you = b.player.at
  const gap = distance(you, by)
  const dir = gap > 0 ? scale(sub(by, you), 1 / gap) : forward(b.player.yaw)
  const at = moveCircle(levelColliders(level), you, scale(dir, metres), PLAYER.radius).position
  const back = sub(you, at)
  return { at, yaw: Math.atan2(-back.x, -back.z) + 0 }
}

/** Whether a hit list ends in the player's death. */
export const playerDied = (before: BreachState, after: BreachState): boolean =>
  after.hits.slice(before.hits.length).some((h) => h.takenBy === 'player')

/**
 * R129 (2): the night lost begins again at the door, whole, as it was when the map was taken (`cut`):
 * the detail, the relays, the racks, the animals. What runs on: the clock, the hit log (the card's), the
 * headline's list of strikes, the map's notes (what you know). R30: the door's grace again.
 */
export function nightLost(died: BreachState, level: BreachLevel): BreachState {
  return { ...atTheDoorAgain(died, level), reloads: died.reloads + 1, lostNights: [...(died.lostNights ?? []), died.tick], wokeAt: died.tick }
}

/**
 * 05 step 4 (no saves): the night begun again at the door, whole, at `b`'s tick, as a lost night begins
 * it, but counting no loss: what a night left in the browser comes back as (src/core/save.ts).
 */
export function atTheDoorAgain(b: BreachState, level: BreachLevel): BreachState {
  const cut = b.cut === undefined ? b.save.snapshot : doorSnapshot(level, b.cut.player, b.cut.tick)
  const { containFrom: _from, containFailed: _failed, longerWindow: _longer, ...rest } = b
  return {
    ...rest,
    ...cut,
    tick: b.tick,
    save: { at: 'door', snapshot: cut },
    phase: 'crossing',
    holding: null,
    headline: { ...cut.headline, phase: 'away', walkedCells: 0, unseenFor: 0, lure: null, strikeIndex: b.headline.strikeIndex },
    party: [],
    trail: [],
    map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null },
    doorSince: b.tick,
  }
}


/**
 * R91's feeding is gone (05 step 4): nothing is fed by your death, and no tick writes `fed`. Read only while
 * src/game/sound/scene.ts still asks (sound lane, asked 2026-12-18); it goes when that stops.
 */
export function fedAt(state: BreachState): ReadonlySet<ActorId | 'headline'> {
  return new Set((state.fed ?? []).filter((f) => f.untilTick > state.tick).flatMap((f) => f.by))
}
