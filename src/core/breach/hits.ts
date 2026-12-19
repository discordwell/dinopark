/**
 * Unit `breach-core`. The detail as lives (round twelve, over r86's reloads and R91's feeding): each
 * lethal hit is taken by a member with you, in view (R108, R123). With held decision 6 on (05 rule 3) he
 * dies and takes a pack animal that struck with him, and the next raptor gives longer
 * (`FODDER.pounce.afterManSeconds`); off, r84's roll says whether he dies (DETAIL_BREACH.dieTakingHit) and
 * R123's busy seconds follow. With nobody left with you, the hit lands on you and the night begins again
 * at the door, whole (R129 (2)).
 */
import type { Actor, AnimalTickResult, BreachEvent, BreachState, Hit } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ActorId, MemberId } from '../../contract/ids.ts'
import { COMPANION, DETAIL_BREACH, PLAYER } from '../data/breach.ts'
import { HELD_05 } from '../data/held.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { moveCircle } from '../geom/move.ts'
import { levelColliders } from '../../level/geometry.ts'
import { doorSnapshot } from './start.ts'

/**
 * Every landed hit is taken by the member who has been with you longest; with nobody with you, it lands on
 * you. Held decision 6 off: the n-th member hit of the breach uses `level.memberRolls[n % length]` and he
 * dies when the roll is below the death chance (no rolls drawn: he dies).
 */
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
    const always = (level.held05 ?? HELD_05).everyHitKillsTheMan
    const n = next.hits.filter((h) => h.takenBy !== 'player').length
    const roll = level.memberRolls[n % level.memberRolls.length] ?? 0
    const died = always || roll < (landing.large ? DETAIL_BREACH.dieTakingHit.large : DETAIL_BREACH.dieTakingHit.fodder)
    const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: member, died, by: landing.by, ...(died ? { fell } : {}) }
    events.push({ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: next.player.at, yaw: next.player.yaw } })
    hitThisTick.add(member)
    next = {
      ...next,
      actors: landing.by === 'headline' ? next.actors : next.actors.map((a) => (a.id === landing.by ? onMember(level, next, a, fell.at, died) : a)),
      hits: [...next.hits, hit],
      withYou: died ? next.withYou.filter((m) => m !== member) : next.withYou,
      dead: died ? [...next.dead, member] : next.dead,
      // 05 rule 3: the next raptor gives longer.
      ...(always ? { longerWindow: true as const } : {}),
    }
  }
  return { state: next, events }
}

/**
 * R123: a pack animal that struck stands `COMPANION.busyMetres` beyond where the member who stepped in
 * falls, on his far side from you, facing him. Held decision 6 on (05 rule 3): it dies with him as the
 * scene ends. Off: if he died it is busy with him for the scene and the busy seconds, then comes on; if
 * he lived he killed it, and it drops as the scene ends.
 */
function onMember(level: BreachLevel, b: BreachState, a: Actor, fell: Vec2, died: boolean): Actor {
  if (a.pack === null) return a
  const out = sub(fell, b.player.at)
  const gap = Math.hypot(out.x, out.z)
  const dir = gap > 0 ? scale(out, 1 / gap) : forward(b.player.yaw)
  const at = moveCircle(levelColliders(level), fell, scale(dir, COMPANION.busyMetres), level.geometry.agentRadius).position
  const back = sub(fell, at)
  const always = (level.held05 ?? HELD_05).everyHitKillsTheMan
  const seconds = always || !died ? COMPANION.sceneSeconds : COMPANION.sceneSeconds + COMPANION.busySeconds
  return { ...a, at, facing: Math.atan2(-back.x, -back.z), mode: 'feeding', timer: 0, busy: { seconds, dies: always || !died } }
}

/**
 * R123: whether a member stepped in within the scene before `tick` (held decision 6 off: and the busy
 * seconds after it): nothing lands on you then. `level` says which; without it, as HELD_05.
 */
export function shielded(b: Pick<BreachState, 'hits' | 'tick'>, level?: Pick<BreachLevel, 'held05'>): boolean {
  const last = b.hits.findLast((h) => h.takenBy !== 'player')
  const seconds = (level?.held05 ?? HELD_05).everyHitKillsTheMan ? COMPANION.sceneSeconds : COMPANION.sceneSeconds + COMPANION.busySeconds
  return last !== undefined && b.tick - last.tick < Math.round(seconds * TICK_HZ)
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
 * R129 (2), R131: the night lost begins again at the door as it was when the map was taken (`cut`): the
 * detail, the racks, the animals. What runs on: the relays pulled (R131), a rifle once held with its first
 * load (R131 (3)), the clock, the hit log (the card's), the headline's list of strikes, the map's notes
 * (what you know). R30: the door's grace again.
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
  // R135 (2): the night begun again keeps nobody's trail (a save, which begins it again, neither).
  const { containFrom: _from, containFailed: _failed, longerWindow: _longer, shotTrail: _trail, horn: _horn, ...rest } = b
  return {
    ...rest,
    ...cut,
    // R131 (2026-12-18): what was pulled stays pulled (a job's socket stays filled, its place crossed on the
    // map); a pull left part-way is as at the door, and a horn still calling falls silent. A rifle once held is held, with its first load.
    relaysOn: b.relaysOn,
    relayProgress: b.relayProgress.map((s, id) => (b.relaysOn[id] ? s : (cut.relayProgress[id] ?? 0))),
    armed: cut.armed || b.firstLoad !== undefined,
    rounds: b.firstLoad ?? cut.rounds,
    tick: b.tick,
    save: { at: 'door', snapshot: cut },
    phase: 'crossing',
    holding: null,
    // 05 rule 8: the big one is home again; after the siren it stays deaf to horns there.
    headline: b.headline.siren === true ? { ...cut.headline, siren: true } : cut.headline,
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
