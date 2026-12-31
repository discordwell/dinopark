/**
 * The room the night begins in has its door toward the guests' walk, also where a pocket lies on its other side: a resort of island 1109 as it was built (2026-12-31). The yard's service road is reckoned without the hotel and lay
 * through the pocket into it, the door opened there, and nobody came from it to the way out: "Cannot read properties of null (reading 'slice')" as the zone was laid, and as every road was on whose skyline it stood.
 */
import { expect, it } from 'vitest'
import type { ParkStand } from '../contract/park.ts'
import { squareCells } from '../core/frontback/park.ts'
import { seedOf } from '../core/ids.ts'
import { buildPark, cell, riskOf, type ParkPlan } from '../testing/parks.ts'
import { generateBreachLevel } from './generate.ts'

const PLAN: ParkPlan = {
  name: 'a resort with a pocket',
  // The yard (0, 0), the water and the hotel (0, 4) close the pocket but for the square of the room, (3, 3).
  map: { 1: '...~~', 2: '..~~~' },
  pens: [{ species: 'gallimimus', corner: [5, 7], tier: 1 }],
  views: [{ kind: 'deck', pen: 0, cells: [[8, 8]] }],
  walk: [[7, 5], [4, 5], [4, 3], [4, 6], [8, 6], [8, 9]],
  visitorCenter: [8, 4], lab: [0, 0], bunker: [3, 3], strongpoint: [9, 6], stations: [],
  demoThrill: 0, risk: [], operations: [], bridgeRounds: 0, ipo: { valuationM: 100, reached: true, pastContainLine: false },
}
const HOTEL: ParkStand = { key: 'hotel', what: 'hotel', cells: squareCells(cell(0, 4), 3)!, x: 0, y: 4, w: 3, d: 3, turn: 'east', walls: 'rooms', storeys: 3, highM: 36, inside: 'rooms' }

it('opens on the walk and not into the pocket, and the zone is laid', () => {
  const level = generateBreachLevel({ ...buildPark(PLAN), stands: [HOTEL] }, riskOf(PLAN), seedOf(1))
  expect(level.door).toBe(cell(4, 3))
})
