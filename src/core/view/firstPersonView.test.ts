/**
 * Unit `fp-view`: the first-person view models (the breach and the pen walk), pure and in Node,
 * on the hand-built corridor level. Pending until the unit lands: flip LIVE.
 */
import { describe, expect } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { isAssetName } from '../../contract/asset-names.ts'
import { PLAYER } from '../data/breach.ts'
import { seedOf } from '../ids.ts'
import { pending } from '../../testing/pending.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { breachScenery, breachView } from './firstPersonView.ts'

const LIVE = false
const test = pending('fp-view', LIVE)

const park = buildPark(PLANS.THRILL_SEEKER)
const level = corridorLevel()
const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk: riskOf(PLANS.THRILL_SEEKER), level, breach: corridorBreachState(level) }

describe('the breach view', () => {
  test('the scenery is built once per level, with unique keys and listed assets', () => {
    const s = breachScenery(level, park)
    const keys = s.entities.map((e) => e.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const e of s.entities) expect(isAssetName(e.asset)).toBe(true)
    expect(breachScenery(level, park)).toEqual(s)
  })

  test('the camera is at the player\'s eye; the HUD counts rounds, flares and relays; it is night', () => {
    const v = breachView(act, [])
    expect(v.mode).toBe('breach')
    expect(v.camera.at).toEqual({ x: act.breach.player.at.x, y: PLAYER.eyeHeight, z: act.breach.player.at.z })
    expect(v.hud).toMatchObject({ rounds: 12, flares: 1, relaysOn: 0, relaysTotal: 1, headlineNear: false })
    expect(v.lighting).toBe('breachNight')
    for (const e of v.entities) expect(isAssetName(e.asset)).toBe(true)
  })
})
