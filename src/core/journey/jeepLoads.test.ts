/**
 * 568 (playtest far-11, 2026-12-27, 630 and after): "my gun said CLICK: empty. My count was wrong: the two loose rounds from the glove box were never loaded (R in the car does nothing and said nothing)." In a jeep that
 * stands he looks into his cylinder and loads it as anywhere; in one that goes his hand goes to the gun and comes back to the wheel.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { breachView } from '../view/firstPersonView.ts'
import { jeepHands } from '../view/jeepView.ts'
import { jeepHolds, onJeep } from './jeep.ts'
import { roadNight } from './road.ts'
import { offLine, pointAlong, yawAlong } from './roadLine.ts'

const road = roadNight({ seed: 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], crossed: true } satisfies RoadSpec, oneNight('compact'))

/** He sits in one whose motor runs, at that pace, two rounds in his coat and three chambers fired. */
function sits(pace: number) {
  const { level, breach: b } = road, along = offLine(level.road!.lines[0]!, level.road!.fork!).along - 60, q = pointAlong(level.road!.lines[0]!, along)
  const n = { ...b.jeeps![0]!, at: q.at, yaw: yawAlong(q.along), runs: true, took: true as const, shells: true as const, turned: 9, road: { arm: 0, along, off: 0, pace } }, seat = onJeep(n, JEEP.seat)
  let act: BreachAct = { ...road, breach: { ...b, tick: 6000 as Tick, opening: null, armed: true, phase: 'crossing', jeeps: [n], rounds: 3, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })),
    hands: { ...b.hands!, loose: 2, chambers: ['live', 'live', 'live', 'spent', 'spent', 'empty'], open: 0 }, player: { ...b.player, at: seat, feet: groundAt(level, seat), yaw: n.yaw, pitch: 0, underground: null, inside: null, jeep: { id: 0, since: 0 as Tick, door: seat } } } }
  const go = (input: Partial<FirstPersonInput>, seconds: number, each?: () => void): void => {
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      const r = advanceBreach(act, { ...IDLE_INPUT, ...input })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
      act = r.state
      each?.()
    }
  }
  return { go, now: () => act }
}

it('in one that stands a press of R opens the cylinder and puts in what his coat has, as on his feet, and R held does', () => {
  for (const held of [0.1, 5]) {
    const d = sits(0)
    let open = 0
    d.go({ open: true }, held, () => { open = Math.max(open, d.now().breach.hands!.open) })
    d.go({}, 8 - held, () => { open = Math.max(open, d.now().breach.hands!.open) })
    expect(open).toBe(1)
    expect(d.now().breach.hands!.loose, `held ${held} s`).toBe(0)
    expect(d.now().breach.rounds).toBe(5)
    // And then the wheel has both his hands again.
    expect(d.now().breach.hands!.open).toBe(0)
    expect(jeepHolds(d.now().breach, IDLE_INPUT)).toBe(true)
  }
}, 60_000)

it('in one that goes his right hand goes to the gun and comes back to the wheel, once a press, and nothing is loaded', () => {
  const d = sits(9), hands = () => jeepHands(d.now())!, wheel = (): number => distance({ x: hands().right.x, z: hands().right.z }, { x: hands().left.x, z: hands().left.z })
  d.go({ moveZ: 1 }, 0.3)
  const rests = hands().right.y - groundAt(d.now().level, d.now().breach.jeeps![0]!.at), apart = wheel()
  let low = Infinity, away = 0
  d.go({ moveZ: 1, open: true }, 1.6, () => { low = Math.min(low, hands().right.y - groundAt(d.now().level, d.now().breach.jeeps![0]!.at)); if (hands().right.y - hands().left.y < -0.2) away++ })
  expect(low).toBeLessThan(rests - 0.25)
  // Held on, it does not go again and again; and it is back.
  expect(away / TICK_HZ).toBeLessThan(JEEP.feels)
  expect(Math.abs(wheel() - apart)).toBeLessThan(0.1)
  expect(d.now().breach.hands!.open).toBe(0)
  expect(d.now().breach.hands!.loose).toBe(2)
  d.go({ moveZ: 1 }, 0.3)
  expect(d.now().breach.player.jeep!.feels).toBeUndefined()
  expect(breachView(d.now(), []).camera).toBeDefined()
}, 60_000)
