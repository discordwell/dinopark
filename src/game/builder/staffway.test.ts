/** The keepers' tunnels as the day lays them, in each look there is, by what the rules say runs below. */
import { afterEach, describe, expect, it } from 'vitest'
import { STAFFWAY_LOOKS, runOf } from '../../assets/looks/brochure/staffway/index.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { act } from '../../core/frontback/actions.ts'
import { KIND, isLane, penEnds, type FbPark } from '../../core/frontback/park.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { fedFrom, stepsTo } from '../../core/frontback/rules.ts'
import { testPlace } from '../../../tools/look/staffway-park.ts'
import { playRunning } from '../../core/running/play.ts'
import { tickRun } from '../../core/running/step.ts'
import { laneKeeper } from '../running/people.ts'
import { fbEntities, penEntities } from './fbScene.ts'
import { chooseStaffway, doorstep, litWays, seenThere, staffwayOf } from './staffway.ts'

/** A zoo from before there were tunnels, and the same with every back area in it made one where a tunnel can go: some of it lies across a river. */
const park = parkAtRound(3, 'careful', 5)
const dugFor = (from: FbPark, not = -1): FbPark => [...from.buildings, ...from.pens].filter((x) => x.id !== not).reduce<FbPark>((p, { id }) => { const out = act({ ...p, cashM: 1e6 }, { type: 'tunnel', id }); return out.ok ? out.park : p }, { ...from, over: false, attack: null })
const all = dugFor(park), below = [...all.below!].filter((p, c) => p !== -2 && all.kind[c] !== KIND.pen).length
const ROAD = /^(ground\.service-road|fence\.service|gate\.keeper)$/, BELOW = /^staff\./
const assets = (p: FbPark, is: RegExp): number => fbEntities(p).filter((e) => is.test(e.asset)).length

afterEach(() => chooseStaffway(null))

describe('the keepers’ tunnels', () => {
  it('are not there in a zoo that has none, and an address may say other things', () => {
    const plain = fbEntities(all)
    for (const word of [null, '', '0', 'line2', 'z', 'b.12']) {
      chooseStaffway(word)
      expect(fbEntities(all)).toEqual(plain)
    }
    expect(fbEntities(park).some((e) => BELOW.test(e.asset))).toBe(false)
    expect(litWays(park, park.pens[0]!.id)).toEqual([])
  })

  it.each(STAFFWAY_LOOKS)('take the place of every road, kerb and back gate, in look %s', (look) => {
    chooseStaffway(look)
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

  it.each(STAFFWAY_LOOKS)('leave a pen its back area where that is asked, in look %s', (look) => {
    const pen = park.pens.find((p) => isLane(park.kind[penEnds(p).back]!))!
    chooseStaffway(look)
    const but = dugFor(park, pen.id), road = staffwayOf(but)!.road
    expect(road.has(penEnds(pen).back)).toBe(true)
    expect(fbEntities(but).filter((e) => e.asset === 'ground.service-road')).toHaveLength(road.size)
    expect(penEntities(pen).some((e) => e.asset === 'gate.keeper')).toBe(true)
  })

  it('show the way that serves a pen, and break it where its keepers do not go', () => {
    chooseStaffway('b')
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
    chooseStaffway('b')
    const t = testPlace(), runs = staffwayOf(t.park)!.pieces.filter((e) => e.asset === 'staff.tunnel'), at = (x: number) => runs.find((e) => Math.floor(e.at.x / 24) === x && Math.floor(e.at.z / 24) === t.at.y)!
    const open = (x: number) => runOf(at(x).variant!).run.sky.map((o) => o?.join('-') ?? 'no').sort().join(' ')
    // From the mouth to the pen without a square left out, the hotel's three among them.
    expect(runs.map((e) => Math.floor(e.at.x / 24)).sort((a, b) => a - b)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect([4, 6, 11].map(open)).toEqual(Array(3).fill('0-12 0-12 0-12 0-12'))
    // To the paving on either side of a walk; nothing under the hotel; from the bed's edges on; and to the walk round the pen, whose rail runs on over it.
    expect(open(5)).toBe('0-12 0-12 4-12 4-12')
    expect([7, 8, 9].map(open)).toEqual(Array(3).fill('0-12 0-12 no no'))
    expect(open(10)).toBe('0-12 0-12 6-12 6-12')
    expect(open(12)).toBe('0-12 0-12 4-12 no')
    expect(litWays(t.park, t.pen).filter((e) => e.asset === 'staff.tunnel' && e.key.endsWith(':serves'))).toHaveLength(11)
  })

  it('have their keepers above the ground at a mouth and at a door alone', () => {
    const { run } = playRunning(3, 'careful', { days: 8, keepers: 'back' })
    run.park = dugFor(run.park)
    chooseStaffway('b')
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

  it.each(STAFFWAY_LOOKS)('are fewer things to draw than the road was, in look %s', (look) => {
    // What a frame costs is measured on the page: tools/look/staffway-page.ts --cost.
    const road = assets(park, ROAD)
    chooseStaffway(look)
    expect(assets(all, BELOW)).toBeLessThan(road)
  })
})
