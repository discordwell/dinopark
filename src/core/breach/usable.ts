/**
 * lane/no-screen, 2026-12-22 (R237): the one thing the use key works now, under the night with no screen
 * (`BreachState.hands`): the thing within an arm of you, by its working part (ARM.metres), that you look at (ARM.lookDegrees), the
 * nearest the middle of your look. The free hand goes out to it (src/core/view/ownHands.ts) and the rules let use work nothing
 * else, so the hand is never wrong: where it goes, use does something; where it does not, use does nothing.
 *
 * Every other night keeps its distances (PLAYER.relayReachMetres, useRangeMetres): power.ts and mapNight.ts ask here only
 * when `hands` is there.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { LandTunnelMouth } from '../../contract/land.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import { LOW_DOOR } from '../data/roomArt.ts'
import type { LockedThing, LooseRounds } from '../../contract/ownHands.ts'
import type { ChairPart } from '../../contract/ownPark.ts'
import { chairParts, handAt } from './chair.ts'
import type { Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { doorstepOf } from '../../level/geometry.ts'
import { ARM, BINDING } from '../data/ownHands.ts'
import { JOB, PLAYER } from '../data/breach.ts'
import { WAY_RADIO } from '../data/look.ts'
import { ROOM_LOOK } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { CABLE, CABLE_RUNS, CLIMBS } from '../data/ownNight.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { boltedDoor, boltHolds, handOn, lockedOf, nearIt, secondRoll, shutBars } from './locked.ts'
import { shutThings, TOWN_LEAVES } from './shutThings.ts'
import { archAt, beforeDoor, casingAt, gateAt, gateOf, inHisTunnel, openDoorAt, opensToHim, sillOf, stairAt, terminalAt, wayAt, wayOf, type PenAt, type WayAt } from './roomPlace.ts'
import { offTheGround } from './aloft.ts'
import { bottleAt, offered } from './bottleAt.ts'
import { dinnerAt } from './dinnerAt.ts'
import { climbAt, type Climb } from './holes.ts'
import { BREAKS_IN } from '../data/breaksIn.ts'
import { hallWorkAt } from './hallAt.ts'
import { KNOCKER } from '../data/unasked.ts'
import { pipeAt } from './knocker.ts'
import { phoneAt } from './phone.ts'
import { atScope, scopeAt } from './scope.ts'
import { leftAt } from '../journey/byHand.ts'
import type { LeftKind } from '../../contract/journey.ts'
import { mouthBy } from './treats.ts'
import { unaskedAt } from './unaskedAt.ts'
import { trolleyAt } from './rails.ts'
import { SEAT_NIGHT } from '../data/seat.ts'
import { barAt, barDown, gunwaleOf, hisCar, mayStand, seatOf } from './seat.ts'
import { CHEST } from '../data/keeperChest.ts'
import { chestUses, type ChestUse } from './keeperChest.ts'
import { cardUse, type CardUse } from './timeClock.ts'
import { HIS_CARD } from '../data/silences.ts'
import { jeepUses, jeepWaits, type JeepUse } from '../journey/jeep.ts'
import * as exact from '../geom/exactMath.ts'
import { aidAt, aidPoint, packHolds, rackAt, rackPoint, refugeDark } from './power.ts'
import { liesAt, looseNow } from './looseRounds.ts'

export type Usable =
  | { readonly kind: 'lever'; readonly relay: LevelRelay; readonly at: Vec3 }
  | { readonly kind: 'rack'; readonly station: SiteCell; readonly at: Vec3 }
  | { readonly kind: 'radio'; readonly at: Vec3 }
  /** R333: a hut's first-aid box with its dressing in it, while you are hurt or carry none. */
  | { readonly kind: 'aid'; readonly station: SiteCell; readonly at: Vec3 }
  /** The same out of the pack of one who lies dead: which of `BreachLevel.lie`. */
  | { readonly kind: 'aid'; readonly lie: number; readonly at: Vec3 }
  | { readonly kind: 'rounds'; readonly rounds: LooseRounds; readonly at: Vec3 }
  /** R372: his own arm, while he bleeds (aid.ts). */
  | { readonly kind: 'arm'; readonly at: Vec3 }
  | { readonly kind: 'locked'; readonly thing: LockedThing; readonly at: Vec3 }
  /** R389, 357: the pipe the knocks came from (knocker.ts). */
  | { readonly kind: 'pipe'; readonly at: Vec3 }
  /** R389, 392: a telephone that rings (phone.ts). */
  | { readonly kind: 'phone'; readonly at: Vec3 }
  /** 570, 602, 560: something somebody left by the road that his hand can do something for (journey/byHand.ts). */
  | { readonly kind: 'left'; readonly what: LeftKind; readonly share: number; readonly at: Vec3 }
  /** R439, 651: a telescope by a road (scope.ts). */
  | { readonly kind: 'scope'; readonly at: Vec3 }
  /** R389: a treat on his open palm, to whoever has come to its fence to him (treats.ts). */
  | { readonly kind: 'palm'; readonly pen: PenId; readonly at: Vec3 }
  /** R389: what nobody asks of him here (unasked.ts). */
  | { readonly kind: 'unasked'; readonly at: Vec3 }
  | RoomUsable
  | UpUsable
  /** R340: a jeep's door, what it wants, its key (core/journey/jeep.ts). */
  | { readonly kind: 'jeep'; readonly use: JeepUse; readonly at: Vec3 }
/**
 * R294, his gondola's (ride.ts): a station's lever (`station` among the line's); a ladder's rungs, at its foot or its head, with where they lead and
 * the tower they leave him on; and from a cabin that hangs dead near a tower, the cable to it.
 */
