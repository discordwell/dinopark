/**
 * R447, R448: a hall's terminal in the frame, what stands beside it by the kind of its zone (data/hubs.ts), and his hand behind it. The rules are breach/terminal.ts's; the drawing is keeper.terminal's and keeper.beside's, whose frame
 * is one: its back `ROOM_ART.clearBack` behind its middle on the wall, its front +Z, +X to the right of whoever stands before it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { Journey } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { WorldReach } from '../../contract/ownHands.ts'
import type { ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { isWet } from '../breach/terminal.ts'
import { heldFor } from '../breach/sirens.ts'
import { inTheRoom } from '../breach/roomPlace.ts'
import { HALL_SOUND } from '../data/hallSound.ts'
import { HUBS, HUB_KINDS, KIND_OF, hubVariant, type HubKind } from '../data/hubs.ts'
import { BOLT_AREAS } from '../data/journey.ts'
import { WARNING } from '../data/look.ts'
import { ROOM } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { TICK_HZ } from '../data/scale.ts'
import { TERMINAL } from '../data/terminal.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { entity, v3 } from './parkPlan.ts'
import { dressOf } from './roomPieces.ts'

const clamp = (t: number): number => Math.max(0, Math.min(1, t))
const ease = (t: number): number => { const k = clamp(t); return k * k * (3 - 2 * k) }

/** Where a hall's terminal stands on its floor, and the way it faces. */
function placeOf(room: Pick<ZoneRoom, 'lever'>): { readonly at: Vec2; readonly facing: number } {
  const toWall = forward(room.lever.facing)
  return { at: add(room.lever.at, scale(toWall, ROOM.leverOffWallMetres - ROOM_ART.clearBack)), facing: exact.atan2(-toWall.x, -toWall.z) }
}
/** A point of its frame in the world, `floor` the hall's. */
function pointOf(room: Pick<ZoneRoom, 'lever'>, floor: number, [x, y, z]: readonly [number, number, number]): Vec3 {
  const { at, facing } = placeOf(room), [c, s] = [exact.cos(facing), exact.sin(facing)]
  return v3(at.x + x * c + z * s, floor + y, at.z - x * s + z * c)
}

// ---------------------------------------------------------------- the terminal, and what is beside it

/** What kind of zone a hall is under: by its area on the island; in a night of one park by what its keepers were at (roomDress.ts). */
export const kindOf = (level: BreachLevel, room: ZoneRoom): HubKind => (room.hall !== undefined ? KIND_OF[room.hall] : dressOf(level, room) === 'eggs' ? 'breeding' : 'arrivals')

/** Its plan and what is wrong with it: by the night's seed and by how many of its kind he has come to before, so that nine of them pass before one comes again. */
export function besideOf(level: BreachLevel, zone: number, seen: Journey['seen'] | undefined): number {
  const kind = kindOf(level, level.rooms![zone]!), first = Math.abs(Math.imul(level.seed ^ 0x5bd1e995, HUB_KINDS.indexOf(kind) + 3) >> 7) % 9
  const nth = seen === undefined ? level.rooms!.slice(0, zone).filter((r) => kindOf(level, r) === kind).length : seen.slice(0, -1).filter((a) => KIND_OF[a] === kind).length
  const [plans, wrongs] = [HUBS[kind].plans.length, HUBS[kind].wrong.length]
  return hubVariant(kind, (first + nth) % plans, (Math.floor(first / plans) + nth + Math.floor(nth / plans)) % wrongs)
}

/** Added to the terminal's variant where the rain runs down behind it (keeper.terminal WET). */
const WET = 1e15

export function terminalEntities(level: BreachLevel, b: BreachState, room: ZoneRoom, night: ZoneNight, zone: number, key: string, floor: number, journey?: Pick<Journey, 'areas' | 'done' | 'seen'>): EntityView[] {
  const { at, facing } = placeOf(room), seconds = b.tick / TICK_HZ, p = v3(at.x, floor, at.z)
  const clip = night.thrownAt !== undefined ? { clip: 'dead' as const, clipTime: heldFor(night, b.tick)! } : night.lever > 0 ? { clip: 'hold' as const, clipTime: night.lever } : { clip: 'on' as const, clipTime: seconds % 60 }
  return [
    entity(`${key}:panel`, 'keeper.terminal', p, { variant: (journey === undefined ? slatsOf(b, zone) : areasSlats(journey)) + (isWet(level, b, zone) ? WET : 0), facing, ...clip }),
    entity(`${key}:beside`, 'keeper.beside', p, { variant: besideOf(level, zone, journey?.seen), facing, clip: 'idle', clipTime: seconds % 60 }),
  ]
}

/** The terminal's variant (keeper.terminal): a slat on the town's gate for each keepers' room, which is this one's, which are down. */
function slatsOf(b: Pick<BreachState, 'rooms'>, own: number): number {
  const zones = b.rooms!.zones
  return zones.length + 10 * own + 100 * zones.reduce((bits, z, i) => (i !== own && z.thrownAt !== undefined ? bits | (1 << i) : bits), 0)
}

/**
 * The same on the journey (R339), where the gate has a slat for each area of the night, and on each the area's name (two strangers took the others for this hall's
 * own, which would fall in their time): those he has seen to, the one he is in, and the rest, a digit each past the hundred thousands (BOLT_AREAS).
 */
