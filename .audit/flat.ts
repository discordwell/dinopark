import type { Terrain } from '../src/contract/park.ts'
import { act } from '../src/core/frontback/actions.ts'
import { spotAt } from '../src/core/frontback/pieces.ts'
import { N, newFbPark, W, cellOf, inParcel, type FbPark } from '../src/core/frontback/park.ts'
let p: FbPark = { ...newFbPark(1, Array.from({ length: N }, (): Terrain => 'open')), round: 2, cashM: 300, sightlines: true }
const o = act(p, { type: 'decor', put: Array.from({ length: 10 }, (_, i) => ({ kind: 'trees' as const, spot: spotAt((i + 2) * 4 + 1, 15 * 4 + 1), turn: 'south' as const, look: 0, ink: 0 })), take: [] })
if (o.ok) p = o.park
const q = act(p, { type: 'pen', species: 'triceratops', corner: cellOf(6, 9), turn: 'north', fence: 'wire' })
if (q.ok) { console.log(q.laid, p.decor!.length, q.park.decor!.length); p = q.park }
for (let y = 0; y < N / W; y++) console.log(String(y).padStart(2), Array.from({ length: W }, (_, x) => (inParcel(p, y * W + x) ? p.kind[y * W + x] : '-')).join(''))
