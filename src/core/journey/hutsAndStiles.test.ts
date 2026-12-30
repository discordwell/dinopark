/**
 * 316, 322, 325, 331 (playtests far-8 and day-4: round each hut to find its open side): a hut of the island's night stands with it to the way that leads by, and all that is in it turned with it. 354: over the fence
 * before a gate whose lit name draws him goes a stile, and whoever walks at it is on the other side.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { TICK_HZ } from '../data/scale.ts'
import { signedDistance } from '../geom/shapes.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { aidPoint, rackPoint } from '../breach/power.ts'
import { withStiles } from '../breach/stiles.ts'
import { ahead } from '../breach/unaskedAt.ts'
import type { HutTurn } from '../../contract/park.ts'
import { onHut } from '../../level/hutTurn.ts'
import { stepNight } from '../testing/oneNight.ts'
import { startJourney } from './areas.ts'
import { layLeg, legAfter } from './legs.ts'

const legsOf = (seed: number): BreachAct[] => {
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', 12), j = startJourney(isle)
  return j.areas.flatMap((area, k) => {
    const at = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } } as typeof j
    return [layLeg(isle, at), layLeg(isle, legAfter(isle, { ...at, done: j.areas.slice(0, k + 1) }, 'road'))]
  })
}
// Not every scripted island has a pen that wants a stile, and which do changes with whatever changes how they grow: the first of these that has one.
let legs: BreachAct[] = []
for (const seed of [7, 1, 2, 6]) { legs = legsOf(seed); if (legs.some((act) => (act.level.stiles ?? []).length > 0)) break }
/** How far the nearest solid of a hut is from a place. */
const wall = (level: BreachLevel, p: Vec2): number => Math.min(...level.geometry.colliders.filter((c) => c.blocksMove && c.id.startsWith('station')).map((c) => signedDistance(c.shape, p).distance))

describe('the huts', () => {
  const huts = legs.flatMap(({ level }) => level.stations.map((s) => ({ level, s, c: cellCentreWorld(s.cell, level.cellWorldMetres) })))
  it('stand every way, not one', () => expect(new Set(huts.map(({ s }) => s.turn ?? 0)).size).toBeGreaterThan(1))
  it('are open on the side they are turned to and on no other, with what hangs in them inside', () => {
    for (const { level, s, c } of huts) {
      const turn = s.turn ?? 0
      expect(wall(level, onHut(c, turn, -1.9, 3)), `hut ${s.cell}, its doorstep`).toBeGreaterThan(0.35)
      // He walks in from there: nothing stands across it.
      for (let z = 3; z > 0.6; z -= 0.2) expect(wall(level, onHut(c, turn, -1.9, z)), `hut ${s.cell}, ${z.toFixed(1)} m out`).toBeGreaterThan(0.3)
      // Behind it there is a wall in the way.
      const back = ((turn + 2) % 4) as HutTurn
      expect(Math.min(...Array.from({ length: 25 }, (_, i) => 0.6 + i * 0.1).map((z) => wall(level, onHut(c, back, 0, z)))), `hut ${s.cell}, its back`).toBeLessThan(0)
      for (const p of [rackPoint(level, s.cell), aidPoint(level, s.cell)]) expect(distance(p, onHut(c, turn, -1.9, 0.6)), `hut ${s.cell}, from within`).toBeLessThan(4)
    }
  })
})

describe('the stiles', () => {
  // Which of an island's pens has its gate's name over its own fence changes with the island: here the gate is put where it has, seventy metres before a hatch, some way or other.
  const all = legs.filter((a) => a.level.road === undefined).flatMap((act) => {
    for (const h of act.level.rooms!.flatMap((r) => r.pens)) for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, gate = { ...act.level.way!.town.gate, at: { x: h.gate.inside.x - Math.sin(a) * 70, z: h.gate.inside.z - Math.cos(a) * 70 }, yaw: a }, { stiles: _s, ...bare } = act.level
      const level = withStiles({ ...bare, way: { ...bare.way!, town: { ...bare.way!.town, gate } } } as BreachLevel)
      if ((level.stiles?.length ?? 0) > 0) return level.stiles!.map((s) => ({ act: { ...act, level }, s }))
    }
    return []
  })
  it('there is one', () => expect(all.length).toBeGreaterThan(0))
  // Island 9 of the search for places that hold him, 2026-12-28: one stood in a pen's own keepers' gateway, which is of the fence as the rest of it is. Its rails barred the gate, the gate barred its steps, and nobody got out of that pen.
  it('none stands in a keepers\' gateway, though its way over the fence leads just there', () => {
    for (const { act: { level }, s } of all) {
      // As it was before one was laid: without its rails, or it keeps clear of itself.
      const { stiles: _s, ...laid } = level, bare = { ...laid, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !c.id.startsWith('stile:')) } }, hatches = level.rooms!.flatMap((r) => r.pens), its = hatches.reduce((a, b) => (distance(b.gate.inside, s.at) < distance(a.gate.inside, s.at) ? b : a))
      const moved = withStiles({ ...bare, rooms: level.rooms!.map((r) => ({ ...r, hatches: r.pens.map((h) => (h === its ? { ...h, gate: { ...h.gate, at: s.at } } : h)) })) } as BreachLevel)
      // Half the gate's leaf, half the stile and its rails, and a man between them.
      for (const h of moved.rooms!.flatMap((r) => r.pens)) for (const x of moved.stiles ?? []) expect(distance(x.at, h.gate.at), `a stile at the gate of pen ${h.pen}`).toBeGreaterThan(3)
    }
  })
  it('whoever walks at one from the pen comes down outside it', () => {
    for (const { act, s } of all) {
      const f = ahead(s.facing), foot = s.within * 0.3 + 1.2, from = { x: s.at.x - f.x * foot, z: s.at.z - f.z * foot }, { level, breach: b } = act
      let a: BreachAct = { ...act, breach: { ...b, actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const, at: { x: -400, z: -400 } })), opening: null, phase: 'crossing', player: { ...b.player, at: from, feet: groundAt(level, from), underground: null, inside: null, yaw: Math.atan2(-f.x, -f.z), pitch: 0 } } }
      const out = (p: Vec2): number => (p.x - s.at.x) * f.x + (p.z - s.at.z) * f.z
      let top = -Infinity
      for (let t = 0; t < 14 * TICK_HZ && out(a.breach.player.at) < s.without * 0.3 + 0.6; t++) { a = stepNight(a, { ...IDLE_INPUT, moveZ: 1 }).act; top = Math.max(top, a.breach.player.feet ?? -Infinity) }
      expect(top, `${level.stations.length} huts, stile at ${s.at.x.toFixed(0)}, ${s.at.z.toFixed(0)}: over the board`).toBeGreaterThan(s.y - 0.1)
      expect(out(a.breach.player.at), 'outside').toBeGreaterThan(s.without * 0.3 + 0.5)
    }
  })
})
