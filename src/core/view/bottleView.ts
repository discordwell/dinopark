/** R433: a feeding bottle as it is seen and heard: the gap on the shelf, the one in his hand and how it is held out, what he has put down, how the young one drinks and wipes its head on him, and what runs over. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { OwnHandsView } from '../../contract/ownHands.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { EntityView, OpeningMoment, OverView, SoundCue, Vec3 } from '../../contract/view.ts'
import { bottleRoom, offered } from '../breach/bottleAt.ts'
import { youngBy } from '../breach/hallAt.ts'
import { depthUnder } from '../breach/roomPlace.ts'
import { BOTTLES as B, DRINKS, SHELF } from '../data/bottles.ts'
import { HALL_IDS, type Grown } from '../data/halls.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'

type Night = Pick<BreachState, 'bottles' | 'young' | 'player' | 'rooms' | 'tick'>
const ago = (b: Pick<BreachState, 'tick'>, t: number): number => (b.tick - t) / TICK_HZ
const clamp = (t: number): number => Math.max(0, Math.min(1, t))
const smooth = (t: number): number => { const k = clamp(t); return k * k * (3 - 2 * k) }

/** How full one is drawn: so many parts of it. */
export const BOTTLE_PARTS = 6
const parts = (milk: number): number => Math.ceil(milk * BOTTLE_PARTS - 1e-6)

/** The piece of the hall with the shelves (keeper.own.piece), with a gap where he has taken one: its variant, and a hundred times the places that are empty, a bit for each. */
const WALL = 10 * HALL_IDS.indexOf('hatchery') + SHELF.own
export function withGaps(b: Pick<BreachState, 'bottles'>, still: readonly EntityView[]): readonly EntityView[] {
  if (b.bottles === undefined || b.bottles.gone.length === 0) return still
  const gone = b.bottles.gone.reduce((n, slot) => n + 2 ** slot, 0)
  return still.map((e) => (e.asset === 'keeper.own.piece' && e.variant === WALL ? { ...e, variant: WALL + 100 * gone } : e))
}

/** How far its head is into a push against his hand, 0 to 1, so many seconds after it began to drink. */
export function butts(seconds: number): number {
  const { first, every, seconds: long } = B.butts, t = seconds - first
  if (t < 0) return 0
  const into = (t % every) / long
  return into >= 1 ? 0 : exact.sin(Math.PI * into) ** 2
}
/** How many times it has pushed by then. */
const pushed = (seconds: number): number => (seconds < B.butts.first ? 0 : Math.floor((seconds - B.butts.first) / B.butts.every) + 1)

const toward = (from: Vec2, to: Vec2): Vec2 => { const d = Math.max(1e-6, distance(from, to)); return { x: (to.x - from.x) / d, z: (to.z - from.z) / d } }

/** Where the young one has its head as it drinks, and as it wipes it on his sleeve after; undefined: as it carries it. `floor`: the hall's, world y. */
export function headAtHim(level: BreachLevel, b: Night, room: ZoneRoom, floor: number): OverView | undefined {
  const y = b.young, held = b.bottles?.held
  if (y === undefined || held?.sucks === undefined) return undefined
  const you = b.player.at, u = toward(you, y.at), { high } = DRINKS[youngBy(level, room) as Grown], side = { x: u.z, z: -u.x }
  const at = (out: number, up: number, across = 0): Vec3 => v3(you.x + u.x * out + side.x * across, floor + up, you.z + u.z * out + side.z * across)
  /** Its nose to him, so far up, and turned aside. */
  const way = (rise: number, aside = 0): { readonly nose: Vec3; readonly crown: Vec3 } => {
    const [s, c] = [exact.sin(rise), exact.cos(rise)], [p, q] = [exact.sin(aside), exact.cos(aside)], n = { x: -u.x * q + side.x * p, z: -u.z * q + side.z * p }
    return { nose: v3(n.x * c, s, n.z * c), crown: v3(-n.x * s, c, -n.z * s) }
  }
  if (held.empty === undefined) {
    const t = ago(b, held.sucks), push = butts(t), suck = exact.sin(t * 11)
    return { eye: at(B.hold - B.butts.metres * push, high + 0.03 * push + 0.004 * suck), side: 0, mouth: true, ...way(0.42 + 0.16 * push), gape: 0.09 + 0.03 * suck, bend: 0 }
  }
  // Up along his arm and down it again, its cheek to it.
  const t = ago(b, held.empty)
  if (t > B.wipes) return undefined
  const rub = exact.sin((2 * Math.PI * B.rubs * t) / B.wipes), on = smooth(t / 0.4) * (1 - smooth((t - B.wipes + 0.45) / 0.45))
  return { eye: at(B.hold - 0.16 * on + 0.05 * rub * on, high + (0.05 + 0.07 * rub) * on, 0.07 * on), side: 0, mouth: true, ...way(0.42 - 0.25 * on, 0.75 * on), gape: 0.02, bend: 0 }
}

