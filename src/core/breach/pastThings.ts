/**
 * What stops a walker of the one night in the dark, where nothing says why (far-4, 2026-12-24: "low things that hold me with loud bumps and are hidden by my own gun: a bin, a planter, a flower box,
 * the wreck's scrap"; "the gap between the hedge and the corner post looks open and is not, ten seconds"; the same between a straw bale and a barn's wall). A wall, a fence, a gate and a house hold
 * him as they always have. What merely stands about does not: what is no higher than his waist he gets up on, once he has leaned on it for a moment, and goes on over it; what is higher he is led round where its
 * end is near; and a gap by it that is wide enough to look open lets him through, sideways and slowly. Crouched behind something he stays behind it.
 * A wall's own sill, under a window without glass or a kitchen's hatch, he gets over too (555, ground/sills.ts).
 * Only his own feet ask this; how the animals walk and what hides him is not touched by it.
 */
import { HEIGHTS } from '../data/ground.ts'
import { PLAYER } from '../data/breach.ts'
import { collidersIn, type ColliderSet } from '../geom/colliders.ts'
import type { Blocks } from '../geom/move.ts'
import { isHutCounter, sillsOf } from '../ground/sills.ts'
import { isEdge, type World } from '../ground/world.ts'
import * as exact from '../geom/exactMath.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { add, distance, length, scale, sub, type Vec2 } from '../geom/vec2.ts'

const P = HEIGHTS.past

/** What is set down in a house and is no part of it (level/built.ts: `built:<house>:<what>:<n>`, the house's own key with a colon in it): bales and boxes, trolleys, shelves, tables. */
const IN_A_HOUSE = /^built:.+:(box|cart|table|tableOver|bench|rack|bin|cage|wheels|sofa|porter|seats|urn|mounting|lounger|saddle|saddleBig|wardrobe|vending|barrier|log|lampPost):[\d.]+$/

/** The low rail round a yard, on the ground: to his waist, and he climbs it (far-6, 3986 to 4022: a minute behind one with a red cross in full view, "his body stands half through it"). One round a floor higher up holds him. */
const yardRail = (c: Pick<Collider, 'id' | 'band'>): boolean => c.band !== undefined && c.band.from < 0.1 && /^built:.+:rail:[\d.]+$/.test(c.id) || KEEPERS_RAIL.test(c.id)
/** And the lowest plank of the fence round a keepers' yard (heights.ts `overAndUnder`). */
const KEEPERS_RAIL = /^yard:rail:low:/

/** Whether it only stands about: not what keeps a place shut. */
export const standsAbout = (c: Pick<Collider, 'id' | 'band'>): boolean => yardRail(c) || /^(land:(?!chute|slip|end)|seen:|own:|body:|trunk:|hide:|prop\.|way:wreck|hatch:|torn:)/.test(c.id) && !/gate|fence|:over:|#rail/.test(c.id) || IN_A_HOUSE.test(c.id)

/** How high what a collider was laid for truly is, world metres. */
export const topOf = (c: Collider): number => c.top ?? c.band?.to ?? Infinity

/** Whether its top bears one whose feet are at `feet`: no more than a step over them, or under them. */
export const bearsHim = (w: World, c: Collider, feet: number): boolean => (standsAbout(c) || sillsOf(w).has(c)) && topOf(c) <= feet + HEIGHTS.step + 1e-6

/**
 * Whether he gets over it from ground at `ground`: what is no higher than his waist over it; and what is itself no higher than a packing case, standing by him on a bank or on the level
 * (R369; far-5, 1435 to 1449: held between two of them, "invisible at the feet"; a flower bed on a slope held whoever came to it from below).
 */
export function getsOver(w: World, c: Collider, ground: number): boolean {
  const top = topOf(c)
  if (isHutCounter(c)) return false
  if (sillsOf(w).has(c)) return top <= ground + P.over + 1e-6
  if (isEdge(c)) return top <= ground + HEIGHTS.clamber.looksOver + 1e-6
  if (!standsAbout(c)) return false
  if (top <= ground + HEIGHTS.clamber.metres) return true
  // 452: and a house's desks and counters, which are as low cover as any (far-10: four seconds between a pillar and the hotel's).
  if (yardRail(c) || IN_A_HOUSE.test(c.id)) return top <= ground + P.over + 1e-6
  // Their bands begin half a metre in the ground they stand on (heights.ts seenBodies, land/bodies.ts).
  if (c.band === undefined || !/^(seen:|land:)/.test(c.id)) return false
  const foot = c.band.from + 0.5
  return top - foot <= P.over && top <= ground + P.upTo && foot <= ground + HEIGHTS.clamber.metres
}

/** The highest top that bears him at `p` with his feet at `feet`, or -Infinity: whatever any part of him is over, so that he comes down clear of it. */
export function lowTop(w: World, p: Vec2, feet: number): number {
  let top = -Infinity
  const r = PLAYER.radius
  for (const c of collidersIn(w.set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (q) => q.blocksMove && bearsHim(w, q, feet))) if (topOf(c) > top && signedDistance(c.shape, p).distance < r - 1e-3) top = topOf(c)
  return top
}

