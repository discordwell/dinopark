/**
 * R337: a game left in any version there has been is opened in this one with all a player would miss, and plays on. The files are real ones: those
 * named cand-NNN were written by those versions' own pages, the others by tools/keep-old.ts.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { chairIn } from '../areas/bigOne.ts'
import { cutArea } from '../areas/night.ts'
import { tickIsle } from '../areas/run.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { DAY_TICKS } from '../running/clock.ts'
import { RUN_RULES_STAMP, tickRun } from '../running/step.ts'
import { openIsle } from './isleKeep.ts'
import { openNight } from './nightKeep.ts'
import { factsOfIsle, factsOfNight, factsOfZoo, shapesNow, type OldGame, type Part, type Saved } from './old.ts'
import { openZoo, openZooLog } from './zooKeep.ts'

const dir = new URL('./old/', import.meta.url)
const files = readdirSync(dir).filter((f) => f.endsWith('.json.gz'))
const read = (f: string): OldGame => JSON.parse(gunzipSync(readFileSync(new URL(f, dir))).toString()) as OldGame

it('a game of today\'s shapes is among them', () => {
  expect(files, 'A shape of what is kept has changed (src/core/keep/keep.ts says how that is done). Run `node tools/keep-old.ts` and commit the file it writes.').toContain(`${shapesNow}.json.gz`)
})

describe.each(files)('%s', (f) => {
  const { parts } = read(f), saved = (part: Part): Saved => JSON.parse(parts[part].save) as Saved
  it.each(['zoo', 'closing', 'escape'] as const)('%s', (part) => {
    const { stands, rules } = saved(part), { facts } = parts[part]
    if (stands.at !== 'zoo') throw new Error('no zoo')
    const zoo = stands.log ? openZooLog(stands.log, rules) : openZoo(stands.zoo!)
    // One that kept its log alone is opened while today's rules take all that was done in it, and refused after that: it was the last that could be.
    if (stands.log && zoo === null) return expect(rules, 'one of today\'s rules is opened').not.toBe(RUN_RULES_STAMP)
    expect(zoo!.gone).toEqual([])
    // Played again by other rules the money is not to the cent what it was, nor the tick the page had got to between two.
    const { cashM: _m, tick: _t, ...is } = factsOfZoo(zoo!.run) as Record<string, unknown>, { cashM: _w, tick: _u, ...was } = facts as Record<string, unknown>
    expect(stands.log ? is : factsOfZoo(zoo!.run)).toEqual(stands.log ? was : facts)
    if (part === 'escape') expect(zoo!.fight!.orders.length).toBeGreaterThan(0)
    zoo!.run.escape = null
    for (let i = 0; i < DAY_TICKS; i++) tickRun(zoo!.run)
    expect(zoo!.run.tick).toBeGreaterThan((facts as { tick: number }).tick)
  })
  it.each(['island', 'islandEscape'] as const)('%s', (part) => {
    const { stands } = saved(part), { facts } = parts[part]
    if (stands.at !== 'island') throw new Error('no island')
    const isle = openIsle(stands.isle)!
    expect(isle.gone).toEqual([])
    // One from before saves held it as it stands is its last dawn and the day played again: by today's rules, so not for the same money, nor the eggs laid at the same hour.
    const again = (JSON.parse(stands.isle) as { areas: number }).areas === 2, is = factsOfIsle(isle.run) as { cashM: number; eggs: number }
    expect(is).toEqual({ ...facts, ...(again ? { cashM: is.cashM, eggs: is.eggs } : { cashM: Math.round((facts as { cashM: number }).cashM * 100) / 100 }) })
    if (part === 'islandEscape') expect(isle.fight!.orders.length).toBeGreaterThan(0)
    isle.run.escape = null
    for (let i = 0; i < DAY_TICKS; i++) tickIsle(isle.run)
    expect(isle.run.isle.day).toBeGreaterThan((facts as { day: number }).day)
  })
  it('night', () => {
    const { stands } = saved('night'), { facts } = parts.night
    if (stands.at !== 'night') throw new Error('no night')
    const { isle } = openIsle(stands.isle)!.run, { act, park } = cutArea(isle, chairIn(isle))!
    const night = openNight(stands.night, withOneNight(act, { built: park }))!
    expect(facts).toMatchObject(factsOfNight(night.breach))
  }, 120_000)
})

/** The names of the parts, for a file that lacks one. */
const PARTS: readonly Part[] = ['zoo', 'closing', 'escape', 'island', 'islandEscape', 'night']
it('every file has every part', () => { for (const f of files) expect(Object.keys(read(f).parts).sort()).toEqual([...PARTS].sort()) })
