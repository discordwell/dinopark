/** The keepers' tunnels as the day lays them, by what the rules say runs below. */
import { describe, expect, it } from 'vitest'
import { DEEP, boreOf } from '../../assets/looks/brochure/staffway/index.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { act } from '../../core/frontback/actions.ts'
import { KIND, W, isLane, penEnds, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { fedFrom, stepsTo } from '../../core/frontback/rules.ts'
import { testPlace } from '../../../tools/look/staffway-park.ts'
import { playRunning } from '../../core/running/play.ts'
import { tickRun } from '../../core/running/step.ts'
import { laneKeeper } from '../running/people.ts'
import { fbEntities, penEntities } from './fbScene.ts'
import { isBelow } from '../../core/frontback/ways.ts'
import { growthOf } from '../../core/frontback/growth.ts'
import { splitStill } from './still.ts'
import { belowAt, belowViews, doorstep, grates, seenThere, staffwayOf } from './staffway.ts'
import { hasTunnels, tunnelsOf, tunnelsWith } from './underground.ts'

/** A zoo from before there were tunnels, and the same with every back area in it made one where a tunnel can go: some of it lies across a river. */
const park = parkAtRound(3, 'careful', 5)
const dugFor = (from: FbPark, not = -1): FbPark => [...from.buildings, ...from.pens].filter((x) => x.id !== not).reduce<FbPark>((p, { id }) => { const out = act({ ...p, cashM: 1e6 }, { type: 'tunnel', id }); return out.ok ? out.park : p }, { ...from, over: false, attack: null })
const all = dugFor(park)
const ROAD = /^(ground\.service-road|fence\.service|gate\.keeper)$/, BELOW = /^staff\./
const assets = (p: FbPark, is: RegExp): number => fbEntities(p).filter((e) => is.test(e.asset)).length

describe('the keepers’ tunnels', () => {
  it('are not there in a zoo that has none', () => {
    expect(fbEntities(park).some((e) => BELOW.test(e.asset))).toBe(false)
    expect(tunnelsOf(park)).toEqual([])
    expect([hasTunnels(park), hasTunnels(all)]).toEqual([false, true])
  })

  it('take the place of every road, kerb and back gate', () => {
    const served = all.pens.filter((p) => p.tunnel)
    expect(served.length).toBeGreaterThan(5)
    expect(assets(all, /^ground\.service-road$/)).toBe(staffwayOf(all)!.road.size)
    expect(assets(all, /^gate\.keeper$/)).toBe(all.pens.length - served.length)
    for (const p of served) {
      const own = fbEntities(all).filter((e) => e.key.startsWith(`pen:${p.id}:`))
      expect(own.filter((e) => e.asset === 'staff.door'), p.name).toHaveLength(1)
      // Its back is a whole fence: a walk can go by it.
      expect(own.filter((e) => /:fence:\w+:[ab]/.test(e.key)), p.name).toHaveLength(2)
    }
    expect(new Set(fbEntities(all).map((e) => e.key)).size).toBe(fbEntities(all).length)
  })

  it('leave a pen its back area where that is asked', () => {
    const pen = park.pens.find((p) => isLane(park.kind[penEnds(p).back]!))!
    const but = dugFor(park, pen.id), road = staffwayOf(but)!.road
    expect(road.has(penEnds(pen).back)).toBe(true)
    expect(fbEntities(but).filter((e) => e.asset === 'ground.service-road')).toHaveLength(road.size)
    expect(penEntities(pen).some((e) => e.asset === 'gate.keeper')).toBe(true)
  })

  it('are any ground to whoever builds or looks: what stands and grows over them is what would without them', () => {
    const { park: p } = testPlace(), free = { ...p, below: undefined } as unknown as FbPark, over = (q: FbPark) => fbEntities(q).filter((e) => !BELOW.test(e.asset) && !/^(ground\.service-road|fence\.|gate\.|prop\.sign)/.test(e.asset)).map((e) => `${e.key} ${e.asset} ${e.variant}`).sort()
    expect(growthOf(p)).toEqual(growthOf(free))
    expect(over(p)).toEqual(over(free))
  })

  it('have an iron grate here and there in open grass, one in five or so, and none where something stands', () => {
    // The test place with nothing on its tunnel: nine squares in the open, from the arch to the pen.
    const { park: p, at } = testPlace(), open = Uint8Array.from(p.kind)
    for (let x = 4; x < 13; x++) open[at.y * W + x] = KIND.free
    let most = 0
    const cells = (kind: Uint8Array, seed: number): number[] => grates({ ...p, decor: [], kind, mapSeed: seed }).map((e) => Math.floor(e.at.z / 24) * W + Math.floor(e.at.x / 24))
    const places = new Set<number>()
    for (let seed = 1; seed <= 30; seed++) {
      const lie = cells(open, seed)
      most = Math.max(most, lie.length)
      expect(lie.length).toBeGreaterThan(0)
      expect(cells(open, seed)).toEqual(lie)
      for (const c of lie) { places.add(c); expect(isBelow(p, c) && open[c] === KIND.free).toBe(true) }
      // A walk laid over one: it is gone, and what lies then lies in the open.
      const walked = Uint8Array.from(open)
      walked[lie[0]!] = KIND.path
      expect(cells(walked, seed)).not.toContain(lie[0])
    }
    expect(most).toBe(2)
    expect(places.size).toBeGreaterThan(5)
    // On a stretch of two squares there is none.
    const short = Uint8Array.from(open).map((k, c) => (Math.floor(c / W) === at.y && c % W > 5 && c % W < 13 ? KIND.path : k))
    expect(cells(short, 1)).toEqual([])
  })

  it('are all there below, with a way up at every door and arch', () => {
    const bores = tunnelsOf(all).filter((e) => e.asset === 'staff.bore'), ups = tunnelsOf(all).filter((e) => e.asset === 'staff.stairs'), at = (c: number): string => `${(xOf(c) + 0.5) * 24},${(yOf(c) + 0.5) * 24}`
    expect(bores.map((e) => `${e.at.x},${e.at.z}`).sort()).toEqual([...all.below!].flatMap((from, c) => (from === -2 ? [] : [at(c)])).sort())
    expect(bores.every((e) => boreOf(e.variant!).dug === 'there')).toBe(true)
    expect(ups).toHaveLength(all.pens.filter((p) => p.tunnel).length + staffwayOf(all)!.pieces.filter((e) => e.asset === 'staff.mouth' || e.asset === 'staff.door').length)
    expect(new Set(tunnelsOf(all).map((e) => e.key)).size).toBe(tunnelsOf(all).length)
  })

  it('show what would be dug in the hand’s colour, and in another where its keepers would not go', () => {
    for (const { id, species, name } of all.pens.filter((q) => q.tunnel)) {
      const before = dugFor(park, id), after = act({ ...before, cashM: 1e6 }, { type: 'tunnel', id })
      if (!after.ok) throw new Error(name)
      const pen = after.park.pens.find((p) => p.id === id)!, n = stepsTo(fedFrom(after.park), pen), fresh = [...after.park.below!].filter((from, c) => from !== -2 && before.below![c] === -2).length
      const dug = tunnelsWith(before, after.park, id).filter((e) => e.asset === 'staff.bore').map((e) => boreOf(e.variant!).dug)
      expect(dug.filter((d) => d !== 'there'), name).toHaveLength(fresh)
      if (n >= 0 && n <= FB_SPECIES[species].reach) expect(dug, name).not.toContain('tooFar')
      else if (fresh) expect(dug, name).toContain('tooFar')
    }
  })

  it('have their keepers above the ground at a mouth and at a door alone', () => {
    const { run } = playRunning(3, 'careful', { days: 8, keepers: 'back' })
    run.park = dugFor(run.park)
    let above = 0, below = 0
    const at = new Set<number>()
    for (let i = 0; i < 1080 && !run.escape; i++) {
      tickRun(run)
      for (const k of run.keepers) {
        const p = laneKeeper(run, k, 0), feeds = run.tick < k.feedUntil && k.route[k.i]!.feeds >= 0
        if (feeds) { at.add(k.route[k.i]!.feeds); expect(seenThere(run.park, p.x, p.z)).toBe(true) }
        if (seenThere(run.park, p.x, p.z)) above++; else below++
      }
    }
    expect(at.size).toBeGreaterThan(2)
    expect(below).toBeGreaterThan(above / 2)
    for (const p of run.park.pens) { const d = doorstep(p); expect(seenThere(run.park, d.x, d.z)).toBe(true) }
  })

  it('have whoever goes there at his true depth, from the arch to the door', () => {
    const { park: p, at } = testPlace(), z = (at.y + 0.5) * 24
    // Under the open grass, the walk, the hotel and the bed alike.
    for (let x = 3.1; x < 13; x += 0.1) expect(belowAt(p, x * 24, z)).toEqual({ x: x * 24, y: -DEEP, z })
    expect(belowAt(p, 2.5 * 24, z)).toBeNull()
    expect(belowAt(park, 4.5 * 24, z)).toBeNull()
    // His cart moves: among what stands still it had the whole park laid anew in every frame (2026-12-29: 37 ms in place of 17).
    const both = belowViews(p, 'k', { x: 11.3 * 24, z, facing: Math.PI / 2 }, { variant: 0, clip: 'walk', clipTime: 0 }, 1)
    expect(both.map((e) => e.asset)).toEqual(['person.keeper', 'staff.cart'])
    expect(splitStill(both).still).toEqual([])
  })

  it('are fewer things to draw than the road was', () => {
    // What a frame costs is measured on the page: tools/look/staffway-page.ts --cost.
    const road = assets(park, ROAD)
    expect(assets(all, BELOW)).toBeLessThan(road)
  })
})
