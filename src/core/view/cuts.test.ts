/**
 * R129 (6), "the row of faces starts whole": strangers G and H read "YOUR DETAIL 4/6 ALIVE" before anything had
 * happened as two already lost (breach-h s-002, e-092). R160 (stranger T, compact from the cut: "three faces crossed
 * during the scene and the door, and I saw none of them fall"): the row holds the men alive at the night's first frame,
 * none crossed; the cut's others are fewer faces, never crossed ones; the claw's man crosses at the grab, in your frame.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { HudView } from '../../contract/view.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { openingRunner } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { GRAB_AT } from '../breach/opening.ts'
import { startBreach } from '../breach/start.ts'
import { seedOf } from '../ids.ts'
import { breachView } from './firstPersonView.ts'

const gone = (rows: HudView['detail']) => rows.filter((d) => d.state === 'culled' || d.state === 'dead').length

describe('the row of faces through the opening', () => {
  for (const [name, plan] of [['thrill', PLANS.THRILL_SEEKER], ['careful', PLANS.CAREFUL]] as const) {
    it(`${name}: whole at the cut, the claw's man at the grab, the rest one at a time, all by the map`, () => {
      const park = buildPark(plan)
      const risk = riskOf(plan)
      const level = generateBreachLevel(park, risk, seedOf(1))
      let act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }
      const culled = level.detail.culled
      expect(culled.length).toBeGreaterThan(1)
      const room = level.detail.inRoom
      // Each frame's count of faces crossed, and when it changed; and how many faces the row held.
      const steps: { since: number; gone: number }[] = []
      const held = new Set<number>()
      for (let i = 0; act.breach.opening !== null && i < 60 * 30; i++) {
        const rows = breachView(act, []).hud.detail
        held.add(rows.length)
        const since = act.breach.opening.sinceCut
        if (steps.length === 0 || steps.at(-1)!.gone !== gone(rows)) steps.push({ since, gone: gone(rows) })
        const next = advanceBreach(act, openingRunner(act))
        if (!next.ok || next.state.act !== 'breach') throw new Error('the opening went wrong')
        act = next.state
      }
      expect(act.breach.opening).toBeNull()
      expect(room).not.toBeNull()
      expect(act.breach.grabSeen).toBe(true)
      // Whole at the cut, the cut's others not in it; the claw's man crossed at the grab, in the frame; nobody else.
      expect([...held]).toEqual([park.detail.length - culled.length + 1])
      expect(steps).toHaveLength(2)
      expect(steps[0]).toEqual({ since: 0, gone: 0 })
      expect(steps[1]!.since).toBeCloseTo(GRAB_AT, 1)
      expect(gone(breachView(act, []).hud.detail)).toBe(1)
    })
  }
})
