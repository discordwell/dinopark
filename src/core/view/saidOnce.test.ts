/** What holds the areas' gates is found out once a night (475; playtest far-10, 2026-12-27, as the cliffs began: "voice repeats the rule about the keepers' room: 3rd time, I minded: I KNOW IT"), a piece at a time (453). */
import { expect, it } from 'vitest'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { HeartId } from '../data/areas.ts'
import { SPEECH, secondsOf } from '../data/speech.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { spoken } from './speech.ts'

const night = oneNight('compact')
const after = (done: readonly HeartId[], leg: object = { kind: 'area', area: AT.aviary }): BreachAct => ({ ...night, journey: { areas: ['landing', AT.stables, AT.aviary], done, zones: ZONES, leg } as unknown as Journey })
const says = (act: BreachAct, ...events: GameEvent[]) => spoken(act, events, []).filter((c) => c.sound === 'voice.say')
const told: GameEvent = { kind: 'lockdown', at: 'airfield' }, stands: GameEvent = { kind: 'gateStill', at: { x: 0, z: 0 } }

it('on the landing, a piece at a time, none before the last is out and the pen has written', () => {
  const said = says(after([]), told)
  expect(said.map((c) => c.line)).toEqual(['you.roads', 'you.gates', 'you.below', 'you.pen'])
  for (let i = 1; i < said.length; i++) expect(said[i]!.after! - said[i - 1]!.after! - secondsOf(said[i - 1]!.line!)).toBeGreaterThan(0.4)
  // Room for the pen between the first and the second.
  expect(said[1]!.after! - said[0]!.after! - secondsOf('you.roads')).toBeGreaterThan(SPEECH.penAfter + 0.5)
  // No piece is a breath longer than a man takes who thinks: it was one of thirteen seconds.
  for (const c of said) expect(secondsOf(c.line!), c.line).toBeLessThan(4)
})
it('at that gate itself he says no more than what he has his hand on, and in every area after it nothing', () => {
  expect(says(after([]), stands).map((c) => c.line)).toEqual(['you.shut'])
  for (const act of [after(['landing']), after(['landing', AT.stables])]) {
    expect(says(act, stands)).toEqual([])
    expect(says(act, told)).toEqual([])
  }
})
it('but of a zone he could not be let into, on the road past it, that it is locked (journey/layAnyway.ts)', () => {
  expect(says(after(['landing', AT.stables], { kind: 'road', locked: AT.stables }), stands).map((c) => c.line)).toEqual(['you.shut'])
  expect(says(after(['landing', AT.stables], { kind: 'road' }), stands)).toEqual([])
})
