/**
 * Unit `breach-core`. The detail as lives (r84 to r87): each lethal hit is taken by a member with
 * you, who stops the threat and dies 65% (fodder) or 85% (large, headline) of the time; with no
 * member, the player dies and reloads.
 */
import type { ActorAttention, AnimalTickResult, BreachEvent, BreachState, FedAnimals, Hit, PlayerDeath } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ActorId, MemberId } from '../../contract/ids.ts'
import { COMPANION, DETAIL_BREACH, PLAYER, RELOAD, SECOND_DEATH } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, tickOf } from '../ids.ts'
import { distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { moveCircle } from '../geom/move.ts'
import { levelColliders } from '../../level/geometry.ts'
import { spawnActors } from './animals/spawn.ts'
import { IGNORING } from './animals/step.ts'
import { gather } from './party.ts'

/** The n-th member hit of the breach (counting `state.hits` taken by members) uses `level.memberRolls[n % length]`: dies when the roll is below the death chance. */
export function resolveHits(state: BreachState, level: BreachLevel, hits: AnimalTickResult['hits']): { readonly state: BreachState; readonly events: readonly BreachEvent[] } {
  let next = state
  const events: BreachEvent[] = []
  // R23: a member takes at most one hit in a tick.
  const hitThisTick = new Set<MemberId>()
  for (const landing of hits) {
    // r84: the member who has been with you longest takes it; R23: the next one if they took one this tick.
    // R44: "your squad won't take one for the team the second time": from the companion clock's second
    // break on, nobody takes a hit from an animal it made hostile.
    const spurned = landing.by !== 'headline' && next.attention[landing.by]?.by === 'companion' && next.companion.breaks >= 2
    const member = spurned ? undefined : next.withYou.find((m) => !hitThisTick.has(m))
    // R77: at the first break the member who steps in front of you takes the leap as a life.
    if (landing.stepIn !== undefined && member !== undefined) {
      const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: member, died: true, by: landing.by, fell: fellAt(level, next, landing.at, next.companion.fallOn?.at) }
      if (landing.by !== 'headline') events.push({ kind: 'steppedIn', member, at: landing.stepIn, by: landing.by })
      events.push({ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: next.player.at, yaw: next.player.yaw } })
      hitThisTick.add(member)
      const fallOn = next.companion.fallOn ? { ...next.companion.fallOn, member } : next.companion.fallOn
      next = { ...next, hits: [...next.hits, hit], withYou: next.withYou.filter((m) => m !== member), dead: [...next.dead, member], companion: { ...next.companion, fallOn } }
      continue
    }
    if (member === undefined) {
      // r86: alone, the hit kills you; the caller reloads. Nothing else lands on a dead player.
      const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: 'player', died: true, by: landing.by }
      events.push({ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: next.player.at, yaw: next.player.yaw } })
      // R91: what killed you and where you stood, for the reload.
      const death: PlayerDeath = { by: landing.by, at: next.player.at, tick: next.tick }
      return { state: { ...next, hits: [...next.hits, hit], deaths: [...(next.deaths ?? []), death] }, events }
    }
    const n = next.hits.filter((h) => h.takenBy !== 'player').length
    // With no rolls drawn (n % 0 is NaN) the member dies.
    const roll = level.memberRolls[n % level.memberRolls.length] ?? 0
    const chance = landing.large ? DETAIL_BREACH.dieTakingHit.large : DETAIL_BREACH.dieTakingHit.fodder
    const died = roll < chance
    const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: member, died, by: landing.by, ...(died ? { fell: fellAt(level, next, landing.at) } : {}) }
    events.push({ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: next.player.at, yaw: next.player.yaw } })
    hitThisTick.add(member)
    next = {
      ...next,
      hits: [...next.hits, hit],
      withYou: died ? next.withYou.filter((m) => m !== member) : next.withYou,
      dead: died ? [...next.dead, member] : next.dead,
    }
  }
  return { state: next, events }
}

/**
 * Where a member who dies taking a hit falls: where the R77 step-in put them, else `COMPANION.stepInMetres`
 * from you toward what struck (straight ahead when it struck from where you stand), short of anything
 * solid; facing back to where you stood.
 */
function fellAt(level: BreachLevel, b: BreachState, by: Vec2, steppedIn?: Vec2): { readonly at: Vec2; readonly yaw: number } {
  const you = b.player.at
  const gap = distance(you, by)
  const dir = gap > 0 ? scale(sub(by, you), 1 / gap) : forward(b.player.yaw)
  const at = steppedIn ?? moveCircle(levelColliders(level), you, scale(dir, COMPANION.stepInMetres), PLAYER.radius).position
  const back = sub(you, at)
  return { at, yaw: Math.atan2(-back.x, -back.z) + 0 }
}

/** Whether a hit list ends in the player's death. */
export const playerDied = (before: BreachState, after: BreachState): boolean =>
  after.hits.slice(before.hits.length).some((h) => h.takenBy === 'player')