/** The bottle in his hand: how full, and, held out, where its teat is and the way it points (world); undefined: he has none. */
export function bottleHand(level: BreachLevel, b: BreachState): OwnHandsView['bottle'] {
  const held = b.bottles?.held
  if (held === undefined) return undefined
  const room = bottleRoom(level, b), teat = offered(level, b), full = { parts: parts(held.milk), took: ago(b, held.since) }
  if (room === undefined || b.young === undefined) return full
  const u = toward(b.player.at, b.young.at), floor = -ROOM.floorDepthMetres - depthUnder(level, room)
  // Empty, it hangs from the hand of the arm that the head is wiped on.
  if (teat === null) return held.empty === undefined ? full : { ...full, held: { at: v3(b.player.at.x + u.x * (B.hold - 0.12), floor + DRINKS[youngBy(level, room) as Grown].high - 0.1, b.player.at.z + u.z * (B.hold - 0.12)), way: v3(u.x * 0.6, -0.8, u.z * 0.6) } }
  const push = held.sucks === undefined ? 0 : butts(ago(b, held.sucks)), back = B.butts.metres * push
  return { ...full, held: { at: v3(teat.x - u.x * back, floor + teat.y + 0.03 * push, teat.z - u.z * back), way: v3(u.x * 0.94, -0.34 - 0.1 * push, u.z * 0.94) } }
}

/** Milk on the floor, and what he has put down. `floor`: the hall's, world y. */
export function bottleThings(b: Night, key: string, floor: number): EntityView[] {
  const n = b.bottles
  if (n === undefined) return []
  const out = n.stands.map((s, i) => entity(`${key}:bottle:${i}`, 'keeper.bottle', v3(s.at.x, floor, s.at.z), { facing: s.at.x * 3 + i, variant: parts(s.milk) }))
  // Where it has drunk some of it lies till he is gone: under the teat, a little more at each push.
  const y = b.young, since = n.held?.sucks === undefined ? null : ago(b, n.held.sucks), last = n.stands.findLast((s) => s.milk === 0)
  const spills = since !== null && y !== undefined ? { n: Math.min(B.butts.spills, pushed(since)), at: { x: b.player.at.x + toward(b.player.at, y.at).x * B.hold, z: b.player.at.z + toward(b.player.at, y.at).z * B.hold } } : last !== undefined ? { n: B.butts.spills, at: last.at } : null
  for (let i = 0; i < (spills?.n ?? 0); i++) out.push(entity(`${key}:milk:${i}`, 'prop.drops', v3(spills!.at.x + 0.13 * exact.sin(i * 2.4), floor + 0.012 + i * 0.001, spills!.at.z + 0.13 * exact.cos(i * 2.4)), { facing: i * 1.7, variant: MILK + (i % 4), scale: 1.1 }))
  return out
}
/** The milk's own drops (prop.drops). */
const MILK = 4

/** What of it goes on sounding: it cries as it runs to the glass, sucks, pushes; and breathes out. `at`: its head, world. */
export function bottleMoments(b: BreachState, room: ZoneRoom, seconds: number, floor: number): OpeningMoment[] {
  const y = b.young, held = b.bottles?.held
  if (y === undefined || held === undefined || distance(b.player.at, room.room.at) > 40) return []
  const at = v3(y.at.x, floor + 0.7, y.at.z), out: OpeningMoment[] = []
  const say = (key: string, sound: SoundCue['sound'], volume: number): void => void out.push({ key: `bottle:${held.since}:${key}`, cue: { sound, at, volume } })
  const every = (key: string, period: number, sound: SoundCue['sound'], volume: number, from = 0): void => { const n = Math.floor((seconds - from) / period); if (seconds - from - n * period < 0.2) say(`${key}:${n}`, sound, volume) }
  if (held.empty === undefined && held.sucks === undefined) { if (y.out === true) every('comes', 1.7, 'hall.peep', 0.75) }
  else if (held.empty === undefined) {
    const t = ago(b, held.sucks!), n = pushed(t)
    every('sucks', 0.86, 'bottle.sucks', 0.9)
    if (n > 0 && t - B.butts.first - (n - 1) * B.butts.every < 0.2) say(`butts:${n}`, 'bottle.butts', 0.9)
  } else if (ago(b, held.empty) > 1 && ago(b, held.empty) < 1.2) say('talks', 'hall.peep', 0.22)
  return out
}
