/** The keepers' tunnels as the day lays them, by what the rules say runs below. */
import { describe, expect, it } from 'vitest'
import { FAR, runOf } from '../../assets/looks/brochure/staffway/index.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { act } from '../../core/frontback/actions.ts'
import { KIND, W, isLane, penEnds, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { fedFrom, stepsTo } from '../../core/frontback/rules.ts'
import { testPlace } from '../../../tools/look/staffway-park.ts'
import { playRunning } from '../../core/running/play.ts'
import { tickRun } from '../../core/running/step.ts'
import { laneKeeper } from '../running/people.ts'
import { fbEntities, fbMeadow, penEntities } from './fbScene.ts'
import { isBelow } from '../../core/frontback/ways.ts'
import { growthOf } from '../../core/frontback/growth.ts'
import { splitStill } from './still.ts'
import { belowAt, belowViews, doorstep, fromAfar, litWays, seenThere, staffwayOf } from './staffway.ts'

/** A zoo from before there were tunnels, and the same with every back area in it made one where a tunnel can go: some of it lies across a river. */
const park = parkAtRound(3, 'careful', 5)
const dugFor = (from: FbPark, not = -1): FbPark => [...from.buildings, ...from.pens].filter((x) => x.id !== not).reduce<FbPark>((p, { id }) => { const out = act({ ...p, cashM: 1e6 }, { type: 'tunnel', id }); return out.ok ? out.park : p }, { ...from, over: false, attack: null })
const all = dugFor(park), below = [...all.below!].filter((p, c) => p !== -2 && all.kind[c] !== KIND.pen).length
const ROAD = /^(ground\.service-road|fence\.service|gate\.keeper)$/, BELOW = /^staff\./
const assets = (p: FbPark, is: RegExp): number => fbEntities(p).filter((e) => is.test(e.asset)).length

describe('the keepers’ tunnels', () => {
  it('are not there in a zoo that has none', () => {
    expect(fbEntities(park).some((e) => BELOW.test(e.asset))).toBe(false)
    expect(litWays(park, park.pens[0]!.id)).toEqual([])
  })

  it('take the place of every road, kerb and back gate', () => {
    const served = all.pens.filter((p) => p.tunnel)
    expect(served.length).toBeGreaterThan(5)
    expect(assets(all, /^ground\.service-road$/)).toBe(staffwayOf(all)!.road.size)
    expect(assets(all, /^gate\.keeper$/)).toBe(all.pens.length - served.length)
    expect(assets(all, /^staff\.tunnel$/)).toBe(below)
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

  it('show the way that serves a pen, and break it where its keepers do not go', () => {
    const fed = fedFrom(all)
    for (const p of all.pens.filter((q) => q.tunnel)) {
      // Its last square is in the pen.
      const lit = litWays(all, p.id), n = stepsTo(fed, p), reach = FB_SPECIES[p.species].reach, runs = lit.filter((e) => e.asset === 'staff.tunnel')
      expect(runs, p.name).toHaveLength(n < 0 ? 0 : n + 2)
      expect(runs.filter((e) => e.key.endsWith(':tooFar')), p.name).toHaveLength(n < 0 ? 0 : Math.max(0, n - reach))
      expect(lit.some((e) => e.key === `lit:${p.id}:${n >= 0 && n <= reach ? 'serves' : 'tooFar'}`), p.name).toBe(true)
    }
  })

  it('go on under whatever stands on them, and show nothing of themselves there', () => {
    const t = testPlace(), runs = staffwayOf(t.park)!.pieces.filter((e) => e.asset === 'staff.tunnel'), at = (x: number) => runs.find((e) => Math.floor(e.at.x / 24) === x && Math.floor(e.at.z / 24) === t.at.y)!
    const open = (x: number) => runOf(at(x).variant!).sky.map((o) => o?.join('-') ?? 'no').sort().join(' ')
    // From the mouth to the pen without a square left out, the hotel's three among them.
    expect(runs.map((e) => Math.floor(e.at.x / 24)).sort((a, b) => a - b)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect([4, 6, 11].map(open)).toEqual(Array(3).fill('0-12 0-12 0-12 0-12'))
    // To the paving on either side of a walk; nothing under the hotel; from the bed's edges on; and to the walk round the pen, whose rail runs on over it.
    expect(open(5)).toBe('0-12 0-12 4-12 4-12')
    expect([7, 8, 9].map(open)).toEqual(Array(3).fill('0-12 0-12 no no'))
    expect(open(10)).toBe('0-12 0-12 6-12 6-12')
    expect(open(12)).toBe('0-12 0-12 4-12 no')
    expect(litWays(t.park, t.pen).filter((e) => e.asset === 'staff.tunnel' && e.key.endsWith(':serves'))).toHaveLength(11)
    // Its roof is closed by an arch before the mouth's paving and on either side of the hotel, between which and the bed six metres lie open; at a walk and at the bed `sky` says it.
    const shut = (x: number) => { const { ends, turn } = runOf(at(x).variant!); return [0, 1, 2, 3].filter((i) => ends & (1 << i)).map((i) => 'nesw'[(i + turn) % 4]).join('') }
    expect([4, 5, 6, 10, 11, 12].map(shut)).toEqual(['w', '', 'e', 'w', '', ''])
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

  it('show a keeper on his way where the sky is over it, and nowhere else', () => {
    const { park: p, at } = testPlace(), z = (at.y + 0.5) * 24, seen = (x: number) => belowAt(p, x * 24, z) !== null
    // Between the mouth and the walk, the walk and the hotel, the bed and the walk round the pen.
    expect([4.5, 5.2, 6.5, 11.5, 12.2].map(seen)).toEqual([true, true, true, true, true])
    // Under the walk, the hotel, the bed.
    expect([5.5, 7.3, 8.5, 9.9, 10.5, 12.5].map(seen)).toEqual([false, false, false, false, false, false])
    // He goes on without a jump, round a bend too: in a quarter of a metre's way hardly farther than that.
    const at_ = (c: number) => ({ x: (xOf(c) + 0.5) * 24, z: (yOf(c) + 0.5) * 24 }), lane = (c: number) => isBelow(all, c) && all.kind[c] !== KIND.pen
    let bends = 0
    for (const [c] of [...all.kind].entries()) for (const [a, b] of [[c - 1, c + W], [c - 1, c - W], [c + 1, c + W], [c + 1, c - W], [c - 1, c + 1], [c - W, c + W]] as const) {
      if (![a, b, c].every(lane)) continue
      const way = [a, c, b].map(at_), steps = [0, 1].flatMap((leg) => Array.from({ length: 48 }, (_, i) => { const [f, t] = [way[leg]!, way[leg + 1]!]; return belowAt(all, f.x + ((t.x - f.x) * (i + 48 * (1 - leg))) / 96, f.z + ((t.z - f.z) * (i + 48 * (1 - leg))) / 96) }))
      steps.forEach((s, i) => { const n = steps[i + 1]; if (s && n) expect(Math.hypot(s.x - n.x, s.z - n.z), `${a} ${c} ${b} at ${i}`).toBeLessThan(0.6) })
      if (Math.abs(a - b) !== 2 && Math.abs(a - b) !== 2 * W && steps.every(Boolean)) bends++
    }
    expect(bends).toBeGreaterThan(0)
    // His cart moves: among what stands still it had the whole park laid anew in every frame (2026-12-29: 37 ms in place of 17).
    const both = belowViews(p, 'k', { x: 11.3 * 24, z, facing: Math.PI / 2 }, { variant: 0, clip: 'walk', clipTime: 0 }, 1)
    expect(both.map((e) => e.asset)).toEqual(['person.keeper', 'staff.cart'])
    expect(splitStill(both).still).toEqual([])
    // And it is gone before he is, where the ground closes: never over the walk.
    expect(belowViews(p, 'k', { x: 5.2 * 24, z, facing: Math.PI / 2 }, { variant: 0, clip: 'walk', clipTime: 0 }, 1).map((e) => e.asset)).toEqual(['person.keeper'])
    expect(belowAt(park, 4.5 * 24, z)).toBeNull()
  })

  it('lie closed under a wood, and nothing grows or stands in their roof', () => {
    const { park: p, at } = testPlace(), open = p.kind.findIndex((k, c) => k === KIND.free && isBelow(p, c) && staffwayOf(p)!.pieces.some((e) => e.asset === 'staff.tunnel' && Math.floor(e.at.x / 24) === xOf(c) && Math.floor(e.at.z / 24) === yOf(c) && runOf(e.variant!).sky.every((o) => o !== null)))
    const wood = { ...p, terrain: p.terrain.map((t, c) => (c === open ? ('forest' as const) : t)) }, there = staffwayOf(wood)!.pieces.find((e) => e.asset === 'staff.tunnel' && Math.floor(e.at.x / 24) === xOf(open) && Math.floor(e.at.z / 24) === yOf(open))!, { joins, sky } = runOf(there.variant!)
    expect(sky.filter((o, i) => joins & (1 << i) && o !== null)).toEqual([])
    // A clump goes where a tunnel is dug, and no other does.
    const free = { ...p, below: undefined } as unknown as FbPark, [clump, ...others] = growthOf(free), below = Int16Array.from(p.below!)
    below[clump!.cell] = -1
    expect(growthOf({ ...p, below }).map((g) => g.cell)).toEqual(others.map((g) => g.cell).filter((c) => p.below![c] === -2))
    // Nor does the day set a planter or a flower into it, up to the walk's paving.
    const z = (at.y + 0.5) * 24, bare = fbMeadow(p).over ?? []
    for (let x = 6.05; x < 7; x += 0.1) expect(bare.some((d) => Math.hypot(d.x - x * 24, d.z - z) < d.r), `${x}`).toBe(true)
    expect(bare.some((d) => Math.hypot(d.x - 5.9 * 24, d.z - z) < d.r)).toBe(true)
    const walk = at.y * W + 5, by = (key: RegExp) => fbEntities(p).filter((e) => key.test(e.key) && e.key.startsWith(`walk:${walk}:`))
    expect(isBelow(p, walk)).toBe(true)
    expect(by(/lamp|flower/)).toEqual([])
    expect(fbEntities(free).some((e) => e.key.startsWith(`walk:${walk}:lamp`))).toBe(true)
  })

  it('are the same pieces seen from afar, only quieter', () => {
    const near = staffwayOf(all)!.pieces, far = near.map(fromAfar)
    near.forEach((e, i) => {
      if (e.asset !== 'staff.tunnel') return expect(far[i]).toBe(e)
      expect(far[i]!.variant).toBe(e.variant! + FAR)
      expect(runOf(far[i]!.variant!)).toEqual({ ...runOf(e.variant!), far: true })
    })
    expect(new Set(far.map((e) => e.key)).size).toBe(far.length)
  })

  it('are fewer things to draw than the road was', () => {
    // What a frame costs is measured on the page: tools/look/staffway-page.ts --cost.
    const road = assets(park, ROAD)
    expect(assets(all, BELOW)).toBeLessThan(road)
  })
})
