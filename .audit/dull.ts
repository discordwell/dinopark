import { act } from '../src/core/frontback/actions.ts'
import { readLine } from '../src/core/frontback/line.ts'
import { SW } from '../src/core/frontback/pieces.ts'
import { cellOf, newFbPark, type FbPark, type LinePost } from '../src/core/frontback/park.ts'
const flat: FbPark = { ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 200 }
const st = (x: number, y: number): LinePost => ({ what: 'station', corner: cellOf(x, y), turn: 'south', door: cellOf(x + 1, y + 2) }), mast = (x: number, y: number): LinePost => ({ what: 'mast', cell: cellOf(x, y), high: false })
const o = act(flat, { type: 'decor', put: Array.from({ length: 32 }, (_, i) => ({ kind: 'flowers' as const, spot: 14 * 4 * SW + SW * 2 + 24 + i * 2, turn: 'south' as const, look: 0, ink: 0 })), take: [] })
if (!o.ok) throw new Error(JSON.stringify(o.refusal))
console.log(o.park.decor!.length, readLine(o.park, { posts: [st(3, 13), mast(10, 14), mast(17, 14), st(23, 13)], ring: false, cabin: 'closed', cabins: 4 }).marks.map((m) => [m.mark, m.at, m.worth, m.mark === 'dull' ? [m.from, m.to] : m.mark === 'sight' ? m.thing.kind : '']))
