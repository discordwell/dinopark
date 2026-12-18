/**
 * Walls where the building is drawn (look's asks of 2026-12-17 22:50Z and 22:52Z and 2026-12-18 00:20Z,
 * found playing the strangers' parks blind): a spare command center was walled at its 24 m cell round a
 * 16 m dome, so the eye stood in a band of open night against invisible walls; the strongpoint at its
 * cell round a 20 m building; and an open pen gate let the eye walk into its leaves and hanging arm.
 * The level collides what is drawn: the dome's radius, the strongpoint's square, the open gate's passage
 * (docs/art/looks/brochure.md "Doors at night").
 */
import { describe, expect, test } from 'vitest'
import type { SiteCell } from '../contract/ids.ts'
import { assetSpec } from '../contract/asset-names.ts'
import { LEVEL_WORLD } from '../core/data/level.ts'
import { PLAYER } from '../core/data/breach.ts'
import { moveCircle } from '../core/geom/move.ts'
import { distance, type Vec2 } from '../core/geom/vec2.ts'
import { cellCentreWorld, cellX, cellY, seedOf } from '../core/ids.ts'
import { buildingRefusals } from '../core/park/commands.ts'
import { insideOf } from '../core/breach/player.ts'
import { buildingCells } from '../core/park/footprint.ts'
import { buildPark, PLANS, riskOf } from '../testing/parks.ts'
import { generateBreachLevel } from './generate.ts'
import { buildingDoor, buildingDoors, gateInside, levelColliders, levelNav } from './geometry.ts'
import type { BreachLevel } from '../contract/level.ts'

const careful = buildPark(PLANS.CAREFUL)
const corner = Array.from({ length: 30 * 20 }, (_, i) => i as SiteCell).find((c) => buildingRefusals(careful, 'bunker', c).length === 0) as SiteCell
const withCenter = { ...careful, otherCenters: [corner] }
const level = generateBreachLevel(withCenter, riskOf(PLANS.CAREFUL), seedOf(1))
const r = PLAYER.radius

/** Walk in a straight line from `from` toward `to`, `metres` at most; where you end. */
function walk(lvl: BreachLevel, from: Vec2, to: Vec2, metres: number): Vec2 {
  const d = distance(from, to)
  return moveCircle(levelColliders(lvl), from, { x: ((to.x - from.x) / d) * metres, z: ((to.z - from.z) / d) * metres }, r).position
}
const unit = (a: SiteCell, b: SiteCell): Vec2 => ({ x: cellX(b) - cellX(a), z: cellY(b) - cellY(a) })

