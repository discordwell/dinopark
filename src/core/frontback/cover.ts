/**
 * R146: the licence can always be met. s.7 asks a security station within 500 m of every guest path; a
 * park the player has filled must still have places a station can stand that reach the paths no station
 * reaches. `stationPlaces` lists them (the screen's "where a station could go"), and `coverOf` shows a set
 * of them, each placed on the park the one before left, that covers every guest path.
 */
import { ACT, BUILDING_SIDE } from '../data/frontBack.ts'
import { act, type Action } from './actions.ts'
import { H, TURNS, W, xOf, yOf, type FbPark, type Turn } from './park.ts'
import { uncoveredPath } from './rules.ts'

/** A place the hand takes a station at now (money aside), and the uncovered guest path cells it would reach. */
export interface StationPlace {
  readonly corner: number
  readonly turn: Turn
  readonly covers: readonly number[]
}

/** The path cells a building at `corner` reaches by s.7's ruler: its middle within ACT.radiusCells of the cell's. */
const reaches = (corner: number, cells: readonly number[]): number[] => {
  const x = xOf(corner) + BUILDING_SIDE / 2, y = yOf(corner) + BUILDING_SIDE / 2
  const r2 = ACT.radiusCells * ACT.radiusCells
  return cells.filter((c) => (xOf(c) + 0.5 - x) ** 2 + (yOf(c) + 0.5 - y) ** 2 <= r2)
}

/** Every place a station stands now, money aside, that reaches a guest path cell no station reaches; most reached first. */
export function stationPlaces(park: FbPark): StationPlace[] {
  const open = uncoveredPath(park)
  if (!open.length) return []
  const rich: FbPark = { ...park, cashM: Infinity }
  const out: StationPlace[] = []
  for (let y = 0; y + BUILDING_SIDE <= H; y++) {
    for (let x = 0; x + BUILDING_SIDE <= W; x++) {
      const corner = y * W + x
      const covers = reaches(corner, open)
      if (!covers.length) continue
      const turn = TURNS.find((t) => act(rich, { type: 'building', kind: 'station', corner, turn: t }).ok)
      if (turn) out.push({ corner, turn, covers })
    }
  }
  return out.sort((a, b) => b.covers.length - a.covers.length || a.corner - b.corner)
}

/**
 * A set of station clicks that leaves no guest path uncovered, chosen greedily (the place reaching most
 * first, each on the park the one before left), or null when the places run out first. Money aside.
 */
export function coverOf(park: FbPark): Action[] | null {
  let p: FbPark = { ...park, cashM: Infinity }
  const clicks: Action[] = []
  for (;;) {
    if (!uncoveredPath(p).length) return clicks
    const top = stationPlaces(p)[0]
    if (!top) return null
    const click: Action = { type: 'building', kind: 'station', corner: top.corner, turn: top.turn }
    const out = act(p, click)
    if (!out.ok) return null
    clicks.push(click)
    p = out.park
  }
}
