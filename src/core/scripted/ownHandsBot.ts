/**
 * lane/no-screen, 2026-12-22 (R237, R238): what a scripted player does with its own hands under the night with no screen, on top of the
 * breach bot's choices (breachBot.ts): it raises the gun before it shoots, looks into the cylinder and loads while nothing comes, picks up
 * rounds it passes, and stands before a lever, a locker or the radio and looks at it, for its hand goes only there (usable.ts).
 */
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelRelay } from '../../contract/level.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { AIM, REVOLVER } from '../data/ownHands.ts'
import { doorstepOf, levelColliders } from '../../level/geometry.ts'
import { hutStep, turnOfHut } from '../../level/hutTurn.ts'
import { lineOfSight } from '../geom/ray.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { moveCircle } from '../geom/move.ts'
import { PLAYER } from '../data/breach.ts'
import * as exact from '../geom/exactMath.ts'
import { aidAt, aidPoint, packHolds, rackAt, rackPoint } from '../breach/power.ts'
import { rackRoom } from '../breach/hands.ts'
import { LEVER_BAR } from '../breach/usable.ts'
import { looseNow } from '../breach/looseRounds.ts'

/** How a scripted player uses its hands. [guess] all: they describe players, not the game. */
export const HANDS_BOT = {
  /** Nearer than this it shoots from the hip and does not wait for the sights. */
  hipMetres: 4,
  /** Rounds it sees within this far it goes and picks up; a locker it goes to from this far when it is in want of rounds. */
  looseMetres: 11,
  lockerMetres: 14,
  /** It loads once this many chambers are not live, with nothing within this far that is awake to it. */
  loadAt: 2,
  quietMetres: 14,
  /** It gives up what it has gone to for this long without having it. */
  patienceSeconds: 14,
  /** It walks straight to what it goes to from this near. */
  straightMetres: 5,
} as const

/** Where one stands to work a job's bar: before the box, a step off it. */
export function leverStand(relay: LevelRelay): Vec2 {
  const f = relay.facing ?? 0
  const z = LEVER_BAR.z + 0.85
  return { x: relay.box.x + z * exact.sin(f), z: relay.box.z + z * exact.cos(f) }
}

/** Something to do with a hand on the way: where to stand, what to look at. */
export interface Errand {
  readonly key: string
  readonly stand: Vec2
  readonly at: Vec2
}

/** With nothing coming: the nearest rounds it sees lying, or the locker beside it when its rifle has room for most of what is there. */
export function errandOf(level: BreachLevel, b: BreachState, shunned: readonly string[] = []): Errand | null {
  const h = b.hands
  if (h === undefined || b.player.underground !== null) return null
  const you = b.player.at
  const set = levelColliders(level)
  const loose = looseNow(level, b)
    .filter((r) => r.zone === undefined && (r.what !== 'roll' || h.roll !== true) && !h.taken.includes(r.id) && !shunned.includes(`rounds:${r.id}`) && distance(r.at, you) <= HANDS_BOT.looseMetres && lineOfSight(set, you, r.before ?? r.at))
    .sort((x, y) => distance(x.at, you) - distance(y.at, you))[0]
  if (loose !== undefined) return { key: `rounds:${loose.id}`, stand: loose.before ?? loose.at, at: loose.at }
  // R333: hurt, the box of a hut whose sign says it has one.
  // And whole, with none in the coat, to take along (R372).
  const wants = b.hurt !== undefined || h.roll !== true
  const pack = !wants ? undefined : (level.lie ?? []).map((d, lie) => ({ d, lie })).filter(({ d, lie }) => packHolds(level, b, lie) && !shunned.includes(`pack:${lie}`) && distance(d.at, you) <= HANDS_BOT.looseMetres && lineOfSight(set, you, d.at)).sort((x, y) => distance(x.d.at, you) - distance(y.d.at, you))[0]
  if (pack !== undefined) return { key: `pack:${pack.lie}`, stand: pack.d.at, at: pack.d.at }
  const box = !wants ? undefined : level.stations
    .filter((s) => s.aid === true && aidAt(level, b, s.cell) && !shunned.includes(`aid:${s.cell}`))
    .map((s) => ({ cell: s.cell, p: aidPoint(level, s.cell) }))
    .filter((s) => b.player.inside === s.cell || distance(s.p, you) <= HANDS_BOT.lockerMetres)
    .sort((x, y) => distance(x.p, you) - distance(y.p, you))[0]
  if (box !== undefined) {
    // It hangs straight in from the door; the grid knows a hut as solid (geometry.ts outOfHut), so he goes to the doorstep and then in.
    const out = outOf(level, box.cell), before = add(box.p, out)
    const step = doorstepOf(level, before) ?? before
    const off = sub(you, step), deep = off.x * out.x + off.z * out.z
    const inLine = Math.abs(off.x * out.z - off.z * out.x) < 0.45 && deep <= 0.6 && (you.x - box.p.x) * out.x + (you.z - box.p.z) * out.z > 0
    return { key: `aid:${box.cell}`, stand: inLine ? before : step, at: box.p }
  }
  const room = rackRoom(b)
  const deep = assetSpec('station.ammo').size[2]
  const locker = level.stations
    .filter((s) => !shunned.includes(`rack:${s.cell}`) && rackAt(level, b, s.cell) > 0 && room >= Math.min(rackAt(level, b, s.cell), 4))
    .map((s): { cell: SiteCell; p: Vec2 } => ({ cell: s.cell, p: rackPoint(level, s.cell) }))
    // Standing on a station's ground it has come for them, however wide the ground is.
    .filter((s) => b.player.inside === s.cell || distance(s.p, you) <= HANDS_BOT.lockerMetres)
    .sort((x, y) => distance(x.p, you) - distance(y.p, you))[0]
  if (locker === undefined) return null
  const out = outOf(level, locker.cell)
  return { key: `rack:${locker.cell}`, stand: add(locker.p, scale(out, deep / 2 + 0.8)), at: add(locker.p, scale(out, deep / 2)) }
}
/** A step the way a hut's open side looks (level/hutTurn.ts). */
const outOf = (level: BreachLevel, cell: SiteCell): Vec2 => hutStep(turnOfHut(level, cell), 0, 1)

