/**
 * Where the airfield's radio stands. What it says is the owner's own exchange (R178), so whoever comes to it can lay his hand on it. It was set down two metres past the pad's step whatever was there: of 400 landings it stood in a rock or
 * between the trunks of his land on four, and on 9 of 640 zoos by themselves in the dome of the room he wakes in or behind the town's shut gate (2026-12-30; tools/play/radios.ts counts them).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { WayLevel } from '../../contract/way.ts'
import { ARM } from '../data/ownHands.ts'
import { PLAYER } from '../data/breach.ts'
import { TOWN_WALL } from './townWall.ts'
import { partsOfGrowth } from '../frontback/growth.ts'
import { shapeBounds, signedDistance, type Collider } from '../geom/shapes.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { openNear } from './way.ts'

/** Its crate is so wide to each side, he stands so far from its middle, on so many sides of it at the least of sixteen that lie together; it is looked for so far round the step, every so many metres. */
const RADIO = { half: 0.6, stands: 1.35, sides: 5, about: 24, every: 1.5 } as const

const around = (at: Vec2, metres: number, n = 16): Vec2[] => Array.from({ length: n }, (_, k) => add(at, { x: exact.cos((2 * Math.PI * k) / n) * metres, z: exact.sin((2 * Math.PI * k) / n) * metres }))

/** `first` where he can come to it and reach it, else the nearest place to it about the step where he can; `first` again where there is none. `solids`: what the night's own things stand with there. */
export function radioPlace({ park, level }: Pick<BreachAct, 'park' | 'level'>, step: Vec2, first: Vec2, gate: WayLevel['town']['gate'], solids: readonly Collider[]): Vec2 {
  const reach = RADIO.about + ARM.metres.radio + 1, by = [...level.geometry.colliders, ...solids].filter((c) => { const b = shapeBounds(c.shape); return c.blocksMove && b.max.x > step.x - reach && b.min.x < step.x + reach && b.max.z > step.z - reach && b.min.z < step.z + reach })
  // What grows on his land stands by night where it stands by day, and is laid after this (land/place/dress.ts `grown`).
  const grows = (park.laid?.growth ?? []).filter((g) => distance(g.at, step) < reach + 12).flatMap(partsOfGrowth).map((p) => ({ radius: p.radius, along: { x: exact.cos(p.yaw), z: -exact.sin(p.yaw) }, half: p.half ?? 0, at: { x: p.x, z: p.z } }))
  const off = (p: Vec2): number => Math.min(Infinity, ...by.map((c) => signedDistance(c.shape, p).distance), ...grows.map((g) => { const d = sub(p, g.at), t = Math.max(-g.half, Math.min(g.half, d.x * g.along.x + d.z * g.along.z)); return distance(p, add(g.at, scale(g.along, t))) - g.radius }))
  // Behind the town's gate is the town's.
  const inside = (p: Vec2): boolean => { const d = sub(p, gate.at), f = forward(gate.yaw), r = right(gate.yaw); return Math.abs(d.x * r.x + d.z * r.z) > TOWN_WALL.gate + 2 || d.x * f.x + d.z * f.z > 1 }
  const door = cellCentreWorld(level.door, level.cellWorldMetres), comes = (p: Vec2): boolean => inside(p) && off(p) > PLAYER.radius + 0.1 && openNear(level, p, 1, door) !== null
  /** On how many sides together of those round a place he stands before it, and comes there from farther off. */
  const sides = (p: Vec2): number => {
    const [near, far] = [RADIO.stands, 2 * RADIO.stands].map((m) => around(p, m).map(comes)) as [boolean[], boolean[]]
    let run = 0, most = 0
    for (let k = 0; k < 2 * near.length; k++) { run = near[k % near.length] === true && far[k % near.length] === true ? run + 1 : 0; most = Math.max(most, run) }
    return most
  }
  // Where he can press it as it stands it stays, to the bit, from however few sides.
  if (sides(first) > 0) return first
  const all = Array.from({ length: Math.floor(RADIO.about / RADIO.every) }, (_, k) => around(step, (k + 1) * RADIO.every)).flat().sort((a, b) => distance(a, first) - distance(b, first))
  return all.find((p) => inside(p) && off(p) >= RADIO.half && sides(p) >= RADIO.sides) ?? first
}
