/**
 * 594 (playtest day-6, 2026-12-27, of the dressing on a jeep's seat): "a red hole in my palm, a tin lid (somebody dressed my hand)", and later: "so I HAD a bandage all along ... I had written NO bandage left and went half
 * dead through two barns for nothing". Over the first he ever takes he says what it is.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { JEEP } from '../data/journey.ts'
import { LINES } from '../data/speech.ts'
import { SPOKEN_SECONDS } from '../data/speechSeconds.ts'
import { TICK_HZ } from '../data/scale.ts'
import { groundAt } from '../ground/world.ts'
import { onJeep } from '../journey/jeep.ts'
import { roadNight } from '../journey/road.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { spoken } from '../view/speech.ts'
import { knowsStill } from './ownHands.ts'

const road = roadNight({ seed: 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], crossed: true } satisfies RoadSpec, oneNight('compact'))
/** He sits down in a jeep with a dressing on its seat, and stays there for so long: what he says. */
function sitsDown(hands: Partial<NonNullable<BreachState['hands']>> = {}): { readonly said: readonly string[]; readonly act: BreachAct } {
  const { level, breach: b } = road, { took: _t, ...n } = b.jeeps![0]!, seat = onJeep(n, JEEP.seat), { roll: _r, took: _k, ...own } = b.hands!
  let act: BreachAct = { ...road, breach: { ...b, tick: 6000 as Tick, opening: null, armed: true, phase: 'crossing', jeeps: [{ ...n, shells: true }], actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), hands: { ...own, ...hands },
    player: { ...b.player, at: seat, feet: groundAt(level, seat), yaw: n.yaw, pitch: 0, underground: null, inside: null, jeep: { id: 0, since: 0 as Tick, door: seat } } } }
  const said: string[] = []
  for (let t = 0; t < 6 * TICK_HZ; t++) {
    const r = advanceBreach(act, IDLE_INPUT)
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
    act = r.state
    for (const c of spoken(act, r.events, [])) if (c.line?.startsWith('you.')) said.push(c.line)
  }
  return { said, act }
}

it('over the first bandage he takes he says what it is, once, in a few words that are recorded', () => {
  const { said, act } = sitsDown()
  expect(act.breach.hands!.roll).toBe(true)
  expect(said).toEqual(['you.roll'])
  expect(LINES['you.roll']!.text.split(' ').length).toBeLessThanOrEqual(5)
  expect(LINES['you.roll']!.text).toMatch(/bandage/i)
  expect(SPOKEN_SECONDS['you.roll']).toBeGreaterThan(0.5)
  // The next one he knows; and a night begun again takes nothing of it from him.
  expect(sitsDown({ rollTold: true }).said).toEqual([])
  expect(knowsStill(act.breach.hands, road.breach.hands!).rollTold).toBe(true)
}, 60_000)
