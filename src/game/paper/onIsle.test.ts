/** 152 (playtest far-5, steps 2839, 2864, 2891): "it said I was at the side road when I was 150 m west of it". The ring on the island's sheet may be wide, never wrong. */
import { describe, expect, it } from 'vitest'
import { firstBearings } from '../../core/breach/mapNight.ts'
import { BEARINGS } from '../../core/data/mapNight.ts'
import { distance, type Vec2 } from '../../core/geom/vec2.ts'
import { ROAD_GROUND, roadLies } from '../../core/journey/roadLies.ts'
import { metresOf, offLine, pointAlong } from '../../core/journey/roadLine.ts'
import { isleSheetOf } from '../../core/paper/isle.ts'
import { crosses, together } from '../../core/paper/onIsle.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import type { HeartId } from '../../core/data/areas.ts'
import { AT, ZONES } from '../../core/testing/zonesThere.ts'
import { gateToGate, guessOnIsle, ISLE_SHAPE, onIsland } from './island.ts'

const areas = [AT.landing, AT.stables, AT.high, AT.hatchery] as const
const sheet = isleSheetOf({ areas, owns: areas, zones: ZONES })
/** Where a road of that night lies. */
const liesOf = (seed: number, from: HeartId, to: readonly HeartId[]) => roadLies({ seed: seed * 16 + 2, from, to, zones: ZONES } as unknown as RoadSpec)
/** The place of the island his ring has its middle on. */
const metres = (g: { readonly x: number; readonly y: number }): Vec2 => onIsland([g.x, g.y])

describe('the pencilled ring on the island’s sheet', () => {
  it.each([1, 7, 13, 24])('holds the place he stands on, however lost he is and on whichever arm the pen has him (island %i)', (seed) => {
    const from = AT.stables, arms = [AT.high, AT.hatchery] as const, lies = liesOf(seed, from, arms)
    const drawn = (at: Vec2, share: number, angle: number, radius: number) =>
      guessOnIsle({ sheet, done: [], came: ['landing', from], on: true, pen: { from, to: arms, lines: lies.lines, fork: lies.fork, prints: lies.prints!, at, radius, share, angle, yaw: 0, halfAngle: firstBearings(seed).fanDegrees } })!
    const place = (at: Vec2): Vec2 => metres(drawn(at, 0, 0, 0))
    // Where the arms part is where the printed ones do, and each comes in at its own gate.
    const printed = arms.map((to) => gateToGate(sheet, from, to))
    expect(distance(place(lies.fork!), pointAlong(printed[0]!, together(printed)).at)).toBeLessThan(40)
    for (const [i, line] of printed.entries()) expect(distance(place(lies.lines[i]!.at(-1)!), line.at(-1)!)).toBeLessThan(5)
    for (const line of lies.lines) for (let s = 0; s <= metresOf(line); s += 30) for (const aside of [-40, 0, 40]) {
      const { at: on, along } = pointAlong(line, s), at = { x: on.x - along.z * aside, z: on.z + along.x * aside }
      for (let k = 0; k < 8; k++) {
        const g = drawn(at, BEARINGS.truthMost, (k * Math.PI) / 4, BEARINGS.loosest.circleMetres)
        expect(distance(metres(g), place(at))).toBeLessThanOrEqual(g.r / ISLE_SHAPE.k + 1e-6)
      }
    }
  })
})

