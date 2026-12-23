/** 2026-12-23: getting down is felt (playtests one-1, one-2 and one-3 could not tell whether they were down or up): the eye, the gun in the hand and the ear say it, moving or still. */
import { expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import { TICK_HZ } from '../data/scale.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { breachView } from '../view/firstPersonView.ts'

it('down, the eye is low, the gun is drawn in, and it is heard once each way', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const hold = (crouch: boolean, seconds: number) => {
    const events: GameEvent[] = []
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      const r = stepNight(act, { ...IDLE_INPUT, crouch })
      act = r.act
      events.push(...r.events)
    }
    const view = breachView(act, events)
    return { eye: view.camera.at.y, low: view.hands!.low, heard: view.sounds.map((s) => s.sound).filter((s) => s === 'step.down' || s === 'step.up') }
  }
  const up = hold(false, 1)
  const down = hold(true, 1)
  expect(up.low).toBe(0)
  expect(down.low).toBe(1)
  expect(up.eye - down.eye).toBeGreaterThan(0.6)
  expect(down.heard).toEqual(['step.down'])
  expect(hold(false, 1).heard).toEqual(['step.up'])
})
