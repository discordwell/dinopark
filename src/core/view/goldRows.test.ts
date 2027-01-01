/** 2026-12-29: after each hedge other squares were gold, one of them over the roof of the stand, and nobody could tell how many it takes. */
import { expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { reading } from '../frontback/hand.ts'
import type { FbPark } from '../frontback/park.ts'
import { playRunning } from '../running/play.ts'
import { createGoldRows } from './goldRows.ts'
import { plantSays } from './gardenView.ts'

/** And two with more than one pen whose guests a hedge would spare the staff areas: there are fewer since the first staff paths go only where they feed (2027-01-01). */
const parks: readonly FbPark[] = [...Array.from({ length: 12 }, (_, i) => ['follower', i + 1] as const), ['optimiser', 7] as const, ['careful', 12] as const].map(([who, seed]) => ({ ...playRunning(seed, who, { days: 7, gardens: 'none', answers: 'closed' }).run.park, cashM: 50 }))
const HERE = { x: 0, z: 0 }

it('the gold squares are all there are from the first, stay the same till they are filled, and are counted down', () => {
  let filled = 0
  for (const start of parks) {
    const rows = createGoldRows(), first = rows.at(start, HERE)
    if (!first) continue
    let park = start, left = first.put
    // From the last to the first: whoever fills them picks his own order.
    for (const put of [...first.put].reverse()) {
      const lay = { type: 'decor', put: [put], take: [] } as const, out = act(park, lay)
      if (!out.ok) throw new Error(JSON.stringify(out.refusal))
      if (left.length > 1) expect(plantSays(park, put.kind, lay, out, rows.at(park, HERE, first.pen)).map((l) => l.text).join(' ')).toContain(`${left.length} more`)
      park = { ...out.park, cashM: 50 }
      left = left.filter((p) => p.spot !== put.spot)
      const now = rows.at(park, HERE, first.pen)
      if (left.length) expect(now).toMatchObject({ pen: first.pen, put: left })
      else expect(now?.pen).not.toBe(first.pen)
    }
    expect(reading(park).pens.find((p) => p.pen.id === first.pen)!.spoiledBy).toEqual([])
    filled++
  }
  expect(filled).toBeGreaterThan(1)
}, 60_000)

it('are those of the pen he has asked for, wherever the pointer is', () => {
  let two = 0
  for (const park of parks) {
    const rows = createGoldRows()
    for (const p of reading(park).pens) {
      const row = rows.at(park, HERE, p.pen.id)
      if (!row || row.pen === rows.at(park, HERE)!.pen) continue
      two++
      expect(row.pen).toBe(p.pen.id)
    }
  }
  expect(two).toBeGreaterThan(0)
}, 60_000)
