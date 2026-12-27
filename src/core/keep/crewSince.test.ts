/**
 * An island whose night was before the men were kept (R408): far-8's own morning, which they were made for, had been woken to two versions earlier. The six are always the same and the
 * island knows its dead, so on opening it the others are there; and one of them says good morning, once, with the next dawn. The island is a real one, left in its night by the page of
 * version 108; its morning is made as every version before 206 made it, with not a word of who came home.
 */
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { morningAfterBig } from '../areas/bigOne.ts'
import { menAt } from '../areas/crew.ts'
import { tickIsle, type IsleRun } from '../areas/run.ts'
import type { Happened, Isle } from '../areas/state.ts'
import type { NightReport } from '../frontback/morning.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { lateMorning } from '../view/crewWords.ts'
import { encodeIsle, openIsle } from './isleKeep.ts'
import type { OldGame, Saved } from './old.ts'

const old = JSON.parse(gunzipSync(readFileSync(new URL('./old/cand-108.json.gz', import.meta.url))).toString()) as OldGame
const inItsNight = (): string => { const { stands } = JSON.parse(old.parts.night.save) as Saved; if (stands.at !== 'night') throw new Error('no night'); return stands.isle }
/** As a version before 206 woke to it and wrote it down, `later` ticks on. */
function woken(fallen: NightReport['fallen'], later: number, night?: NightReport): string {
  const { run } = openIsle(inItsNight())!
  if (!morningAfterBig(run, { ending: 'escape', broken: [], fallen })) throw new Error('no night was ahead')
  for (let i = 0; i < later; i++) tickIsle(run)
  const text = encodeIsle({ run, ...(night ? { night } : {}) }, 0)
  expect(text).not.toContain('"crew"')
  return text
}
const FAR8 = [{ name: 'Okafor', building: -1 }, { name: 'Lindqvist', building: -1, cut: true as const }]
const dawns = (run: IsleRun, days: number): Happened[] => { const all: Happened[] = [], before = run.told; let told = before; for (let i = 0; i < days * DAY_TICKS; i++) { tickIsle(run); if (run.told > told) { all.push(...run.events.slice(-(run.told - told))); told = run.told } } return all }

describe('an island that was woken to before they were kept', () => {
  it('has the four who came home, at work, and says of the two who did not only what it knows', () => {
    const { crew } = openIsle(woken(FAR8, 500))!.run.isle
    expect(crew!.men.map((m) => m.name)).toEqual(['Reyes', 'Dana', 'Marsh', 'Abara'])
    expect(crew!.lost).toEqual([{ name: 'Okafor', how: 'fell' }, { name: 'Lindqvist', how: 'first' }])
    expect(crew!.men.every((m) => m.post !== undefined)).toBe(true)
    const { isle } = openIsle(woken(FAR8, 500))!.run
    expect(isle.areas.flatMap((a) => a.site.buildings.flatMap((b) => menAt(isle, a.id, b.id)))).toHaveLength(4)
    expect(lateMorning(crew!, 1)!.text).toBe('Morning. Dana here, with Reyes, Marsh and Abara. We ought to have come by sooner. Okafor and Lindqvist did not come back.')
  })
  it('is said good morning with the next dawn, before anything else of that day, and never again', () => {
    const { run } = openIsle(woken(FAR8, 500))!, told = dawns(run, 3), at = told.findIndex((h) => h.kind === 'greets')
    expect(told.filter((h) => h.kind === 'greets')).toHaveLength(1)
    expect(told[at + 1]!.kind).toBe('dawn')
    const again = openIsle(encodeIsle({ run }, 0))!
    expect(again.run.isle.crew).toEqual(run.isle.crew)
    expect(dawns(again.run, 2).some((h) => h.kind === 'greets')).toBe(false)
  })
  it('is said it at once where it is the first morning yet', () => {
    const night: NightReport = { ending: 'escape', broken: [], fallen: FAR8 }, { run, night: kept } = openIsle(woken(FAR8, 0, night))!
    expect(kept).toBeDefined()
    expect(run.isle.crew!.men).toHaveLength(4)
    expect(run.isle.crew!.owes).toBeUndefined()
  })
  it('knows them by the stone as well; and with all of them dead nobody is there, and nobody says it', () => {
    const { run } = openIsle(woken([], 500))!
    expect(run.isle.crew!.men).toHaveLength(6)
    const stone = { ...run.isle, crew: undefined, stone: { names: ['Okafor', 'Reyes'], on: run.isle.day } } as unknown as Isle
    expect(openIsle(encodeIsle({ run: { ...run, isle: stone } }, 0))!.run.isle.crew!.men.map((m) => m.name)).toEqual(['Dana', 'Marsh', 'Abara', 'Lindqvist'])
    const none = openIsle(woken(['Okafor', 'Reyes', 'Dana', 'Marsh', 'Abara', 'Lindqvist'].map((name) => ({ name, building: -1 })), 500))!
    expect(none.run.isle.crew).toMatchObject({ men: [] })
    expect(lateMorning(none.run.isle.crew!, 0)).toBeNull()
    expect(dawns(none.run, 1).some((h) => h.kind === 'greets')).toBe(false)
  })
  it('is left alone before its night, and while that is ahead', () => {
    expect(openIsle(inItsNight())!.run.isle.crew).toBeUndefined()
    const { stands } = JSON.parse(old.parts.island.save) as Saved
    if (stands.at !== 'island') throw new Error('no island')
    expect(openIsle(stands.isle)!.run.isle.crew).toBeUndefined()
  })
})