export type UpUsable =
  | { readonly kind: 'cable'; readonly line: number; readonly station: number; readonly at: Vec3 }
  | { readonly kind: 'rungs'; readonly line: number; readonly up: boolean; readonly to: Spot; readonly mast: number | null; readonly at: Vec3 }
  | { readonly kind: 'rope'; readonly line: number; readonly to: Spot; readonly mast: number; readonly at: Vec3 }
  /** R326: the brake of one of his coasters (train.ts), while its train stands and the brake is full. */
  | { readonly kind: 'brake'; readonly coaster: number; readonly at: Vec3 }
  /** R438: the front car at the platform, to get into; in it, the bar, to stand up (seat.ts). */
  | { readonly kind: 'seat'; readonly coaster: number; readonly at: Vec3 }
  /** R402: in the cabin that goes to the high land's hall, its brake, its lamp or its crank (chair.ts). */
  | { readonly kind: 'chair'; readonly line: number; readonly part: ChairPart; readonly at: Vec3 }
/** The keepers' (rooms.ts, terminal.ts): a pen's gate or its round door, the bars in a yard's arch, the door of a hall or the stair behind it, the hall's terminal. */
export type RoomUsable =
  | { readonly kind: 'gate'; readonly x: PenAt; readonly at: Vec3 }
  /** The round door of an empty pen, that stands open: from inside he shuts it. */
  | { readonly kind: 'openDoor'; readonly x: PenAt; readonly at: Vec3 }
  /** `up`: they are wound up, and he goes through under them; else from inside they are wound, and from outside nothing moves them. */
  | { readonly kind: 'arch'; readonly n: number; readonly at: Vec3 }
  /** The earth under a hole in the ceiling of his tunnel, to climb out by, or the edge of that hole, to climb down (holes.ts). */
  | { readonly kind: 'hole'; readonly climb: Climb; readonly at: Vec3 }
  | { readonly kind: 'way'; readonly x: WayAt; readonly at: Vec3 }
  | { readonly kind: 'terminal'; readonly zone: number; readonly at: Vec3 }
  /** A door or a drawer of a hall's cupboard that is shut and would open (keeperChest.ts). */
  | { readonly kind: 'chest'; readonly use: ChestUse; readonly at: Vec3 }
  /** 585: the mouth of the time clock (timeClock.ts). */
  | { readonly kind: 'card'; readonly use: CardUse; readonly at: Vec3 }
  /** R384: a keepers' trolley's bar (trolley.ts), to take hold of or, on its board, to let go of. */
  | { readonly kind: 'trolley'; readonly pen: PenId; readonly at: Vec3 }
  /** R354: the thing of an area's own hall that is done by hand (hallAt.ts). */
  | { readonly kind: 'own'; readonly zone: number; readonly at: Vec3 }
  /** R435: the bar of the trolley with her dinner on it, to take hold of or let go of, and the lever of its lift (dinnerAt.ts). */
  | { readonly kind: 'dinner'; readonly part: 'bar' | 'lever'; readonly at: Vec3 }
  /** R433: a feeding bottle on its shelf (bottleAt.ts); `slot` null: the one in his hand, held out to the young one, which wants no key. */
  | { readonly kind: 'bottle'; readonly slot: number | null; readonly at: Vec3 }

/** What `usableOf` reads of the night. */
export type UsableFrom = Pick<BreachState, 'tick' | 'hits' | 'player' | 'relaysOn' | 'relayProgress' | 'racksTaken' | 'racksLeft' | 'aidUsed' | 'hurt' | 'holding' | 'hands' | 'rooms' | 'mapNight' | 'useHeld' | 'cables' | 'coasters' | 'jeeps' | 'part' | 'unasked' | 'homes' | 'actors' | 'bottles' | 'young' | 'scope'>

/**
 * A lever's bar (src/assets/looks/brochure/lever.ts `leverGrip`, the asset the night draws): across the box's front `z`
 * metres out from its middle, `half` to each side, its top edge, where a hand lies on it, `y` off the ground at rest and `travel` lower when it is home.
 */
export const LEVER_BAR = { z: 0.443, half: 0.5, y: 1.63, travel: 0.78 } as const

/** How far a job's bar is down, 0 to 1. */
export const pulledShare = (b: Pick<BreachState, 'relayProgress' | 'relaysOn'>, relay: LevelRelay): number =>
  b.relaysOn[relay.id] === true ? 1 : Math.min(1, (b.relayProgress[relay.id] ?? 0) / JOB.pullSeconds)

/** A point of a frame that stands at `o` turned by `facing` (local +Z the front), in the world, and back. */
const toWorld = (o: Vec2, facing: number, x: number, z: number): Vec2 => ({ x: o.x + x * exact.cos(facing) + z * exact.sin(facing), z: o.z - x * exact.sin(facing) + z * exact.cos(facing) })
const toLocal = (o: Vec2, facing: number, p: Vec2): Vec2 => {
  const [dx, dz] = [p.x - o.x, p.z - o.z]
  return { x: dx * exact.cos(facing) - dz * exact.sin(facing), z: dx * exact.sin(facing) + dz * exact.cos(facing) }
}

/** Where the left hand takes a job's bar from where you stand, or null from behind it. */
function barFrom(b: Pick<BreachState, 'relayProgress' | 'relaysOn'>, relay: LevelRelay, you: Vec2): Vec3 | null {
  return barOf(relay.box, relay.facing ?? 0, you, pulledShare(b, relay))
}
/** The bar of a lever's box at `box`, `down` of its way (0 to 1), where the left hand takes it from `you`; null from behind it. Its height is over the box's foot. */
function barOf(box: Vec2, f: number, you: Vec2, down: number): Vec3 | null {
  const here = toLocal(box, f, you)
  if (here.z < LEVER_BAR.z - 0.1) return null
  // Your left hand, a little to your left of the middle of you: facing the box, your left is its -X.
  const x = Math.max(-LEVER_BAR.half, Math.min(LEVER_BAR.half, here.x - 0.16))
  const p = toWorld(box, f, x, LEVER_BAR.z)
  return { x: p.x, y: LEVER_BAR.y - LEVER_BAR.travel * down, z: p.z }
}