describe('walls where the building is drawn', () => {
  test('a spare command center: its dome stops you at its radius, and its drawn doorway lets you in', () => {
    const door = buildingDoor(withCenter, 'bunker', corner)
    const c = cellCentreWorld(door.inside, level.cellWorldMetres)
    const out = unit(door.inside, door.outside)
    const radius = assetSpec('building.bunker').size[0] / 2
    // From the side away from the door, 11 m out (inside the cell, outside the dome): you reach the dome.
    const back = { x: c.x - out.x * 11, z: c.z - out.z * 11 }
    const stop = walk(level, back, c, 10)
    expect(distance(stop, c)).toBeGreaterThan(radius - 0.5)
    expect(distance(stop, c)).toBeLessThan(radius + 0.5 + r)
    expect(insideOf(level, stop)).toBeNull()
    // Through the doorway, along its axis from the cell outside: in, and inside the refuge.
    const front = cellCentreWorld(door.outside, level.cellWorldMetres)
    const inn = walk(level, front, c, distance(front, c))
    expect(distance(inn, c)).toBeLessThan(1)
    expect(insideOf(level, inn)).toBe(door.inside)
    expect(level.geometry.colliders.some((x) => x.id.startsWith(`center:${corner}:wall:`))).toBe(false)
    expect(level.closedCenters).toEqual([{ corner, door: door.inside, step: door.outside }])
  })

  // Found in play, round seven: the 1.7 m doorway was shut on the walking grid, so careful seed 13's
  // scripted player went into the spare center for a save and walked against its wall for the rest of
  // the night. Every dome's door, whichever way it faces, joins its inside to the outside on the grid.
  test('a spare command center: on the walking grid its inside is joined to the outside, whichever way its door faces', () => {
    const corners = Array.from({ length: 30 * 20 }, (_, i) => i as SiteCell).filter((c) => buildingRefusals(careful, 'bunker', c).length === 0)
    const sides = new Set<string>()
    for (const at of corners) {
      const door = buildingDoor(careful, 'bunker', at)
      const side = JSON.stringify(unit(door.inside, door.outside))
      if (sides.has(side)) continue
      sides.add(side)
      const lvl = generateBreachLevel({ ...careful, otherCenters: [at] }, riskOf(PLANS.CAREFUL), seedOf(1))
      const nav = levelNav(lvl)
      const region = (p: Vec2): number => nav.region[Math.floor((p.z - nav.origin.z) / nav.cellSize) * nav.cols + Math.floor((p.x - nav.origin.x) / nav.cellSize)] as number
      const inside = cellCentreWorld(door.inside, lvl.cellWorldMetres)
      expect(region(inside), side).toBeGreaterThanOrEqual(0)
      expect(region(inside), side).toBe(region(cellCentreWorld(door.outside, lvl.cellWorldMetres)))
    }
    expect(sides.size).toBeGreaterThan(1)
  })

  // Look's ask of 2026-12-18 05:15Z (careful seed 2): the visitor center's door let you walk into a
  // walled cell the night draws no inside for, a dead end 25 m from the strongpoint's lit door.
  test('the visitor center is shut at night: walking at its door stops you at its drawn wall, not at its cell (R126 (c))', () => {
    const door = buildingDoors(withCenter).visitorCenter
    expect(level.grid[door.inside]).toBe('blocked')
    const from = cellCentreWorld(door.outside, level.cellWorldMetres)
    const to = cellCentreWorld(door.inside, level.cellWorldMetres)
    const end = walk(level, from, to, level.cellWorldMetres)
    // Where it is drawn: building.visitor-center's footprint at the middle of its cells (breachScenery).
    const cells = buildingCells('visitorCenter', withCenter.visitorCenter as SiteCell).map((c) => cellCentreWorld(c, level.cellWorldMetres))
    const c = { x: cells.reduce((t, p) => t + p.x, 0) / cells.length, z: cells.reduce((t, p) => t + p.z, 0) / cells.length }
    const [sx, , sz] = assetSpec('building.visitor-center').size
    const gap = Math.max(Math.abs(end.x - c.x) - sx / 2, Math.abs(end.z - c.z) - sz / 2)
    // At its face by the walker's radius: inside its cell, where its whole cell stopped you before.
    expect(gap).toBeGreaterThanOrEqual(r - 1e-3)
    expect(gap).toBeLessThan(r + 0.05)
    const out = unit(door.inside, door.outside)
    const edge = { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 }
    expect((end.x - edge.x) * out.x + (end.z - edge.z) * out.z).toBeLessThan(0)
  })

  test('the strongpoint: its drawn square stops you, not its cell; its doorway faces the step', () => {
    const c = cellCentreWorld(level.strongpoint, level.cellWorldMetres)
    const out = unit(level.strongpoint, level.strongpointStep)
    const half = assetSpec('building.strongpoint').size[0] / 2
    // From behind it, 11.5 m out: you walk to its wall, 1.5 m into its cell.
    const back = { x: c.x - out.x * 11.5, z: c.z - out.z * 11.5 }
    const stop = walk(level, back, c, 5)
    expect(distance(stop, c)).toBeLessThan(half + LEVEL_WORLD.wallThickness / 2 + r + 0.01)
    expect(distance(stop, c)).toBeGreaterThan(half)
    expect(insideOf(level, stop)).toBeNull()
    // Through its doorway from the step: in.
    const front = cellCentreWorld(level.strongpointStep, level.cellWorldMetres)
    expect(insideOf(level, walk(level, front, c, distance(front, c)))).toBe(level.strongpoint)
  })

  test('an open pen gate is solid where it is drawn: its leaves swung out toward the walk and its piers (R126 (c))', () => {
    const loose = level.animals.find((a) => a.state !== 'held')
    const pen = careful.pens.find((p) => p.id === loose?.pen)
    if (!pen) throw new Error('the careful park has a loose pen')
    const gate = gateInside(careful, pen)
    const out = unit(gate.inside, gate.outside)
    const along = { x: Math.abs(out.z), z: Math.abs(out.x) }
    const m = level.cellWorldMetres
    const ci = cellCentreWorld(gate.inside, m)
    const mid = { x: ci.x + out.x * m / 2, z: ci.z + out.z * m / 2 }
    const at = (t: number, d: number): Vec2 => ({ x: mid.x + along.x * t + out.x * d, z: mid.z + along.z * t + out.z * d })
    const crossed = (p: Vec2): number => (p.x - mid.x) * out.x + (p.z - mid.z) * out.z
    // Between the drawn leaves' tips: through, both ways. (It was a 1.7 m way, |X| < 0.85, through a gate drawn 2.6 m open.)
    for (const t of [0, -0.9, 0.9]) {
      expect(distance(walk(level, at(t, 6), at(t, -6), 12), at(t, -6))).toBeLessThan(0.01)
      expect(distance(walk(level, at(t, -6), at(t, 6), 12), at(t, 6))).toBeLessThan(0.01)
    }
    // Into a leaf from the walk, 2.5 m to the side: stopped on the walk's side of the fence's line.
    for (const side of [-2.5, 2.5]) expect(crossed(walk(level, at(side, 6), at(side, -6), 12))).toBeGreaterThan(0)
    // Into a pier from the pen: stopped on the pen's side of it.
    for (const side of [-3.5, 3.5]) expect(crossed(walk(level, at(side, -6), at(side, 6), 12))).toBeLessThan(0)
  })
})

