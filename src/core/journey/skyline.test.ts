/** R381 (playtest day-3, 250): from a road he sees what he built, each where it stands behind its area's gate, and nothing of it is there for anybody to walk into. */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { cutArea } from '../areas/night.ts'
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { wayLevelOf } from '../breach/mapNight.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { SKYLINE } from '../data/skyline.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { skylineLamps } from '../view/skylineView.ts'
import { roadFrom, startJourney } from './areas.ts'
import { layLeg } from './legs.ts'
import { metresOf, pointAlong } from './roadLine.ts'
import { roadNight } from './road.ts'
import { offRoad, skylineOf, standsHigher, standsIn } from './skyline.ts'

let isle: Isle, act: BreachAct
beforeAll(() => {
  isle = playIsle(8, landingZoo(8), 'sensible', 22, { breeds: 'none' }).isle
  const j: Journey = { ...startJourney(isle), done: ['landing'] }
  act = layLeg(isle, { ...j, leg: { kind: 'road', road: roadFrom(isle, j) } })
}, 240_000)

describe('his skyline from a road', () => {
  it('each of his houses stands as far behind the gate of its area as it does on the area\'s own ground, unless that is on the road', () => {
    const road = act.level.road!, sky = act.level.skyline!
    let stands = 0, left = 0
    for (const e of road.ends) {
      const area = e.to === null ? road.spec.from : e.to
      if (area === 'town') continue
      const cut = cutArea(isle, area)!, gate = wayLevelOf(cut.act).town.gate.at
      for (const s of (cut.act.park.stands ?? []).filter((x) => x.walls === 'rooms' && x.highM >= 10)) {
        const off = distance({ x: (s.x + s.w / 2) * M, z: (s.y + s.d / 2) * M }, gate)
        if (sky.blocks.some((b) => Math.abs(distance(b.at, e.at) - off) < 0.01)) stands++; else left++
      }
    }
    expect(stands).toBeGreaterThan(left)
    expect(sky.lights.some((l) => l.window)).toBe(true)
  })

  // 575 (day-6, 2026-12-27, driving to the stables: "huge black wedges stand over the road, and when I drive into one everything is black"): a rock of the cliffs, 14 m wide, 4 m off the road's middle.
  it('nothing of it stands on the road or close by, from whichever of his areas he comes', () => {
    const j = startJourney(isle), seen: string[] = []
    for (const from of j.areas) {
      const road = roadNight(roadFrom(isle, { ...j, seen: [from], done: [from], leg: { kind: 'area', area: from } }), cutArea(isle, from)!.act).level.road!, sky = skylineOf(isle, road)
      for (const b of sky.blocks) if (offRoad(road, b.at) - Math.max(...b.half) < SKYLINE.clear) seen.push(`${b.top} ${from}`)
      for (const { a, b } of sky.bars) if (offRoad(road, { x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2 }) < SKYLINE.clear) seen.push(`bar ${from}`)
      for (const { at: [x, , z] } of sky.lights) if (offRoad(road, { x, z }) < SKYLINE.clear) seen.push(`light ${from}`)
      expect(sky.blocks.length, from).toBeGreaterThan(3)
    }
    expect(seen).toEqual([])
  }, 240_000)

  it('is for the eye alone: the road under it is the road without it', () => {
    const { skyline: _s, passing: _p, ...level } = act.level, first = cutArea(isle, 'landing')!
    const { passing: _q, ...bare } = roadNight(act.level.road!.spec, first.act).level
    expect(level.geometry.colliders).toEqual(bare.geometry.colliders)
    expect(act.ground).toBe(roadNight(act.level.road!.spec, first.act).ground)
  }, 60_000)

  it('its lights are seen past what stands near him and not through it, and a night from before has none', () => {
    const line = act.level.road!.lines[0]!, seen = Array.from({ length: 12 }, (_, i) => pointAlong(line, (metresOf(line) * (i + 1)) / 13).at).map((p) => skylineLamps(act.level, { ...p, y: groundAt(act.level, p) + 1.68 }).length)
    expect(Math.max(...seen)).toBeGreaterThan(2)
    expect(Math.min(...seen)).toBeLessThan(act.level.skyline!.lights.length)
    // Low down behind a bank he sees fewer than from over it.
    const at = pointAlong(line, 100).at, y = groundAt(act.level, at)
    expect(skylineLamps(act.level, { ...at, y: y + 30 }).length).toBeGreaterThanOrEqual(skylineLamps(act.level, { ...at, y: y + 0.4 }).length)
    const { skyline: _s, ...before } = act.level
    expect(skylineLamps(before, { ...at, y })).toEqual([])
  })

  it('what he walks towards grows all the way, and is still seen from afar (603)', () => {
    const toEye = (far: number): number => standsHigher(far) / far, ways = Array.from({ length: 21 }, (_, i) => 100 + i * 50)
    ways.slice(1).forEach((far, i) => expect(toEye(ways[i]!) / toEye(far)).toBeGreaterThan(1.02))
    expect(toEye(230) / toEye(506)).toBeGreaterThan(1.4)
    expect(standsHigher(SKYLINE.far)).toBeGreaterThan(2)
    expect(standsHigher(SKYLINE.as)).toBe(1)
  })

  it('a coaster stands with its rails all round and as high as an area\'s night has it; a gondola with its towers and the cable between', () => {
    const path = Array.from({ length: 80 }, (_, i) => ({ x: 200 + 80 * Math.cos(i / 12.73), z: 200 + 60 * Math.sin(i / 12.73), y: i === 20 ? 40 : 10, m: i * 6 }))
    const raw = standsIn({ views: [], coasters: [{ long: 480, path } as never], own: { pieces: [], cells: [], lines: [{ ring: false, posts: [{ what: 'station', x: 10, z: 10 }, { what: 'high', x: 80, z: 10 }, { what: 'station', x: 150, z: 10 }] } as never] } }, 1)
    const tops = raw.bars.flatMap((b) => [b.a[1], b.b[1]])
    expect(raw.bars.filter((b) => b.thick === SKYLINE.rails.thick)).toHaveLength(Math.round(480 / SKYLINE.rails.every))
    expect(Math.max(...tops)).toBeLessThanOrEqual(40 * SKYLINE.high.coaster + 1e-9)
    // Three towers and two spans of four lengths.
    expect(raw.bars.filter((b) => b.thick === SKYLINE.cable.thick)).toHaveLength(8)
    expect(raw.lights).toHaveLength(2)
  })
})
