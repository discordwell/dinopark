/**
 * Sound eight, R152 (night-local-6: "I never saw or heard a helicopter"): the way out is heard from the frame the door
 * opens, where the view stands the helicopter (the shelter), and not before.
 */
import { describe, expect, it } from 'vitest'
import { startBreach } from '../../core/breach/start.ts'
import { cellCentreWorld, seedOf } from '../../core/ids.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { sceneOf } from './scene.ts'

describe('sound eight, R152: the way out heard', () => {
  it('is heard over the shelter, where the view stands the helicopter, once every relay is on, and not before', () => {
    const level = corridorLevel()
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const before = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
    const off = sceneOf(before, null)
    if (off.kind !== 'night') throw new Error(off.kind)
    expect(off.wayOut).toBeUndefined()
    const after = { ...before, breach: { ...before.breach, relaysOn: level.relays.map(() => true) } }
    const on = sceneOf(after, null)
    if (on.kind !== 'night') throw new Error(on.kind)
    expect(on.wayOut).toEqual(cellCentreWorld(level.strongpoint, level.cellWorldMetres))
    const heli = breachView(after, []).entities.find((e) => e.asset === 'vehicle.helicopter')
    expect(heli && Math.hypot(heli.at.x - on.wayOut!.x, heli.at.z - on.wayOut!.z)).toBeLessThan(level.cellWorldMetres)
    expect(breachView(before, []).entities.some((e) => e.asset === 'vehicle.helicopter')).toBe(false)
  })
})
