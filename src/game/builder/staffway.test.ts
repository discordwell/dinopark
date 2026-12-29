/** The keepers' tunnels as the day lays them; and that without the word in the address nothing of the day is another. */
import { afterEach, describe, expect, it } from 'vitest'
import { FAR, runOf } from '../../assets/looks/brochure/staffway/index.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { W, isLane, penEnds, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { keeperSteps } from '../../core/frontback/rules.ts'
import { testPlace } from '../../../tools/look/staffway-park.ts'
import { playRunning } from '../../core/running/play.ts'
import { tickRun } from '../../core/running/step.ts'
import { laneKeeper } from '../running/people.ts'
import { fbEntities, penEntities } from './fbScene.ts'
import { splitStill } from './still.ts'
import { belowAt, belowViews, chooseStaffway, doorstep, fromAfar, litWays, seenThere, staffwayOf } from './staffway.ts'

const park = parkAtRound(3, 'careful', 5), lanes = [...park.kind].filter((k) => isLane(k)).length
const ROAD = /^(ground\.service-road|fence\.service|gate\.keeper)$/, BELOW = /^staff\./
const assets = (p: FbPark, is: RegExp): number => fbEntities(p).filter((e) => is.test(e.asset)).length

afterEach(() => chooseStaffway(null))

describe('the keepers’ tunnels', () => {
  it('are not there without their word, and an address may say other things', () => {
    const plain = fbEntities(park)
    for (const word of [null, '', '0', 'line2', 'z']) {
      chooseStaffway(word)
      expect(fbEntities(park)).toEqual(plain)
      expect(litWays(park, park.pens[0]!.id)).toEqual([])
    }
    expect(plain.some((e) => BELOW.test(e.asset))).toBe(false)
  })

  it('take the place of every road, kerb and back gate', () => {
    chooseStaffway('inside')
    expect(assets(park, ROAD)).toBe(0)
    expect(assets(park, /^staff\.tunnel$/)).toBe(lanes)
    for (const p of park.pens) {
      const own = fbEntities(park).filter((e) => e.key.startsWith(`pen:${p.id}:`))
      expect(own.filter((e) => e.asset === 'staff.door'), p.name).toHaveLength(1)
      // Its back is a whole fence: a walk can go by it.
      expect(own.filter((e) => /:fence:\w+:[ab]/.test(e.key)), p.name).toHaveLength(2)
    }
    expect(new Set(fbEntities(park).map((e) => e.key)).size).toBe(fbEntities(park).length)
  })

  it('leave a pen its back area where that is asked', () => {
    const pen = park.pens.find((p) => isLane(park.kind[penEnds(p).back]!))!
    chooseStaffway(`inside.${pen.id}`)
    const road = staffwayOf(park)!.road
    expect(road.has(penEnds(pen).back)).toBe(true)
    expect(fbEntities(park).filter((e) => e.asset === 'ground.service-road')).toHaveLength(road.size)
    expect(penEntities(pen).some((e) => e.asset === 'gate.keeper')).toBe(true)
  })

  it('show the way that serves a pen, and break it where its keepers do not go', () => {
    chooseStaffway('inside')
    const steps = keeperSteps(park)
    for (const p of park.pens) {
      const { back } = penEnds(p), lit = litWays(park, p.id), n = steps[back]!, reach = FB_SPECIES[p.species].reach, runs = lit.filter((e) => e.asset === 'staff.tunnel')
      expect(runs, p.name).toHaveLength(n < 0 ? 0 : n + 1)
      expect(runs.filter((e) => e.key.endsWith(':tooFar')), p.name).toHaveLength(n < 0 ? 0 : Math.max(0, n - reach))
      expect(lit.some((e) => e.key === `lit:${p.id}:${n >= 0 && n <= reach ? 'serves' : 'tooFar'}`), p.name).toBe(true)
    }
  })

  it('go on under whatever stands on them, and show nothing of themselves there', () => {
    chooseStaffway('inside')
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
    expect(litWays(t.park, t.pen).filter((e) => e.asset === 'staff.tunnel' && e.key.endsWith(':serves'))).toHaveLength(10)
    // Its roof is closed by an arch before the mouth's paving and on either side of the hotel, between which and the bed six metres lie open; at a walk and at the bed `sky` says it.
    const shut = (x: number) => { const { ends, turn } = runOf(at(x).variant!); return [0, 1, 2, 3].filter((i) => ends & (1 << i)).map((i) => 'nesw'[(i + turn) % 4]).join('') }
    expect([4, 5, 6, 10, 11, 12].map(shut)).toEqual(['w', '', 'e', 'w', '', ''])
  })

  it('have their keepers above the ground at a mouth and at a door alone', () => {
    const { run } = playRunning(3, 'careful', { days: 8 })
    chooseStaffway('inside')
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
    chooseStaffway('inside')
    const { park: p, at } = testPlace(), z = (at.y + 0.5) * 24, seen = (x: number) => belowAt(p, x * 24, z) !== null
    // Between the mouth and the walk, the walk and the hotel, the bed and the walk round the pen.
    expect([4.5, 5.2, 6.5, 11.5, 12.2].map(seen)).toEqual([true, true, true, true, true])
    // Under the walk, the hotel, the bed.
    expect([5.5, 7.3, 8.5, 9.9, 10.5, 12.5].map(seen)).toEqual([false, false, false, false, false, false])
    // He goes on without a jump, round a bend too: in a quarter of a metre's way hardly farther than that.
    const at_ = (c: number) => ({ x: (xOf(c) + 0.5) * 24, z: (yOf(c) + 0.5) * 24 }), lane = (c: number) => isLane(park.kind[c]!)
    let bends = 0
    for (const [c] of [...park.kind].entries()) for (const [a, b] of [[c - 1, c + W], [c - 1, c - W], [c + 1, c + W], [c + 1, c - W], [c - 1, c + 1], [c - W, c + W]] as const) {
      if (![a, b, c].every(lane)) continue
      const way = [a, c, b].map(at_), steps = [0, 1].flatMap((leg) => Array.from({ length: 48 }, (_, i) => { const [f, t] = [way[leg]!, way[leg + 1]!]; return belowAt(park, f.x + ((t.x - f.x) * (i + 48 * (1 - leg))) / 96, f.z + ((t.z - f.z) * (i + 48 * (1 - leg))) / 96) }))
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
    chooseStaffway(null)
    expect(belowAt(p, 4.5 * 24, z)).toBeNull()
  })

  it('are the same pieces seen from afar, only quieter', () => {
    chooseStaffway('inside')
    const near = staffwayOf(park)!.pieces, far = near.map(fromAfar)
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
    chooseStaffway('inside')
    expect(assets(park, BELOW)).toBeLessThan(road)
  })
})
