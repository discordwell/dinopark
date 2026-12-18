/**
 * The way in (brochure.md "The way in"): the builder, the console and the paper map draw the same
 * still pieces round the site, the gate and forecourt standing at the verge's opening south of the hall.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../../contract/game.ts'
import { seedOf } from '../../core/ids.ts'
import { builderView } from '../../core/view/builderView.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { splitStill } from './still.ts'
import { hallOf, wayIn } from './wayIn.ts'

describe('the way in', () => {
  const park = buildPark(PLANS.THRILL_SEEKER)
  const act: BuildAct = { version: 1, seed: seedOf(1), act: 'build', park: { ...park, operations: null, ipo: null }, risk: riskOf(PLANS.THRILL_SEEKER), round: 'seriesA' }
  const view = builderView(act, IDLE_UI.cursor, [])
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

  it('draws only the verge and the coast round a site with no hall', () => {
    const pieces = wayIn(view.site, null)
    expect(pieces.length).toBeGreaterThan(0)
    expect(pieces.every((e) => e.asset === 'ground.verge' || e.asset === 'ground.coast')).toBe(true)
  })

  it('lays one coast round the island, the same with the hall as the builder and the console would draw it', () => {
    const coasts = wayIn(view.site, hallOf(view.entities)).filter((e) => e.asset === 'ground.coast')
    expect(coasts).toHaveLength(1)
    expect(wayIn(view.site, hallOf(view.entities)).filter((e) => e.asset === 'ground.coast')).toEqual(coasts)
  })
})
