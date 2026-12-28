/** R418: what a hall has of its own while he is at the wires, in the frame: the pieces of it that move (src/assets/looks/brochure/halls/behind.ts), by how much of it is there (breach/behindHim.ts). */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, OpeningMoment } from '../../contract/view.ts'
import { behindShare, cardsStruck, clockIn, comesBehind, hookSwings, scaleHand, WARM } from '../breach/behindHim.ts'
import { hallOwnOf } from '../breach/hallAt.ts'
import { byClock, cardNow } from '../breach/timeClock.ts'
import { hallFacing, hallPoint, inTheRoom } from '../breach/roomPlace.ts'
import { BASIN, HALL_WORK, LARDER, TRUNK } from '../data/halls.ts'
import { WARNING } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { BEHIND, CARDS, LANTERN, SCALE } from '../data/silences.ts'
import * as exact from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'

/** The pieces' variants in the art, and the first of the larder's bundles. */
const HAND = 0, EGG = 1, LAMP = 2, STROKE = 3, CARD = 4, HIS = 5, BUNDLE = 10
/** Where the largest egg of a warm tub lies in it, how it leans, and by how much each tub's is turned from the last (halls/a-hatchery.ts `cradle`). */
const LAIN = { x: -0.25, z: -0.07, high: 0.8, lean: 0.32, turn: 1.97 } as const
/** Where the larder's bundles hang from (halls/a-safari.ts RAIL), and how far the hoist takes them up. */
const RAIL = { high: 6.45, up: 5.11 } as const
const clamp = (t: number): number => Math.max(0, Math.min(1, t))

type Night = Pick<BreachState, 'player' | 'rooms' | 'tick' | 'withYou'>

/** `floor`: the hall's floor, world y. */
export function behindEntities(level: BreachLevel, b: Night, room: ZoneRoom, z: number, key: string, floor: number): EntityView[] {
  const n = b.rooms!.zones[z]!, facing = hallFacing(room), seconds = b.tick / TICK_HZ
  const piece = (name: string, at: Vec2, high: number, turn: number, more: Partial<EntityView>): EntityView => {
    const p = hallPoint(room, at)
    return entity(`${key}:behind:${name}`, 'keeper.behind', v3(p.x, floor + high, p.z), { facing: facing + turn, ...more })
  }
  switch (hallOwnOf(room)) {
    case 'scale': {
      const { face, small } = SCALE, roll = -2 * Math.PI * SCALE.turns * scaleHand(level, b, z)
      return [piece('hand', { x: 0, z: face.z }, face.high, 0, { variant: HAND, scale: face.radius, roll }), piece('small', small, small.high, small.turn, { variant: HAND, scale: small.radius, roll })]
    }
    case 'eggs': return WARM.map((t) => {
      const turn = t.i * LAIN.turn, [s, c] = [exact.sin(turn), exact.cos(turn)], rocks = behindShare(room, n, b.tick)
      const roll = LAIN.lean + BEHIND.eggs.rocks * rocks * exact.sin(2 * Math.PI * BEHIND.eggs.hertz * (seconds + 0.37 * t.i)) * (0.55 + 0.45 * exact.sin(3.1 * seconds + 2.3 * t.i))
      return piece(`egg:${t.i}`, { x: t.x + LAIN.x * c + LAIN.z * s, z: t.z - LAIN.x * s + LAIN.z * c }, LAIN.high, turn, { variant: EGG, roll })
    })
    case 'hooks': return LARDER.xs.flatMap((x, j) => LARDER.zs.flatMap((at, i): EntityView[] => {
      // It swings about the rail, out over the row; the piece's own place is the floor's under it.
      const lift = liftOf(n, b.tick, j, i), roll = Math.sign(x) * hookSwings(room, n, b.tick, at)
      return lift >= 1 ? [] : [piece(`bundle:${j}:${i}`, { x: x + RAIL.high * exact.sin(roll), z: at }, RAIL.high * (1 - exact.cos(roll)) + RAIL.up * lift, 0, { variant: BUNDLE + i + j * LARDER.zs.length, roll })]
    }))
    case 'tree': {
      const at = { x: TRUNK.x + LANTERN.out * exact.sin(LANTERN.turn), z: TRUNK.z + LANTERN.out * exact.cos(LANTERN.turn) }, T = BEHIND.tree
      return [piece('lantern', at, LANTERN.high, 0, { variant: LAMP, roll: T.swings * behindShare(room, n, b.tick) * exact.sin(2 * Math.PI * T.hertz * seconds) })]
    }
    case 'cards': return [...cards(b, room, n, key, floor), ...hisCard(b, room, z, key, floor)]
    default: return []
  }
}

/** How far up the hoist has a bundle, 0 to 1: the rows by turns, the half nearer the terminal after the other. */
function liftOf(n: ZoneNight, tick: number, row: number, i: number): number {
  const t = n.own?.done === undefined ? 0 : clamp((tick - n.own.done) / TICK_HZ / HALL_WORK.runs.hoist)
  return clamp((t - row * 0.5 - (i < 3 ? 0.182 : 0)) / 0.318)
}

/** The town road's clock: its lamp with a stroke, and on the floor before it a card for each of the six who does not live. */
function cards(b: Night, room: ZoneRoom, n: ZoneNight, key: string, floor: number): EntityView[] {
  const clock = clockIn(room)
  if (clock === undefined) return []
  const { at, front } = clock, facing = exact.atan2(front.x, front.z), aside = { x: front.z, z: -front.x }
  const place = (along: number, out: number, high: number) => v3(at.x + aside.x * along + front.x * out, floor + high, at.z + aside.z * along + front.z * out)
  const lit = cardsStruck(n) > 0 && (b.tick - n.behind!.at) / TICK_HZ < CARDS.lit
  return [
    ...CARDS.lie.slice(0, CARDS.of - b.withYou.length).map(([along, out, turned], i) => entity(`${key}:behind:card:${i}`, 'keeper.behind', place(along, out, 0.004), { facing: facing + turned, variant: CARD })),
    ...(lit ? [entity(`${key}:behind:stroke`, 'keeper.behind', place(0.3, 0.42, 2), { facing, variant: STROKE })] : []),
  ]
}

/** 585: his own card, in his hand, in the clock's mouth, or in its rack. */
function hisCard(b: Night, room: ZoneRoom, z: number, key: string, floor: number): EntityView[] {
  const card = cardNow(b, z), clock = clockIn(room)
  if (card === null || clock === undefined) return []
  const p = byClock(clock, card.at)
  return [entity(`${key}:behind:his`, 'keeper.behind', v3(p.x, floor + card.at[1], p.z), { facing: exact.atan2(clock.front.x, clock.front.z), variant: HIS })]
}

/** What of it is heard by itself, with no step of its own (sounds.ts has those): the rain down the high land's shaft, till something stands over it. */
export function behindMoments(b: BreachState, room: ZoneRoom, z: number, seconds: number, floor: number): OpeningMoment[] {
  const n = b.rooms!.zones[z]!, { every, till } = BEHIND.shaft.rain, k = Math.floor(seconds / every)
  if (comesBehind(room, n) !== 'shaft' || !inTheRoom(room, b.player.at) || seconds - k * every >= WARNING.momentWindow) return []
  const share = behindShare(room, n, b.tick), p = hallPoint(room, BASIN)
  return share >= till ? [] : [{ key: `behind:rain:${k}`, cue: { sound: 'behind.rain', at: v3(p.x, floor + 0.6, p.z), volume: 1 - 0.8 * (share / till) } }]
}
