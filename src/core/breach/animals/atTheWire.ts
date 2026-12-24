/**
 * What a hunter does that has him before its eyes and no way to him: a gate, a fence or a wall lies between. It comes up and puts its face to it, stands there with its eyes on him, and after a
 * while walks a few steps along it to another place and puts its face to it again; the two of a pair each at their own place. Its middle stands its nose's length off, so its body turns
 * there and goes along there on its own side (standClear.ts). Until 2026-12-24 it went from side to side before him as it does in the open, 1.5 m in 1.2 s, its middle a metre from the
 * steel: "faces against the wire", and then "to and fro behind the wire very fast, their heads come through the steel gate: from terrifying to comic in three seconds" (far-4, 4330 to 4351).
 */
import type { Actor, PlayerState } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { LONG } from '../../data/animals.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { groundAt, spotOf } from '../../ground/world.ts'
import { animalSeesYou } from '../../ground/sight.ts'
import { comesTo, HUNTER } from '../../ground/ways.ts'
import { across } from './longBody.ts'

const W = PROWLERS.hunt.wire
const yawTo = (a: Vec2, b: Vec2): number => exact.atan2(a.x - b.x, a.z - b.z) + 0

/** Where on `yaw`'s line out from him it stands with its nose at what lies between; null where nothing does, or it cannot get there. */
function placeOn(level: BreachLevel, a: Actor, him: Vec2, yaw: number): Vec2 | null {
  const { nose } = LONG[a.kind as keyof typeof LONG], out = { x: -exact.sin(yaw), z: -exact.cos(yaw) }, faces = yawTo(add(him, out), him)
  // The first thing across his line to it, and from the far side of that its nose's length.
  for (let m = 0; m < W.farMetres; m += nose) {
    const first = across(level, { kind: a.kind, at: add(him, scale(out, m)), feet: a.feet ?? groundAt(level, a.at) }, yaw, 1, false)
    if (first === null) continue
    let far = m + nose - first.past + nose + W.offMetres
    for (let k = 0; k < 3; k++) {
      const at = add(him, scale(out, far)), hit = across(level, { kind: a.kind, at }, faces, 1, false)
      if (hit === null) return Math.abs(groundAt(level, at) - groundAt(level, a.at)) > 1.2 || !comesTo(level, HUNTER(a.kind), spotOf(level, a), { ...at, y: groundAt(level, at) }) ? null : at
      far += hit.past + W.offMetres
    }
    return null
  }
  return null
}

/** Its place at the wire this tick, and since when it has had it; null where there is none to be had. */
export function wirePlace(level: BreachLevel, a: Actor, player: PlayerState, others: readonly Actor[], tick: Tick): NonNullable<Actor['wire']> | null {
  const had = a.wire, him = player.at, apart = LONG[a.kind as keyof typeof LONG].nose * W.apart
  const taken = others.flatMap((o) => (o.id !== a.id && o.mode !== 'dead' ? [o.wire?.at ?? o.at] : []))
  const age = had === undefined ? 0 : ((tick as number) - (had.since as number)) / TICK_HZ
  // It keeps it till it has stood there its time, he has gone from there, or its mate is on it.
  if (had !== undefined && age < W.standsSeconds + ((a.id as number) % 3) * W.moreSeconds && distance(had.him, him) < W.hisMetres) return had
  const from = yawTo(a.at, him) + Math.PI
  // Along the wire, where each stands: neither goes by way of the other.
  const side = (p: Vec2): number => (p.x - him.x) * exact.cos(from) - (p.z - him.z) * exact.sin(from), mine = side(a.at)
  const passes = (at: Vec2): boolean => taken.some((p) => (mine - side(p)) * (side(at) - side(p)) < 0)
  let best: { at: Vec2; cost: number } | null = null
  for (let k = -W.looks; k <= W.looks; k++) {
    const at = placeOn(level, a, him, from + k * W.every)
    if (at === null) continue
    const crowd = Math.min(...taken.map((p) => distance(p, at)), 9), here = had === undefined || distance(had.him, him) >= W.hisMetres ? 9 : distance(had.at, at)
    // Near him, with him before its eyes, off its mate, and not where it has just been.
    const cost = distance(at, him) + (animalSeesYou(level, { kind: a.kind, at }, player) ? 0 : 5) + (passes(at) ? 6 : 0) + Math.max(0, apart - crowd) * 4 + Math.max(0, W.stepsMetres - here) * 3
    if (best === null || cost < best.cost - 1e-6) best = { at, cost }
  }
  return best === null ? null : { at: best.at, since: tick, him }
}

/** Whether it has come to its place. */
export const atItsPlace = (a: Pick<Actor, 'at'>, w: NonNullable<Actor['wire']>): boolean => exact.hypot2(sub(a.at, w.at).x, sub(a.at, w.at).z) <= W.thereMetres
