/**
 * R418: what a hall has of its own while he is at the wires behind its terminal (data/silences.ts OWN_OF, BEHIND): how much of it is there, by how far those have come; and that it goes once he has had it before his
 * eyes, or once they are out. Nobody is ever there, and nothing of it does anything to him.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneNight, ZoneRoom } from '../../contract/room.ts'
import { BASIN, LARDER, TRUNK, TUBS } from '../data/halls.ts'
import { TICK_HZ } from '../data/scale.ts'
import { BEHIND, BEHIND_SEEN, CARDS, SCALE, type Behind, type HallOwn } from '../data/silences.ts'
import { TERMINAL } from '../data/terminal.ts'
import * as exact from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { hallOwnOf } from './hallAt.ts'
import { furnitureOf } from './roomFurniture.ts'
import { hallPoint, hatchOfPen, inHallFrame, inTheRoom } from './roomPlace.ts'
import { offLook } from './usable.ts'

type Wound = Pick<ZoneNight, 'lever' | 'behind' | 'own' | 'thrownAt'>

/**
 * What comes behind him in this hall, now; undefined: the landing's has nothing, and the lamps (silences.ts) go by a rule of their own. The eggs answer where their mother is not heard over the roof: her young one
 * lies warm, or what lives there does not gather over this hall (hallView.ts).
 */
export function comesBehind(room: Pick<ZoneRoom, 'hall' | 'plan' | 'silence'>, n: Pick<ZoneNight, 'own'>): Exclude<HallOwn, 'lamps'> | undefined {
  const own = hallOwnOf(room)
  return own === 'lamps' || (own === 'eggs' && n.own?.done === undefined && room.silence === undefined) ? undefined : own
}

const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
const secondsSince = (at: number, tick: number): number => (tick - at) / TICK_HZ

/** How much of it there is now, 0 to 1. */
export function behindShare(room: Pick<ZoneRoom, 'hall' | 'plan' | 'silence'>, n: Wound, tick: number): number {
  const own = comesBehind(room, n)
  if (own === undefined || own === 'cards') return 0
  const by: Behind = BEHIND[own], [from, to] = by.rises, t = (n.lever / TERMINAL.seconds - from) / (to - from)
  // Who walks between the rows walks at one pace, and what he has touched swings on where it is (hookSwings).
  if (own === 'hooks') return n.behind?.share ?? Math.max(0, Math.min(1, t))
  return n.behind === undefined ? smooth(t) : n.behind.share * (1 - smooth((secondsSince(n.behind.at, tick) - by.holds) / by.goes))
}

/** The larder's rows in the order he comes by them who walks between: one on each hand by turns, from the far end. */
export const hookPair = (step: number): { readonly z: number; readonly first: -1 | 1 } => ({ z: LARDER.zs[step - 1]!, first: step % 2 === 0 ? 1 : -1 })
/** How far over a bundle at `z` swings now, radians, away from the way between the rows: touched as he came by, and swinging out since. */
export function hookSwings(room: Pick<ZoneRoom, 'hall' | 'plan' | 'silence'>, n: Wound, tick: number, z: number): number {
  const H = BEHIND.hooks, step = LARDER.zs.indexOf(z as (typeof LARDER.zs)[number]) + 1, came = behindShare(room, n, tick) - step / H.steps
  if (step < 1 || step > H.steps || came < 0) return 0
  const since = came * (H.rises[1] - H.rises[0]) * TERMINAL.seconds + (n.behind === undefined ? 0 : secondsSince(n.behind.at, tick))
  return H.swings * exact.sin(2 * Math.PI * H.hertz * since) * exact.square(Math.max(0, 1 - since / H.stills))
}

/** The time clock of the room under the town road, as it stands along its wall (halls.ts `pieces`); undefined: there was no room for it. */
export const clockIn = (room: ZoneRoom): ReturnType<typeof furnitureOf>[number] | undefined => furnitureOf(room).find((f) => f.kind === 'own' && f.own === 1)
/** How many cards it has struck. */
export const cardsStruck = (n: Pick<ZoneNight, 'behind'>): number => Math.round((n.behind?.share ?? 0) * CARDS.of)

