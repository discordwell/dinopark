/** day-3b, 2026-12-27 (D326): the front seat of its own rides had been there for days, and an old hand with a coaster on its island never met it: only a button on the ride's card spoke of it. */
import { beforeAll, describe, expect, it } from 'vitest'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { ROSTER } from '../data/risk.ts'
import { areaAct } from './acts.ts'
import { playIsle } from './play.ts'
import { isleRuns, startIsle, tickIsle } from './run.ts'
import { rideToTell, seatDawn, seatToTell } from './seatTold.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

let plain: Isle, isle: Isle
beforeAll(() => {
  plain = playIsle(5, landingZoo(5), 'sensible', 9).isle
  // A gondola of his that is open: nothing but its number and that it runs is asked of it here.
  const line = { id: 900, name: 'High Line', open: true, posts: [], closed: 'there' } as unknown as NonNullable<Isle['areas'][number]['site']['lines']>[number]
  const at = plain.areas[0]!
  isle = { ...plain, areas: plain.areas.map((a) => (a === at ? { ...a, site: { ...a.site, lines: [line] } } : a)) }
}, 120_000)
const nightWas = (on: Isle, days: number): Isle => ({ ...on, big: { on: on.day - days, came: on.day - days }, crew: { day: on.day - days - 1, men: [{ name: ROSTER[1]! }, { name: ROSTER[3]! }], lost: [] } })

describe('one of them tells him of the front seat', () => {
  it('never before the night, nor on the morning after it, nor with no ride of his running', () => {
    expect(seatToTell(seatDawn({ ...isle, big: null }, true))).toBeNull()
    expect(seatToTell(seatDawn({ ...isle, big: { on: isle.day, came: null } }, true))).toBeNull()
    expect(seatToTell(seatDawn(nightWas(isle, 0), true))).toBeNull()
    expect(rideToTell(plain)).toBeNull()
    expect(seatToTell(seatDawn(nightWas(plain, 3), true))).toBeNull()
  })
  it('on the first quiet morning, by the name of one who lives; and where none does nobody\'s', () => {
    const told = seatToTell(seatDawn(nightWas(isle, 1), true))!
    expect(told).toMatchObject({ area: isle.areas[0]!.id, ride: 900, what: 'gondola' })
    expect([ROSTER[1], ROSTER[3]]).toContain(told.by)
    expect(seatToTell(seatDawn({ ...nightWas(isle, 1), crew: { day: 0, men: [], lost: [] } }, true))!.by).toBeNull()
  })
  it('waits for a quiet one, but not past the fourth', () => {
    let on = nightWas(isle, 1)
    const said: boolean[] = []
    for (let i = 0; i < 4; i++) { on = seatDawn(on, false); said.push(seatToTell(on) !== null); on = { ...on, day: on.day + 1 } }
    expect(said).toEqual([false, false, false, true])
  })
  it('once, and never once he has sat there; and it goes with the save', () => {
    const on = seatDawn(nightWas(isle, 1), true), out = areaAct(on, { do: 'toldSeat' })
    expect(seatToTell({ ...on, sat: on.day })).toBeNull()
    if (!out.ok) throw new Error('nobody was to say it')
    expect(areaAct(out.isle, { do: 'toldSeat' }).ok).toBe(false)
    expect(seatToTell(seatDawn({ ...out.isle, day: on.day + 1 }, true))).toBeNull()
    expect(openIsle(encodeIsle({ run: startIsle({ ...out.isle, areas: plain.areas }) }, 0))!.run.isle.seat).toEqual({ since: on.day, on: on.day, said: true })
  })
  it('is asked for at each dawn of the island\'s clock', () => {
    const r = startIsle({ ...nightWas(plain, 1), cashM: 400 }), day = r.isle.day
    while (r.isle.day === day && isleRuns(r)) tickIsle(r)
    expect(r.tick % DAY_TICKS).toBe(0)
    // No ride stands on it, and so nobody will ever be told.
    expect(r.isle.seat).toBeUndefined()
  })
})
