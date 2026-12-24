/**
 * What a player has to find by looking and listening, with no arrow and no mark (docs/play/one-1 to one-4, 2026-12-23): a signpost's words, a
 * hatch in the dark of its pen, a way up out of a keepers' cut, an edge before the foot goes over it, and which keepers' room this is.
 * On the three test parks and one island.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { LandLevel } from '../../contract/land.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { LAND, SIGNPOST } from '../data/land.ts'
import { SPECIES } from '../data/species.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { islandNight } from '../island/night.ts'
import { goesUp, groundOf, insideRim, outOfBox, sampleAt, sideOf } from '../land/ground.ts'
import { along } from '../land/place/cuts.ts'
import { SIDES } from '../land/place/site.ts'
import { newRisk } from '../park/newPark.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { referenceIsland } from '../testing/islands.ts'
import { oneNight } from '../testing/oneNight.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { fromCheckpoint } from '../scripted/roomBot.ts'
import { breachScenery, breachView } from './firstPersonView.ts'
import { dressesOf } from './roomDress.ts'

const island = (): BreachAct => {
  const game = referenceIsland('thin')
  return withOneNight(atTheDoor(cutAt({ version: 1, act: 'build', seed: game.seed as Seed, park: islandNight(game.island).state, risk: newRisk(), round: 'seriesA' }).act))
}
const nights = [...REFERENCE_PARK_NAMES.map((name) => ({ name: name as string, act: oneNight(name) })), { name: 'an island', act: island() }]

describe.each(nights)('on $name', ({ act }) => {
  const { level } = act
  const land = level.land as LandLevel
  const paper = level.paper!
  const g = groundOf(land)
  const out = fromCheckpoint(act).act
  /** You at a place, every animal dead. */
  const at = (p: Vec2, yaw = 0): BreachAct => {
    const { feet: _f, fell: _d, ...player } = out.breach.player
    return { ...out, breach: { ...out.breach, actors: out.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...player, at: p, yaw, pitch: 0, inside: null, underground: null, stance: 'walk', feet: groundAt(level, p) } } }
  }

  it('every signpost names places as the map prints them, and points each board at its own', () => {
    const { signposts, entities } = breachScenery(level, act.park)
    expect(signposts!.length).toBe(land.things.filter((t) => t.asset === 'prop.sign.pip').length)
    // The day's sign, whose boards are an arrow and a pale strip, stands nowhere.
    expect(entities.filter((e) => e.asset === 'prop.sign.pip')).toEqual([])
    const place = new Map<string, Vec2>([
      ...paper.pens.flatMap((p): [string, Vec2][] => (p.name === null ? [] : [[p.name, p.front?.at ?? p.cells[0]!]])),
      ...paper.places.flatMap((p): [string, Vec2][] => (p.kind === 'airfield' ? [['Airfield', p.at]] : p.kind === 'townGate' ? [['Town gate', p.at]] : [])),
    ])
    for (const s of signposts!) {
      const by = (text: string): number => distance(place.get(text)!, s.at)
      for (const text of ['Airfield', 'Town gate']) if (by(text) > SIGNPOST.hereMetres) expect(s.boards.map((b) => b.text)).toContain(text)
      for (const b of s.boards) {
        const to = place.get(b.text)!
        expect(to, b.text).toBeDefined()
        const off = Math.abs(((b.to - Math.atan2(to.x - s.at.x, to.z - s.at.z) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI)
        // A pen with no deck is pointed at by its middle, its first cell being what this test knows of it.
        expect(off, `${b.text} from ${s.at.x},${s.at.z}`).toBeLessThan(paper.pens.some((p) => p.name === b.text && p.front === null) ? 0.9 : 0.01)
      }
    }
  })

  it('every hatch has a lamp of its own burning over it, brighter than the bed beside it', () => {
    for (const h of level.rooms!.flatMap((r) => r.hatches)) {
      const { lamps } = breachView(at({ x: h.at.x + 12, z: h.at.z + 9 }), [])
      const near = (p: Vec2, by: number) => lamps.filter((l) => l.on && distance(l.at, p) < by)
      const own = near(h.at, 2).filter((l) => l.key.startsWith('lamp:hatch:'))
      expect(own.length, `pen ${h.pen}`).toBe(1)
      if (h.bed !== undefined) for (const bed of near(h.bed, 0.5)) expect(bed.light!.power).toBeLessThan(own[0]!.light!.power / 2)
    }
  })

  it('nowhere in a keepers’ road, yard or court is a player far from a way up', () => {
    const { min } = land.bounds
    const inPen = (x: number, z: number): boolean => land.pits.some((p) => p.pen !== undefined && outOfBox(p.box, 0, x, z) < 0)
    const steps = new Int32Array(g.cols * g.rows).fill(-1)
    const queue: number[] = []
    for (const w of land.ways) if (goesUp(w)) {
      const k = Math.round(w.at[0]![1] - min.z) * g.cols + Math.round(w.at[0]![0] - min.x)
      steps[k] = 0
      queue.push(k)
    }
    // A metre at a time, four ways: up to 1.4 times as far as he walks.
    for (let i = 0; i < queue.length; i++) for (const by of [1, -1, g.cols, -g.cols]) {
      const n = queue[i]! + by
      if (steps[n] !== -1 || g.out[n]! >= 0 || inPen(min.x + (n % g.cols), min.z + Math.floor(n / g.cols))) continue
      steps[n] = steps[queue[i]!]! + 1
      queue.push(n)
    }
    expect(Math.max(0, ...queue.map((k) => steps[k]!))).toBeLessThan(55)
    // Each of them lit, whatever else is dark.
    const up = land.ways.filter(goesUp)
    for (const w of up.slice(0, 4)) {
      const lamp = breachView(at({ x: w.at[0]![0], z: w.at[0]![1] }), []).lamps.find((l) => l.key === `lamp:${w.id}`)!
      expect(lamp.on).toBe(true)
      // It hangs out over the floor the way goes up from: on the ground behind the wall's face it lit nothing one sees from the yard (playtest new-2, 1302 to 1312).
      expect(sampleAt(g, lamp.at.x, lamp.at.z).out, w.id).toBeLessThan(0)
      expect(distance(lamp.at, { x: w.at[1]![0], z: w.at[1]![1] }), w.id).toBeLessThan(w.half + 2)
    }
    // And each is on the map.
    expect(paper.lines.filter((l) => l.kind === 'steps').length).toBe(up.length)
  })

  it('whoever goes along a pen has its name before him, in the map’s own word', () => {
    const signs = breachScenery(level, act.park).penSigns!
    const w = worldOf(level)
    let [beside, named] = [0, 0]
    for (const pen of paper.pens) {
      const own = signs.filter((s) => insideRim(pen.outline, { x: s.at.x - Math.sin(s.out), z: s.at.z - Math.cos(s.out) }))
      for (const s of own) expect(s.name).toBe(pen.name ?? SPECIES[pen.species].name)
      pen.outline.forEach((a, i) => {
        const b = pen.outline[(i + 1) % pen.outline.length]!
        const long = distance(a, b)
        for (let t = 2; t < long; t += 4) for (const o of [2.5, -2.5]) {
          const p = { x: a.x + ((b.x - a.x) * t + (b.z - a.z) * o) / long, z: a.z + ((b.z - a.z) * t - (b.x - a.x) * o) / long }
          const s = sampleAt(g, p.x, p.z)
          if (insideRim(pen.outline, p) || s.out < 0.3 || s.out > 90 || !fitsAt(w, p, s.top, 0.35, 1.8)) continue
          beside++
          if (own.some((q) => distance(q.at, p) < 13)) named++
        }
      })
    }
    expect(beside).toBeGreaterThan(100)
    expect(named / beside).toBeGreaterThan(0.95)
  })

  it('a step by an edge with nothing on it is heard to be one, and no other step is', () => {
    const stones = (p: Vec2) => breachView(at(p), [{ kind: 'footstep', stance: 'walk' }]).sounds.filter((s) => s.sound === 'edge.stones')
    let edges = 0
    for (const { pen, sides } of land.haha) for (const side of sides) for (const t of [0.3, 0.5, 0.7]) {
      const box = land.pits.find((p) => p.pen === pen)!.box
      const off = SIDES.find((s) => s.side === side)!.out
      const [by, away] = [along(box, side, t, off, 0.8), along(box, side, t, off, LAND.brink.loose + 1.2)]
      const s = sampleAt(g, by.x, by.z)
      if (s.top - s.floor < LAND.brink.from || s.out < 0 || s.out > 1.1 || land.ramps.some((r) => distance({ x: r.head[0], z: r.head[1] }, by) < 5) || land.crossings.some((c) => distance(c.a, by) < 8 || distance(c.b, by) < 8) || land.ways.some((w) => goesUp(w) && distance({ x: w.at[0]![0], z: w.at[0]![1] }, by) < 10)) continue
      edges++
      const heard = stones(by)
      expect(heard.length, `${pen} ${side} ${t}`).toBe(1)
      // From the foot of the drop.
      expect(heard[0]!.at!.y).toBeLessThan(s.top - LAND.brink.from + 0.5)
      if (sampleAt(g, away.x, away.z).out > LAND.brink.loose) expect(stones(away)).toEqual([])
    }
    if (land.haha.length > 0) expect(edges).toBeGreaterThan(0)
    // Behind a fence nothing goes over.
    for (const pit of land.pits.filter((p) => p.pen !== undefined && p.y < 0)) for (const { side, out: off } of SIDES) {
      if (land.haha.some((h) => h.pen === pit.pen && h.sides.includes(side))) continue
      const p = along(pit.box, side, 0.5, off, 0.8)
      if (sideOf(pit, p) === side && !land.pits.some((q) => q !== pit && outOfBox(q.box, q.round, p.x, p.z) < 2) && !land.ways.some((w) => (w.kind === 'road' || w.kind === 'steps') && w.at.some((q) => distance({ x: q[0], z: q[1] }, p) < 7))) expect(stones(p), `${pit.id} ${side}`).toEqual([])
    }
  })

  it('no two keepers’ rooms are dressed alike', () => {
    const dresses = dressesOf(level)
    expect(dresses.length).toBe(level.rooms!.length)
    expect(new Set(dresses).size).toBe(dresses.length)
  })
})
