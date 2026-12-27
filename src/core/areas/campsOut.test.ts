/** R432: who sits by the island's roads, on which evenings: before the big night, on its own evening, and some days after it (playtest day-6: "I want lamps, huts and somebody's kettle there when it is day again"). */
import { describe, expect, it } from 'vitest'
import type { CampKind } from '../../contract/journey.ts'
import { CAMPS, CAMP_TURNS } from '../data/camps.ts'
import { SITS } from '../data/landmarks.ts'
import { startJourney } from '../journey/areas.ts'
import { campsOf } from '../journey/camps.ts'
import { wokenAfter } from '../testing/wokenAfter.ts'
import { CAMP_AGAIN, CAMP_SAYS, campSays, PICTURE, thirdSays } from '../view/campWords.ts'
import { spoilersIn } from '../view/spoilers.ts'
import { campsAt, campsNow, campsThis, pictureComes, withCamps } from './campsOut.ts'
import { playIsle } from './play.ts'
import type { Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const island = playIsle(5, landingZoo(5), 'sensible', 16, { breeds: 'none' }).isle, night = startJourney(island).areas
/** The same island on the evening of another day. */
const on = (day: number, big: Isle['big'] = null, isle: Isle = island): Isle => ({ ...isle, day, big })
const kinds = (isle: Isle): CampKind[] => campsThis(isle).map((c) => c.kind)
const DAYS = Array.from({ length: 24 }, (_, d) => d)

describe('before the night', () => {
  it('is one or two of them on an evening, each again within a week, from six till the last ferry', () => {
    expect(night.length, 'an island with areas for all of them').toBe(4)
    for (const day of DAYS) { const n = kinds(on(day)).length; expect(n, `day ${day}`).toBeGreaterThan(0); expect(n, `day ${day}`).toBeLessThan(3) }
    for (const kind of CAMP_TURNS) for (const day of DAYS.slice(0, 17)) expect(DAYS.slice(day, day + 7).some((d) => kinds(on(d)).includes(kind)), `${kind} from day ${day}`).toBe(true)
    expect([17.9, 18, 20.5, 20.95, 3].map((h) => campsNow(on(3), h).length > 0)).toEqual([false, true, true, false, false])
  })
  it('is always where the night begun that evening would have it', () => {
    for (const day of DAYS) for (const c of campsThis(on(day))) {
      expect(campsOf(night)).toContainEqual({ kind: c.kind, by: c.by })
      expect([c.at.x, c.at.z]).toEqual(SITS[c.by])
    }
  })
  it('has the painter further on from week to week, and never quite done', () => {
    const stages = DAYS.flatMap((d) => campsThis(on(d)).filter((c) => c.kind === 'easel').map((c) => c.picture!))
    expect(stages).toEqual([...stages].sort((a, b) => a - b))
    expect([stages[0], stages.at(-1)]).toEqual([0, 3])
  })
})

it('on the evening of the night all of them are out whom its roads will have', () => {
  expect(kinds(on(20, { on: 21, came: null })).sort()).toEqual([...CAMP_TURNS].sort())
  expect(kinds(on(19, { on: 21, came: null })).length).toBeLessThan(3)
  // The picture is what the same night finds, on an island as young as one with a night can be.
  expect(campsThis(on(4, { on: 5, came: null })).find((c) => c.kind === 'easel')!.picture).toBe(3)
  // A day late, for want of a calm evening.
  expect(kinds(on(21, { on: 21, came: null }))).toHaveLength(4)
})

describe('after it', () => {
  const big = { on: 17, came: 17 }, evening = (nth: number, isle: Isle = island): Isle => on(big.came + nth - 1, big, isle)
  it('is nobody on the first evenings, and then one after another, each where it was', () => {
    expect([1, 2].map((n) => kinds(evening(n)))).toEqual([[], []])
    const first = (kind: CampKind): number => Array.from({ length: 12 }, (_, i) => i + 1).find((n) => kinds(evening(n)).includes(kind))!
    expect(CAMP_TURNS.map(first)).toEqual(CAMP_TURNS.map((k) => CAMPS.back[k]))
    expect(new Set(CAMP_TURNS.map(first)).size).toBe(4)
    // Whatever he builds or lets go from then on.
    const kept = withCamps(island, island), fewer = { ...kept, areas: kept.areas.slice(0, 2) }
    expect(campsAt(fewer)).toEqual(campsOf(night))
  })
  it('has the picture done on the painter’s third evening, and with the post a morning or two later, once', () => {
    const all = Array.from({ length: 30 }, (_, i) => evening(i + 1)), out = all.filter((i) => kinds(i).includes('easel')), stage = (i: Isle): number => campsThis(i).find((c) => c.kind === 'easel')!.picture!
    expect(out.slice(0, 4).map(stage)).toEqual([4, 4, 5, 0])
    const comes = all.filter((i) => pictureComes(i) !== null).map((i) => i.day - out[2]!.day)
    expect(comes).toEqual([1, 2, 3, 4, 5, 6, 7])
    // Two mornings it waits for a quiet one, and then for nothing.
    expect([1, 2, 3, 7].map((d) => pictureComes(on(out[2]!.day + d, big))!.loud)).toEqual([false, false, true, true])
    expect(pictureComes(on(20))).toBeNull()
  })
  it('has a third mug on one evening, for one of the men who came home, and whose it was', () => {
    const { run } = wokenAfter(island, ['Reyes', 'Dana'])
    const all = Array.from({ length: 30 }, (_, i) => evening(i + 1, { ...run.isle, seed: island.seed })), third = all.flatMap((i) => campsThis(i).flatMap((c) => (c.third ? [c.third] : [])))
    expect(third).toHaveLength(1)
    expect(['Reyes', 'Dana']).toContain(third[0]!.man)
    expect(run.isle.crew!.lost.filter((l) => l.how === 'fell').map((l) => l.name)).toContain(third[0]!.of)
    expect(run.isle.camps).toEqual(campsOf(startJourney(island).areas))
    // With none of them alive nobody sits there.
    expect(campsThis({ ...evening(CAMPS.back.kettle + 4), crew: { day: 16, men: [], lost: [] } }).every((c) => c.third === undefined)).toBe(true)
  })
})

describe('what they say', () => {
  const before = Object.values(CAMP_SAYS).flat(2), after = Object.values(CAMP_AGAIN).flat(2)
  it('is one short line, another on another evening, and gives nothing away', () => {
    for (const line of [...before, ...after]) { expect(line.length, line).toBeLessThan(76); expect(line, line).toMatch(/^[A-Z].*[.!?]$/) }
    expect(new Set([...before, ...after]).size).toBe(before.length + after.length)
    for (const line of before) { expect(spoilersIn(line), line).toEqual([]); expect(line, line).not.toMatch(/night|dark|afraid|siren|escape|animals? (is|are) out/i) }
    for (const kind of CAMP_TURNS) { const lines = DAYS.map((n) => campSays(kind, 0, n, false)); lines.slice(1).forEach((l, i) => expect(l).not.toBe(lines[i])) }
  })
  it('says not a word after it of where they were', () => {
    for (const line of [...after, thirdSays('Okafor'), thirdSays(null), PICTURE.from, PICTURE.says('the high land')]) expect(line).not.toMatch(/that night|we ran|ran away|hid\b|left it|the siren|loose/i)
    expect(campSays('gramophone', 0, 0, true)).toBe(CAMP_AGAIN.gramophone[0]![0])
    expect(campSays('gramophone', 0, 2, true)).toBe(CAMP_SAYS.gramophone[0]![0])
  })
})
