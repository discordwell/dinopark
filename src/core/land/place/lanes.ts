/**
 * The keepers' lanes the player laid, sunk where he laid them (the coordinating session, 2026-12-27): down the middle of their squares at the depth of a cut, up to the ground at the door each
 * begins at and at every other end of it, and to the floor of each pen whose keepers' gate opens on one.
 */
import type { LandPoint, LandWay } from '../../../contract/land.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { LAND } from '../../data/land.ts'
import { add, distance, scale, type Vec2 } from '../../geom/vec2.ts'
import { cellAt, cellCentreWorld } from '../../ids.ts'
import { hash } from '../ground.ts'
import { Net, resampled, rounded } from './net.ts'
import type { Site, SitePen } from './site.ts'

/** How a lane comes up to the ground, metres down a metre along; and how far from a gate it is at its pen's floor. */
const RISE = 0.22, BEFORE_GATE = 1.4

/** The square of a sunk lane on which a pen's keepers' gate opens, or null. Not one on which the lane has its door: it lies level there, for whoever comes out of the house (compact, 2026-12-28: a yard's door over 2.4 m of nothing). */
export function laneBefore(site: Pick<Site, 'm' | 'lanes' | 'doorsOfLanes'>, p: SitePen): SiteCell | null {
  if (p.hatch === null) return null
  const o = p.hatch.gate.outside, c = cellAt(Math.floor(o.x / site.m), Math.floor(o.z / site.m))
  return c !== null && site.lanes.has(c) && !site.doorsOfLanes.includes(c) ? c : null
}

/** The sunk pens whose keepers' gate opens on a lane, by the square it opens on. */
export function onLanes(site: Site): ReadonlyMap<number, readonly SitePen[]> {
  const out = new Map<number, SitePen[]>()
  for (const p of site.pens) {
    const c = p.sunk ? laneBefore(site, p) : null
    if (c !== null) out.set(c, [...(out.get(c) ?? []), p])
  }
  return out
}

/** The lanes as sunk roads; `floor(pen)`: how deep each lies. The first square of every one is `road:<n>`, a gate's own bit `road:gate:<pen>`. */
export function sunkLanes(site: Site, floor: (p: SitePen) => number): LandWay[] {
  if (site.lanes.size === 0) return []
  const gates = onLanes(site), doors = new Set<number>(site.doorsOfLanes), cut = LAND.cutMetres
  const net = new Net(site.lanes, () => true)
  net.thin((a, b) => hash(a, b))
  const middle = (c: number): Vec2 => cellCentreWorld(c as SiteCell, site.m)
  // Up at the doors and at every loose end, but not in the river, where a hump of earth lay across the water (compact); where a net has neither, at the square farthest from its gates.
  const up = new Set([...site.lanes].filter((c) => !gates.has(c) && !site.wet.has(c) && (doors.has(c) || net.joins.get(c)!.size <= 1)))
  for (const part of net.parts()) {
    if (part.some((c) => up.has(c))) continue
    const own = part.filter((c) => gates.has(c)), far = (c: number): number => Math.min(Infinity, ...own.map((g) => distance(middle(g), middle(c))))
    const dry = part.filter((c) => !site.wet.has(c))
    if (part.length > 1 && dry.length > 0) up.add(dry.reduce((a, b) => (far(b) > far(a) ? b : a)))
  }
  const out: LandWay[] = []
  const chains = net.chains((c) => up.has(c) || gates.has(c))
  chains.forEach((chain, i) => {
    const line = resampled(rounded(chain.map(middle), 7), 3), went = [0]
    for (let k = 1; k < line.length; k++) went.push(went[k - 1]! + distance(line[k - 1]!, line[k]!))
    const long = went.at(-1)!, rises = [up.has(chain[0]!), up.has(chain.at(-1)!)] as const
    out.push({ id: `road:${i}`, kind: 'road', half: LAND.lane.half, at: line.map((p, k): LandPoint => [p.x, p.z, -Math.min(cut, rises[0] ? went[k]! * RISE : Infinity, rises[1] ? (long - went[k]!) * RISE : Infinity)]) })
  })
  for (const [cell, pens] of gates) for (const p of pens) {
    const { gate, out: away } = p.hatch!, y = floor(p), alone = net.joins.get(cell)!.size === 0
    const first = add(gate.at, scale(away, BEFORE_GATE)), on = alone ? add(gate.at, scale(away, Math.min(site.m - 3, BEFORE_GATE - y / RISE))) : middle(cell)
    const line = [gate.at, first, ...resampled([first, on], 3).slice(1)], metres = Math.max(1, distance(first, on))
    out.push({ id: `road:gate:${p.id}`, kind: 'road', half: LAND.lane.half, at: line.map((q, k): LandPoint => {
      const to = alone ? 0 : -cut, t = k < 2 ? 0 : distance(first, q) / metres
      return [q.x, q.z, y + (to - y) * t]
    }) })
  }
  return out
}
