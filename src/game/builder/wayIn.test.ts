/**
 * The way in (brochure.md "The way in"): the builder, the console and the paper map draw the same
 * still pieces round the site, the gate and forecourt standing at the verge's opening south of the hall.
 */
import { describe, expect, it } from 'vitest'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { H, W } from '../../core/frontback/park.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { fbEntities } from './fbScene.ts'
import { splitStill } from './still.ts'
import { hallOf, wayIn } from './wayIn.ts'

// Round sixteen: read from the builder the site serves (fbScene's entities), not the old one's view.
describe('the way in', () => {
  const view = { site: { width: W, height: H, cellWorldMetres: CELL_WORLD_METRES }, entities: fbEntities(referencePark('sprawling').park, -1) }
  const D = view.site.height * view.site.cellWorldMetres

  it('puts the gate on the hall\'s line just beyond the south edge, and every piece is still scenery', () => {
    const hall = hallOf(view.entities)!
    const pieces = wayIn(view.site, hall)
    const gate = pieces.find((e) => e.asset === 'gate.site')!
    expect(gate.at.x).toBe(hall.at.x)
    expect(gate.at.z).toBeGreaterThan(D)
    expect(pieces.some((e) => e.asset === 'vehicle.shuttle')).toBe(true)
    expect(splitStill(pieces).moving).toEqual([])
  })

  it('draws only the verge and the suburb round a site with no hall', () => {
    const pieces = wayIn(view.site, null)
    expect(pieces.length).toBeGreaterThan(0)
    expect(pieces.every((e) => e.asset === 'ground.verge' || e.asset === 'ground.suburb')).toBe(true)
  })

  it('lays one suburb round the zoo, the same with the hall as the builder and the console would draw it', () => {
    const suburbs = wayIn(view.site, hallOf(view.entities)).filter((e) => e.asset === 'ground.suburb')
    expect(suburbs).toHaveLength(1)
    expect(wayIn(view.site, hallOf(view.entities)).filter((e) => e.asset === 'ground.suburb')).toEqual(suburbs)
  })
})
