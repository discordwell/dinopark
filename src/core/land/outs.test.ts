/**
 * 631, 643 (playtest day-6, 2026-12-27): "did not find the way through the hole for about 25 s: pressed against a bent bar and a post in the dark"; "crept the whole length of the north wall looking for a gate ... Did not
 * know where the gate was: about 80 s, ended by the map". In a pen by night one sees where it lets him out.
 */
import { describe, expect, it } from 'vitest'
import { walksOf } from '../breach/wayThrough.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { isReached } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { firstWith, isleWith, legTo } from '../testing/isleWith.ts'
import { oneNight } from '../testing/oneNight.ts'

describe.each(['compact', 'sprawling', 'exposed'] as const)('the ways out of the pens of %s', (park) => {
  const { level } = oneNight(park), land = level.land!, outs = land.outs!, hatches = level.rooms!.flatMap((r) => r.pens).filter((h) => h.stall === undefined), pits = land.pits.filter((p) => p.pen !== undefined && p.y < 0)

  it('have a green lamp each: the keepers’ gate of a pen that stands whole, the slopes of one that lies broken; and by a big gate that is shut there is none', () => {
    expect(pits.length).toBeGreaterThan(3)
    for (const pit of pits) {
      const h = hatches.find((x) => x.pen === pit.pen), its = outs.filter((o) => o.pen === pit.pen), whole = h?.fence === 'whole', slopes = land.ramps.filter((r) => r.pit === pit.id).map((r): Vec2 => ({ x: r.head[0], z: r.head[1] }))
      const ways = whole ? [h!.gate.at] : slopes, lit = (p: Vec2): boolean => its.some((o) => distance(o.glass, p) < 4)
      expect(ways.filter((p) => !lit(p)), `pen ${pit.pen}: its ways out with no lamp`).toEqual([])
      if (whole && its.length === 1) expect(slopes.filter((p) => distance(p, h!.gate.at) > 6 && lit(p)), `pen ${pit.pen}: a lamp by a gate that is shut`).toEqual([])
    }
  })

  it('are seen from wherever he stands in one, or from some steps on', () => {
    const { seen } = walksOf(level)
    for (const pit of pits) {
      const its = outs.filter((o) => o.pen === pit.pen), on: Vec2[] = [], off: Vec2[] = []
      for (let x = pit.box.min.x + 2; x < pit.box.max.x - 1; x += 4) for (let z = pit.box.min.z + 2; z < pit.box.max.z - 1; z += 4) {
        const at = { x, z }, y = groundAt(level, at)
        if (isReached(level, seen, { ...at, y }, 0.5)) (its.some((o) => clear(level, { ...at, y: y + 1.6 }, { ...o.glass, y: groundAt(level, o.post) + o.high })) ? on : off).push(at)
      }
      if (on.length + off.length === 0) continue
      expect(on.length / (on.length + off.length), `pen ${pit.pen}: the share of its floor`).toBeGreaterThan(0.3)
      for (const p of off) expect(Math.min(...on.map((q) => distance(p, q))), `pen ${pit.pen}: from ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBeLessThan(32)
    }
  }, 120_000)
})

it('the small door in a great gate has one as well, and the round door of that pen keeps its own', () => {
  const act = firstWith(5, (n) => { const night = legTo(isleWith(() => true, 10, n, { keepers: 'tunnel' }), 'landing'); return night.level.rooms![0]!.pens.some((h) => h.front !== undefined) ? night : null }, 6), { level } = act, outs = level.land!.outs!
  for (const h of level.rooms![0]!.pens) if (h.front !== undefined) for (const way of [h.front, h.gate]) {
    const its = outs.filter((o) => o.pen === h.pen && distance(o.glass, way.at) < 4)
    expect(its.length, `pen ${h.pen}`).toBeGreaterThan(0)
    // On the pen's side of it, where he stands who looks for the way out.
    expect(its.some((o) => distance(o.glass, way === h.front ? way.inside : way.at) < 3)).toBe(true)
  }
}, 120_000)
