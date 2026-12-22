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
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import type { Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { ARM } from '../data/ownHands.ts'
import { JOB } from '../data/breach.ts'
import { WAY_RADIO } from '../data/look.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { rackAt, rackPoint, refugeDark } from './power.ts'

export type Usable =
  | { readonly kind: 'lever'; readonly relay: LevelRelay; readonly at: Vec3 }
  | { readonly kind: 'rack'; readonly station: SiteCell; readonly at: Vec3 }
  | { readonly kind: 'radio'; readonly at: Vec3 }
  | { readonly kind: 'rounds'; readonly rounds: LooseRounds; readonly at: Vec3 }

/** What `usableOf` reads of the night. */
export type UsableFrom = Pick<BreachState, 'player' | 'relaysOn' | 'relayProgress' | 'racksTaken' | 'racksLeft' | 'holding' | 'hands'>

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

/** Nearer a locker than this the hand goes to the lid this far before you, metres. */
const LID_NEAR = 0.5

const gap = (a: Vec2, b: Vec2): number => exact.hypot2(a.x - b.x, a.z - b.z)
const radians = (degrees: number): number => (degrees * Math.PI) / 180

/** The one thing use works now, or null. The lever you are pulling stays it until you look well away or step off (ARM.heldDegrees). */
export function usableOf(level: BreachLevel, b: UsableFrom): Usable | null {
  if (b.hands === undefined || b.player.underground !== null) return null
  const { at, yaw } = b.player
  const pulling = b.holding !== null && 'relay' in b.holding.target ? b.holding.target.relay : null
  const found: { readonly u: Usable; readonly off: number }[] = []
  const add = (u: Usable, metres: number): void => {
    const d = gap(at, u.at)
    const off = d < 0.35 ? 0 : offLook(at, yaw, u.at)
    const kept = u.kind === 'lever' && u.relay.id === pulling
    if (d <= metres * (kept ? 1.25 : 1) + 1e-9 && off <= radians(kept ? ARM.heldDegrees : ARM.lookDegrees)) found.push({ u, off: kept ? -1 : off })
  }
  for (const relay of level.relays) {
    if (b.relaysOn[relay.id] === true || gap(at, relay.box) > ARM.metres.lever + 1.5) continue
    const bar = barFrom(b, relay, at)
    if (bar !== null) add({ kind: 'lever', relay, at: bar }, ARM.metres.lever)
  }
  const [lockerWide, lockerHigh, lockerDeep] = assetSpec('station.ammo').size
  for (const s of level.stations) {
    if (refugeDark(level, b.relaysOn, s.cell) || rackAt(level, b, s.cell) === 0) continue
    const p = rackPoint(level, s.cell)
    // Its lid, from any side, at the edge nearest you; stood against it or over it, the lid just before you. (It stops nobody, and a hand that
    // wanted its front alone found it empty with its rounds in plain sight: the play of 2026-12-22.)
    const edge = { x: Math.max(p.x - lockerWide / 2, Math.min(p.x + lockerWide / 2, at.x)), z: Math.max(p.z - lockerDeep / 2, Math.min(p.z + lockerDeep / 2, at.z)) }
    const lid = gap(at, edge) < LID_NEAR ? { x: at.x - exact.sin(yaw) * LID_NEAR, z: at.z - exact.cos(yaw) * LID_NEAR } : edge
    add({ kind: 'rack', station: s.cell, at: { x: lid.x, y: lockerHigh, z: lid.z } }, ARM.metres.rack)
  }
  const radio = level.way?.airfield.radio
  if (radio !== undefined) add({ kind: 'radio', at: { x: radio.x, y: assetSpec('prop.crate').size[1] * WAY_RADIO.crate + (assetSpec('prop.radio').size[1] * WAY_RADIO.scale) / 2, z: radio.z } }, ARM.metres.radio)
  for (const r of level.loose ?? []) {
    if (b.hands.taken.includes(r.id)) continue
    add({ kind: 'rounds', rounds: r, at: { x: r.at.x, y: 0.05, z: r.at.z } }, ARM.metres.rounds)
  }
  return found.sort((x, y) => x.off - y.off)[0]?.u ?? null
}
