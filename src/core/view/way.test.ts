import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { openingRunner } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { startBreach } from '../breach/start.ts'
import { PLAYER } from '../data/breach.ts'
import { WAY } from '../data/look.ts'
import { seedOf } from '../ids.ts'
import { breachView } from './firstPersonView.ts'
import { warmWay, wayTo } from './way.ts'
// Look, round thirteen (step 6): the first view with the map in hand made every lead's walk field at once (0.6 to 0.9 s,
// one frame, at the pickup). The opening's views out of doors make them one a view, so the map comes up on them.
describe('the lead\'s ways are made before the map is taken', () => {
  it('a view a tick through the opening leaves no field for the first view with the map to make', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const level = generateBreachLevel(park, risk, seedOf(1))
    let act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }
    for (let i = 0; act.breach.opening !== null && i < 60 * 30; i++) {
      breachView(act, [])
      const next = advanceBreach(act, openingRunner(act))
      if (!next.ok || next.state.act !== 'breach') throw new Error('the opening went wrong')
      act = next.state
    }
    // Before the first view with the map: nothing left to make.
    for (const r of level.relays) expect(warmWay(level, r.box, PLAYER.useRangeMetres - WAY.inset), `relay ${r.id}`).toBe(false)
    expect(breachView(act, []).hud.map?.leads?.length).toBeGreaterThan(1)
  })
})

// R129 (2): the screen holds on the bunker door swinging shut only for a night lost (src/game/fp/death.ts); an
// ordinary reload, which brings back the men who fell since the save, is not one.
describe('a night begun again', () => {
  it('is told in the frame of its reload, and only then', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const level = generateBreachLevel(park, risk, seedOf(1))
    const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: { ...startBreach(park, risk, level), opening: null } }
    expect(breachView(act, [{ kind: 'reloaded', at: 'door', armed: false, nightLost: true }]).again).toBe(true)
    expect(breachView(act, [{ kind: 'reloaded', at: 'door', armed: false }]).again).toBeUndefined()
    expect(breachView(act, []).wakeAt).toBeDefined()
  })
})

// Round fourteen, step 3 (stranger J at compact's relay 2: "it went left, right, left as I worked round the barriers"):
// within WAY.nearMetres of its place the lead stands over the place, whatever stands between, so it cannot swing with
// the way's bends; farther out it still leads round.
describe('near its place the lead stands over it', () => {
  it('on a ring inside WAY.nearMetres of every relay; outside it, behind something, it leads round', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const level = generateBreachLevel(park, riskOf(PLANS.THRILL_SEEKER), seedOf(1))
    const reach = PLAYER.useRangeMetres - WAY.inset
    let round = 0
    for (const r of level.relays)
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 2 * Math.PI
        const ring = (d: number) => ({ x: r.box.x + d * Math.sin(a), z: r.box.z + d * Math.cos(a) })
        expect(wayTo(level, ring(WAY.nearMetres - 0.5), r.box, reach).clear).toBe(true)
        if (!wayTo(level, ring(WAY.nearMetres * 1.8), r.box, reach).clear) round++
      }
    expect(round).toBeGreaterThan(0)
  })
})
