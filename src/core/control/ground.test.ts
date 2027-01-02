/** A bit of road lay alone at the back of a pen that no staff path reaches: first of one fed by a tunnel (2026-12-31), then of one with no way to it at all, as two stood in a newcomer's zoo (2027-01-02). The guards' truck made for it, and "No road for guards" was said. */
import { expect, it } from 'vitest'
import { KIND, W, isLane, isPath, penEnds, type FbPark } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { firstWith } from '../testing/isleWith.ts'
import { FW, GROUND, PER_CELL, groundOf } from './ground.ts'

/** The pens with a square of road at their back. */
const roadsAt = (park: FbPark): number[] => park.pens.filter((p) => {
  const { back } = penEnds(p), { kind } = groundOf(park), x0 = (back % W) * PER_CELL, y0 = Math.floor(back / W) * PER_CELL
  return back >= 0 && Array.from({ length: PER_CELL * PER_CELL }, (_, i) => kind[(y0 + Math.floor(i / PER_CELL)) * FW + x0 + (i % PER_CELL)]).includes(GROUND.road)
}).map((p) => p.id)

it('lays road at the back of a pen where a staff path comes to it, and else none', () => {
  const ledTo = (park: FbPark, id: number): boolean => { const k = park.kind[penEnds(park.pens.find((p) => p.id === id)!).back]!; return isLane(k) || isPath(k) }
  const { park, dug } = firstWith(1, (seed) => {
    const [park, dug] = (['back', 'tunnel'] as const).map((keepers) => playRunning(seed, 'careful', { days: 4, answers: 'closed', keepers }).run.park) as [FbPark, FbPark]
    return park.pens.some((p) => !p.tunnel && ledTo(park, p.id)) && dug.pens.some((p) => p.tunnel && penEnds(p).back >= 0 && !ledTo(dug, p.id)) ? { park, dug } : null
  }, 24, 'a staff path to a pen, and with tunnels one fed from below')
  expect(roadsAt(park).length).toBeGreaterThan(0)
  for (const p of [park, dug]) expect(roadsAt(p).filter((id) => !ledTo(p, id))).toEqual([])
  // The same zoo with every staff path taken up, and the yards they came from: no keeper comes to any of them, and no road.
  const bare: FbPark = { ...park, buildings: park.buildings.filter((b) => b.kind === 'visitorCenter'), kind: park.kind.map((k) => (isLane(k) ? KIND.free : k)), laneParent: park.laneParent.map(() => -2) }
  expect(roadsAt(bare).filter((id) => !ledTo(bare, id))).toEqual([])
})
