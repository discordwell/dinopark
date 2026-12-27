/**
 * The keepers' cupboard in every hall of the island's night (data/keeperChest.ts): what opens to his hand, what is in it, and the roll of dressing in the tin on its top. Asked of the hall as it
 * stands and not laid with it, so that a night kept from before has it too.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { CHEST } from '../data/keeperChest.ts'
import { ROOM } from '../data/room.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { createRng } from '../rng.ts'
import { gunRounds } from './ownHands.ts'
import { furnitureOf, type Furniture } from './roomFurniture.ts'
import { depthUnder } from './roomPlace.ts'

/** The ids of what lies in one among what lies loose: over the hand lamps', four to a hall, and under what the fallen leave. */
const IDS = 820
const TIN = 3
/** And of the roll on a medicine rack's bench, one to a hall. */
const RACKS = 880

/** The one of a hall. */
export const chestOf = (room: ZoneRoom): Furniture | undefined => (CHEST.on && room.hall !== undefined ? furnitureOf(room).find((f) => f.kind === 'chest') : undefined)
/** A place in its own frame, on the hall's floor. */
export const onChest = ({ at, front }: Pick<Furniture, 'at' | 'front'>, x: number, z: number): Vec2 => ({ x: at.x + front.z * x + front.x * z, z: at.z - front.x * x + front.z * z })
const floorOf = (level: BreachLevel, room: ZoneRoom): number => -ROOM.floorDepthMetres - depthUnder(level, room)

/**
 * What is in each of the three: the cartridges in one, and in each other one of the things that somebody left. Those of the keepers whose animals live in this area come first (R417, `whose`); nobody ever says
 * so. With none of theirs left, and in a night that began before it knew its keepers (`b.theirs`), it is dealt as it always was: what he has seen in an open drawer stays that.
 */
export function holdsOf(level: Pick<BreachLevel, 'seed' | 'kept'>, room: Pick<ZoneRoom, 'hall'>, b: Pick<BreachState, 'theirs'> = {}): readonly ('rounds' | number)[] {
  const rng = createRng(level.seed).fork(`chest:${room.hall}`), use = rng.int(CHEST.opens.length), things = Array.from({ length: CHEST.left }, (_, i) => i)
  const theirs = new Set(b.theirs === undefined ? [] : level.kept?.map((k) => (CHEST.whose as readonly number[])[k.carer ?? -1]))
  return CHEST.opens.map((_, i) => {
    if (i === use) return 'rounds'
    const here = things.filter((t) => theirs.has(t)), from = here.length ? here : things, thing = from[rng.int(from.length)]!
    things.splice(things.indexOf(thing), 1)
    return thing
  })
}

/** What lies in reach of a hand in them now: the roll in the tin, and the cartridges where he has opened on them. */
export function inChests(level: BreachLevel, b: Partial<Pick<BreachState, 'rooms' | 'hands'>>): readonly LooseRounds[] {
  if (b.hands === undefined || level.rooms === undefined) return []
  return (level.rooms as readonly ZoneRoom[]).flatMap((room, zone): LooseRounds[] => {
    const chest = chestOf(room)
    if (chest === undefined) return []
    const floor = floorOf(level, room), facing = exact.atan2(chest.front.x, chest.front.z), { tin } = CHEST
    const roll = (id: number, by: Furniture, p: { readonly x: number; readonly y: number; readonly z: number }): LooseRounds => ({ id, at: onChest(by, p.x, p.z), zone, on: floor + p.y, facing: facing + 0.5, what: 'roll', rounds: 0 })
    const rack = furnitureOf(room).find((f) => f.kind === 'rack')
    return [roll(IDS + zone * 4 + TIN, chest, tin), ...(rack === undefined ? [] : [roll(RACKS + zone, rack, CHEST.rack)]), ...(b.rooms?.zones[zone]?.opened ?? []).flatMap(({ which, rounds }): LooseRounds[] => {
      const { x, lies } = CHEST.opens[which]!
      return rounds === undefined ? [] : [{ id: IDS + zone * 4 + which, at: onChest(chest, x, lies.z), zone, on: floor + lies.y, facing: facing + 0.8, what: 'rounds', rounds }]
    })]
  })
}

export interface ChestUse { readonly zone: number; readonly which: number; readonly at: Vec2; readonly high: number }
/** What of the hall's cupboard is shut still and could be opened: each with the place his hand goes to. */
export function chestUses(level: BreachLevel, b: Pick<BreachState, 'rooms'>, zone: number): readonly ChestUse[] {
  const room = level.rooms![zone]! as ZoneRoom, chest = chestOf(room)
  if (chest === undefined) return []
  const open = b.rooms?.zones[zone]?.opened ?? []
  return CHEST.opens.flatMap(({ x, high }, which) => (open.some((o) => o.which === which) ? [] : [{ zone, which, at: onChest(chest, x, CHEST.deep), high }]))
}

/** E at one: it opens. */
export function opensChest(level: BreachLevel, b: BreachState, { zone, which, at }: ChestUse, events: GameEvent[]): BreachState {
  const room = level.rooms![zone]! as ZoneRoom, has = gunRounds(b), all = has.revolver + (has.rifle ?? 0) + (b.hands?.loose ?? 0), R = CHEST.rounds
  const rounds = holdsOf(level, room)[which] === 'rounds' ? (all >= R.plenty ? R.then : R.each) : undefined
  events.push({ kind: 'chest', what: CHEST.opens[which]!.what, at })
  const zones = b.rooms!.zones.map((n, i) => (i !== zone ? n : { ...n, opened: [...(n.opened ?? []), { which, at: b.tick, ...(rounds === undefined ? {} : { rounds }) }] }))
  return { ...b, rooms: { ...b.rooms!, zones } }
}
