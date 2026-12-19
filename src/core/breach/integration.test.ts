/**
 * Regression tests for bugs found by playing whole runs (the gameplay integrator's). Each names the
 * run that showed it.
 */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import { cellOfWorld, memberId, penId, seedOf } from '../ids.ts'
import { penCells } from '../park/footprint.ts'
import { generateWithDraws } from '../../level/generate.ts'
import { corridorBreachState } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import { cellCentreWorld } from '../ids.ts'
import { HELI_BOARD } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import type { BreachAct } from '../../contract/game.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { spawnActors } from './animals/spawn.ts'

describe('a held animal stays in its own pen', () => {
  // Proof's seed 6: a held dilophosaurus whose relay stood beside the stegosaurus pen was homed in
  // the stegosaurus pen and killed the player beside the south station after every reload.
  it('spawns inside its pen even when its relay touches another pen', () => {
    const plan = PLANS.THRILL_SEEKER
    // No operations stun and a held roll on the tie: the dilophosaurus (pen 1, relay (12, 11) beside the stegosaurus pen) stays home.
    const park = { ...buildPark(plan), operations: { events: [], testRideDay: null, bridgeRounds: 0 as const } }
    const level = generateWithDraws(park, riskOf(plan), seedOf(6), { ties: [0.9, 0.9] })
    const dilo = level.animals.find((a) => a.pen === penId(1))
    expect(dilo?.state).toBe('held')
    const own = new Set(penCells(park.pens[1] as (typeof park.pens)[number]))
    expect(new Set(dilo?.cells)).toEqual(own)
    const held = spawnActors(level).filter((a) => a.pen === penId(1))
    expect(held.length).toBeGreaterThan(0)
    for (const actor of held) {
      const at = cellOfWorld(actor.at, level.cellWorldMetres)
      expect(at !== null && own.has(at), `actor ${actor.id} at ${JSON.stringify(actor.at)}`).toBe(true)
    }
  })
})

describe('the contain walk', () => {
  // Whole runs (thrill-seeker, seed 1 of the properties): alone on the contain walk the headline
  // kills you within 3 cells of its gate every time; the reload put you back on the walk, so the
  // run could never end. Back in the strongpoint you may choose again (r60, r92).
  it('offers the choice again when you walk back into the strongpoint', () => {
    const level = corridorLevel()
    const plan = PLANS.THRILL_SEEKER
    const m = level.cellWorldMetres
    const door = cellCentreWorld(cell(15, 10), m)
    const start = corridorBreachState(level)
    const breach: BreachState = {
      ...start,
      phase: 'contain',
      relaysOn: start.relaysOn.map(() => true),
      headline: { ...start.headline, phase: 'contain' },
      // Just west of the strongpoint's cell, facing east (yaw -pi/2 faces +x).
      player: { ...start.player, at: { x: door.x - m / 2 - 1, z: door.z }, yaw: -Math.PI / 2, inside: null },
    }
    let act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(plan), risk: riskOf(plan), level, breach }
    for (let i = 0; i < 60 && act.breach.phase === 'contain'; i++) {
      const next = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
      if (next.state.act !== 'breach') throw new Error(`left the breach: ${next.state.act}`)
      act = next.state
    }
    expect(act.breach.phase).toBe('atStrongpoint')
    // Round nineteen, step 5 (HELI_BOARD): the escape boards the helicopter and ends HELI_BOARD.seconds later.
    let escaped = advanceBreach(act, { ...IDLE_INPUT, choose: 'escape' })
    for (let i = 0; i < HELI_BOARD.seconds * TICK_HZ + 1 && escaped.state.act === 'breach'; i++) escaped = advanceBreach(escaped.state, IDLE_INPUT)
    expect(escaped.state.act).toBe('ending')
  })
})