/** Radians `to` stands off the look `yaw` from `from`, across, never below 0. */
export function offLook(from: Vec2, yaw: number, to: Vec2): number {
  const [dx, dz] = [to.x - from.x, to.z - from.z]
  const ahead = -exact.sin(yaw) * dx - exact.cos(yaw) * dz
  const side = exact.cos(yaw) * dx - exact.sin(yaw) * dz
  return Math.abs(exact.atan2(side, ahead))
}

/** The zone of the hall a way leads to (`PlayerState.underground`), or null. */
export const zoneOfWay = (level: BreachLevel, id: PenId | null): number | null => wayOf(level, id)?.zone ?? null

/** Nearer than this he stands on it, and it is before him however he is turned, metres. */
const AT_HIS_FEET = 0.35
/** Nearer a locker than this the hand goes to the lid this far before you, metres. */
const LID_NEAR = 0.5

const gap = (a: Vec2, b: Vec2): number => exact.hypot2(a.x - b.x, a.z - b.z)
const radians = (degrees: number): number => (degrees * Math.PI) / 180

/**
 * What use works of the keeper rooms (rooms.ts keeps their distances), with how far off your look it is: at a pen's gate or its round door, at an arch, at a hall's door;
 * below, a stair or the terminal. The terminal your arm is behind stays there wherever you look, and so do bars you wind, so you can watch your back.
 */
function roomUsable(level: BreachLevel, b: UsableFrom): { readonly u: Usable; readonly off: number }[] {
  if (b.rooms === undefined || b.rooms.move !== undefined) return []
  const { at, yaw } = b.player
  const found: { readonly u: Usable; readonly off: number }[] = []
  // `half`: how wide the thing itself is to each side: any of it in the frame is it in the frame (2026-12-23: one-2, 721, bitten pressing E at a
  // wheel at the frame's edge; one-3, 469, at the siren).
  const add = (u: Usable, half: number, held: boolean): void => {
    const off = held ? -1 : Math.max(0, offLook(at, yaw, u.at) - exact.atan2(half, gap(at, u.at)))
    if (off <= radians(ARM.roomDegrees)) found.push({ u, off })
  }
  const zone = terminalAt(level, b), { arm } = b.rooms
  if (zone !== null) {
    const face = casingAt(level.rooms![zone]!), u: Usable = { kind: 'terminal', zone, at: { x: face.x, y: ROOM_LOOK.leverKeyMetres, z: face.z } }
    // R447: with his arm behind it there is nothing else for that hand.
    if (arm?.zone === zone) return [{ u, off: -1 }]
    add(u, ARM.half.terminal, false)
  }
  // R384: with his hands on its bar there is nothing else for them.
  const trolley = trolleyAt(level, b)
  if (trolley !== null) {
    const u: Usable = { kind: 'trolley', pen: trolley.pen, at: { x: trolley.at.x, y: trolley.high, z: trolley.at.z } }
    if (trolley.does === 'leaves') return [{ u, off: -1 }]
    // 619: any of it before his eyes is it before his eyes, and not its bar alone.
    const off = Math.min(...trolley.body.map((p) => Math.max(0, offLook(at, yaw, p) - exact.atan2(ARM.half.trolley, gap(at, p)))))
    if (off <= radians(ARM.roomDegrees)) found.push({ u, off })
  }
  const dinner = dinnerAt(level, b)
  if (dinner !== null) {
    const u: Usable = { kind: 'dinner', part: dinner.part, at: dinner.at }
    if (dinner.part === 'bar' && dinner.held) return [{ u, off: -1 }]
    add(u, ARM.half.gate, dinner.held && b.useHeld)
  }
  // R433: a bottle; and with one held out to the young one there is nothing else for that hand.
  const teat = offered(level, b), bottle = bottleAt(level, b)
  if (teat !== null) add({ kind: 'bottle', slot: null, at: teat }, 0, true)
  if (bottle !== null) add({ kind: 'bottle', slot: bottle.slot, at: bottle.at }, 0, false)
  const own = hallWorkAt(level, b)
  if (own !== null) add({ kind: 'own', zone: own.zone, at: own.hand }, ARM.half.gate, b.useHeld && (b.rooms.zones[own.zone]!.own?.share ?? 0) > 0)
  const x = wayAt(level, b.player)
  if (x !== null) {
    const above = b.player.underground === null, at = above ? x.w.door.at : stairAt(x.w)
    add({ kind: 'way', x, at: { x: at.x, y: above ? (beforeDoor(level, x.w) ?? 0) + (inHisTunnel(level, x.w) ? LOW_DOOR.plate : ROOM_LOOK.gateKeyMetres) : 0, z: at.z } }, ARM.half.gate, false)
  }
  const open = openDoorAt(level, b.player, b.rooms)
  if (open !== null) { const { at: p } = open.h.gate; add({ kind: 'openDoor', x: open, at: { x: p.x, y: sillOf(level, open.h) + ROOM_LOOK.gateKeyMetres, z: p.z } }, ARM.half.gate, false) }
  const g = gateAt(level, b.player, b.rooms)
  if (g !== null && !boltHolds(b, g)) { const { at: p, outside } = gateOf(g); add({ kind: 'gate', x: g, at: { x: p.x, y: (g.h.comesUp === true && g.front !== true ? sillOf(level, g.h) : groundAt(level, outside)) + ROOM_LOOK.gateKeyMetres, z: p.z } }, ARM.half.gate, false) }
  const n = archAt(level, b.player)
  if (n !== null) {
    const m = level.land!.below!.mouths[n]!, up = (b.rooms.arches?.[n] ?? 0) >= 1
    // From outside nothing moves them, nor from inside where they lead past the zone's shut gate: there they rattle (`usableOf`, locked.ts shutBars).
    if (!up && within(m, at) && opensToHim(level, b, m)) add({ kind: 'arch', n, at: { x: m.at.x, y: m.y + ROOM_LOOK.gateKeyMetres, z: m.at.z } }, m.half, b.useHeld)
  }
  const climb = climbAt(level, b.rooms, b.player)
  if (climb !== null) add({ kind: 'hole', climb, at: climb.hand }, climb.up ? BREAKS_IN.heap.along : 1, false)
  return found
}

