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

// two-1, 1647: "Going through Bramble's gate I heard myself get up and kneel down twice in one second."
it('through a keepers’ gate you stay as you are, down or up', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const gates = act.level.rooms!.flatMap((r) => r.hatches).filter((h) => h.fence === 'whole' && h.hold !== 'out').map((h) => h.gate)
  expect(gates.length).toBeGreaterThan(3)
  for (const g of gates) for (const crouch of [true, false]) for (const [from, to] of [[g.outside, g.inside], [g.inside, g.outside]] as const) {
    const { feet: _f, ...you } = act.breach.player
    let now: typeof act = { ...act, breach: { ...act.breach, actors: [], attention: [], player: { ...you, at: from, inside: null, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: 0, stance: crouch ? 'crouch' : 'walk', stoop: crouch ? 1 : 0 } } }
    const heard: string[] = []
    for (let i = 0; i < 2.5 * TICK_HZ; i++) {
      const r = stepNight(now, { ...IDLE_INPUT, crouch, use: i > 10 && i < 14 })
      now = r.act
      heard.push(...r.events.filter((e) => e.kind === 'stooped').map((e) => e.kind))
    }
    expect(Math.hypot(now.breach.player.at.x - to.x, now.breach.player.at.z - to.z), JSON.stringify(g.at)).toBeLessThan(1)
    expect(heard, `${JSON.stringify(g.at)} ${crouch ? 'down' : 'up'}`).toEqual([])
  }
})