describe('what stands at a viewing point is solid where it is drawn (look, 2026-12-18 01:06Z)', () => {
  const thrill = generateBreachLevel(buildPark(PLANS.THRILL_SEEKER), riskOf(PLANS.THRILL_SEEKER), seedOf(1))

  test('walking into a relay\'s case stops you at its face, not inside it', () => {
    for (const relay of thrill.relays) {
      const from = { x: relay.box.x + 6, z: relay.box.z }
      const end = walk(thrill, from, relay.box, 6)
      expect(distance(end, relay.box), `relay ${relay.id}`).toBeGreaterThanOrEqual(LEVEL_WORLD.relayCaseRadius + r - 1e-6)
    }
  })

  test('a viewing platform\'s and a deck\'s legs stop you', () => {
    const ids = thrill.geometry.colliders.map((c) => c.id)
    const views = new Set(ids.filter((id) => /^view:\d+:leg:/.test(id)).map((id) => id.split(':')[1]))
    expect(views.size).toBeGreaterThan(0)
    for (const v of views) {
      const legs = thrill.geometry.colliders.filter((c) => c.id.startsWith(`view:${v}:leg:`))
      expect([6, 8], `view ${v}: a deck's six legs or a platform's eight`).toContain(legs.length)
      for (const leg of legs) {
        if (leg.shape.kind !== 'circle') throw new Error('a leg is a circle')
        const at = leg.shape.center
        const end = walk(thrill, { x: at.x - 4, z: at.z }, at, 4)
        expect(distance(end, at), leg.id).toBeGreaterThanOrEqual(leg.shape.radius + r - 1e-6)
      }
    }
  })
})
