/** R38: small people walk the walk, placed from the walk and the clock alone. */
import { describe, expect, it } from 'vitest'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { cellAt, cellCentreWorld } from '../ids.ts'
import type { SiteCell } from '../../contract/ids.ts'

const cellOf = (i: number, j: number): SiteCell => cellAt(i, j)!
import { buildPark, PLANS } from '../../testing/parks.ts'
import { entranceStaff, keepers, walkers } from './guests.ts'
import { PLAN_LOOK } from '../data/planLook.ts'
import { newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { builderView } from './builderView.ts'
import { IDLE_UI } from './screen.ts'

describe('guests on the walk', () => {
  const walk = buildPark(PLANS.THRILL_SEEKER).walk

  it('the same walk and time place the same crowd; a later time moves it', () => {
    expect(walkers(walk, M, 12.5)).toEqual(walkers(walk, M, 12.5))
    expect(walkers(walk, M, 13)).not.toEqual(walkers(walk, M, 12.5))
    expect(walkers(walk, M, 0).length).toBeGreaterThan(walk.length)
  })

  it('round six: guests stop at the fence beside a viewing point, facing it, and walk on', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const stops = park.views.filter((v) => v.kind !== 'glass').map((v) => v.cells[0]!)
    expect(walkers(walk, M, 5).every((g) => g.clip === undefined)).toBe(true)
    const times = Array.from({ length: 40 }, (_, i) => i * 1.7)
    const still = times.flatMap((t) => walkers(walk, M, t, stops).filter((g) => g.clip !== undefined))
    expect(still.length).toBeGreaterThan(0)
    const at = stops.map((c) => cellCentreWorld(c, M))
    for (const g of still) {
      // Within a cell and a half of a viewing point, turned toward one.
      const near = at.filter((c) => Math.hypot(c.x - g.x, c.z - g.z) <= M * 1.5)
      expect(near.length).toBeGreaterThan(0)
      expect(near.some((c) => Math.cos(Math.atan2(c.x - g.x, c.z - g.z) - g.facing) > 0.5)).toBe(true)
    }
    // Nobody stays: one guest is somewhere else a few seconds on.
    expect(walkers(walk, M, 3, stops)[0]).not.toEqual(walkers(walk, M, 3 + PLAN_LOOK.guestStopSeconds + 1, stops)[0])
  })

  it('every guest stands on the walk, within its cells', () => {
    const centres = walk.map((c) => cellCentreWorld(c, M))
    for (const t of [0, 7.3, 29.9]) {
      for (const g of walkers(walk, M, t)) {
        const near = Math.min(...centres.map((c) => Math.max(Math.abs(c.x - g.x), Math.abs(c.z - g.z))))
        expect(near).toBeLessThanOrEqual(M / 2)
      }
    }
  })

  it('no walk, no guests', () => {
    expect(walkers([], M, 3)).toEqual([])
  })

  it('the keepers go round the buildings, on the ground beside them and never on their cells', () => {
    const cells = [3, 4, 5].flatMap((i) => [cellOf(i, 18), cellOf(i, 19)])
    const centres = cells.map((c) => cellCentreWorld(c, M))
    for (const t of [0, 4.1, 60]) {
      const round = keepers(cells, M, t)
      expect(round).toHaveLength(PLAN_LOOK.keepers.count)
      for (const k of round) {
        const nearest = Math.min(...centres.map((c) => Math.max(Math.abs(c.x - k.x), Math.abs(c.z - k.z))))
        expect(nearest).toBeGreaterThan(M / 2)
        expect(nearest).toBeLessThan(M / 2 + PLAN_LOOK.keepers.beyondMetres + 2)
      }
    }
    expect(keepers([], M, 1)).toEqual([])
  })

  it("never walks a keeper behind the visitor center's arch, where on screen they stand on its pillars (blind judge, round seven)", () => {
    const game = newGame(seedOf(1))
    if (game.act !== 'seed') throw new Error('a new game opens on the seed round')
    const view = builderView(game, IDLE_UI.cursor, [])
    const hall = view.entities.find((e) => e.key === 'building:visitorCenter')!
    // The arch spans x = +-11 m of the hall's middle on its park side (building.visitor-center's gateway), drawn up to 13 m high.
    const arch = 11 * hall.scale
    for (let t = 0; t < 240; t += 0.25)
      for (const k of keepers(view.plaza, M, t)) expect(Math.abs(k.x - hall.at.x) < arch + 2 && k.z < hall.at.z).toBe(false)
  })

  it('stands staff at the entrance, beyond the south edge on the hall\'s line', () => {
    const staff = entranceStaff(300, 480)
    expect(staff).toHaveLength(PLAN_LOOK.entranceStaff.count)
    for (const s of staff) expect(s.z).toBeGreaterThan(480)
    expect(staff.reduce((a, s) => a + s.x, 0) / staff.length).toBeCloseTo(300)
  })
})