/** The warm tubs, in the order they are drawn. */
export const WARM: readonly (Vec2 & { readonly i: number })[] = TUBS.zs.flatMap((z, k) => TUBS.xs.map((x, j) => ({ x, z, i: k * TUBS.xs.length + j }))).filter((t) => t.x !== TUBS.dark.x || t.z !== TUBS.dark.z)

/** Where in the hall it is heard at `step`, and where it is looked for (`step` undefined), in the world; undefined: it is not there. */
function placeOf(room: ZoneRoom, own: Exclude<HallOwn, 'lamps'>, step?: number): Vec2 | undefined {
  switch (own) {
    case 'scale': return hallPoint(room, { x: 0, z: SCALE.face.z })
    case 'eggs': return hallPoint(room, step === undefined ? { x: 0, z: (TUBS.zs[0] + TUBS.zs[1]) / 2 } : WARM[(step * 3) % WARM.length]!)
    case 'shaft': return hallPoint(room, BASIN)
    case 'hooks': { const at = step === undefined ? undefined : hookPair(step); return hallPoint(room, at === undefined ? { x: 0, z: LARDER.zs[3] } : { x: LARDER.xs[at.first < 0 ? 0 : 1], z: at.z }) }
    case 'tree': return hallPoint(room, TRUNK)
    case 'cards': return clockIn(room)?.at
  }
}

/** One tick of it, after the wires came or slid back (terminal.ts stepTerminal). `was`: the night a tick before. */
export function stepBehind(level: BreachLevel, was: BreachState, b: BreachState, events: GameEvent[]): BreachState {
  const zone = hatchOfPen(level, b.player.underground)?.zone
  if (zone === undefined || b.rooms === undefined) return b
  const room = level.rooms![zone]!, n = b.rooms.zones[zone]!, before = was.rooms!.zones[zone]!, own = comesBehind(room, n)
  if (own === undefined || (n.lever === 0 && n.thrownAt === undefined)) return b
  const middle = placeOf(room, own)
  if (middle === undefined) return b
  const looks = inTheRoom(room, b.player.at) && offLook(b.player.at, b.player.yaw, middle) <= (BEHIND_SEEN.sight * Math.PI) / 180, beside = hallPoint(room, SCALE.small)
  const set = (share: number): BreachState => ({ ...b, rooms: { ...b.rooms!, zones: b.rooms!.zones.map((z, i) => (i === zone ? { ...z, behind: { at: b.tick, share } } : z)) } })
  if (own === 'cards') {
    const struck = cardsStruck(n), of = b.withYou.length
    if (looks || struck >= of || (n.thrownAt === undefined && n.lever < CARDS.from * TERMINAL.seconds) || (n.behind !== undefined && secondsSince(n.behind.at, b.tick) < CARDS.every)) return b
    events.push({ kind: 'behind', what: own, step: struck + 1, of, at: middle, by: middle })
    return set((struck + 1) / CARDS.of)
  }
  if (n.behind !== undefined) return b
  const { steps } = BEHIND[own] as Behind, share = behindShare(room, n, b.tick), step = Math.floor(share * steps + 1e-9)
  if (step > Math.floor(behindShare(room, before, was.tick) * steps + 1e-9)) events.push({ kind: 'behind', what: own, step, of: steps, at: placeOf(room, own, step)!, by: beside })
  const { bears, after = BEHIND_SEEN.after } = BEHIND[own] as Behind
  if (!(looks && bears !== true && share >= BEHIND_SEEN.least) && (n.thrownAt === undefined || secondsSince(n.thrownAt, b.tick) < after)) return b
  if (share > 0) events.push({ kind: 'behind', what: own, step: 'goes', of: steps, at: middle, by: beside })
  return set(share)
}

/** Where the hand of the stables' scale stands, 0 to 1 of the way it can go: by what has stepped on it, or by him. */
export function scaleHand(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>, zone: number): number {
  const room = level.rooms![zone]!, p = inHallFrame(room, b.player.at), { plate } = SCALE
  const his = b.player.underground !== null && Math.abs(p.x - plate.x) < plate.w / 2 && Math.abs(p.z - plate.z) < plate.d / 2 ? SCALE.his : 0
  return Math.min(1, his + behindShare(room, b.rooms!.zones[zone]!, b.tick))
}
