/**
 * Look round thirty-two (R194, ruling A: the name the paper prints "stands on a sign at the place, lit"): the airfield's
 * board and the town's gate carry the paper's own words to their art, as the variant; today's night has neither.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { withWay } from '../breach/mapNight.ts'
import { PLACE_SIGNS } from '../data/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from './firstPersonView.ts'
import { PLACE_LETTERS, placeName, placeSign, placeVariant } from './placeName.ts'

describe('a place\'s name as its sign\'s variant', () => {
  it('reads back as the art\'s capitals, the space kept', () => {
    expect(placeName(placeVariant('Airfield'))).toBe('AIRFIELD')
    expect(placeName(placeVariant('Town gate'))).toBe('TOWN GATE')
    expect(Number.isSafeInteger(placeVariant('Z'.repeat(PLACE_LETTERS)))).toBe(true)
  })
  it('carries a dark board, a board over a box and one low beside the airfield\'s, the name kept (R202, R208)', () => {
    const name = 'Z'.repeat(PLACE_LETTERS)
    expect(Number.isSafeInteger(placeVariant(name, { dark: true, overBox: true, beside: true }))).toBe(true)
    expect(placeSign(placeVariant(name, { dark: true, overBox: true, beside: true }))).toEqual({ name, dark: true, overBox: true, beside: true })
    expect(placeSign(placeVariant('Sensor', { overBox: true }))).toEqual({ name: 'SENSOR', dark: false, overBox: true, beside: false })
    expect(placeSign(placeVariant('Airfield'))).toEqual({ name: 'AIRFIELD', dark: false, overBox: false, beside: false })
  })
  it('names nothing below its range: the night\'s plain gate and the day\'s survey', () => {
    expect(placeName(0)).toBeNull()
    expect(placeName(81)).toBeNull()
  })
})

function armed(way: boolean): BreachAct {
  const found = referencePark('compact')
  const door = atTheDoor(nightOf(found.park, found.seed as Seed).act)
  let act = way ? withWay(door, 'map') : door
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 3000) throw new Error('the opening did not end')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return act
}

describe('the names at the places', () => {
  it('stand on the airfield\'s board and the town\'s gate, as the paper prints them', () => {
    const { entities } = breachView(armed(true), [])
    const board = entities.find((e) => e.key === 'way:sign:airfield')
    const gate = entities.find((e) => e.key === 'way:gate')
    expect(board?.asset).toBe('prop.sign.place')
    expect(placeName(board!.variant ?? 0)).toBe(PLACE_SIGNS.names!.airfield.toUpperCase())
    expect(placeName(gate!.variant ?? 0)).toBe(PLACE_SIGNS.names!.town.toUpperCase())
  })
  it('are not on today\'s night', () => {
    expect(breachView(armed(false), []).entities.some((e) => e.asset === 'prop.sign.place')).toBe(false)
  })
})
