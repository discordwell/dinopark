/**
 * Unit `breach-animals`, home/rooms, 2026-12-22 (R235; docs/design/round-11/rooms.md): the animals of the pens in the night of rooms
 * (`BreachLevel.rooms`), the owner's "the dinosaurs are going to be like patrolling their pens". What they hear of you
 * (`stepPens`, before the animals step), how far each sees (`pennedSight`), whether a large one minds you (`largeMinds`), and
 * where each is when it does not (`keptPlace`). step.ts asks these and does the walking; a pair awake to you hunts as any
 * pair does. Any other night never reaches here.
 */
import type { Actor, ActorAttention, AnimalTickInput, BreachState, PlayerState } from '../../../contract/breach.ts'
import type { GameEvent } from '../../../contract/game.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { RoomsNight, ZoneHatch } from '../../../contract/room.ts'
import { HUNTER_SIGHT, RELAY_SEARCH, TRUCE } from '../../data/animals.ts'
import { KEEPER_EARS, PEN_WAYS } from '../../data/room.ts'
import { TICK_SECONDS } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { isUp, keptPenOf, layAt, onRound, penSquare, within } from '../roomPlace.ts'
import { indexInPack, speedOf } from './spawn.ts'

const squareOf = (level: BreachLevel, h: ZoneHatch) => penSquare(level.animals.find((a) => a.pen === h.pen)!.cells, level.cellWorldMetres)
/** Whether you stand on the ground of a pen. */
export const inPen = (level: BreachLevel, h: ZoneHatch, player: Pick<PlayerState, 'at' | 'underground' | 'inside'>): boolean =>
  player.underground === null && player.inside === null && within(player.at, squareOf(level, h))

/** What a sleeping or feeding animal sees of you, a share of a hunter's sight: nothing asleep, less with its head in its food. */
export function pennedSight(level: BreachLevel, rooms: RoomsNight | undefined, a: Actor): number {
  if (rooms === undefined || a.mode !== 'feeding') return 1
  const pen = keptPenOf(level, a)
  if (pen === null || isUp(rooms, pen)) return 1
  return pen.at.hold === 'asleep' ? 0 : KEEPER_EARS.feedingSightShare
}

/**
 * Whether a large animal of a pen minds you: up, and you on its ground within its sight, half as far crouched. Null for
 * an animal no zone keeps, which minds you as today's rules have it.
 */
export function largeMinds(level: BreachLevel, input: Pick<AnimalTickInput, 'player' | 'rooms'>, a: Actor): boolean | null {
  const pen = a.pack === null ? keptPenOf(level, a) : null
  if (pen === null) return null
  const reach = KEEPER_EARS.largeMetres * (input.player.stance === 'crouch' ? HUNTER_SIGHT.crouchShare : 1)
  return isUp(input.rooms, pen) && inPen(level, pen.at, input.player) && distance(a.at, input.player.at) <= reach
}

/** Where an animal of a zone's pen is when it does not mind you, at what pace it goes there, and what it is doing there. */
export interface KeptPlace {
  readonly at: Vec2
  readonly pace: number
  readonly does: NonNullable<Actor['penned']>
  /** What it looks at once there; absent, the way it came. */
  readonly toward?: Vec2
}

/** As it waits at a hatch, or as its pen's night has it: lying, eating, on its round. Null for any other animal. */
export function keptPlace(level: BreachLevel, rooms: RoomsNight | undefined, a: Actor, tick: number): KeptPlace | null {
  if (level.rooms === undefined || rooms === undefined) return null
  const pace = speedOf(a.kind)
  if (a.watches !== undefined && tick < a.watches.until) return { at: a.watches.at, pace: Math.min(pace, 5), does: 'guards', toward: level.rooms[a.watches.zone]!.hatches[a.watches.hatch]!.at }
  const pen = keptPenOf(level, a)
  if (pen === null) return null
  const i = a.pack === null ? 0 : indexInPack(level, a)
  if (!isUp(rooms, pen)) return { at: layAt(pen.at, i), pace: Math.min(pace, 2.5), does: pen.at.hold === 'feeding' ? 'eats' : 'lies' }
  const round = onRound(pen.at, i, tick)
  const W = a.pack === null ? PEN_WAYS.large : PEN_WAYS.pair
  // Off its round, it comes back to it quicker than it walks it.
  const back = distance(a.at, round.at) > 3
  return { at: round.at, pace: Math.min(pace, back ? W.pace * 1.6 : W.pace * 1.15), does: round.listens && !back ? 'listens' : 'walks' }
}

/** What a thing you did tells an animal `metres` off, of what it tells one beside you (KEEPER_EARS): falling evenly to nothing. */
const heard = (what: { readonly metres: number; readonly share: number }, metres: number): number => (metres >= what.metres ? 0 : what.share * (1 - metres / what.metres))

/**
 * One tick of what the pens hear of you, after you moved and before the animals step (acts/breach.ts): your steps, a gate, a wheel,
 * a lid, a shot. A sleeping or feeding pen's animals stir, settle, and wake; one awake on its round, or just woken, comes to
 * look where the sound was, as a horn's search does (RELAY_SEARCH). A flock you startle in its pen is heard by the
 * hunters outside as running feet are.
 */
