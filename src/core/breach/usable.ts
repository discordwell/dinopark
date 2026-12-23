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
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import type { LockedThing, LooseRounds } from '../../contract/ownHands.ts'
import type { Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { ARM } from '../data/ownHands.ts'
import { JOB } from '../data/breach.ts'
import { WAY_RADIO } from '../data/look.ts'
import { ROOM, ROOM_LOOK } from '../data/room.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { handOn, lockedOf, nearIt } from './locked.ts'
import { crankAt, gateAt, hatchAt, hatchOfPen, ladderAt, machineAt, type HatchAt } from './roomPlace.ts'
import * as exact from '../geom/exactMath.ts'
import { rackAt, rackPoint, refugeDark } from './power.ts'

export type Usable =
  | { readonly kind: 'lever'; readonly relay: LevelRelay; readonly at: Vec3 }
  | { readonly kind: 'rack'; readonly station: SiteCell; readonly at: Vec3 }
  | { readonly kind: 'radio'; readonly at: Vec3 }
  | { readonly kind: 'rounds'; readonly rounds: LooseRounds; readonly at: Vec3 }
  | { readonly kind: 'locked'; readonly thing: LockedThing; readonly at: Vec3 }
  | RoomUsable
/** The keeper rooms' (rooms.ts): a pen's gate, a hatch's wheel (and its lid, once turned), the ladder under one, the all-clear's crank. */
export type RoomUsable =
  | { readonly kind: 'gate'; readonly x: HatchAt; readonly at: Vec3 }
  | { readonly kind: 'wheel'; readonly x: HatchAt; readonly at: Vec3 }
  | { readonly kind: 'ladder'; readonly x: HatchAt; readonly at: Vec3 }
  | { readonly kind: 'crank'; readonly zone: number; readonly at: Vec3 }

/** What `usableOf` reads of the night. */
export type UsableFrom = Pick<BreachState, 'player' | 'relaysOn' | 'relayProgress' | 'racksTaken' | 'racksLeft' | 'holding' | 'hands' | 'rooms' | 'useHeld'>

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
  const f = relay.facing ?? 0
  const here = toLocal(relay.box, f, you)
  if (here.z < LEVER_BAR.z - 0.1) return null
  // Your left hand, a little to your left of the middle of you: facing the box, your left is its -X.
  const x = Math.max(-LEVER_BAR.half, Math.min(LEVER_BAR.half, here.x - 0.16))
  const p = toWorld(relay.box, f, x, LEVER_BAR.z)
  return { x: p.x, y: LEVER_BAR.y - LEVER_BAR.travel * pulledShare(b, relay), z: p.z }
}

/** Radians `to` stands off the look `yaw` from `from`, across, never below 0. */
export function offLook(from: Vec2, yaw: number, to: Vec2): number {
  const [dx, dz] = [to.x - from.x, to.z - from.z]
  const ahead = -exact.sin(yaw) * dx - exact.cos(yaw) * dz
  const side = exact.cos(yaw) * dx - exact.sin(yaw) * dz
  return Math.abs(exact.atan2(side, ahead))
}

/** The zone a pen's tunnel leads from, or null. */
const zoneOfPen = (level: BreachLevel, pen: PenId | null): number | null => hatchOfPen(level, pen)?.zone ?? null

/** Nearer a locker than this the hand goes to the lid this far before you, metres. */
const LID_NEAR = 0.5

const gap = (a: Vec2, b: Vec2): number => exact.hypot2(a.x - b.x, a.z - b.z)
const radians = (degrees: number): number => (degrees * Math.PI) / 180

/**
 * What use works of the keeper rooms (rooms.ts keeps their distances), with how far off your look it is: in a pen or at its gate;
 * below, a ladder or the all-clear. A wheel or a crank under your hands stays there wherever you look, so you can watch your back.
 */
function roomUsable(level: BreachLevel, b: UsableFrom): { readonly u: Usable; readonly off: number }[] {
  if (b.rooms === undefined || b.rooms.move !== undefined || b.rooms.peek !== undefined) return []
  const { at, yaw } = b.player
  const found: { readonly u: Usable; readonly off: number }[] = []
  // `half`: how wide the thing itself is to each side: any of it in the frame is it in the frame (2026-12-23: one-2, 721, bitten pressing E at a
  // wheel at the frame's edge; one-3, 469, at the siren).
  const add = (u: Usable, half: number, held: boolean): void => {
    const off = held ? -1 : Math.max(0, offLook(at, yaw, u.at) - exact.atan2(half, gap(at, u.at)))
    if (off <= radians(ARM.roomDegrees)) found.push({ u, off })
  }
  const zone = machineAt(level, b)
  if (zone !== null) {
    const face = crankAt(level.rooms![zone]!)
    add({ kind: 'crank', zone, at: { x: face.x, y: ROOM_LOOK.leverKeyMetres, z: face.z } }, ARM.half.crank, b.useHeld && b.rooms.zones[zone]!.lever > 0)
  }
  const x = hatchAt(level, b.player)
  if (x !== null) {
    const night = b.rooms.zones[x.zone]!
    const turning = b.useHeld && (night.wheels[x.hatch]! > 0 || night.hatches[x.hatch]!.state === 'ajar')
    if (b.player.underground === null) {
      // Not from behind its block, with nothing but concrete before you (one-3, 382 to 385).
      const out = gap(x.h.gate.at, x.h.at)
      const before = ((at.x - x.h.at.x) * (x.h.gate.at.x - x.h.at.x) + (at.z - x.h.at.z) * (x.h.gate.at.z - x.h.at.z)) / Math.max(out, 1e-6)
      if (before > ROOM.hatchBlock.deepMetres / 2 - ROOM.hatchBlock.behindMetres) add({ kind: 'wheel', x, at: { x: x.h.at.x, y: groundAt(level, x.h.at) + ROOM_LOOK.wheelKeyMetres, z: x.h.at.z } }, ARM.half.wheel, turning)
    }
    else {
      const rungs = ladderAt(x.h)
      add({ kind: 'ladder', x, at: { x: rungs.x, y: 0, z: rungs.z } }, ARM.half.ladder, turning)
    }
  }
  const g = gateAt(level, b.player)
  if (g !== null) add({ kind: 'gate', x: g, at: { x: g.h.gate.at.x, y: groundAt(level, g.h.gate.outside) + ROOM_LOOK.gateKeyMetres, z: g.h.gate.at.z } }, ARM.half.gate, false)
  return found
}

