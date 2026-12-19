/**
 * R129 (6), "the row of faces starts whole": strangers G and H read "YOUR DETAIL 4/6 ALIVE" before anything had
 * happened as two already lost (breach-h s-002, e-092). R160 (stranger T: "Six faces, two red-crossed" on the first
 * frame; three crossed in compact's opening, none seen to fall): the row holds the men who start the night alive; the
 * cut's cull is shown as fewer men, never as crossed faces, and nobody crosses in the opening.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { HudView } from '../../contract/view.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { openingRunner } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { startBreach } from '../breach/start.ts'
import { seedOf } from '../ids.ts'
import { breachView } from './firstPersonView.ts'

const gone = (rows: HudView['detail']) => rows.filter((d) => d.state === 'culled' || d.state === 'dead').length

describe('the row of faces through the opening', () => {
  for (const [name, plan] of [['thrill', PLANS.THRILL_SEEKER], ['careful', PLANS.CAREFUL]] as const) {
    it(`${name}: the men the cull leaves, none crossed, from the cut to the map`, () => {
      const park = buildPark(plan)
      const risk = riskOf(plan)
      const level = generateBreachLevel(park, risk, seedOf(1))
      let act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }
      const culled = level.detail.culled
      expect(culled.length).toBeGreaterThan(0)
      const left = park.detail.filter((d) => !culled.includes(d.id)).map((d) => d.id)
      for (let i = 0; act.breach.opening !== null && i < 60 * 30; i++) {
        const rows = breachView(act, []).hud.detail
        expect(rows.map((d) => d.member)).toEqual(left)
        expect(gone(rows)).toBe(0)
        const next = advanceBreach(act, openingRunner(act))
        if (!next.ok || next.state.act !== 'breach') throw new Error('the opening went wrong')
        act = next.state
      }
      expect(act.breach.opening).toBeNull()
      expect(gone(breachView(act, []).hud.detail)).toBe(0)
      expect(breachView(act, []).hud.detail.map((d) => d.member)).toEqual(left)
    })
  }
})