/** At the head of a ladder: he looks at its rungs or down the way it goes, whichever is nearer his look (2027-01-01: for who stood on its head and looked down it, it was behind him). */
const downLadder = (at: Vec2, yaw: number, { top, foot }: { readonly top: Vec2; readonly foot: Vec2 }): number => Math.min(offLook(at, yaw, foot), gap(at, top) < 0.35 ? Infinity : offLook(at, yaw, top))
/** Whether he stands inside the bars of a ramp, and not on its slope. */
const within = (m: LandTunnelMouth, p: Vec2): boolean => (p.x - m.at.x) * m.out.x + (p.z - m.at.z) * m.out.z < 0

/** What use works of his gondola from where he is, with how far off his look it is. */
/** Looking farther down than this one does not reach for the cable overhead, radians. */
const ROPE_PITCH = -0.3
/** R402: he looks at the lamp of the high land's cabin when it is no farther off his look than this, across, and he looks no farther down, radians. */
const LAMP_LOOK = { across: 0.21, down: -0.22 } as const
function upUsable(level: BreachLevel, b: UsableFrom): { readonly u: UpUsable; readonly off: number }[] {
  if (b.cables === undefined && b.coasters === undefined) return []
  const lines = b.cables === undefined ? [] : (level.own?.lines ?? [])
  const { player } = b, { at, yaw, up } = player, feet = player.feet ?? groundAt(level, at)
  const out: { readonly u: UpUsable; readonly off: number }[] = []
  const add = (u: UpUsable, off = offLook(at, yaw, u.at)): void => void out.push({ u, off })
  if (up?.on === 'climb') return out
  if (up === undefined) b.coasters?.forEach((n, coaster) => {
    const c = level.own!.coasters![coaster]!, s = c.station
    if (n.phase === 'stands' && Math.abs(feet - s.deck) < 0.6 && gap(at, s.brake.at) < 4) {
      const pull = (n.pull ?? 0) / JOB.pullSeconds, held = b.useHeld && pull > 0, bar = barOf(s.brake.at, s.brake.facing, at, pull)
      if (bar !== null && gap(at, bar) <= ARM.metres.lever * (held ? 1.25 : 1)) add({ kind: 'brake', coaster, at: { ...bar, y: bar.y + s.deck } }, held ? -1 : offLook(at, yaw, bar))
    }
    // R438: the front car, while it stands with its bar up: before the lever, or while its bell rings.
    if (c.free === true && (n.phase === 'stands' || n.phase === 'rings') && Math.abs(feet - s.deck) < 0.6) { const side = gunwaleOf(c); if (gap(at, side) <= SEAT_NIGHT.reach) add({ kind: 'seat', coaster, at: side }) }
    for (const l of c.ladders) {
      const y = groundAt(level, l.foot)
      if (Math.abs(feet - l.top.y) < 0.6 && gap(at, l.top) <= CLIMBS.reach) add({ kind: 'rungs', line: -1, up: false, to: { ...l.foot, y }, mast: null, at: { x: l.top.x, y: l.top.y + 0.9, z: l.top.z } }, offLook(at, yaw, l.foot))
      else if (feet < y + 1 && gap(at, l.foot) <= CLIMBS.reach) add({ kind: 'rungs', line: -1, up: true, to: l.top, mast: null, at: { x: l.foot.x + (l.top.x - l.foot.x) * 0.1, y: y + 1.4, z: l.foot.z + (l.top.z - l.foot.z) * 0.1 } })
    }
  })
  lines.forEach((c, line) => {
    const n = b.cables![line]!
    if (up?.on === 'tower') {
      if (up.line !== line) return
      const m = c.masts[up.mast]!, down = { x: at.x - exact.sin(yaw) * 0.4, y: m.board.y + 0.75, z: at.z - exact.cos(yaw) * 0.4 }
      // The ladder comes up through the outer edge of his board: he turns to it to go down.
      add({ kind: 'rungs', line, up: false, to: { ...m.foot, y: groundAt(level, m.foot) }, mast: null, at: down }, offLook(m.at, yaw, m.foot))
      return
    }
    if (up?.on === 'cabin' && n.chair !== undefined) {
      if (up.line !== line) return
      // What is worked in it is within an arm of him wherever he stands; what he has hold of stays in his hand, wherever he looks.
      const held = b.useHeld && (n.chair.does === 'hangs' || (n.chair.does === 'stands' && (n.chair.pull ?? 0) > 0)) ? (n.chair.does === 'hangs' ? 'crank' : 'brake') : null
      for (const part of chairParts(n.chair)) {
        const p = handAt({ ...up.at, facing: up.facing }, part), off = offLook(at, yaw, p)
        // The hand is for the brake and the crank; to the lamp it goes when he looks at the lamp and not only that way (by hand, 2026-12-27: with a pair on the stair he put the lamp out in place of letting go).
        if (part === 'lamp' && (off > LAMP_LOOK.across || player.pitch < LAMP_LOOK.down)) continue
        // 629: got in at its station there is one thing to do in it, and his hand goes to that wherever he looks, but while it wants his own arm.
        const only = part === 'brake' && n.chair.does === 'stands' && !armWants(b)
        add({ kind: 'chair', line, part, at: p }, part === held && (off < 1.9 || only) ? -1 : only ? Math.min(off, radians(ARM.roomDegrees)) : off)
      }
      return
    }
    if (up?.on === 'cabin') {
      if (up.line !== line || n.phase !== 'stuck' || n.cabin !== up.cabin || player.pitch < ROPE_PITCH) return
      // Hanging dead: the cable goes on over his head to a tower near enough. One who looks down over the side has no hand up at it.
      const near = c.masts.flatMap((m, mast) => m.ms.map((s) => ({ m, mast, d: gap(m.at, at), s }))).sort((p, q) => p.d - q.d)[0]
      if (near === undefined || near.d > CABLE_RUNS.dies.offMetres[1] + 4) return
      const way = { x: (near.m.at.x - at.x) / near.d, z: (near.m.at.z - at.z) / near.d }
      add({ kind: 'rope', line, to: near.m.board, mast: near.mast, at: { x: at.x + way.x * 0.6, y: up.at.y + 2, z: at.z + way.z * 0.6 } })
      return
    }
    c.stations.forEach((s, station) => {
      if (gap(at, s.at) > CABLE.deck.half + 4) return
      if (Math.abs(feet - s.deck) < 0.6) {
        // R402: the gate at the head of the stair to the high land's, from the deck or from the stair under it.
        if (n.chair !== undefined && station === c.lift?.station && gap(at, s.stair.head) <= CLIMBS.reach) add({ kind: 'chair', line, part: 'gate', at: { ...s.stair.head, y: s.deck + 1 } })
        // And it has no motor to start.
        if (n.phase === 'still' && n.chair === undefined) {
          const pull = n.pull?.station === station ? n.pull.seconds / JOB.pullSeconds : 0, held = b.useHeld && pull > 0
          const bar = barOf(s.lever.at, s.lever.facing, at, pull)
          if (bar !== null && gap(at, bar) <= ARM.metres.lever * (held ? 1.25 : 1)) add({ kind: 'cable', line, station, at: { ...bar, y: bar.y + s.deck } }, held ? -1 : offLook(at, yaw, bar))
        }
        if (gap(at, s.ladder.top) <= CLIMBS.reach) add({ kind: 'rungs', line, up: false, to: { ...s.ladder.foot, y: s.y }, mast: null, at: { x: s.ladder.top.x, y: s.deck + 0.9, z: s.ladder.top.z } }, downLadder(at, yaw, s.ladder))
      } else if (feet < s.y + 1 && gap(at, s.ladder.foot) <= CLIMBS.reach) add({ kind: 'rungs', line, up: true, to: { ...s.ladder.top, y: s.deck }, mast: null, at: { x: s.ladder.foot.x + (s.at.x - s.ladder.foot.x) * 0.1, y: s.y + 1.4, z: s.ladder.foot.z + (s.at.z - s.ladder.foot.z) * 0.1 } })
    })
    c.masts.forEach((m, mast) => {
      if (Math.abs(feet - m.y) > 1.2 || gap(at, m.foot) > CLIMBS.reach) return
      add({ kind: 'rungs', line, up: true, to: m.board, mast, at: { x: m.foot.x + (m.at.x - m.foot.x) * 0.25, y: feet + 1.4, z: m.foot.z + (m.at.z - m.foot.z) * 0.25 } })
    })
  })
  return out
}

