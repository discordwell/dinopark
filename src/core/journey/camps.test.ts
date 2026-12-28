/**
 * R432 (playtest day-6, on its own road by night: "PEOPLE WERE OUT ALONG MY ROAD HAVING A GOOD NIGHT WHEN IT BEGAN ... I never once wondered who sits by the road at half past six"): what the night finds of them lies
 * where they sit by day, whichever way he goes.
 */
import { describe, expect, it } from 'vitest'
import type { CampKind, Goal, RoadSpec } from '../../contract/journey.ts'
import { STILL_KINDS } from '../../contract/journey.ts'
import { kindOf, type HeartId } from '../data/areas.ts'
import { AT_LIGHTS, ROAD_LIES } from '../data/journey.ts'
import { landmarksOn } from '../squares/marks.ts'
import { waysOn } from '../areas/state.ts'
import { MANY_ISLES, byOpenRoad, onZones } from '../testing/manyOfAKind.ts'
import { distance } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { stillsFor } from './atLights.ts'
import { findEntities, findMoments } from '../view/findsView.ts'
import { campsOf, campsOn } from './camps.ts'
import { roadNight } from './road.ts'
import { offLine } from './roadLine.ts'

const THEIRS: readonly CampKind[] = ['kettle', 'gramophone', 'easel', 'kite']
const from = oneNight('compact')
/** The roads of a night that goes through these areas in this order. */
const roadsOf = (seed: number, order: readonly HeartId[]): RoadSpec[] => order.map((a, i): RoadSpec => {
  const left = order.slice(i + 1), to: readonly Goal[] = left.length ? left : ['town']
  return { seed: seed * 16 + i + 1, zones: ZONES, from: a, to, late: i, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [], camps: campsOn(order, a, to) }
})

describe('who has which place', () => {
  it('is somebody before every gate the night comes to after the first, no two alike, and the child before the town', () => {
    const his = ZONES.map((z) => z.id)
    for (const a of his) for (const b of his) for (const c of his) {
      if (new Set(['landing', a, b, c]).size < 4) continue
      const camps = campsOf(['landing', a, b, c])
      expect(camps.map((x) => x.kind).sort(), `${a} ${b} ${c}`).toEqual([...THEIRS].sort())
      expect(camps.map((x) => x.by).sort()).toEqual([a, b, c, 'town'].sort())
      expect(camps.find((x) => x.by === 'town')!.kind).toBe('kite')
      // It hangs on which areas there are, and not on which he cares for more.
      expect(campsOf(['landing', c, a, b])).toEqual(camps)
    }
  })
  it('is the first area’s too, by the gate he only leaves, while there is somebody left over', () => {
    const three = campsOf(['landing', AT.stables, AT.high])
    expect(three.map((c) => c.by).sort()).toEqual([AT.high, 'landing', AT.stables, 'town'].sort())
    expect(three.map((c) => c.kind).sort()).toEqual([...THEIRS].sort())
    expect(campsOf(['landing']).map((c) => c.by)).toEqual(['landing', 'town'])
    expect(campsOf(['landing', AT.stables, AT.high, AT.hatchery]).some((c) => c.by === 'landing')).toBe(false)
  })
  it('is by its area’s own tall thing by day, beside the road and on no area’s ground', () => {
    for (const ways of MANY_ISLES.map(waysOn)) for (const id of [...byOpenRoad(ways), 'town' as const]) {
      const { x, z } = ways.sits(id), mark = landmarksOn(ways).filter((l) => (id === 'town' ? l.what === 'garden' : l.of === kindOf(id))).reduce((a, b) => (distance(b, { x, z }) < distance(a, { x, z }) ? b : a))
      expect(distance(mark, { x, z }), `${id}: metres to it`).toBeLessThan(30)
      expect(distance(mark, { x, z }), `${id}: metres to it`).toBeGreaterThan(12)
      const off = Math.min(...ways.roads.map((l) => offLine(l.line, { x, z }).d))
      expect(off, `${id}: metres off the road`).toBeGreaterThan(11)
      expect(off, `${id}: metres off the road`).toBeLessThan(id === 'town' ? 40 : 26)
      expect(onZones(ways, { x, z }, 4), `${id} on somebody's ground`).toBe(false)
    }
  })
})

