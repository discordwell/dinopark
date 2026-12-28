/** day-5, 2026-12-26: a gondola's first posts snapped onto the blossom trees and the poplars he had just planted, and it took nine hovers and two minutes to find a free spot: "once not what my hand meant" (R387, D182). */
import { expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { postCells, stationSpots } from '../frontback/lineAct.ts'
import { postAt } from '../frontback/line.ts'
import { plantedOn, spotAt } from '../frontback/pieces.ts'
import { xOf, yOf, type FbPark, type LinePost } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { aimAt, litFor, type Hold } from './lineView.ts'

/** A zoo with trees planted on every third square that takes a tower from its first station. */
function planted(seed: number): { park: FbPark; a: LinePost } {
  let park: FbPark = { ...playRunning(seed, 'follower', { days: 6, gardens: 'none' }).run.park, cashM: 400 }
  const a = stationSpots(park)[Math.floor(stationSpots(park).length / 2)]!.post
  litFor(park, { posts: [a], next: 'low' }).forEach((c, i) => {
    if (i % 3) return
    const out = act(park, { type: 'decor', put: [{ kind: 'trees', spot: spotAt(xOf(c) * 4 + 1, yOf(c) * 4 + 1), turn: 'south', look: 0, ink: 0 }], take: [] })
    if (out.ok) park = out.park
  })
  return { park, a }
}

it('stands a tower or a station beside his trees where there is room, and on them only where there is none', () => {
  let trees = 0, beside = 0, stations = 0
  for (const seed of [5, 7, 101, 103, 104]) {
    const { park, a } = planted(seed), his = plantedOn(park), hold: Hold = { posts: [a], next: 'low' }, lit = litFor(park, hold)
    expect(his.size).toBeGreaterThan(3)
    for (const cell of lit) {
      const at = { x: xOf(cell) + 0.5, y: yOf(cell) + 0.5 }, aim = aimAt(park, hold, at)!, post = aim.add.at(-1)!
      if (aim.station || aim.fault) continue
      // On open ground it stands where he points.
      if (!his.has(cell)) { expect(postCells(post)).toContain(cell); continue }
      trees++
      const free = lit.some((c) => !his.has(c) && Math.hypot(xOf(c) - xOf(cell), yOf(c) - yOf(cell)) <= 2)
      if (!free) continue
      beside++
      expect(postCells(post).some((c) => his.has(c))).toBe(false)
      expect(Math.hypot(postAt(post).x - at.x, postAt(post).y - at.y)).toBeLessThanOrEqual(2.4)
    }
    for (const cell of his) {
      const aim = aimAt(park, { posts: [], next: 'station' }, { x: xOf(cell) + 0.5, y: yOf(cell) + 0.5 })
      if (!aim || aim.fault) continue
      const near = stationSpots(park).some((s) => s.wayM === 0 && !postCells(s.post).some((c) => his.has(c)) && Math.hypot(postAt(s.post).x - xOf(cell) - 0.5, postAt(s.post).y - yOf(cell) - 0.5) < 2)
      if (near) { stations++; expect(postCells(aim.add[0]!).some((c) => his.has(c))).toBe(false) }
    }
  }
  expect(beside).toBeGreaterThan(20)
  expect(beside).toBeGreaterThan(trees * 0.8)
  expect(stations).toBeGreaterThan(0)
}, 120_000)
