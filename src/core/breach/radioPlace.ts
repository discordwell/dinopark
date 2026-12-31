/**
 * Where the airfield's radio stands. What it says is the owner's own exchange (R178), so whoever comes to it can lay his hand on it. It was set down two metres past the pad's step whatever was there: he could not press it on 4 landings of
 * 400, where it stood in a rock of his land or between such, nor in 22 nights of 1280 of zoos by themselves, in the dome of the room he wakes in or behind the town's shut gate (2026-12-30; tools/play/radios.ts counts them).
 * And he sees it: on 11 landings of 400 the step lay in the middle of a thicket, higher than a man, and the radio with it.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LandStand } from '../../contract/land.ts'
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
 * many of the sixteen places round it free where he stands before it. `bare`: who looks for it stands so far from any leaves, and so far round it none stand where they give way.
 */
const RADIO = { half: 0.6, hand: 1.6, open: 7, step: 0.5, about: 24, every: 1.5, stands: 1.35, sides: 10, bare: 2 } as const

const around = (at: Vec2, metres: number, n = 16): Vec2[] => Array.from({ length: n }, (_, k) => add(at, { x: exact.cos((2 * Math.PI * k) / n) * metres, z: exact.sin((2 * Math.PI * k) / n) * metres }))

/** Metres from a straight line between two places. */
const offLine = (a: Vec2, b: Vec2, p: Vec2): number => { const d = sub(b, a), long = d.x * d.x + d.z * d.z, t = long === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.z - a.z) * d.z) / long)); return distance(p, add(a, scale(d, t))) }

/**
 * `first` where he can come to it, reach it and see it from the step, else the nearest place to it about the step where he can. A step that lies in a thicket itself sees nothing: there it is asked from the nearest ground clear of leaves, which
 * is on the side he comes from. Where there is no such place it stands where he can reach it, and the thicket gives way round it (`bare`, `givesWay`). `solids`: what the night's own things stand with there. `leaves`: false, none are asked,
 * for a landing that was laid before (`Laying.laidBy`).
 */
export function radioPlace({ park, level }: Pick<BreachAct, 'park' | 'level'>, step: Vec2, first: Vec2, gate: WayLevel['town']['gate'], solids: readonly Collider[], leaves = true): Pick<WayLevel['airfield'], 'radio' | 'bare'> {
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
  // A thicket hides whatever is behind it, higher than his eye wherever it grows (data/growth.ts). He looks from the step, or, where that lies in one or in a rock, from open ground beside it.
  const thick = grows.filter((g) => g.leaves), hides = (p: Vec2): number => Math.min(Infinity, ...thick.map((g) => distance(p, g.at) - g.radius))
  const looks = !leaves || (hides(step) > 0 && off(step) > 0) ? step : Array.from({ length: Math.floor(RADIO.about / RADIO.step) }, (_, k) => around(first, (k + 1) * RADIO.step)).flat().find((p) => hides(p) >= RADIO.bare && comes(p))
  const unhidden = (p: Vec2): boolean => !leaves || (looks !== undefined && thick.every((g) => offLine(looks, p, g.at) > g.radius))
  const seen = (p: Vec2): boolean => unhidden(p) && (!leaves || Array.from({ length: Math.ceil(distance(looks!, p) / RADIO.step) }, (_, k) => add(p, scale(sub(looks!, p), (k * RADIO.step) / distance(looks!, p)))).every((q) => off(q) > 0))
  // Where he can press it and sees it as it stands it stays, to the bit.
  const stays = reached(first)
  if (stays && unhidden(first)) return { radio: first }
  const all = Array.from({ length: Math.floor(RADIO.about / RADIO.every) }, (_, k) => around(step, (k + 1) * RADIO.every)).flat().sort((a, b) => distance(a, first) - distance(b, first))
  // Elsewhere it stands free, for whoever comes from the step.
  const free = all.filter((p) => inside(p) && off(p, true) >= RADIO.half && around(p, RADIO.stands).filter(comes).length >= RADIO.sides), radio = free.find((p) => seen(p) && reached(p))
  if (radio !== undefined) return { radio }
  const at = stays ? first : free.find(reached) ?? first
  return { radio: at, ...(unhidden(at) ? {} : { bare: true as const }) }
}

/** Whether what grows there gives way to the radio: the leaves round it and between it and the step, on a night on which it stands nowhere else in his sight. */
export const givesWay = ({ way, strongpointStep, cellWorldMetres }: Pick<BreachLevel, 'way' | 'strongpointStep' | 'cellWorldMetres'>, s: Pick<LandStand, 'kind' | 'at' | 'radius'>): boolean =>
  way?.airfield.bare === true && s.kind === 'thicket' && (distance(s.at, way.airfield.radio) < s.radius + RADIO.bare || offLine(cellCentreWorld(strongpointStep, cellWorldMetres), way.airfield.radio, s.at) < s.radius)
