/**
 * Unit `breach-animals`, home/rooms, 2026-12-22 (R235; notes/design/round-11/rooms.md): the animals of the pens of the one night's
 * zones (`BreachLevel.rooms`), the owner's "the dinosaurs are going to be like patrolling their pens". What stirs a sleeper
 * or one at its kill, and wakes it (`stepPens`, before the animals step); a pair, awake, has a prowling pair's mind (prowl.ts).
 * And of a pen's one large animal whether it minds you (`largeMinds`) and where it is when it does not (`keptPlace`);
 * step.ts does its walking. Any other night never reaches here.
 */
import type { Actor, ActorAttention, AnimalTickInput, BreachState, PlayerState } from '../../../contract/breach.ts'
import type { GameEvent } from '../../../contract/game.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { RoomsNight, PenNight } from '../../../contract/room.ts'
import { HUNTER_SIGHT, RELAY_SEARCH, TRUCE } from '../../data/animals.ts'
import { KEEPER_EARS, PEN_WAYS } from '../../data/room.ts'
import { GLASS_NIGHT } from '../../data/ownNight.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { inATunnel, underGround, offTheGround } from '../aloft.ts'
import { underDin } from '../hallAt.ts'
import { isUp, keptPenOf, layAt, onRound, penGround, within } from '../roomPlace.ts'
import { glassAt } from '../tunnels.ts'
import type { HomePlace } from '../atHome.ts'
import { chairPlace } from '../underChair.ts'
import { trainPlace, type Rumble } from './alongside.ts'
import { speedOf } from './spawn.ts'
import { setLooking } from './prowl.ts'
import { AT_GRATE } from '../../data/atGrates.ts'
import { grateBy } from '../../ground/throughGrate.ts'

/** Whether you stand on the ground of a pen. */
export const inPen = (level: BreachLevel, h: PenNight, player: Pick<PlayerState, 'at' | 'feet' | 'underground' | 'inside'>): boolean =>
  player.underground === null && player.inside === null && within(player.at, penGround(level, h)) && !offTheGround(level, player)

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