/** The one thing use works now, or null. The lever you are pulling stays it until you look well away or step off (ARM.heldDegrees). */
export function usableOf(level: BreachLevel, b: UsableFrom): Usable | null {
  if (b.hands === undefined) return null
  const { at, yaw } = b.player
  const pulling = b.holding !== null && 'relay' in b.holding.target ? b.holding.target.relay : null
  const found: { readonly u: Usable; readonly off: number }[] = roomUsable(level, b)
  const best = (): Usable | null => found.sort((x, y) => x.off - y.off)[0]?.u ?? null
  // Behind everything that can be used (its `off` a half turn more).
  const locked = (t: LockedThing): void => {
    const p = handOn(t, at)
    if (nearIt(t, at) > ARM.metres.locked || offLook(at, yaw, p) > radians(ARM.lookDegrees)) return
    if (t.zone === undefined && level.heights !== undefined && t.what === 'radio' && !clear(level, yourEye(level, b.player), { ...p, y: t.at.y + 0.2 })) return
    found.push({ u: { kind: 'locked', thing: t, at: { x: p.x, y: t.at.y, z: p.z } }, off: Math.PI + offLook(at, yaw, p) })
  }
  const below = b.player.underground !== null
  const zone = below ? zoneOfPen(level, b.player.underground) : null
  for (const t of lockedOf(level)) if (below ? t.zone !== undefined && t.zone === zone : t.zone === undefined) locked(t)
  if (below) return best()
  const add = (u: Usable, metres: number): void => {
    const d = gap(at, u.at)
    const off = d < 0.35 ? 0 : offLook(at, yaw, u.at)
    const kept = u.kind === 'lever' && u.relay.id === pulling
    if (d <= metres * (kept ? 1.25 : 1) + 1e-9 && off <= radians(kept ? ARM.heldDegrees : ARM.lookDegrees)) found.push({ u, off: kept ? -1 : off })
  }
  for (const relay of level.relays) {
    // A zone's all-clear is worked in its room and never from the ground over it.
    if (relay.zone !== undefined || b.relaysOn[relay.id] === true || gap(at, relay.box) > ARM.metres.lever + 1.5) continue
    const bar = barFrom(b, relay, at)
    if (bar !== null) add({ kind: 'lever', relay, at: bar }, ARM.metres.lever)
  }
  const [lockerWide, lockerHigh, lockerDeep] = assetSpec('station.ammo').size
  for (const s of level.stations) {
    if (refugeDark(level, b.relaysOn, s.cell) || rackAt(level, b, s.cell) === 0) continue
    const p = rackPoint(level, s.cell)
    // Its lid, from any side, at the edge nearest you; stood against it or over it (it stops nobody), the lid just before you.
    const edge = { x: Math.max(p.x - lockerWide / 2, Math.min(p.x + lockerWide / 2, at.x)), z: Math.max(p.z - lockerDeep / 2, Math.min(p.z + lockerDeep / 2, at.z)) }
    const lid = gap(at, edge) < LID_NEAR ? { x: at.x - exact.sin(yaw) * LID_NEAR, z: at.z - exact.cos(yaw) * LID_NEAR } : edge
    // Not through the station's own wall, from the room behind it.
    if (gap(at, lid) <= ARM.metres.rack && level.heights !== undefined && !clear(level, yourEye(level, b.player), { x: lid.x, z: lid.z, y: groundAt(level, lid) + lockerHigh })) continue
    add({ kind: 'rack', station: s.cell, at: { x: lid.x, y: lockerHigh, z: lid.z } }, ARM.metres.rack)
  }
  const radio = level.way?.airfield.radio
  if (radio !== undefined) add({ kind: 'radio', at: { x: radio.x, y: assetSpec('prop.crate').size[1] * WAY_RADIO.crate + (assetSpec('prop.radio').size[1] * WAY_RADIO.scale) / 2, z: radio.z } }, ARM.metres.radio)
  for (const r of level.loose ?? []) {
    if (b.hands.taken.includes(r.id)) continue
    add({ kind: 'rounds', rounds: r, at: { x: r.at.x, y: groundAt(level, r.at) + 0.05, z: r.at.z } }, ARM.metres.rounds)
  }
  return best()
}
