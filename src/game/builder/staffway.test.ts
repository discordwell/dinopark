/** The keepers' tunnels as the day lays them, in each look there is; and that without the word in the address nothing of the day is another. */
import { afterEach, describe, expect, it } from 'vitest'
import { STAFFWAY_LOOKS } from '../../assets/looks/brochure/staffway/index.ts'
import { FB_SPECIES } from '../../core/data/frontBack.ts'
import { isLane, penEnds, type FbPark } from '../../core/frontback/park.ts'
import { parkAtRound } from '../../core/frontback/play.ts'
import { keeperSteps } from '../../core/frontback/rules.ts'
import { playRunning } from '../../core/running/play.ts'
import { tickRun } from '../../core/running/step.ts'
import { laneKeeper } from '../running/people.ts'
import { fbEntities, penEntities } from './fbScene.ts'
import { chooseStaffway, doorstep, litWays, seenThere, staffwayOf } from './staffway.ts'

const park = parkAtRound(3, 'careful', 5), lanes = [...park.kind].filter((k) => isLane(k)).length
const ROAD = /^(ground\.service-road|fence\.service|gate\.keeper)$/, BELOW = /^staff\./
const assets = (p: FbPark, is: RegExp): number => fbEntities(p).filter((e) => is.test(e.asset)).length

afterEach(() => chooseStaffway(null))

describe('the keepers’ tunnels', () => {
  it('are not there without a look of theirs, and an address may say other things', () => {
    const plain = fbEntities(park)
    for (const word of [null, '', '0', 'line2', 'z']) {
      chooseStaffway(word)
      expect(fbEntities(park)).toEqual(plain)
      expect(litWays(park, park.pens[0]!.id)).toEqual([])
    }
    expect(plain.some((e) => BELOW.test(e.asset))).toBe(false)
  })

  it.each(STAFFWAY_LOOKS)('take the place of every road, kerb and back gate, in look %s', (look) => {
    chooseStaffway(look)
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

  it.each(STAFFWAY_LOOKS)('leave a pen its back area where that is asked, in look %s', (look) => {
    const pen = park.pens.find((p) => isLane(park.kind[penEnds(p).back]!))!
    chooseStaffway(`${look}.${pen.id}`)
    const road = staffwayOf(park)!.road
    expect(road.has(penEnds(pen).back)).toBe(true)
    expect(fbEntities(park).filter((e) => e.asset === 'ground.service-road')).toHaveLength(road.size)
    expect(penEntities(pen).some((e) => e.asset === 'gate.keeper')).toBe(true)
  })

  it('show the way that serves a pen, and break it where its keepers do not go', () => {
    chooseStaffway('a')
    const steps = keeperSteps(park)
    for (const p of park.pens) {
      const { back } = penEnds(p), lit = litWays(park, p.id), n = steps[back]!, reach = FB_SPECIES[p.species].reach, runs = lit.filter((e) => e.asset === 'staff.tunnel')
      expect(runs, p.name).toHaveLength(n < 0 ? 0 : n + 1)
      expect(runs.filter((e) => e.key.endsWith(':tooFar')), p.name).toHaveLength(n < 0 ? 0 : Math.max(0, n - reach))
      expect(lit.some((e) => e.key === `lit:${p.id}:${n >= 0 && n <= reach ? 'serves' : 'tooFar'}`), p.name).toBe(true)
    }
  })

  it('have their keepers above the ground at a mouth and at a door alone', () => {
    const { run } = playRunning(3, 'careful', { days: 8 })
    chooseStaffway('a')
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
    expect(assets(park, BELOW)).toBeLessThan(road)
  })
})