// Nights on which there is room by each of those things. Where there is none it is at the light nearest the gate (atLights.ts): on island 7 since R437 laid its road to the town anew, two planters and a thicket
// stand on one hand of the ribs before that gate and a ditch runs on the other.
describe.each([[2, ['landing', AT.stables, AT.high, AT.hatchery]], [15, ['landing', AT.safari, AT.aviary, AT.woods]], [8, ['landing', AT.townroad]]] as const)('the night of island %i', (seed, order) => {
  const roads = roadsOf(seed, order), met = new Map<CampKind, Goal[]>()
  roads.forEach((spec, n) => {
    const act = roadNight(spec, from), { level } = act, { ends, lines } = level.road!
    it(`has somebody’s on road ${n + 1}, by the gate he comes to and by the one he comes from`, () => {
      const next = spec.to.length === 1 ? spec.to[0]! : order[n + 1]!
      expect(spec.camps!.map((c) => c.by)).toContain(next)
      expect(spec.camps!.some((c) => c.by === spec.from)).toBe(campsOf(order).some((c) => c.by === spec.from))
    })
    it(`has what he left behind on road ${n + 1} come to its end: it stands there and is not heard, and nothing of it stops as he comes`, () => {
      const i = level.finds!.findIndex((f) => f.over === true), left = n > 0 && campsOf(order).some((c) => c.by === spec.from)
      expect(i >= 0).toBe(left)
      if (!left) return
      const f = level.finds![i]!, b = { ...act.breach, tick: 900 as typeof act.breach.tick, player: { ...act.breach.player, at: { x: f.at.x + 1, z: f.at.z }, underground: null } }
      expect(distance(f.at, ends[0]!.at)).toBeLessThan(150)
      expect(findEntities(level, b).find((e) => e.key === `find:${i}:still`)).toMatchObject({ variant: 2 * STILL_KINDS.indexOf(f.kind as CampKind) + 1, clip: 'dead' })
      for (let t = 0; t < 12; t += 0.05) expect(findMoments(level, b, t).filter((m) => m.key.startsWith(`find:${i}:`))).toEqual([])
    })
    it(`has each of theirs on road ${n + 1} at the tall thing next to its gate, and nobody else’s of that kind`, () => {
      const finds = level.finds!.filter((f) => (THEIRS as readonly string[]).includes(f.kind))
      expect(finds.map((f) => f.kind).sort()).toEqual(spec.camps!.map((c) => c.kind).sort())
      for (const { kind, by } of spec.camps!) {
        const f = finds.find((x) => x.kind === kind)!, arm = Math.max(0, spec.to.indexOf(by)), gate = (by === spec.from ? ends[0]! : ends.find((e) => e.to === by)!).at, marks = level.land!.stands.filter((s) => s.kind === 'mark' && offLine(lines[arm]!, s.at).d < 16)
        const last = marks.reduce((a, b) => (distance(b.at, gate) < distance(a.at, gate) ? b : a))
        expect(distance(f.at, last.at), `${kind} before ${by}: metres to the last tall thing`).toBeLessThan(last.radius + 6)
        expect(offLine(lines[arm]!, f.at).d, 'beside the road').toBeGreaterThan(ROAD_LIES.half)
        expect(offLine(lines[arm]!, f.at).d).toBeLessThan(16)
        if (by === (spec.to.length === 1 ? spec.to[0] : order[n + 1]) || (n === 0 && by === spec.from)) met.set(kind, [...(met.get(kind) ?? []), by])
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
  const { camps: _, ...old } = roadsOf(2, ['landing', AT.stables, AT.high, AT.hatchery])[1]!, finds = roadNight(old, from).level.finds!
  expect(stillsFor(old)).toHaveLength(AT_LIGHTS.stills)
  expect(finds.map((f) => f.kind).filter((k) => (STILL_KINDS as readonly string[]).includes(k)).sort()).toEqual([...stillsFor(old)].sort())
}, 60_000)
