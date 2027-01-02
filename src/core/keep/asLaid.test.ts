/**
 * Nights that 325's own code left (writing 6), 100 seconds into a landing, the road out of it and the second zone of three small islands. Till 340 each went on on the ground it was left on, to the bit. Since 341 a stand is knocked over only where it has ground all
 * round it (land/place/escape.ts), and the stop by the road has another body (data/footprints.ts): so each goes on on today's ground, he where he stood and with all he had, and once this version has written it to the bit. On island 4 the airfield's step lies in a thicket, where the radio stood hidden till then.
 */
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { Isle } from '../areas/state.ts'
import { clearBelow, inTheRoom, zoneBelow } from '../breach/roomPlace.ts'
import { distance } from '../geom/vec2.ts'
import { layLeg } from '../journey/legs.ts'
import { openIsle } from './isleKeep.ts'
import { encodeNight, journeyIn, openNight } from './nightKeep.ts'

interface Left { readonly isle: string; readonly place: string; readonly text: string }
const { isles, nights } = JSON.parse(gunzipSync(readFileSync(new URL('./asLaid/v325.json.gz', import.meta.url))).toString()) as { readonly isles: Readonly<Record<string, string>>; readonly nights: readonly Left[] }
const isleOf = (name: string): Isle => openIsle(isles[name]!)!.run.isle
const read = (text: string): { readonly night: number; readonly ground: string; readonly breach: BreachState } => JSON.parse(text) as ReturnType<typeof read>

describe('a night left under writing 6', () => {
  it.each(nights.map((n) => [`${n.isle}, ${n.place}`, n] as const))('%s', (_, { isle: name, text }) => {
    const isle = isleOf(name), was = read(text)
    expect(was.night).toBe(6)
    const back: BreachAct = openNight(text, layLeg(isle, journeyIn(text, isle)!))!, { player, rounds, racksTaken, dead } = back.breach
    // Where he stood; but one left below in a hall that lies elsewhere today, on its floor: since 2027-01-02 a hall by a yard has its door in the yard's own wall, and lies some metres on with it.
    const hall = zoneBelow(back.level, player)
    expect(distance(player.at, was.breach.player.at) < 6 || (hall !== undefined && was.breach.player.underground === player.underground && inTheRoom(hall, player.at) && clearBelow(hall, player.at)), `he goes on at ${player.at.x}, ${player.at.z}`).toBe(true)
    expect({ rounds, racksTaken, dead }).toEqual({ rounds: was.breach.rounds, racksTaken: was.breach.racksTaken, dead: was.breach.dead })
    const kept = encodeNight(back, 0), again: BreachAct = openNight(kept, layLeg(isle, journeyIn(kept, isle)!))!
    expect(again.ground).toBe(back.ground)
    expect(read(encodeNight(again, 0)).breach).toEqual(read(kept).breach)
  }, 240_000)

  it('begun today, the landing of island 4 has the radio beside the thicket it stood in', () => {
    const name = Object.keys(isles).find((k) => k.startsWith('4:'))!, isle = isleOf(name), j = journeyIn(nights.find((n) => n.isle === name && n.place === 'the landing')!.text, isle)!, { laidBy, ...leg } = j.leg as Extract<Journey['leg'], { kind: 'area' }>
    expect(laidBy).toBe(6)
    const [before, today] = [j, { ...j, leg }].map((x) => layLeg(isle, x).level), { radio } = today!.way!.airfield, hides = (l: typeof today, p: typeof radio): boolean => l!.land!.stands.some((s) => s.kind === 'thicket' && distance(s.at, p) < s.radius)
    expect([hides(before, before!.way!.airfield.radio), hides(today, radio)]).toEqual([true, false])
  }, 240_000)
})