/**
 * Whether his own hand goes to his wounded arm now, with a dressing in his coat (behind all else it could take, before what is shut): with nothing after him that he could know of for a little (`hurt.mindedAt`, which
 * hits.ts `mend` keeps), on his feet and with no gun open. One that lies silent for him he knows nothing of (animals/learned.ts).
 * R375: and in the seat of a jeep before he turns the key, where he has just found one: whoever got in hurt pressed E for his arm and started the motor.
 * Without a dressing it is out of reach (2027-01-01; three of four players, hurt before a door that would have opened, took the empty hand for the door's answer): E does what it does for a whole man,
 * and where there is nothing at all to do he feels in his coat, once (aid.ts `stepArm`).
 */
export const armWants = (b: Pick<UsableFrom, 'tick' | 'hurt' | 'hands' | 'player' | 'rooms' | 'useHeld' | 'jeeps'>): boolean =>
  b.hurt !== undefined && b.hands?.roll === true && b.hands.binding === undefined && b.hands.open === 0 && (b.player.jeep === undefined || jeepWaits(b)) && b.rooms?.move === undefined &&
  ((b.hands.arm !== undefined && b.useHeld) || b.tick - Math.max(b.hurt.at, b.hurt.mindedAt ?? 0) >= BINDING.quietSeconds * TICK_HZ)

/** Which thing it is, for whoever asks whether E is still held at the same one: a hall's door and the stair behind it are one. */
export function handIsAt(u: Usable): string {
  switch (u.kind) {
    case 'way': return `way:${u.x.zone}:${u.x.n}`
    case 'gate': return `gate:${u.x.zone}:${u.x.n}`
    case 'arch': return `arch:${u.n}`
    case 'terminal': case 'own': return `${u.kind}:${u.zone}`
    case 'lever': return `lever:${u.relay.id}`
    case 'cable': return `cable:${u.line}:${u.station}`
    case 'brake': return `brake:${u.coaster}`
    case 'locked': return `locked:${u.thing.id}`
    case 'rounds': return `rounds:${u.rounds.id}`
    case 'dinner': return `dinner:${u.part}`
    default: return u.kind
  }
}
/**
 * 457: what is worked by holding E, and so is begun by a press of its own and never by one that was for something else: the bars of an arch, a lever, the thing of a hall,
 * a bolt nobody asked him to draw. What answers a press alone does nothing for a held key anyway; his own arm and a jeep's key go on under one hold, as they are meant to.
 */