/**
 * r86, R22: restore the save, keep hits and add a reload. The dead stay dead (r84, r94): a member who
 * died for you after the save does not come back with it, so the card's fates agree with its
 * deaths. "What you had there" is rounds, flares, where you stood and the world as you saved it,
 * except that at a station every animal within 4 cells of it is back where the level first put it,
 * and the walking count to the headline's next strike starts again, on the next distance in its list.
 */
export function reload(state: BreachState, level: BreachLevel): BreachState {
  const snapshot = state.save.snapshot
  const dead = [...snapshot.dead, ...state.dead.filter((m) => !snapshot.dead.includes(m))]
  const alive = (m: MemberId): boolean => !dead.includes(m)
  const station = state.save.at
  const m = level.cellWorldMetres
  const home = new Map(spawnActors(level).map((a) => [a.id, a]))
  // R91: what killed you is back at its place and calm, with its whole warning to give again.
  const death = state.deaths?.at(-1)
  const killers = death === undefined ? [] : groupOf(state, death.by)
  let actors = snapshot.actors.map((a) => (a.mode !== 'dead' && killers.includes(a.id) ? (home.get(a.id) ?? a) : a))
  if (station !== 'door') {
    const centre = cellCentreWorld(station, m)
    actors = actors.map((a) => (a.mode !== 'dead' && distance(a.at, centre) / m <= RELOAD.homeCells ? (home.get(a.id) ?? a) : a))
  }
  // R43: an animal sent home has forgotten you.
  const attention = snapshot.attention.map((x, id): ActorAttention => (actors[id] !== snapshot.actors[id] ? IGNORING : x))
  // R91: what you switched on or picked up before you died stays: a relay that sounded is on, a rifle taken is yours.
  const relaysOn = snapshot.relaysOn.map((on, id) => on || state.relaysOn[id] === true)
  const relayProgress = snapshot.relayProgress.map((s, id) => (state.relaysOn[id] === true ? (state.relayProgress[id] ?? s) : s))
  const kit = snapshot.armed || !state.armed ? {} : { armed: true, rounds: state.rounds, flares: state.flares }
  return {
    ...state,
    ...snapshot,
    actors,
    attention,
    relaysOn,
    relayProgress,
    ...kit,
    fed: fedAfter(state, death),
    // The strike list runs on through a reload: rewound to the save, a lone player out of flares met
    // the same strike at the same place on every retry and could never finish.
    headline: { ...snapshot.headline, phase: 'away', walkedCells: 0, unseenFor: 0, lure: null, strikeIndex: state.headline.strikeIndex },
    dead,
    withYou: snapshot.withYou.filter(alive),
    waiting: snapshot.waiting.map((w) => ({ ...w, members: w.members.filter(alive) })),
    reloads: state.reloads + 1,
    holding: null,
    // R55: the party is with you where you come back; the clock starts again (its breaks stand).
    ...gather(snapshot.withYou.filter(alive), snapshot.player, state.trail),
    // R77: whoever fell on the member who stepped in is back where the save had it.
    companion: { ...state.companion, seconds: 0, stage: 'quiet', ...(state.companion.fallOn ? { fallOn: { ...state.companion.fallOn, seconds: 0 } } : {}) },
    // R56: the notes are what you know; the map comes back down.
    map: state.map === null ? null : { ...state.map, raisedSeconds: 0, circle: null },
    // R30: a restart at the door gives you the door's grace again.
    doorSince: station === 'door' ? state.tick : null,
  }
}

/** R91: the actor and its pack as one, or the headline. */
function groupOf(state: BreachState, by: ActorId | 'headline'): (ActorId | 'headline')[] {
  if (by === 'headline') return ['headline']
  const pack = state.actors[by]?.pack ?? null
  return pack === null ? [by] : state.actors.filter((a) => a.pack === pack).map((a) => a.id)
}

/**
 * R91: a second death to the same animal (a pack as one) near where the first left you leaves it fed
 * and uninterested in you for `SECOND_DEATH.fedSeconds` of the night; feedings past their time drop out.
 */
function fedAfter(state: BreachState, death: PlayerDeath | undefined): readonly FedAnimals[] {
  const still = (state.fed ?? []).filter((f) => f.untilTick > state.tick)
  if (death === undefined) return still
  const group = groupOf(state, death.by)
  const before = (state.deaths ?? []).slice(0, -1)
  const again = before.some((d) => group.includes(d.by) && distance(d.at, death.at) <= SECOND_DEATH.sameSpotMetres)
  if (!again) return still
  return [...still, { by: group, untilTick: tickOf(state.tick + Math.round(SECOND_DEATH.fedSeconds * TICK_HZ)) }]
}

/** R91: everything fed at `tick`, the headline as `headline`. */
export function fedAt(state: BreachState): ReadonlySet<ActorId | 'headline'> {
  return new Set((state.fed ?? []).filter((f) => f.untilTick > state.tick).flatMap((f) => f.by))
}
