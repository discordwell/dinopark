/** One switch says whether tunnels are offered (data/frontBack.ts TUNNELS, 2026-12-29): with it on hand and windows have them, with it off they are as they were before there were any. */
import { afterEach, describe, expect, it } from 'vitest'
import { fitCorners as fitIn } from '../areas/fits.ts'
import type { Area } from '../areas/state.ts'
import { TUNNELS } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { cellOf, endsOf, newFbPark, sideOf, type FbPark } from '../frontback/park.ts'
import { waysOffered } from '../frontback/staffWay.ts'
import { heldThere, type Held } from './fbView.ts'
import { platesOf, zooRound } from './wayPlates.ts'

const was = TUNNELS.offered
afterEach(() => { TUNNELS.offered = was })
const meadow = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1e4, sightlines: true })
const held: Held = { kind: 'part', part: { type: 'pen', species: 'triceratops', fence: 'wire' } }

describe.each([false, true])('with tunnels offered: %s', (on) => {
  it('the hand has them to choose from, and lays a staff path otherwise', () => {
    TUNNELS.offered = on
    const { choice, held: as, preview } = heldThere(meadow(), held, cellOf(8, 10), 'south')
    expect(preview.ok).toBe(true)
    expect(choice ? platesOf(choice, 'tunnel').map((p) => p.is) : []).toEqual(on ? ['round', 'back'] : [])
    expect('way' in as && as.way === 'tunnel').toBe(on)
    if (preview.ok) expect(preview.after.pens.at(-1)!.tunnel === true).toBe(on)
  })
  it('the window of a pen that stands offers the walk all the way round it', () => {
    const out = act(meadow(), { type: 'pen', species: 'triceratops', corner: cellOf(8, 10), turn: 'south', fence: 'wire' })
    if (!out.ok) throw new Error('no pen')
    TUNNELS.offered = on
    expect(zooRound({ ...out.park }, out.park.pens.at(-1)!.id, 1e4) !== null).toBe(on)
  })
  it('the ground is lit for the ways he can have', () => {
    TUNNELS.offered = on
    expect(waysOffered()).toEqual(on ? ['back', 'tunnel'] : ['back'])
    // Its back is against a rock, and no staff path comes to it.
    const corner = cellOf(8, 10), rock = endsOf(corner, sideOf('triceratops'), 'south').back, bare = meadow()
    const area = { id: 'landing', site: { ...bare, terrain: bare.terrain.map((t, c) => (c === rock ? 'ridge' as const : t)) }, ride: null, ranges: [], resorts: [], nursery: null, sky: null } as unknown as Area
    expect(fitIn(area, { pen: 'triceratops' }, 'south').includes(corner)).toBe(on)
  })
})
