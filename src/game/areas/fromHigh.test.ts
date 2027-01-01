import { expect, it } from 'vitest'
import type { WebGLRenderer } from 'three'
import { HighCut } from '../../assets/looks/brochure/areas/high/cut.ts'
import { zoneFromHigh } from '../../assets/looks/brochure/areas/high/zone.ts'
import { zonesOn } from '../../core/areas/state.ts'
import { SQUARE_M, areaSpec, kindOf } from '../../core/data/areas.ts'
import { colOf, rowOf } from '../../core/data/squares.ts'
import { groundOf } from '../../core/squares/ground.ts'
import { isleWith } from '../../core/testing/isleWith.ts'
import { createFromHigh, planOf } from './fromHigh.ts'
import { roadsOn } from './isleLand.ts'

const isle = isleWith((i) => i.areas.length >= 6 && i.areas.some((a) => kindOf(a.id) === 'aviary'), 12, 1)

it('draws every zone on its own squares, and whoever lives there in the pen that is his', () => {
  for (const a of isle.areas) {
    const plan = planOf(isle, a), m = new HighCut(), s = areaSpec(a.id), squares = zonesOn(isle).find((z) => z.id === a.id)!.squares
    zoneFromHigh(m, plan)
    const { solid } = m.finish(), at = solid.getAttribute('position'), root = solid.getAttribute('root')
    // A foot on the line between two squares of his is on both: asked for more than the one and less than the other, a tree that stood there was off his land (islands 1 to 7, 2027-01-01).
    // What grows stands with its foot on his land; of all else no more hangs over its edge than near by (areasScene.ts OVER_EDGE).
    const on = (x: number, z: number, over: number): boolean => squares.some((q) => x >= colOf(q) * SQUARE_M - s.x - over && x <= (colOf(q) + 1) * SQUARE_M - s.x + over && z >= rowOf(q) * SQUARE_M - s.z - over && z <= (rowOf(q) + 1) * SQUARE_M - s.z + over)
    let off = 0
    for (let i = 0; i < at.count; i++) { const stands = root.getZ(i) !== 1, x = stands ? root.getX(i) : at.getX(i), z = stands ? root.getY(i) : at.getZ(i); if ((stands || at.getY(i) < 3) && !on(x, z, stands ? 0 : 30)) off++ }
    expect(off, a.id).toBe(0)
    for (const p of a.site.pens) expect(plan.pens.some((q) => q.who === p.species && q.x === (p.corner % 30) * 24 && q.z === Math.floor(p.corner / 30) * 24), p.name).toBe(true)
    expect(at.count / 3, a.id).toBeLessThan(7000)
  }
})

it('is all there or not at all where he rests, whatever height that is, and not there while something in his hand goes down on the ground', () => {
  const high = createFromHigh({} as WebGLRenderer), ground = groundOf(isle.seed), frame = (half: number, near = false, n = 40): number => { for (let i = 0; i < n; i++) high.frame({ isle, half, seconds: 1 / 30, near, ground, roads: roadsOn(isle), tin: undefined, key: '', alarm: null, time: i / 30, guests: new Map() }); return high.there }
  for (let half = 250; half < 1100; half += 13) expect([0, 1], `${half} m`).toContain(frame(half))
  expect(frame(300)).toBe(0)
  expect(frame(1000)).toBe(1)
  // On the way it is half there: nobody sees a jump.
  const way = Array.from({ length: 30 }, (_, i) => frame(450 - 5 * i, false, 1))
  expect(Math.max(...way.slice(1).map((v, i) => Math.abs(v - way[i]!)))).toBeLessThan(0.13)
  expect(frame(440, true)).toBe(0)
  high.dispose()
})

it('leaves a zone he builds in from near as it is, and has it anew as he goes up', () => {
  const high = createFromHigh({} as WebGLRenderer), ground = groundOf(isle.seed), frame = (areas: typeof isle.areas, half: number, n = 1): Set<string> => { for (let i = 0; i < n; i++) high.frame({ isle: { areas }, half, seconds: 1 / 30, near: false, ground, roads: roadsOn(isle), tin: undefined, key: '', alarm: null, time: 0, guests: new Map() }); return new Set(high.root.children.map((o) => o.uuid)) }
  const first = frame(isle.areas, 120, 30), built = isle.areas.map((a, i) => (i ? a : { ...a, site: { ...a.site, pens: a.site.pens.slice(1) } }))
  expect(frame(built, 120, 5)).toEqual(first)
  expect([...frame(built, 260, 5)].filter((o) => !first.has(o)).length).toBe(1)
  high.dispose()
})