export function stepPens(level: BreachLevel, before: Pick<PlayerState, 'at'>, b: BreachState, events: GameEvent[]): BreachState {
  const rooms = b.rooms
  if (level.rooms === undefined || rooms === undefined || b.opening !== null) return b
  const you = b.player
  const acts = rooms.acts ?? []
  const above = you.underground === null
  const moved = above && distance(before.at, you.at) > 0.01
  const shots = b.noises.filter((n) => n.kind === 'shot')
  let actors = b.actors
  let attention = b.attention
  let noises = b.noises
  const zones = rooms.zones.map((zone, z) => {
    let { stirred, risen } = zone
    level.rooms![z]!.hatches.forEach((h, i) => {
      const own = (a: Actor): boolean => a.mode !== 'dead' && keptPenOf(level, a)?.at === h
      if (h.keeps === undefined) {
        // A flock bolting from you in its pen: heard once, until it has settled.
        const was = stirred[i]!
        const bolts = h.hold === 'kept' && above && inPen(level, h, you) ? actors.find((a) => a.pack === null && a.pen === h.pen && a.mode === 'flee') : undefined
        if (bolts !== undefined && was < 0.5) {
          noises = [...noises, { kind: 'sprint', at: bolts.at, cells: TRUCE.noise.sprint.cells }]
          events.push({ kind: 'stirs', actor: bolts.id, at: bolts.at, share: 1 })
          stirred = stirred.map((x, k) => (k === i ? 1 : x))
        } else if (was > 0) stirred = stirred.map((x, k) => (k === i ? Math.max(0, x - KEEPER_EARS.settlesPerSecond * TICK_SECONDS) : x))
        return
      }
      const mine = actors.filter(own)
      if (mine.length === 0) return
      const near = (p: Vec2): number => Math.min(...mine.map((a) => distance(a.at, p)))
      const up = risen[i] !== null
      const loud = acts.filter((x) => near(x.at) < KEEPER_EARS[x.what].metres)
      const shot = shots.find((n) => near(n.at) <= n.cells * level.cellWorldMetres)
      if (up) {
        const at = loud.find((x) => x.what !== 'lid')?.at
        if (at !== undefined) [actors, attention] = comesToLook(level, b, actors, attention, mine, at)
        return
      }
      const step = !moved || !inPen(level, h, you) ? 0 : heard(you.stance === 'sprint' ? KEEPER_EARS.run : you.stance === 'crouch' ? KEEPER_EARS.crouch : KEEPER_EARS.walk, near(you.at)) * TICK_SECONDS
      const did = loud.reduce((s, x) => s + heard(KEEPER_EARS[x.what], near(x.at)) * (x.what === 'gate' || x.what === 'lid' ? 1 : TICK_SECONDS), 0)
      const was = stirred[i]!
      const now = shot !== undefined ? 1 : Math.min(1, Math.max(0, step + did > 0 ? was + step + did : was - KEEPER_EARS.settlesPerSecond * TICK_SECONDS))
      if (now === was) return
      const lead = mine[0]!
      if (now >= 1) {
        risen = risen.map((r, k) => (k === i ? b.tick : r))
        stirred = stirred.map((x, k) => (k === i ? 0 : x))
        events.push({ kind: 'wakes', actor: lead.id, at: lead.at })
        ;[actors, attention] = comesToLook(level, b, actors, attention, mine, shot?.at ?? loud[0]?.at ?? you.at)
        return
      }
      if (now >= KEEPER_EARS.stirsAt && was < KEEPER_EARS.stirsAt) events.push({ kind: 'stirs', actor: lead.id, at: lead.at, share: now })
      stirred = stirred.map((x, k) => (k === i ? now : x))
    })
    return stirred === zone.stirred && risen === zone.risen ? zone : { ...zone, stirred, risen }
  })
  return { ...b, actors, attention, noises, rooms: { ...rooms, zones } }
}

/** An animal of a pen, up and minding nothing, goes to where a sound was and looks round it, warning: a pair searches it (R87), a large one walks to it. */
function comesToLook(level: BreachLevel, b: BreachState, actors: readonly Actor[], attention: readonly ActorAttention[], mine: readonly Actor[], at: Vec2): [readonly Actor[], readonly ActorAttention[]] {
  const ids = new Set(mine.filter((a) => (a.mode === 'feeding' || a.mode === 'home' || a.mode === 'wander') && (attention[a.id]?.state ?? 'ignoring') === 'ignoring' && a.watches === undefined).map((a) => a.id))
  if (ids.size === 0) return [actors, attention]
  const next = actors.map((a): Actor => {
    if (!ids.has(a.id)) return a
    const { penned: _p, ...rest } = a
    const timer = RELAY_SEARCH.seconds / 2 + (RELAY_SEARCH.travelSlack * distance(a.at, at)) / speedOf(a.kind)
    return a.pack === null ? { ...rest, mode: 'home', searchAt: at, timer } : { ...rest, mode: 'search', searchAt: at, timer }
  })
  const minds = attention.map((att, id): ActorAttention => (ids.has(actors[id]!.id) && actors[id]!.pack !== null ? { state: 'warning', seconds: 0, by: 'relay', noticed: att.noticed } : att))
  return [next, minds]
}

/** The far corner of a pen from its hatch, where a hurt large animal keeps to. */
export function farCorner(h: ZoneHatch): Vec2 {
  return h.keeps!.ring.reduce((far, p) => (distance(p, h.at) > distance(far, h.at) ? p : far))
}