export function areasSlats({ areas, done, seen }: Pick<Journey, 'areas' | 'done' | 'seen'>): number {
  const here = seen.at(-1)!, order = [...done.filter((a) => a !== here), here, ...areas.filter((a) => a !== here && !done.includes(a))]
  const own = order.indexOf(here), names = order.reduceRight((n, a) => n * 10 + BOLT_AREAS.indexOf(a) + 1, 0)
  return areas.length + 10 * own + 100 * ((1 << own) - 1) + 100_000 * names
}

// ---------------------------------------------------------------- his hand

/** The way of his wrist in the terminal's frame: open at the edge of the casing, along its side, and round behind it; and how long it takes to be in. */
const WAY = { /** Where it waits, low and to the side: what the glass says is over it. */ waits: [-0.4, 0.86, 0.2], edge: [-0.24, 1.2, 0.16], side: [-0.315, 1.2, -0.13], behind: [-0.25, 1.21, -0.42], in: 1, /** Drawn back so far with each pull, and thrown back so far, for so long, as it gives. */ drawn: 0.035, thrown: 0.13, long: 0.4 } as const
const mix = (a: readonly [number, number, number], b: readonly [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Where his free hand is at the terminal of `zone`: open before its edge; or, his arm behind it, wherever it has got to there. */
export function terminalReach(level: BreachLevel, b: BreachState, zone: number, floor: number): WorldReach {
  const room = level.rooms![zone]!, t = b.rooms!.zones[zone]!.lever, works = b.rooms!.arm?.zone === zone && t > 0, { facing } = placeOf(room), [c, s] = [exact.cos(facing), exact.sin(facing)]
  const ways = { across: v3(c, 0, -s), into: v3(-s, 0, -c) }
  if (!works) return { grip: 'behind', at: pointOf(room, floor, WAY.waits), done: null, strain: 0, across: ways.across, behind: { in: 0, into: ways.into } }
  const [round, on] = [ease(t / (0.55 * WAY.in)), ease((t - 0.45 * WAY.in) / (0.55 * WAY.in))], gave = TERMINAL.pulls.filter((p) => t >= p), since = gave.length === 0 ? Infinity : t - gave.at(-1)!, next = TERMINAL.pulls.find((p) => t < p) ?? TERMINAL.seconds
  // Between two pulls the fingers go about on what is there; then they shut on it, and the arm takes the weight of it for a moment before it gives.
  const holds = ease((t - next + 0.7) / 0.5), feels = on * (1 - holds), jolt = since < WAY.long ? exact.sin((Math.PI * since) / WAY.long) * (1 - 0.4 * (since / WAY.long)) : 0
  const p = mix(mix(WAY.edge, WAY.side, round), WAY.behind, on), out = WAY.drawn * gave.length + WAY.thrown * jolt + 0.03 * holds
  const at: [number, number, number] = [p[0] - 0.25 * out + 0.018 * feels * exact.sin(5.1 * t), p[1] + 0.035 * feels * exact.sin(3.7 * t) - 0.2 * out, p[2] + out + 0.02 * feels * exact.sin(7.3 * t + 1)]
  return { grip: 'behind', at: pointOf(room, floor, at), done: clamp(t / TERMINAL.seconds), strain: 0.15 + 0.75 * holds + 0.5 * jolt, across: ways.across, behind: { in: on, into: ways.into } }
}

/** How long the handful of wires is before his eyes, and falls (the rig's: assets/looks/brochure/ownhands/rig.ts). */
const TORN_SECONDS = 2.6
/** R447: seconds since the wires came out in the hall he is in, and where his hand was then; undefined: they have not, or he has let them fall. */
export function tornWires(level: BreachLevel, b: BreachState, zone: number, floor: number): { readonly seconds: number; readonly at: Vec3 } | undefined {
  const held = heldFor(b.rooms!.zones[zone]!, b.tick), room = level.rooms![zone]!
  return held === null || held >= TORN_SECONDS || !inTheRoom(room, b.player.at) ? undefined : { seconds: held, at: pointOf(room, floor, WAY.behind) }
}

// ---------------------------------------------------------------- what it sounds like by itself

/** In its hall the terminal's hum, and the bell under its tape; over the ground the horns' drone near each mast whose sensor still says that something is loose. */
export function terminalMoments(level: BreachLevel, b: BreachState, seconds: number, below: ZoneRoom | null, floor: number): OpeningMoment[] {
  const out: OpeningMoment[] = [], { hum, bell } = HALL_SOUND.wire, { drone } = HALL_SOUND.mast, you = b.player.at
  const every = (key: string, period: number, cue: () => SoundCue): void => { const n = Math.floor(seconds / period); if (seconds - n * period < WARNING.momentWindow) out.push({ key: `terminal:${key}:${n}`, cue: cue() }) }
  level.rooms!.forEach((room, z) => {
    const night = b.rooms!.zones[z]!
    if (night.thrownAt !== undefined || (below !== null && below !== room)) return
    if (below === null) {
      if (distance(room.mast.at, you) < drone.metres) every(`mast:${z}`, drone.every, () => ({ sound: 'mast.drone', at: v3(room.mast.at.x, groundAt(level, room.mast.at) + 24, room.mast.at.z), volume: 1 }))
      return
    }
    const at = pointOf(room, floor, [0.2, 1.4, -0.2]), gave = TERMINAL.pulls.filter((p) => night.lever >= p).length
    if (!inTheRoom(room, you)) return
    every('hum', hum.every, () => ({ sound: 'wire.hum', at, volume: 1 - 0.3 * gave }))
    if (gave === 0) every('bell', bell.every, () => ({ sound: 'wire.bell', at, volume: 1 }))
  })
  return out
}
