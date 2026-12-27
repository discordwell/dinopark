/** The front seat of his own rides (R405) is there from the morning after his night on, on an old island too, and never before; and he is told once that he has not been down here since. */
import { beforeAll, describe, expect, it } from 'vitest'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { hasSeat } from './frontSeat.ts'
import { playIsle } from './play.ts'
import { enterIsle, startIsle, type IsleRun } from './run.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

let isle: Isle
beforeAll(() => { isle = playIsle(5, landingZoo(5), 'sensible', 2).isle }, 120_000)
const after = (came: number, day = isle.day): IsleRun => startIsle({ ...isle, day, big: { on: came - 1, came } })
const sits = (r: IsleRun): boolean => enterIsle(r, { tick: r.tick, kind: 'act', act: { do: 'sits' } })

describe('the front seat', () => {
  it('is not there before the night: not while nothing is settled, not on the day it is to come, and not while it is on', () => {
    expect(hasSeat(startIsle({ ...isle, big: null }))).toBe(false)
    expect(hasSeat(startIsle({ ...isle, big: { on: isle.day, came: null } }))).toBe(false)
    // The night is the evening of a day, and `came` the day after it.
    expect(hasSeat(after(isle.day + 1))).toBe(false)
    expect(hasSeat({ ...after(isle.day), cut: true as never })).toBe(false)
  })

  it('is there the morning after, and on an island whose night was long ago', () => {
    expect(hasSeat(after(isle.day))).toBe(true)
    expect(hasSeat(after(1, 60))).toBe(true)
  })

  it('is taken for the first time once, and that goes with the save', () => {
    expect(sits(startIsle({ ...isle, big: null }))).toBe(false)
    const r = after(isle.day)
    expect(sits(r)).toBe(true)
    expect(sits(r)).toBe(false)
    const back = openIsle(encodeIsle({ run: r }, 0))!
    expect(back.run.isle.sat).toBe(isle.day)
    expect(sits(back.run)).toBe(false)
  })
})