/** Whether `to` is a few steps off with nothing in the way: then one walks straight to it. */
export function straightTo(level: BreachLevel, b: BreachState, to: Vec2): boolean {
  return distance(b.player.at, to) <= HANDS_BOT.straightMetres && !moveCircle(levelColliders(level), b.player.at, sub(to, b.player.at), PLAYER.radius).touched
}

/** The nearest animal that is awake to you, metres; Infinity with none. */
function nearestAwake(b: BreachState): number {
  return Math.min(Infinity, ...b.actors.filter((a) => a.mode !== 'dead' && (b.attention[a.id]?.state ?? 'ignoring') !== 'ignoring').map((a) => distance(a.at, b.player.at)))
}

/**
 * The bot's input with its hands in it: a shot wanted (`aim`) is fired when the sights are up, or at once when it is on you; a dry gun with rounds in
 * the other, or in the coat, is seen to; and in a quiet moment the cylinder is filled as it walks.
 */
export function withHands(b: BreachState, input: FirstPersonInput, targetMetres: number | null): FirstPersonInput {
  const h = b.hands
  if (h === undefined || b.mapNight === undefined || !b.armed || b.opening !== null) return input
  const other = b.mapNight.holstered
  if (input.fire || input.aim === true) {
    const up = h.raised >= AIM.atEye || (targetMetres !== null && targetMetres <= HANDS_BOT.hipMetres)
    return { ...input, aim: true, fire: input.fire && up && h.pull === undefined }
  }
  if (input.map === true || input.use) return input
  const awake = nearestAwake(b)
  // Both empty of a gun but the other loaded: it changes them.
  if (b.rounds === 0 && other !== undefined && other.rounds > 0 && h.swap === undefined) return { ...input, swap: true }
  const empty = REVOLVER.chambers - h.chambers.filter((c) => c === 'live').length
  const loads = b.mapNight.gun === 'pistol' && h.loose > 0 && (empty >= HANDS_BOT.loadAt || h.open > 0) && empty > 0 && (awake > HANDS_BOT.quietMetres || (b.rounds === 0 && awake > HANDS_BOT.quietMetres / 2))
  if (loads) return { ...input, open: true, sprint: false }
  // The rifle dry and nothing in the revolver but rounds in the coat: the revolver is taken to be loaded.
  if (b.mapNight.gun === 'rifle' && b.rounds === 0 && h.loose > 0 && other !== undefined && other.rounds === 0 && awake > HANDS_BOT.quietMetres && h.swap === undefined) return { ...input, swap: true }
  return input
}

/** Turns to `at` and presses use once it is there to be worked; the press is let go between two. */
export const pressAt = (b: BreachState, turnBy: number): FirstPersonInput => ({ ...IDLE_INPUT, yawDelta: turnBy, use: !b.useHeld })