const near = (set: ColliderSet, p: Vec2, r: number, blocks: Blocks): Collider[] =>
  collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, blocks).filter((c) => signedDistance(c.shape, p).distance < r - 1e-3)
const clear = (set: ColliderSet, p: Vec2, r: number, blocks: Blocks): boolean => near(set, p, r, blocks).length === 0
/** Whether a body `r` wide goes straight from the one place to the other. */
function goes(set: ColliderSet, a: Vec2, b: Vec2, r: number, blocks: Blocks): boolean {
  const n = Math.max(1, Math.ceil(distance(a, b) / 0.1))
  for (let k = 1; k <= n; k++) if (!clear(set, { x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }, r, blocks)) return false
  return true
}

/** Whether he stands in a gap too narrow for his whole width, beside what only stands about. */
export const squeezed = (set: ColliderSet, at: Vec2, blocks: Blocks): boolean => near(set, at, PLAYER.radius, blocks).some(standsAbout) && clear(set, at, P.slim, blocks)

/** The step of one whose own step (`delta`) was stopped by what stands about, or null: he is held. */
export function pastThings(set: ColliderSet, from: Vec2, delta: Vec2, blocks: Blocks, round: boolean): Vec2 | null {
  const metres = length(delta)
  if (metres < 1e-6) return null
  const dir = scale(delta, 1 / metres), side = { x: -dir.z, z: dir.x }, within = squeezed(set, from, blocks), at = (p: Vec2, m: number, off: number): Vec2 => add(p, add(scale(dir, m), scale(side, off)))
  // A hand's breadth off counts: between a post and a hedge he may touch the post alone.
  if (!within && !near(set, at(from, 0.12, 0), PLAYER.radius + 0.12, blocks).some(standsAbout)) return null
  // Round it, at his own pace, by the nearer end.
  if (round && !within) {
    const open: Record<1 | -1, boolean> = { 1: true, [-1]: true }
    for (let off = 0.15; off <= P.roundMetres; off += 0.15) for (const s of [1, -1] as const) {
      if (!open[s]) continue
      const q = at(from, 0, off * s)
      if (!goes(set, at(from, 0, (off - 0.15) * s), q, PLAYER.radius - 0.02, blocks)) { open[s] = false; continue }
      if (goes(set, q, at(q, 0.9, 0), PLAYER.radius - 0.02, blocks)) return scale(sub(q, from), Math.min(metres, distance(q, from)) / distance(q, from))
    }
  }
  for (const turn of TURNS) {
    const c = exact.cos(turn), s = exact.sin(turn), to = through(set, from, { x: dir.x * c - dir.z * s, z: dir.z * c + dir.x * s }, metres, blocks, turn === 0 ? 0 : THROUGH / c)
    if (to !== null) return to
  }
  return null
}
/** 552 (playtest far-11, 2026-12-27: ten seconds and fifteen between a pen's fence and three cypresses, half a metre apart, his look a sixth of a right angle into the fence): the ways he goes through a gap, off the way he walks. */
const TURNS = [0, 0.18, -0.18, 0.36, -0.36, 0.54, -0.54] as const
/** Off his way it is a gap only where it has brought him on by so much, metres, and no step along the face of something. */
const THROUGH = 0.7

/** Through beside it, narrower than he is wide, where it leads out again: by the middle of the way there is. */
function through(set: ColliderSet, from: Vec2, dir: Vec2, metres: number, blocks: Blocks, least: number): Vec2 | null {
  const side = { x: -dir.z, z: dir.x }, at = (p: Vec2, m: number, off: number): Vec2 => add(p, add(scale(dir, m), scale(side, off)))
  const leads = (off: number): boolean => {
    const q = at(from, 0, off)
    if (Math.abs(off) > 0.01 && !goes(set, from, q, P.slim - 0.02, blocks)) return false
    for (let m = 0.1; m <= P.throughMetres && clear(set, at(q, m, 0), P.slim, blocks); m += 0.1) if (m >= least && clear(set, at(q, m, 0), PLAYER.radius, blocks)) return true
    return false
  }
  const K = Math.round((P.slim * 2) / P.fine), found = Array.from({ length: 2 * K + 1 }, (_, i) => i - K).filter((k) => leads(k * P.fine))
  if (found.length === 0) return null
  const first = found.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)), run = [first, first]
  while (found.includes(run[0]! - 1)) run[0]!--
  while (found.includes(run[1]! + 1)) run[1]!++
  const mid = ((run[0]! + run[1]!) / 2) * P.fine, to = Math.abs(mid) <= P.fine * 1.01 ? at(from, 0.2, mid) : at(from, 0, mid), left = distance(to, from), step = scale(sub(to, from), Math.min(metres * P.pace, left) / left)
  return clear(set, add(from, step), P.slim - 0.02, blocks) ? step : null
}
