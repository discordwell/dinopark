/** What seven newcomers paid for without knowing it (2026-12-31): a staff path that only a part of went under the ground, and a walk "all round" that stopped at a house. */
import { expect, it } from 'vitest'
import { act, type Action } from './actions.ts'
import { reading } from './hand.ts'
import { W, cellOf, isLane, isPath, newFbPark, penEnds, type FbPark } from './park.ts'
import { laneDug } from './serves.ts'
import { roundSides, roundWay } from './ways.ts'

const meadow: FbPark = { ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 1e4, sightlines: true }
const does = (park: FbPark, a: Action): FbPark => { const out = act(park, a); if (!out.ok) throw new Error(`${a.type}: ${JSON.stringify(out.refusal)}`); return out.park }
const pen = (x: number, y: number, way: 'tunnel' | 'back'): Action => ({ type: 'pen', species: 'triceratops', corner: cellOf(x, y), turn: 'south', fence: 'wire', way })
const lanes = (park: FbPark): number[] => [...park.kind.keys()].filter((c) => isLane(park.kind[c]!))

it('a staff path goes underground whole at one price, from the yard to every gate it leads to over that square, and nobody goes hungry for it', () => {
  const bare = lanes(meadow).length, one = does(meadow, pen(8, 10, 'back')), park = does(one, pen(16, 10, 'back')), way: number[] = []
  for (let c = penEnds(park.pens[0]!).back; c >= 0; c = park.laneParent[c]!) if (isLane(park.kind[c]!)) way.push(c)
  expect(way.length).toBeGreaterThan(1)
  let shared = 0
  const fed = (p: FbPark): number => reading(p).pens.filter((x) => x.kept).length
  for (const c of way) {
    const dug = laneDug(park, c)
    // The bit of it that came with the lab stays where its door is.
    if (!dug) continue
    let now = park, paidM = 0
    for (const id of dug.ids) { const out = act(now, { type: 'tunnel', id }); if (!out.ok) throw new Error(out.refusal.code); now = out.park; paidM += out.priceM }
    expect(dug.priceM).toBeCloseTo(paidM, 9)
    expect(isLane(now.kind[c]!)).toBe(false)
    expect(fed(now)).toBeGreaterThanOrEqual(fed(park))
    // No stub at a gate it went to.
    for (const p of now.pens.filter((q) => dug.ids.includes(q.id))) expect(isLane(now.kind[penEnds(p).back]!)).toBe(false)
    if (dug.ids.length > 1) { shared++; expect(lanes(now)).toHaveLength(bare) }
  }
  expect(shared).toBeGreaterThan(0)
  expect(laneDug(park, [...park.kind.keys()].find((c) => isPath(park.kind[c]!))!)).toBeNull()
})

it('a walk round a pen says how far it goes: all round, or on so many sides where a house stands against one', () => {
  const free = does(meadow, pen(12, 8, 'tunnel')), its = free.pens[0]!
  expect(roundSides(free, its)).toBe('all')
  // A yard against its north fence, clear of its front.
  const { back } = penEnds(its), beside = [back - W - 1, back - W, back - 1 - W * 1].flatMap((corner) => (['north', 'east', 'west', 'south'] as const).map((turn): Action => ({ type: 'building', kind: 'yard', corner, turn }))).map((a) => act(free, a)).find((o) => o.ok)
  if (!beside?.ok) throw new Error('no room for a house at its back')
  expect(roundWay(beside.park, its).length).toBeLessThan(roundWay(free, its).length)
  expect(roundSides(beside.park, its)).toBe(3)
})
