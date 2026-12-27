/**
 * R433: a feeding bottle in his free hand, in the hatchery's hall (bottleAt.ts has where they stand, youngOne.ts who comes for it). E takes the one he looks at off its shelf; the gun is down for as long as he has it, and
 * nothing more is pressed: it goes out to the young one by itself where that stands before him. Whatever else he wants his hands for, he puts it down for: a gun's key, E at another thing, the way out of the hall; and
 * empty, once it has wiped its head on him.
 */
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BottlesNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { BOTTLES as B } from '../data/bottles.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, forward, right, scale } from '../geom/vec2.ts'
import { eyeHeightOf } from '../ground/sight.ts'
import { bottleRoom, offered } from './bottleAt.ts'
import { openFloor } from './hallWay.ts'
import { comingUp } from './ownHands.ts'
import { usableOf } from './usable.ts'

const NONE: BottlesNight = { gone: [], stands: [] }

/** E pressed at the bottles: one is in his hand. Null: his hand is at none. */
export function takeBottle(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState | null {
  const u = usableOf(level, b)
  if (u?.kind !== 'bottle' || u.slot === null) return null
  const was = b.bottles ?? NONE
  events.push({ kind: 'bottle', what: 'taken', at: { x: u.at.x, z: u.at.z }, high: u.at.y })
  return { ...b, bottles: { ...was, gone: [...was.gone, u.slot], held: { since: b.tick, milk: 1 } } }
}

/** It stands on the floor by his left foot, and what gun he has comes up again. Out of the hall it is nowhere any more. */
function putDown(level: BreachLevel, b: BreachState, events: GameEvent[]): BreachState {
  const { held, ...rest } = b.bottles!, room = bottleRoom(level, b), { at: you, yaw } = b.player
  const by = [add(scale(forward(yaw), 0.3), scale(right(yaw), -0.4)), scale(right(yaw), -0.45), scale(forward(yaw), -0.4)].map((d) => add(you, d)).find((p) => room !== undefined && openFloor(room, p)) ?? you
  if (room !== undefined) events.push({ kind: 'bottle', what: 'down', at: by, high: 0 })
  return {
    ...b, bottles: { ...rest, stands: room === undefined ? rest.stands : [...rest.stands, { at: by, milk: held!.milk }] },
    ...(b.hands === undefined || b.mapNight === undefined || !b.armed ? {} : { hands: comingUp(b.hands, b.mapNight.gun) }),
  }
}

/** The tick's input with a bottle in his hand: no gun; or without it, once he wants that hand for something else. */
export function withBottle(level: BreachLevel, b: BreachState, input: FirstPersonInput, events: GameEvent[]): readonly [BreachState, FirstPersonInput] {
  const held = b.bottles?.held
  if (held === undefined) return [b, input]
  const gun = input.fire || input.aim === true || input.swap === true || input.open === true, other = input.use && !b.useHeld && ((u) => u !== null && u.kind !== 'bottle')(usableOf(level, b))
  const over = held.empty !== undefined && b.tick - held.empty > B.wipes * TICK_HZ
  // The press that put it down fires nothing.
  if (gun || other || over || bottleRoom(level, b) === undefined) return [putDown(level, b, events), { ...input, fire: false, swap: false }]
  // As it takes the teat his look comes down to its mouth, once, if it was not there; from then on it is his own.
  const teat = held.sucks !== undefined && b.tick - held.sucks > B.looks.seconds * TICK_HZ ? null : offered(level, b)
  const under = teat === null ? 0 : eyeHeightOf(b.player) - teat.y, bent = Math.min(B.bends.most, Math.max(0, exact.hypot2(B.hold, under) - B.bends.far))
  const to = -exact.atan2(under - bent, B.hold) * B.looks.share
  return [b, teat === null || b.player.pitch <= to ? input : { ...input, pitchDelta: input.pitchDelta + (to - b.player.pitch) * B.looks.comes }]
}
