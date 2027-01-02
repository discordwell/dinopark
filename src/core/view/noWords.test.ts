/** day-4, 2026-12-26: "Pressed High on two towers, got a refusing noise both times and no word why." No press by day is refused without its reason (R380). */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { act, type Action, type Refusal } from '../frontback/actions.ts'
import { cellOf, newFbPark, type FbPark, type LinePost } from '../frontback/park.ts'
import { REFUSAL_CODES } from '../frontback/view.ts'
import { towerTurned, withoutPost } from './lineView.ts'
import { noSays, shortOf } from './noWords.ts'
import { NO_WHY, partNo } from './refusals.ts'
import { LAND } from '../data/frontBack.ts'

const PURSE = { cashM: 4.2, monthM: 2.44 } as const
const flat = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 200 })
const done = (p: FbPark, a: Action): FbPark => { const out = act(p, a); if (!out.ok) throw new Error(JSON.stringify(out.refusal)); return out.park }
const station = (x: number, y: number): LinePost => ({ what: 'station', corner: cellOf(x, y), turn: 'south', door: cellOf(x + 1, y + 2) })
const mast = (x: number, y: number, high: boolean): LinePost => ({ what: 'mast', cell: cellOf(x, y), high })
const why = (park: FbPark, a: Action): string => { const out = act(park, a); return out.ok ? 'taken' : noSays(park, a, out.refusal, PURSE) }

describe('a refusal says why (R380)', () => {
  it('has a whole sentence for every refusal there is, whatever of it is known', () => {
    const park = flat()
    for (const code of REFUSAL_CODES) {
      const says = noSays(park, null, { code, cell: cellOf(9, 9), priceM: 6, cashM: 4.2, needM: 7, want: 3, lack: 'bowl', why: 'long', what: 'pen', id: 1 } as unknown as Refusal, PURSE)
      expect(says, code).toMatch(/^[A-Z$].*\.$/)
      expect(says, code).not.toMatch(/undefined|NaN|null/)
    }
  })

  it('names the house a tower must stay high for, and says it of the tower taken out too', () => {
    const yard = done(flat(), { type: 'building', kind: 'yard', corner: cellOf(11, 8), turn: 'south' })
    const park = done(yard, { type: 'line', do: 'lay', id: null, ring: false, posts: [station(3, 8), mast(9, 8, true), mast(14, 8, true), station(19, 8)] }), line = park.lines![0]!
    expect(why(park, towerTurned(line, 1, false))).toBe('Cabins would hit the keeper yard: keep this pylon high.')
    expect(why(park, { type: 'line', do: 'lay', id: line.id, ring: false, posts: withoutPost(park, line, 1) })).toMatch(/^Cable too long without this pylon: 8 squares at most\.$/)
  })

  it('says how much is missing and how fast it comes, and nothing of a month before one is over', () => {
    expect(shortOf(6, PURSE)).toBe('$1.8M short. You earn $2.5M a month.')
    expect(shortOf(6, { ...PURSE, monthM: null })).toBe('$1.8M short.')
    expect(shortOf(4.24, { ...PURSE, monthM: -1 })).toBe('$40K short. You lose money each month.')
  })

  it('has no grey button left that keeps its reason to itself', () => {
    // What is worn, chosen or bought already is no refusal; a list's own rows show their price.
    const already = /on_ \? |worn === c|look\[of\] === i|v\.drawn \? |c\.paid \? 'disabled'|v\.kindM\(k\) > v\.cashM|now \? `data-b="fly"|\$\{on \? `data-action="which"/
    const silent = ['running', 'areas', 'builder'].flatMap((of) => {
      const dir = join(import.meta.dirname, '../../game', of)
      return readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).flatMap((f) => readFileSync(join(dir, f), 'utf8').split('\n').flatMap((l, i) => (l.includes("'disabled'") && !already.test(l) ? [`${of}/${f}:${i + 1}`] : [])))
    })
    expect(silent).toEqual([])
  })
})

// 2027-01-02: with every plot bought "Not your land yet." sent him to look for the sign that sells more.
it('says "yet" of land only while there is some to be bought', () => {
  const park = flat(), off = { code: 'parcel-closed', cell: 0 } as const
  expect(partNo({ ...park, bought: LAND.plots.length - 1 }, off)).toBeNull()
  expect(partNo({ ...park, bought: LAND.plots.length }, off)).toBe(NO_WHY.land)
})