const HELD_FOR: ReadonlySet<Usable['kind']> = new Set(['arch', 'lever', 'own', 'cable', 'brake', 'unasked'])
export const heldFor = (u: Usable): boolean => HELD_FOR.has(u.kind) || (u.kind === 'dinner' && u.part === 'lever')
/** And what one hold goes on to all the same: up the ladder, and the bars of the ramp he then stands before, which are one way out (2027-01-02). */
export const goesOnTo = (from: string, u: Usable): boolean => u.kind === 'arch' && from.startsWith('way:')
/** 592: at which of them a tap does nothing. */
export const wantsHold = (u: Usable): boolean => heldFor(u) || u.kind === 'palm' || (u.kind === 'chair' && u.part === 'crank')

/** The one thing use works now, or null. The lever you are pulling stays it until you look well away or step off (ARM.heldDegrees). */
export function usableOf(level: BreachLevel, b: UsableFrom): Usable | null {
  if (b.hands === undefined) return null
  const { at, yaw } = b.player
  // R402: let down into the hall in a cabin, nothing of the hall is in his reach yet.
  if (b.player.up !== undefined && b.player.underground !== null) return null
  // R438: in the front seat, the bar, once it may be put up.
  const seat = seatOf(b)
  if (seat !== null) return mayStand(b) ? { kind: 'seat', coaster: seat.coaster, at: { ...barAt(hisCar(level, b, seat), barDown(b, seat.coaster), 0) } } : null
  // Nor anything else while his eye is at a telescope.
  if (atScope(b)) return null
  const pulling = b.holding !== null && 'relay' in b.holding.target ? b.holding.target.relay : null
  const found: { readonly u: Usable; readonly off: number }[] = roomUsable(level, b)
  if (armWants(b)) {
    const u: Usable = { kind: 'arm', at: { x: at.x - exact.sin(yaw) * 0.4, y: 1.2, z: at.z - exact.cos(yaw) * 0.4 } }
    // Begun, it goes on whatever comes into reach.
    if (b.hands.arm !== undefined && b.useHeld) return u
    found.push({ u, off: 0.9 * Math.PI })
  }
  // R389, 646: by the pipe his hand is on it, however he is turned; from farther off where he looks at it, across and up and down. What is nearer to him than that and in his look is before it (`best`): at the keepers' cupboard E knocked on a pipe 3.3 m away (2027-01-02).
  const pipe = b.rooms?.move !== undefined ? null : pipeAt(level, b), toPipe = pipe === null ? 0 : offLook(at, yaw, pipe), byPipe = pipe !== null && gap(pipe, at) <= KNOCKER.reach
  if (pipe !== null && (byPipe ? toPipe <= radians(KNOCKER.round) : exact.hypot2(toPipe, exact.atan2(pipe.y - PLAYER.eyeHeight, gap(pipe, at)) - b.player.pitch) <= radians(KNOCKER.looksDegrees))) found.push({ u: { kind: 'pipe', at: pipe }, off: byPipe ? toPipe * 0.3 : toPipe })
  const left = leftAt(level, b)
  // His face to the whole of it is enough: close by a large one the crank he turns goes out of his look and in again.
  if (left !== null) { const off = Math.min(offLook(at, yaw, left.at), offLook(at, yaw, level.finds![left.find]!.at)); if (off <= radians(ARM.roomDegrees)) found.push({ u: { kind: 'left', what: left.what, share: left.share, at: left.at }, off: left.share > 0 && b.useHeld ? -1 : off }) }
  const phone = phoneAt(level, b)
  if (phone !== null) { const off = offLook(at, yaw, phone.at); if (off <= radians(ARM.roomDegrees)) found.push({ u: { kind: 'phone', at: phone.at }, off }) }
  const scope = scopeAt(level, b)
  if (scope !== null) { const off = offLook(at, yaw, scope.at); if (off <= radians(ARM.roomDegrees)) found.push({ u: { kind: 'scope', at: scope.at }, off }) }
  // R389: his open palm, to one of his at its fence.
  const mouth = mouthBy(level, b)
  if (mouth !== null) { const off = (b.hands.offers ?? 0) > 0 && b.useHeld ? -1 : offLook(at, yaw, mouth.at); if (off <= radians(ARM.roomDegrees)) found.push({ u: { kind: 'palm', pen: mouth.pen, at: mouth.at }, off }) }
  const his = unaskedAt(level, b)
  if (his !== null) {
    const held = b.useHeld && (b.unasked?.share ?? 0) > 0, off = held ? -1 : offLook(at, yaw, his)
    if (off <= radians(ARM.roomDegrees)) found.push({ u: { kind: 'unasked', at: his }, off })
  }
  const best = (): Usable | null => {
    const first = found.sort((x, y) => x.off - y.off)[0]
    if (first?.u.kind !== 'pipe') return first?.u ?? null
    // From beside it, what he looks at more than at the pipe; from farther than an arm, all that is in his look, and of what only answers (`locked`, its `off` turned round) as well.
    const nearer = found.find(({ u, off }) => u.kind !== 'pipe' && u.kind !== 'arm' && (byPipe ? off < toPipe && off <= radians(ARM.lookDegrees) : off % Math.PI <= radians(ARM.lookDegrees)) && gap(at, u.at) < gap(at, first.u.at))
    return (nearer ?? first).u
  }
  /** 430: whole, and with a dressing in his coat: another is nothing he can use, and his hand shows him why. */
  const has = b.hurt === undefined && b.hands.roll === true
  // Behind everything that can be used (its `off` a half turn more).
  const locked = (t: LockedThing): void => {
    const p = handOn(t, at)
    if (nearIt(t, at) > ARM.metres.locked || offLook(at, yaw, p) > radians(ARM.lookDegrees)) return
    if (t.zone === undefined && level.heights !== undefined && (t.what === 'radio' || t.what === 'aid') && !clear(level, yourEye(level, b.player), { ...p, y: t.at.y + 0.2 })) return
    found.push({ u: { kind: 'locked', thing: t, at: { x: p.x, y: t.at.y, z: p.z } }, off: Math.PI + offLook(at, yaw, p) })
  }
  // R369: and behind those what is shut of the night's own (shutThings.ts), in plain sight and at the height of his hands.
  const shut = (t: LockedThing, feet: number): void => {
    const p = handOn(t, at), far = gap(p, at)
    if (far > ARM.metres.locked || Math.abs(t.at.y - feet - 1.1) > 0.9 || offLook(at, yaw, p) > radians(ARM.lookDegrees)) return
    const by = Math.min(0.2, far / 2) / Math.max(far, 1e-6), before = { x: p.x + (at.x - p.x) * by, z: p.z + (at.z - p.z) * by, y: t.at.y }
    if (t.zone === undefined && level.heights !== undefined && !clear(level, yourEye(level, b.player), before)) return
    found.push({ u: { kind: 'locked', thing: t, at: { x: p.x, y: t.at.y, z: p.z } }, off: 2 * Math.PI + offLook(at, yaw, p) })
  }
  /** What lies loose, in a hall as in the open (2027-01-02: in a hall E was dead three times for cartridges under him; what is at his feet he is at, wherever he looks). */
  const lies = (r: LooseRounds, p: Vec2, y: number): void => {
    // 501 (playtest far-10, 2026-12-27, twenty seconds at a hall's first aid: "too far, too near, wrong thing (a drawer). MINDED"): hurt and with no dressing on him, his hand goes to that before a drawer beside it, and from as far round as it sees it.
    // 600: and to the first lamp, which hangs on the wall by the ladder he has come down, before all else there.
    const wants = (r.what === 'roll' && b.hurt !== undefined) || (r.what === 'lamp' && r.on !== undefined), far = gap(at, p), off = far < AT_HIS_FEET ? 0 : offLook(at, yaw, p)
    if (far <= ARM.metres.rounds + (wants ? 0.3 : 0) && off <= radians(wants ? ARM.roomDegrees + 12 : ARM.lookDegrees)) found.push({ u: { kind: 'rounds', rounds: r, at: { x: p.x, y, z: p.z } }, off: /* Behind what he has hold of already (-1). */ wants ? off * 0.1 - 0.5 : off })
  }
  const nth = b.rooms === undefined ? null : archAt(level, b.player), ramp = nth === null ? undefined : level.land!.below!.mouths[nth]!
  if (ramp !== undefined && (b.rooms!.arches?.[nth!] ?? 0) < 1 && !(within(ramp, at) && opensToHim(level, b, ramp))) locked(shutBars(ramp))
  // R371: the bolt that went home behind him.
  const g = gateAt(level, b.player, b.rooms)
  if (g !== null && boltHolds(b, g)) locked(boltedDoor(level, g))
  if (b.player.underground !== null) {
    const zone = zoneOfWay(level, b.player.underground)
    for (const t of lockedOf(level)) if (t.zone !== undefined && t.zone === zone) locked(t)
    for (const t of shutThings(level)) if (t.zone !== undefined && t.zone === zone) shut(t, 0)
    const card = zone === null ? null : cardUse(level, b, zone)
    if (card !== null && gap(at, card.at) <= HIS_CARD.reach) { const off = offLook(at, yaw, card.at); if (off <= radians(ARM.lookDegrees)) found.push({ u: { kind: 'card', use: card, at: { x: card.at.x, y: card.high, z: card.at.z } }, off }) }
    if (zone !== null) for (const use of chestUses(level, b, zone)) {
      const off = offLook(at, yaw, use.at)
      if (gap(at, use.at) <= CHEST.reach && off <= radians(ARM.lookDegrees)) found.push({ u: { kind: 'chest', use, at: { x: use.at.x, y: use.high, z: use.at.z } }, off })
    }
    for (const r of looseNow(level, b)) if (has && r.what === 'roll' && r.zone !== undefined && r.zone === zone && !b.hands.taken.includes(r.id)) locked(secondRoll(r.id, { x: r.at.x, y: liesAt(level, r) + 0.05, z: r.at.z }, zone))
    for (const r of looseNow(level, b)) if (r.zone !== undefined && r.zone === zone && !b.hands.taken.includes(r.id) && !(r.what === 'roll' && b.hands.roll === true)) lies(r, r.at, liesAt(level, r) + 0.05)
    return best()
  }
  for (const { u, off } of upUsable(level, b)) if (off <= radians(ARM.roomDegrees)) found.push({ u, off })
  if (b.player.up !== undefined) return best()
  if (b.player.jeep === undefined) for (const t of shutThings(level)) if (t.zone === undefined && !(t.id === TOWN_LEAVES.id && b.mapNight?.gateOpens !== undefined)) shut(t, b.player.feet ?? groundAt(level, at))
  // 2027-01-01: rounds first, wherever he stands: until then none came to his hand more than three metres up, not even those laid on a tower's platform for whoever climbs it (five presses 0.2 m from them).
  const feet = feetOf(level, b.player)
  if (b.player.jeep === undefined) for (const r of looseNow(level, b)) {
    const y = liesAt(level, r)
    if (r.zone !== undefined || b.hands.taken.includes(r.id) || y < feet - ARM.rounds.under || y > feet + ARM.rounds.over) continue
    if (r.what === 'roll' && b.hands.roll === true) { if (has) locked(secondRoll(r.id, { x: r.at.x, y: y + 0.05, z: r.at.z })); continue }
    for (const p of [r.at, ...(r.his ?? [])]) lies(r, p, y + (p === r.at ? 0.05 : 0.14))
  }
  if (offTheGround(level, b.player)) return best()
  const uses = jeepUses(level, b)
  // At the wheel the hand goes to the key or the door wherever he looks.
  if (b.player.jeep !== undefined) { const u = uses[0], door = u?.does === 'shut' && b.jeeps?.[u.id]?.comes === true /* R430: something comes: the door before his arm. */, arm = door ? undefined : found.find((x) => x.u.kind === 'arm'); return arm !== undefined ? arm.u : u === undefined ? null : { kind: 'jeep', use: u, at: { x: u.at.x, y: (b.player.feet ?? 0) + u.high, z: u.at.z } } }
  // Its door wherever he looks at the jeep (2027-01-02: by its rear flank, its open door in the middle of his look, E was dead and a raptor coming: what counted was the metal beside his hip); behind what he looks at himself.
  for (const u of uses) { const own = offLook(at, yaw, u.at), most = radians(ARM.roomDegrees), off = own <= most || !('seen' in u) || u.seen === undefined ? own : Math.max(most, Math.min(...u.seen.map((p) => offLook(at, yaw, p)))); if (off <= most) found.push({ u: { kind: 'jeep', use: u, at: { x: u.at.x, y: groundAt(level, u.at) + u.high, z: u.at.z } }, off }) }
  for (const t of lockedOf(level)) if (t.zone === undefined) locked(t)
  const add = (u: Usable, metres: number): void => {
    const d = gap(at, u.at)
    const off = d < AT_HIS_FEET ? 0 : offLook(at, yaw, u.at)
    const kept = u.kind === 'lever' && u.relay.id === pulling
    if (d <= metres * (kept ? 1.25 : 1) + 1e-9 && off <= radians(kept ? ARM.heldDegrees : ARM.lookDegrees)) found.push({ u, off: kept ? -1 : off })
  }
  for (const relay of level.relays) {
    // A zone's sensor has its wires in its hall, and nothing on the ground over it.
    if (relay.zone !== undefined || b.relaysOn[relay.id] === true || gap(at, relay.box) > ARM.metres.lever + 1.5) continue
    const bar = barFrom(b, relay, at)
    if (bar !== null) add({ kind: 'lever', relay, at: bar }, ARM.metres.lever)
  }
  if (b.hurt !== undefined || (b.hands !== undefined && b.hands.roll !== true)) for (const s of level.stations) {
    if (s.aid !== true || !aidAt(level, b, s.cell)) continue
    const p = aidPoint(level, s.cell), at3 = { x: p.x, y: groundAt(level, p) + p.y, z: p.z }
    if (gap(at, p) > ARM.metres.aid || (level.heights !== undefined && !clear(level, yourEye(level, b.player), at3))) continue
    add({ kind: 'aid', station: s.cell, at: at3 }, ARM.metres.aid)
  }
  if (b.hurt !== undefined || (b.hands !== undefined && b.hands.roll !== true)) level.lie?.forEach((d, lie) => {
    if (!packHolds(level, b, lie) || gap(at, d.at) > ARM.metres.aid) return
    const at3 = { x: d.at.x, y: groundAt(level, d.at) + 0.4, z: d.at.z }
    if (level.heights === undefined || clear(level, yourEye(level, b.player), at3)) add({ kind: 'aid', lie, at: at3 }, ARM.metres.aid)
  })
  const [lockerWide, lockerHigh, lockerDeep] = assetSpec('station.ammo').size
  for (const s of level.stations) {
    if (refugeDark(level, b.relaysOn, s.cell) || rackAt(level, b, s.cell) === 0) continue
    const p = rackPoint(level, s.cell)
    // Its lid, from any side, at the edge nearest you; stood against it or over it (it stops nobody), the lid just before you.
    const edge = { x: Math.max(p.x - lockerWide / 2, Math.min(p.x + lockerWide / 2, at.x)), z: Math.max(p.z - lockerDeep / 2, Math.min(p.z + lockerDeep / 2, at.z)) }
    const lid = gap(at, edge) < LID_NEAR ? { x: at.x - exact.sin(yaw) * LID_NEAR, z: at.z - exact.cos(yaw) * LID_NEAR } : edge
    // Not through the station's own wall or its counter's dark glass, from the room behind it.
    if (level.heights !== undefined && doorstepOf(level, at) !== null) continue
    if (gap(at, lid) <= ARM.metres.rack && level.heights !== undefined && !clear(level, yourEye(level, b.player), { x: lid.x, z: lid.z, y: groundAt(level, lid) + lockerHigh })) continue
    add({ kind: 'rack', station: s.cell, at: { x: lid.x, y: lockerHigh, z: lid.z } }, ARM.metres.rack)
  }
  const radio = level.way?.airfield.radio
  if (radio !== undefined) add({ kind: 'radio', at: { x: radio.x, y: assetSpec('prop.crate').size[1] * WAY_RADIO.crate + (assetSpec('prop.radio').size[1] * WAY_RADIO.scale) / 2, z: radio.z } }, ARM.metres.radio)
  return best()
}
