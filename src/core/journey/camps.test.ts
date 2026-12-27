/**
 * R432 (playtest day-6, on its own road by night: "PEOPLE WERE OUT ALONG MY ROAD HAVING A GOOD NIGHT WHEN IT BEGAN ... I never once wondered who sits by the road at half past six"): what the night finds of them lies
 * where they sit by day, whichever way he goes.
 */
import { describe, expect, it } from 'vitest'
import type { CampKind, Goal, RoadSpec } from '../../contract/journey.ts'
import { STILL_KINDS } from '../../contract/journey.ts'
import { areaSpec, OURS, type HeartId } from '../data/areas.ts'
import { ISLE_ROADS } from '../data/isleRoads.ts'
import { AT_LIGHTS, ROAD_LIES } from '../data/journey.ts'
import { LANDMARKS, SITS } from '../data/landmarks.ts'
import { distance } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { stillsFor } from './atLights.ts'
import { campsOf, campsTo } from './camps.ts'
import { roadNight } from './road.ts'
import { offLine } from './roadLine.ts'

const THEIRS: readonly CampKind[] = ['kettle', 'gramophone', 'easel', 'kite']
const from = oneNight('compact')
/** The roads of a night that goes through these areas in this order. */
const roadsOf = (seed: number, order: readonly HeartId[]): RoadSpec[] => order.map((a, i): RoadSpec => {
  const left = order.slice(i + 1), to: readonly Goal[] = left.length ? left : ['town']
  return { seed: seed * 16 + i + 1, from: a, to, late: i, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [], camps: campsTo(order, to) }
})

describe('who has which place', () => {
  it('is somebody before every gate the night comes to after the first, no two alike, and the child before the town', () => {
    for (const a of OURS) for (const b of OURS) for (const c of OURS) {
      if (new Set(['landing', a, b, c]).size < 4) continue
      const camps = campsOf(['landing', a, b, c])
      expect(camps.map((x) => x.kind).sort(), `${a} ${b} ${c}`).toEqual([...THEIRS].sort())
      expect(camps.map((x) => x.by).sort()).toEqual([a, b, c, 'town'].sort())
      expect(camps.find((x) => x.by === 'town')!.kind).toBe('kite')
      // It hangs on which areas there are, and not on which he cares for more.
      expect(campsOf(['landing', c, a, b])).toEqual(camps)
    }
  })
  it('is by its area’s own tall thing by day, beside the road and on no area’s ground', () => {
    for (const [id, [x, z]] of Object.entries(SITS)) {
      const mark = LANDMARKS.find((l) => (id === 'town' ? l.what === 'garden' : l.of === id))!
      expect(distance(mark, { x, z }), `${id}: metres to it`).toBeLessThan(30)
      expect(distance(mark, { x, z }), `${id}: metres to it`).toBeGreaterThan(12)
      const off = Math.min(...ISLE_ROADS.map((l) => offLine(l.map(([u, v]) => ({ x: u, z: v })), { x, z }).d))
      expect(off, `${id}: metres off the road`).toBeGreaterThan(11)
      expect(off, `${id}: metres off the road`).toBeLessThan(17)
      for (const a of OURS) { const s = areaSpec(a); expect(x > s.x - 4 && x < s.x + 724 && z > s.z - 4 && z < s.z + 484, `${id} on ${a}`).toBe(false) }
    }
  })
})

describe.each([[2, ['landing', 'stables', 'high', 'hatchery']], [15, ['landing', 'safari', 'aviary', 'woods']], [7, ['landing', 'townroad']]] as const)('the night of island %i', (seed, order) => {
  const roads = roadsOf(seed, order), met = new Map<CampKind, Goal[]>()
  roads.forEach((spec, n) => {
    const { level } = roadNight(spec, from), { ends, lines } = level.road!
    it(`has each of theirs on road ${n + 1} at the last tall thing before its gate, and nobody else’s of that kind`, () => {
      const finds = level.finds!.filter((f) => (THEIRS as readonly string[]).includes(f.kind))
      expect(finds.map((f) => f.kind).sort()).toEqual(spec.camps!.map((c) => c.kind).sort())
      for (const { kind, by } of spec.camps!) {
        const f = finds.find((x) => x.kind === kind)!, arm = spec.to.indexOf(by), gate = ends.find((e) => e.to === by)!.at, marks = level.land!.stands.filter((s) => s.kind === 'mark' && offLine(lines[arm]!, s.at).d < 16)
        const last = marks.reduce((a, b) => (distance(b.at, gate) < distance(a.at, gate) ? b : a))
        expect(distance(f.at, last.at), `${kind} before ${by}: metres to the last tall thing`).toBeLessThan(last.radius + 6)
        expect(offLine(lines[arm]!, f.at).d, 'beside the road').toBeGreaterThan(ROAD_LIES.half)
        expect(offLine(lines[arm]!, f.at).d).toBeLessThan(16)
        if (by === (spec.to.length === 1 ? spec.to[0] : order[n + 1])) met.set(kind, [...(met.get(kind) ?? []), by])
      }
    }, 60_000)
  })
  it('brings him by every one of them once', () => {
    expect([...met.values()].every((all) => all.length === 1)).toBe(true)
    expect([...met.keys()].sort()).toEqual(campsOf(order).map((c) => c.kind).sort())
  })
})

it('what is nobody’s is never one of theirs, and not on two roads running', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const nth of [1, 2, 3]) {
    const [a, b] = [nth, nth + 1].map((n) => stillsFor({ seed: seed * 16 + n, camps: [] })) as [readonly string[], readonly string[]]
    expect(new Set(a).size).toBe(AT_LIGHTS.nobodys)
    expect(a.filter((k) => b.includes(k) || (THEIRS as readonly string[]).includes(k))).toEqual([])
  }
})

it('a road of a night begun before them is as it was', () => {
  const { camps: _, ...old } = roadsOf(2, ['landing', 'stables', 'high', 'hatchery'])[1]!, finds = roadNight(old, from).level.finds!
  expect(stillsFor(old)).toHaveLength(AT_LIGHTS.stills)
  expect(finds.map((f) => f.kind).filter((k) => (STILL_KINDS as readonly string[]).includes(k)).sort()).toEqual([...stillsFor(old)].sort())
}, 60_000)
