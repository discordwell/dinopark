/**
 * Where the airfield's radio stands. What it says is the owner's own exchange (R178), so whoever comes to it can lay his hand on it. It was set down two metres past the pad's step whatever was there: he could not press it on 4 landings of
 * 400, where it stood in a rock of his land or between such, nor in 22 nights of 1280 of zoos by themselves, in the dome of the room he wakes in or behind the town's shut gate (2026-12-30; tools/play/radios.ts counts them).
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

/**
 * Its crate is so wide to each side; his hand reaches it from so near its middle, and open ground is so far from it, walked to in such steps. A new place for it is looked for so far round the step, every so many metres, and has at the least so
 * many of the sixteen places round it free where he stands before it.
 */
const RADIO = { half: 0.6, hand: 1.6, open: 7, step: 0.5, about: 24, every: 1.5, stands: 1.35, sides: 10 } as const

const around = (at: Vec2, metres: number, n = 16): Vec2[] => Array.from({ length: n }, (_, k) => add(at, { x: exact.cos((2 * Math.PI * k) / n) * metres, z: exact.sin((2 * Math.PI * k) / n) * metres }))

/** `first` where he can come to it and reach it, else the nearest place to it about the step where he can; `first` again where there is none. `solids`: what the night's own things stand with there. */
export function radioPlace({ park, level }: Pick<BreachAct, 'park' | 'level'>, step: Vec2, first: Vec2, gate: WayLevel['town']['gate'], solids: readonly Collider[]): Vec2 {
  const reach = RADIO.about + ARM.metres.radio + 1, by = [...level.geometry.colliders, ...solids].filter((c) => { const b = shapeBounds(c.shape); return c.blocksMove && b.max.x > step.x - reach && b.min.x < step.x + reach && b.max.z > step.z - reach && b.min.z < step.z + reach })
  // What grows on his land stands by night where it stands by day, and is laid after this (land/place/dress.ts `grown`). Through a thicket's leaves he pushes.
  const grows = (park.laid?.growth ?? []).filter((g) => distance(g.at, step) < reach + 12).flatMap(partsOfGrowth).map((p) => ({ leaves: p.kind === 'thicket', radius: p.radius, along: { x: exact.cos(p.yaw), z: -exact.sin(p.yaw) }, half: p.half ?? 0, at: { x: p.x, z: p.z } }))
  const off = (p: Vec2, leaves = false): number => Math.min(Infinity, ...by.map((c) => signedDistance(c.shape, p).distance), ...grows.filter((g) => leaves || !g.leaves).map((g) => { const d = sub(p, g.at), t = Math.max(-g.half, Math.min(g.half, d.x * g.along.x + d.z * g.along.z)); return distance(p, add(g.at, scale(g.along, t))) - g.radius }))
  // Behind the town's gate is the town's.
  const inside = (p: Vec2): boolean => { const d = sub(p, gate.at), f = forward(gate.yaw), r = right(gate.yaw); return Math.abs(d.x * r.x + d.z * r.z) > TOWN_WALL.gate + 2 || d.x * f.x + d.z * f.z > 1 }
  const door = cellCentreWorld(level.door, level.cellWorldMetres), comes = (p: Vec2): boolean => inside(p) && off(p) > PLAYER.radius + 0.1 && openNear(level, p, 1, door) !== null
  /** Whether he comes to its side from open ground, by whatever way round: in steps of half a metre from where his hand reaches it. */
  const reached = (p: Vec2): boolean => {
    const { step: s, hand, open } = RADIO, n = Math.ceil(open / s) + 1, known = new Set<number>(), queue: (readonly [number, number])[] = [], place = (i: number, j: number): Vec2 => add(p, { x: i * s, z: j * s })
    const goes = (i: number, j: number): void => { const k = (i + n) * (2 * n + 1) + j + n; if (Math.abs(i) > n || Math.abs(j) > n || known.has(k)) return; known.add(k); if (comes(place(i, j))) queue.push([i, j]) }
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (distance(place(i, j), p) <= hand && distance(place(i, j), p) >= RADIO.half + PLAYER.radius) goes(i, j)
    for (let h = 0; h < queue.length; h++) { const [i, j] = queue[h]!; if (distance(place(i, j), p) >= open) return true; goes(i + 1, j); goes(i - 1, j); goes(i, j + 1); goes(i, j - 1) }
    return false
  }
  // Where he can press it as it stands it stays, to the bit.
  if (reached(first)) return first
  const all = Array.from({ length: Math.floor(RADIO.about / RADIO.every) }, (_, k) => around(step, (k + 1) * RADIO.every)).flat().sort((a, b) => distance(a, first) - distance(b, first))
  // Elsewhere it stands free, for whoever comes from the step.
  return all.find((p) => inside(p) && off(p, true) >= RADIO.half && around(p, RADIO.stands).filter(comes).length >= RADIO.sides && reached(p)) ?? first
}
