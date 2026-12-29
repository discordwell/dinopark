/** The viewing tower in the hand: what is gold is taken, and what is not says what is missing (2026-12-29: a gold square that was refused, and a tower nobody found). */
import { describe, expect, it } from 'vitest'
import { SCENE_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { playRunning } from '../running/play.ts'
import { penEnds, squareCells, sideOf, type FbPark } from '../frontback/park.ts'
import { TOWER_KIND } from './fbWords.ts'
import { TOWER_HAND, towerAt, towerMarks, towerPlaces, towerRows, towerSays } from './towerHand.ts'

/** Three zoos at the end of their last goal, their towers taken down: in the third two or three can stand. */
const parks: readonly FbPark[] = [1, 2, 3].map((seed) => playRunning(seed, 'careful').run.park).map((park) => ({ ...park, cashM: 100, pens: park.pens.map(({ tower: _, ...p }) => p) }))

describe('the viewing tower in the hand', () => {
  it('is taken at every platform that is gold, for the price it says, and at no other', () => {
    let gold = 0, pale = 0
    for (const park of parks) for (const at of towerPlaces(park)) {
      const out = act(park, { type: 'tower', id: at.pen })
      expect(out.ok, `pen ${at.pen}`).toBe(at.priceM !== null)
      if (!out.ok) { pale++; continue }
      gold++
      expect(out.priceM).toBe(at.priceM)
      expect(towerSays(park, at)).toMatchObject({ bad: false })
      expect(towerRows(park, at)[0]).toMatchObject({ text: `$${at.priceM!.toFixed(1)}M`, bad: false })
      expect(towerRows({ ...park, cashM: 1 }, towerPlaces({ ...park, cashM: 1 }).find((t) => t.pen === at.pen)!)[0]!.bad).toBe(true)
    }
    expect(Math.min(gold, pale)).toBeGreaterThan(0)
  })
  it('says how many kinds of which theme are missing', () => {
    let said = 0
    for (const park of parks) for (const at of towerPlaces(park)) if (at.have < SCENE_SPECIES && at.tag) { said++; expect(towerSays(park, at)).toEqual({ icon: 'view', bad: true, text: `${SCENE_SPECIES - at.have} more ${at.have === SCENE_SPECIES - 1 ? 'kind' : 'kinds'} of ${TOWER_KIND[at.tag]} in view` }) }
    expect(said).toBeGreaterThan(0)
  })
  it('is meant for a pen by its platform, the square beside that, and the pen itself; far from any it says where it goes', () => {
    const park = parks[0]!, pen = park.pens[0]!, front = penEnds(pen).front
    for (const c of [front, ...squareCells(pen.corner, sideOf(pen))!]) expect(towerAt(park, c)?.pen).toBe(pen.id)
    const far = park.kind.findIndex((_, c) => towerAt(park, c) === null)
    expect(far).toBeGreaterThanOrEqual(0)
    expect(towerSays(park, towerAt(park, far)).text).toBe(TOWER_HAND.where)
  })
  it('marks every platform, those where one can stand the strongest', () => {
    for (const park of parks) {
      const marks = towerMarks(park, null), of = new Map(marks.map((m) => [m.cell, m.opacity]))
      for (const a of towerPlaces(park)) for (const b of towerPlaces(park)) if (a.priceM !== null && b.priceM === null) expect(of.get(a.cell)).toBeGreaterThan(of.get(b.cell)!)
    }
  })
})