/** R386 (playtest far-7, 2414 to 2504): "the ring sits still at the hatchery gate while I walk 100 m and more, and its arrow points another way each time ... So the paper LIES when I am lost, and I had trusted it". */
describe('the ring on the island’s sheet, off the road', () => {
  const roads = [1, 2, 3, 4, 5, 6].flatMap((seed) => ([[AT.stables, [AT.high, AT.hatchery]], [AT.landing, [AT.hatchery, AT.stables, AT.high]], [AT.high, [AT.stables]]] as const).map(([from, to]) => ({ from, to, lies: liesOf(seed, from, to) })))
  const show = ({ from, to, lies }: (typeof roads)[number], at: Vec2, yaw = 0) => guessOnIsle({ sheet, done: [], came: [from], on: true, pen: { from, to, lines: lies.lines, fork: lies.fork, prints: lies.prints!, at, radius: 0, share: 0, angle: 0, yaw, halfAngle: 0.3 } })!
  /** Walks of forty metres that set out from every road straight off it, to either hand, as far as the ground goes, and not over to an arm the print runs together with it, where the land is shut (landEnds.ts). */
  const walks = roads.flatMap((road) => road.lies.lines.flatMap((line, arm) => Array.from({ length: 12 }, (_, i) => pointAlong(line, 30 + ((metresOf(line) - 60) * i) / 11)).flatMap(({ at, along }) => [1, -1].map((hand) => {
    const u = { x: -along.z * hand, z: along.x * hand }, step = (m: number): Vec2 => ({ x: at.x + u.x * m, z: at.z + u.z * m })
    return { road, line, arm, u, step }
  })))).filter(({ step }) => [10, 50].every((m) => step(m).x > ROAD_GROUND.min.x && step(m).x < ROAD_GROUND.max.x && step(m).z > ROAD_GROUND.min.z && step(m).z < ROAD_GROUND.max.z))
    .filter(({ road, arm, step }) => {
      const off = road.lies.lines.map((l) => offLine(l, step(50)).d), near = off.indexOf(Math.min(...off))
      return near === arm || crosses(road.to.map((to) => gateToGate(sheet, road.from, to)), Math.min(near, arm), Math.max(near, arm))
    })

  it('goes off it about as fast as it does along it, and never jumps', () => {
    const fast = walks.map(({ road, step }) => {
      const went = (a: Vec2, b: Vec2): number => distance(metres(show(road, a)), metres(show(road, b)))
      // On the road itself it goes up to 42 in two metres, where the sheet runs twenty to one of the ground's (40 here till 2027-01-01).
      for (let m = 10; m < 50; m += 2) expect(went(step(m), step(m + 2))).toBeLessThan(50)
      return went(step(10), step(50)) / 40
    }).sort((a, b) => a - b)
    // A road of the night is a third to a half of the printed one. Until 2026-12-26 half of these walks went little faster on the paper than on the ground.
    expect(fast[Math.floor(fast.length / 2)]).toBeGreaterThan(1.5)
    expect(fast[Math.floor(fast.length * 0.1)]).toBeGreaterThan(0.8)
  })

  it('points the way he goes, and says when the print has no word for where he is', () => {
    const wrong = walks.map(({ road, u, step }) => {
      const yaw = Math.atan2(-u.x, -u.z), a = metres(show(road, step(14))), b = metres(show(road, step(46))), g = show(road, step(30), yaw)
      const off = Math.atan2(b.z - a.z, b.x - a.x) - g.facing
      return Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))
    }).sort((a, b) => a - b)
    expect(wrong[Math.floor(wrong.length * 0.9)]).toBeLessThan(Math.PI / 5)
    for (const { road, line } of walks) expect(show(road, pointAlong(line, 60).at).says).toBeUndefined()
    const said = walks.filter(({ road, step }) => show(road, step(50)).says !== undefined).length
    expect(said / walks.length).toBeGreaterThan(0.6)
  })

  // 2027-01-01, a player on the way from the gate to a side road: "he turns right and his arrow turns left". On 722 of 4,060 places one can walk on by that road the sheet lay mirrored under him.
  it('lies the right way up under him wherever he walks within sixty-five metres of a road: who turns right sees his arrow turn right', () => {
    let places = 0
    for (const road of roads) {
      const at = (x: number, z: number): Vec2 => metres(show(road, { x, z })), { min, max } = ROAD_GROUND
      for (let x = min.x + 7; x < max.x; x += 21) for (let z = min.z + 7; z < max.z; z += 21) {
        if (Math.min(...road.lies.lines.map((l) => offLine(l, { x, z }).d)) > 65) continue
        places++
        const [e, w, s, n] = [at(x + 0.1, z), at(x - 0.1, z), at(x, z + 0.1), at(x, z - 0.1)]
        expect((e.x - w.x) * (s.z - n.z) - (e.z - w.z) * (s.x - n.x), `mirrored at ${x},${z} by a road from ${road.from}`).toBeGreaterThan(0)
        const turns = (yaw: number): number => { const d = show(road, { x, z }, yaw - 0.3).facing - show(road, { x, z }, yaw).facing; return Math.atan2(Math.sin(d), Math.cos(d)) }
        for (const yaw of [0, 2, 4]) expect(turns(yaw), `his arrow as he turns right at ${x},${z}`).toBeGreaterThan(0)
      }
    }
    expect(places).toBeGreaterThan(2000)
  })

  // 616 (playtest far-11: "off the road the ring is wide: honest, but it cost me 40 s").
  it('is drawn in at a thing he can name, however far off the road it lies', () => {
    const at = (road: (typeof roads)[number], p: Vec2, knows: boolean) => guessOnIsle({ sheet, done: [], came: [road.from], on: true, pen: { from: road.from, to: road.to, lines: road.lies.lines, fork: road.lies.fork, at: p, radius: 0, share: 0, angle: 0, yaw: 0, halfAngle: 0.3, ...(knows ? { knows: true as const } : {}) } })!
    for (const { road, line, step } of walks) {
      const [far, by] = [at(road, step(50), false), at(road, step(50), true)]
      expect(by.r).toBeLessThanOrEqual(far.r)
      expect(by.r).toBeCloseTo(at(road, pointAlong(line, 60).at, false).r, 0)
      expect(by.says).toBeUndefined()
    }
    expect(walks.filter(({ road, step }) => at(road, step(50), false).r > at(road, step(50), true).r * 1.5).length / walks.length).toBeGreaterThan(0.3)
  })
})
