/** R429: one of the men who came home with him says a word of a pen's hatch, once, some days after the one about the front seat. */
import { beforeAll, describe, expect, it } from 'vitest'
import { ROSTER } from '../data/risk.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { areaAct } from './acts.ts'
import { hatchToTell } from './hatchTold.ts'
import { playIsle } from './play.ts'
import { startIsle } from './run.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

let plain: Isle, rides: Isle
beforeAll(() => {
  plain = playIsle(5, landingZoo(5), 'sensible', 9).isle
  const line = { id: 900, name: 'High Line', open: true, posts: [], closed: 'there' } as unknown as NonNullable<Isle['areas'][number]['site']['lines']>[number]
  rides = { ...plain, areas: plain.areas.map((a, i) => (i ? a : { ...a, site: { ...a.site, lines: [line] } })) }
}, 120_000)
const nightWas = (on: Isle, days: number): Isle => ({ ...on, big: { on: on.day - days, came: on.day - days }, crew: { day: on.day - days - 1, men: [{ name: ROSTER[1]! }], lost: [] } })

describe('the word about the hatch', () => {
  it('is never said before the night, nor in the first days after it, nor where nobody came home with him', () => {
    expect(hatchToTell({ ...plain, big: null })).toBeNull()
    expect(hatchToTell({ ...nightWas(plain, 0), big: { on: plain.day, came: null } })).toBeNull()
    expect([0, 1, 2].map((d) => hatchToTell(nightWas(plain, d)))).toEqual([null, null, null])
    expect(hatchToTell(nightWas(plain, 3))).toBe(ROSTER[1])
    expect(hatchToTell({ ...nightWas(plain, 3), crew: { day: 0, men: [], lost: [] } })).toBeNull()
  })

  it('waits for the word about the front seat, and three days more', () => {
    const on = nightWas(rides, 6)
    expect(hatchToTell(on), 'that one is still to come').toBeNull()
    const told = (ago: number): Isle => ({ ...on, seat: { since: on.day - ago, on: on.day - ago, said: true } })
    expect([0, 1, 2, 3].map((d) => hatchToTell(told(d)))).toEqual([null, null, null, ROSTER[1]])
    // He has sat there by himself, and will not be told of it.
    expect(hatchToTell({ ...on, sat: on.day - 1 })).toBe(ROSTER[1])
  })

  it('is said once, and that goes with the save', () => {
    const out = areaAct(nightWas(plain, 5), { do: 'toldHatch' })
    if (!out.ok) throw new Error('nobody was to say it')
    expect(areaAct(out.isle, { do: 'toldHatch' }).ok).toBe(false)
    expect(openIsle(encodeIsle({ run: startIsle(out.isle) }, 0))!.run.isle.hatch).toBe(plain.day)
  })
})