/** A pen's large animal as it goes to its fence for a train (R326), waits at a hatch, or as its pen's night has it: lying, on its round. Null for any other animal, a pair's with them. */
export function keptPlace(level: BreachLevel, rooms: RoomsNight | undefined, a: Actor, tick: number, trains?: readonly Rumble[], homes?: readonly HomePlace[], chair?: AnimalTickInput['chair']): KeptPlace | null {
  if (level.rooms === undefined || rooms === undefined || a.pack !== null) return null
  const pace = speedOf(a.kind)
  const beside = trainPlace(level, trains, a)
  if (beside !== null) return beside
  // R402: he hangs over its ground in the cabin of the cable.
  const under = chairPlace(level, chair, a)
  if (under !== null) return { at: under.at, pace: Math.min(pace, 4), does: 'guards', toward: under.toward }
  // R389: he whose animal it is stands at its fence.
  const his = homes?.find((h) => h.pen === a.pen)
  if (his !== undefined) return { at: his.at, pace: Math.min(Math.max(pace, 3.8), his.pace), does: his.eats === true ? 'eats' : 'listens', toward: his.toward }
  if (a.watches !== undefined && tick < a.watches.until) return { at: a.watches.at, pace: Math.min(pace, 5), ...(a.watches.eats === true ? { does: 'eats' as const } : { does: 'guards' as const, toward: level.rooms[a.watches.zone]!.pens[a.watches.n]!.gate.inside }) }
  const pen = keptPenOf(level, a)
  if (pen === null) return null
  if (!isUp(rooms, pen)) return { at: layAt(pen.at, 0), pace: Math.min(pace, 2.5), does: 'lies' }
  const round = onRound(pen.at, 0, tick)
  const W = PEN_WAYS.large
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
  const inGlass = b.glass === undefined ? null : glassAt(level, you)
  const above = !underGround(level, you)
  const goes = distance(before.at, you.at) > 0.01, moved = above && goes
  // In a tunnel his feet are heard through the iron grates, by whatever lies near one in its pen.
  const grate = goes && you.stance !== 'crouch' && inATunnel(level, you) ? grateBy(level, you.at) : null
  const shots = b.noises.filter((n) => n.kind === 'shot')
  const covered = underDin(level, b, you.at)
  let actors = b.actors
  let attention = b.attention
  let noises = b.noises
  let prowl = b.prowl
  /** What is up and minds nothing goes to where a sound was: a pair by its own mind, a large animal walking. */
  const look = (mine: readonly Actor[], at: Vec2): void => {
    const pack = mine[0]!.pack
    if (pack !== null && prowl !== undefined) prowl = setLooking(level, prowl, pack, at, mine, b.tick, events)
    else [actors, attention] = comesToLook(level, b, actors, attention, mine, at)
  }
  const zones = rooms.zones.map((zone, z) => {
    let { stirred, risen } = zone
    level.rooms![z]!.pens.forEach((h, i) => {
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
      const lay = h.keeps.pack === null ? undefined : prowl?.find((m) => m.pack === h.keeps!.pack)?.lay
      if (lay !== undefined && risen[i] !== null && risen[i]! <= lay) risen = risen.map((r, k) => (k === i ? null : r))
      const up = risen[i] !== null
      const loud = acts.filter((x) => near(x.at) < KEEPER_EARS[x.what].metres)
      const shot = shots.find((n) => near(n.at) <= n.cells * level.cellWorldMetres)
      if (up) {
        // R351: a pair that walks its round and minds nothing looks up at who goes through its pen in glass, unless he goes through it on his knees.
        if (inGlass !== null && level.own!.glass![inGlass]!.of.pen === h.pen && you.stance !== 'crouch' && b.tick % (GLASS_NIGHT.looksSeconds * TICK_HZ) === 0 && prowl?.find((m) => m.pack === mine[0]!.pack)?.knows === 'unaware') return look(mine, you.at)
        // A pair hears for itself (prowl.ts soundsOf).
        const at = loud[0]?.at
        if (at !== undefined && mine[0]!.pack === null) look(mine, at)
        return
      }
      const through = grate === null || !within(grate.at, penGround(level, h)) ? 0 : heard(AT_GRATE.wakes[you.stance === 'sprint' ? 'run' : 'step'], near(grate.at)) * TICK_SECONDS
      const step = through > 0 ? through : !moved || !inPen(level, h, you) ? 0 : heard(you.stance === 'sprint' ? KEEPER_EARS.run : you.stance === 'crouch' ? KEEPER_EARS.crouch : KEEPER_EARS.walk, near(you.at)) * TICK_SECONDS +
        // R351: and one who goes through their pen in glass is seen, and not only heard.
        (inGlass === null || level.own!.glass![inGlass]!.of.pen !== h.pen ? 0 : GLASS_NIGHT.stirs * (you.stance === 'crouch' ? GLASS_NIGHT.crouched : 1) * TICK_SECONDS)
      const did = loud.reduce((s, x) => s + heard(KEEPER_EARS[x.what], near(x.at)) * (x.what === 'gate' ? 1 : TICK_SECONDS), 0)
      const was = stirred[i]!
      const now = shot !== undefined ? 1 : Math.min(1, Math.max(0, step + did > 0 ? was + (step + did) * covered : was - KEEPER_EARS.settlesPerSecond * TICK_SECONDS))
      if (now === was) return
      const lead = mine[0]!
      if (now >= 1) {
        risen = risen.map((r, k) => (k === i ? b.tick : r))
        stirred = stirred.map((x, k) => (k === i ? 0 : x))
        events.push({ kind: 'wakes', actor: lead.id, at: lead.at, ...(h.stall !== undefined && h.keeps.pack === null ? { kicks: true as const } : {}) })
        look(mine, shot?.at ?? loud[0]?.at ?? (through > 0 ? grate!.at : you.at))
        return
      }
      if (now >= KEEPER_EARS.stirsAt && was < KEEPER_EARS.stirsAt) events.push({ kind: 'stirs', actor: lead.id, at: lead.at, share: now })
      stirred = stirred.map((x, k) => (k === i ? now : x))
    })
    return stirred === zone.stirred && risen === zone.risen ? zone : { ...zone, stirred, risen }
  })
  return { ...b, actors, attention, noises, ...(prowl === undefined ? {} : { prowl }), rooms: { ...rooms, zones } }
}

/** A pen's large animal, up and minding nothing, walks to where a sound was and looks round it. */
function comesToLook(level: BreachLevel, b: BreachState, actors: readonly Actor[], attention: readonly ActorAttention[], mine: readonly Actor[], at: Vec2): [readonly Actor[], readonly ActorAttention[]] {
  const ids = new Set(mine.filter((a) => (a.mode === 'home' || a.mode === 'wander') && (attention[a.id]?.state ?? 'ignoring') === 'ignoring' && a.watches === undefined).map((a) => a.id))
  return [actors.map((a): Actor => {
    if (!ids.has(a.id)) return a
    const { penned: _p, ...rest } = a
    return { ...rest, mode: 'home', searchAt: at, timer: RELAY_SEARCH.seconds / 2 + (RELAY_SEARCH.travelSlack * distance(a.at, at)) / speedOf(a.kind) }
  }), attention]
}

/** The far corner of a pen from its hatch, where a hurt large animal keeps to. */
export function farCorner(h: PenNight): Vec2 {
  return h.keeps!.ring.reduce((far, p) => (distance(p, h.gate.inside) > distance(far, h.gate.inside) ? p : far))
}
