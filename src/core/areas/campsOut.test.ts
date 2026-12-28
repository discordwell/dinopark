/** R432: who sits by the island's roads, and when: before the big night, as it begins, and some while after it (playtest day-6: "I want lamps, huts and somebody's kettle there when it is day again"). */
import { describe, expect, it } from 'vitest'
import type { CampKind } from '../../contract/journey.ts'
import { CAMPS, CAMP_TURNS } from '../data/camps.ts'
import { startJourney } from '../journey/areas.ts'
import { campsOf } from '../journey/camps.ts'
import { wokenAfter } from '../testing/wokenAfter.ts'
import { CAMP_SAYS, campSays, PICTURE_SAYS, thirdSays } from '../view/campWords.ts'
import { spoilersIn } from '../view/spoilers.ts'
import { campsAt, campsNow, campsThis, pictureHangs, withCamps } from './campsOut.ts'
import { playIsle } from './play.ts'
import { waysOn, type Isle } from './state.ts'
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
      expect(c.at).toEqual(waysOn(on(day)).sits(c.by))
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
    // Whatever he builds from then on; and by a zone he has sold there is nobody, for it has no road any more.
    const kept = withCamps(island, island), fewer = { ...kept, areas: kept.areas.slice(0, 2) }
    expect(campsAt({ ...kept, areas: [...kept.areas].reverse() })).toEqual(campsOf(night))
    expect(campsAt(fewer)).toEqual(campsOf(night).filter((c) => c.by === 'town' || fewer.areas.some((a) => a.id === c.by)))
  })
  it('has the picture done on the painter’s third evening, and on his wall from the next day on', () => {
    const all = Array.from({ length: 30 }, (_, i) => evening(i + 1)), out = all.filter((i) => kinds(i).includes('easel')), stage = (i: Isle): number => campsThis(i).find((c) => c.kind === 'easel')!.picture!
    expect(out.slice(0, 4).map(stage)).toEqual([4, 4, 5, 0])
    // A day or two are for a game that was not played on it; one he has taken down stays down.
    expect(all.filter(pictureHangs).map((i) => i.day - out[2]!.day)).toEqual([1, 2, 3])
    expect(pictureHangs(on(20))).toBe(false)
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
  const before = CAMP_TURNS.map((k) => CAMP_SAYS[k].line), after = [...CAMP_TURNS.flatMap((k) => CAMP_SAYS[k].back ?? []), thirdSays('Okafor'), thirdSays(null), PICTURE_SAYS]
  it('is mostly nothing: one of them has one short line, on one evening of three (R443)', () => {
    for (const line of [...before, ...after]) { expect(line.length, line).toBeLessThan(40); expect(line, line).toMatch(/^[A-Z].*[.!?]$/) }
    for (const kind of CAMP_TURNS) for (const later of [false, true]) {
      const said = DAYS.flatMap((n) => [0, 1].map((who) => campSays(kind, who, n, later))).filter((l) => l !== null)
      expect(said.length, kind).toBeLessThanOrEqual(DAYS.length / CAMPS.says)
    }
  })
  it('gives nothing away before the night, and says not a word after it of where they were', () => {
    for (const line of before) { expect(spoilersIn(line), line).toEqual([]); expect(line, line).not.toMatch(/night|dark|afraid|siren|escape|animals? (is|are) out/i) }
    for (const line of after) expect(line).not.toMatch(/that night|we ran|ran away|hid\b|left it|the siren|loose/i)
    expect([0, 3].map((n) => campSays('kettle', 0, n, true))).toEqual([CAMP_SAYS.kettle.back, CAMP_SAYS.kettle.line])
    // They have another record by then.
    expect(DAYS.map((n) => campSays('gramophone', 0, n, true)).every((l) => l === null)).toBe(true)
  })
})
