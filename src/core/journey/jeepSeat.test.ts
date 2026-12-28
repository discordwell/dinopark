/** Whoever gets into a jeep sits up in it (450; playtest far-9, 2026-12-27, 4100 to 4114: "from the seat I saw only black, because I was still crouched in the car"), and ducks in it when he asks to. */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { breachView } from '../view/firstPersonView.ts'
import { jeepUses } from './jeep.ts'
import { roadNight } from './road.ts'

const laid = roadNight({ seed: 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], crossed: true } satisfies RoadSpec, oneNight('compact'))

it('down as he gets in, he sits up with his eyes over the dashboard; C has him duck, and not before', () => {
  const b = laid.breach, n = b.jeeps!.findIndex((j) => j.dead === undefined), at = b.jeeps![n]!.at
  const near = Array.from({ length: 24 }, (_, k) => ({ x: at.x + 1.9 * Math.sin((k * Math.PI) / 12), z: at.z + 1.9 * Math.cos((k * Math.PI) / 12) }))
  const by = (p: { x: number; z: number }): BreachAct => ({ ...laid, breach: { ...b, tick: 6000 as Tick, opening: null, armed: true, phase: 'crossing', actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), player: { ...b.player, at: p, feet: groundAt(laid.level, p), yaw: Math.atan2(-(at.x - p.x), -(at.z - p.z)), pitch: 0, stance: 'crouch', stoop: 1, underground: null, inside: null } } })
  let act = by(near.find((p) => jeepUses(laid.level, by(p).breach).some((u) => u.does === 'in' && u.id === n))!)
  const go = (input: Partial<FirstPersonInput>, seconds: number): void => { for (let i = 0; i < seconds * TICK_HZ; i++) { const r = advanceBreach(act, { ...IDLE_INPUT, ...input }); if (!r.ok || r.state.act !== 'breach') throw new Error('left'); act = r.state } }
  const eye = (): number => breachView(act, []).camera.at.y - groundAt(act.level, act.breach.jeeps![n]!.at)
  go({ crouch: true }, 0.1)
  go({ crouch: true, use: true }, 0.1)
  expect(act.breach.player.jeep?.id).toBe(n)
  go({ crouch: true }, 2)
  expect(act.breach.player.stance).toBe('walk')
  expect(eye()).toBeGreaterThan(JEEP.seat.eye - 0.1)
  go({}, 0.2)
  go({ crouch: true }, 1.5)
  expect(act.breach.player.stance).toBe('crouch')
  expect(eye()).toBeLessThan(JEEP.seat.low + 0.15)
})
