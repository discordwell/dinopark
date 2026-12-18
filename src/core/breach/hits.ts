/**
 * Unit `breach-core`. The detail as lives (r84 to r87): each lethal hit is taken by a member with
 * you, who stops the threat and dies 65% (fodder) or 85% (large, headline) of the time; with no
 * member, the player dies and reloads.
 */
import type { Actor, ActorAttention, AnimalTickResult, BreachEvent, BreachState, FedAnimals, Hit, PlayerDeath } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ActorId, MemberId } from '../../contract/ids.ts'
import { COMPANION, DEATH_COST, DETAIL_BREACH, PLAYER, RELOAD, SECOND_DEATH } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, tickOf } from '../ids.ts'
import { distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { moveCircle } from '../geom/move.ts'
import { levelColliders } from '../../level/geometry.ts'
import { spawnActors } from './animals/spawn.ts'
import { doorSnapshot } from './start.ts'
import { IGNORING } from './animals/step.ts'

/** The n-th member hit of the breach (counting `state.hits` taken by members) uses `level.memberRolls[n % length]`: dies when the roll is below the death chance. */
export function resolveHits(state: BreachState, level: BreachLevel, hits: AnimalTickResult['hits']): { readonly state: BreachState; readonly events: readonly BreachEvent[] } {
  let next = state
  const events: BreachEvent[] = []
  // R23: a member takes at most one hit in a tick.
  const hitThisTick = new Set<MemberId>()
  for (const landing of hits) {
    // r84: the member who has been with you longest takes it; R23: the next one if they took one this tick.
    // (R108 retired the companion clock, and with it R44's spurned hit and R77's step-in at its break.)
    const member = next.withYou.find((m) => !hitThisTick.has(m))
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
    // R123 (actors 09:29Z, 09:37Z): between you and the animal: a pack animal is moved on past him
    // (onMember); one that is not stays where it struck, and he falls `busyMetres` short of it.
    const striker = landing.by === 'headline' ? undefined : next.actors[landing.by]
    const short = Math.max(0, distance(next.player.at, landing.at) - COMPANION.busyMetres)
    const fell = fellAt(level, next, landing.at, striker?.pack != null ? COMPANION.stepInMetres : Math.min(COMPANION.stepInMetres, short))
    const hit: Hit = { tick: next.tick, cause: landing.cause, takenBy: member, died, by: landing.by, ...(died ? { fell } : {}) }
    events.push({ kind: 'hit', hit, by: landing.by, at: landing.at, you: { at: next.player.at, yaw: next.player.yaw } })
    hitThisTick.add(member)
    next = {
      ...next,
      actors: landing.by === 'headline' ? next.actors : next.actors.map((a) => (a.id === landing.by ? onMember(level, next, a, fell.at, died) : a)),
      hits: [...next.hits, hit],
      withYou: died ? next.withYou.filter((m) => m !== member) : next.withYou,
      dead: died ? [...next.dead, member] : next.dead,
    }
  }
  return { state: next, events }
}

/**
 * R123: a pack animal that struck is busy with the member who stepped in: `COMPANION.busyMetres` beyond
 * where he falls, on his far side from you, facing him. If he died it is busy with him for the scene and
 * the busy seconds, then comes on; if he lived he killed it, and it drops as the scene ends.
 */
function onMember(level: BreachLevel, b: BreachState, a: Actor, fell: Vec2, died: boolean): Actor {
  if (a.pack === null) return a
  const out = sub(fell, b.player.at)
  const gap = Math.hypot(out.x, out.z)
  const dir = gap > 0 ? scale(out, 1 / gap) : forward(b.player.yaw)
  const at = moveCircle(levelColliders(level), fell, scale(dir, COMPANION.busyMetres), level.geometry.agentRadius).position
  const back = sub(fell, at)
  const seconds = died ? COMPANION.sceneSeconds + COMPANION.busySeconds : COMPANION.sceneSeconds
  return { ...a, at, facing: Math.atan2(-back.x, -back.z), mode: 'feeding', timer: 0, busy: { seconds, dies: !died } }
}

/** R123: whether a member stepped in within the scene and the busy seconds before `tick`: nothing lands on you then. */
export function shielded(b: Pick<BreachState, 'hits' | 'tick'>): boolean {
  const last = b.hits.findLast((h) => h.takenBy !== 'player')
  return last !== undefined && b.tick - last.tick < Math.round((COMPANION.sceneSeconds + COMPANION.busySeconds) * TICK_HZ)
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
  // R121 (2026-12-18): what you drew from a rack stays drawn through every reload (racks only empty, so
  // the night's latest count is the one); you wake with the rounds of the save (a station's, where the
  // rack was drawn: tried round nine, waking with the rounds you died with sent first-timers dry from
  // death to death, 7 to 11 deaths a night).
  const kit = snapshot.armed || !state.armed ? {} : { armed: true, rounds: state.rounds, flares: state.flares }
  const { racksTaken, racksLeft } = state
  return {
    ...state,
    ...snapshot,
    actors,
    attention,
    relaysOn,
    relayProgress,
    ...kit,
    racksTaken,
    racksLeft,
    fed: fedAfter(state, death),
    // The strike list runs on through a reload: rewound to the save, a lone player out of flares met
    // the same strike at the same place on every retry and could never finish.
    headline: { ...snapshot.headline, phase: 'away', walkedCells: 0, unseenFor: 0, lure: null, strikeIndex: state.headline.strikeIndex },
    dead,
    withYou: snapshot.withYou.filter(alive),
    waiting: snapshot.waiting.map((w) => ({ ...w, members: w.members.filter(alive) })),
    reloads: state.reloads + 1,
    holding: null,
    // R108: nobody walks your trail.
    party: [],
    trail: [],
    // R56: the notes are what you know; the map comes back down.
    map: state.map === null ? null : { ...state.map, raisedSeconds: 0, circle: null },
    // R30: a restart at the door gives you the door's grace again.
    doorSince: station === 'door' ? state.tick : null,
  }
}

/**
 * R129 (1) (2026-12-18): what going down costs, on the reload: one member of the detail for good, the one
 * waiting at the save where you wake, or else the one who has been with you longest (r84's order).
 * `restored` is the reload's state.
 */
export function memberLost(restored: BreachState): { readonly state: BreachState; readonly lost: MemberId | null } {
  const at = restored.save.at
  const lost = restored.waiting.find((w) => w.station === at && w.members.length > 0)?.members[0] ?? restored.withYou[0] ?? null
  if (lost === null) return { state: restored, lost: null }
  return {
    state: {
      ...restored,
      dead: [...restored.dead, lost],
      withYou: restored.withYou.filter((m) => m !== lost),
      waiting: restored.waiting.map((w) => ({ ...w, members: w.members.filter((m) => m !== lost) })),
    },
    lost,
  }
}

/**
 * R129 (2): going down with nobody of the detail left (with you or waiting anywhere after the reload)
 * loses the night on the DEATH_COST.losesNightAt-th death since the last of them fell (or since the night
 * began again); `died` is the state the death left, `restored` the reload's.
 */
export function losesTheNight(died: BreachState, restored: BreachState): boolean {
  if (restored.withYou.length > 0 || restored.waiting.some((w) => w.members.length > 0)) return false
  const begun = died.lostNights?.at(-1) ?? -1
  const fell = Math.max(-1, ...died.hits.filter((h) => h.takenBy !== 'player' && h.died).map((h) => h.tick))
  const alone = (died.deaths ?? []).filter((d) => d.tick > begun && d.tick >= fell).length
  return alone % DEATH_COST.losesNightAt === 0
}

/**
 * R129 (2): the night lost begins again at the door, whole, as it was when the map was taken (`cut`):
 * the detail, the relays, the racks, the animals. What runs on is what a reload keeps running: the
 * clock, the hit log and the deaths (the card's), the headline's list of strikes, the map's notes (what
 * you know). R30: the door's grace again.
 */
export function nightLost(died: BreachState, level: BreachLevel): BreachState {
  const cut = died.cut === undefined ? died.save.snapshot : doorSnapshot(level, died.cut.player, died.cut.tick)
  const { containFrom: _from, containFailed: _failed, ...rest } = died
  return {
    ...rest,
    ...cut,
    tick: died.tick,
    save: { at: 'door', snapshot: cut },
    phase: 'crossing',
    holding: null,
    headline: { ...cut.headline, phase: 'away', walkedCells: 0, unseenFor: 0, lure: null, strikeIndex: died.headline.strikeIndex },
    reloads: died.reloads + 1,
    lostNights: [...(died.lostNights ?? []), died.tick],
    fed: [],
    party: [],
    trail: [],
    map: died.map === null ? null : { ...died.map, raisedSeconds: 0, circle: null },
    doorSince: died.tick,
    wokeAt: died.tick,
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
 * and uninterested in you for `SECOND_DEATH.fedSeconds` of the night, counted from when you come back
 * within `sameSpotMetres` of where it killed you (`fedOneTick`); feedings past their time drop out.
 */
function fedAfter(state: BreachState, death: PlayerDeath | undefined): readonly FedAnimals[] {
  const still = (state.fed ?? []).filter((f) => f.untilTick > state.tick)
  if (death === undefined) return still
  const group = groupOf(state, death.by)
  const before = (state.deaths ?? []).slice(0, -1)
  const again = before.some((d) => group.includes(d.by) && distance(d.at, death.at) <= SECOND_DEATH.sameSpotMetres)
  if (!again) return still
  return [...still, { by: group, untilTick: tickOf(state.tick + Math.round(SECOND_DEATH.fedSeconds * TICK_HZ)), near: death.at }]
}

/** R91: one tick of the feedings: one whose place you have not come back to keeps its whole time; there, its time starts to run. */
export function fedOneTick(state: BreachState, at: Vec2): BreachState['fed'] {
  const fed = state.fed
  if (fed === undefined || !fed.some((f) => f.near !== undefined)) return fed
  const full = tickOf(state.tick + Math.round(SECOND_DEATH.fedSeconds * TICK_HZ))
  return fed.map((f) => {
    if (f.near === undefined) return f
    if (distance(f.near, at) <= SECOND_DEATH.sameSpotMetres) return { by: f.by, untilTick: full }
    return { ...f, untilTick: full }
  })
}

/** R91: everything fed at `tick`, the headline as `headline`. */
export function fedAt(state: BreachState): ReadonlySet<ActorId | 'headline'> {
  return new Set((state.fed ?? []).filter((f) => f.untilTick > state.tick).flatMap((f) => f.by))
}
