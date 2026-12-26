/** Zoos whose free ground is planted as day-5 planted hers (rows of trees with beds between), and whether the gold square for each kind lies on them. node .audit/fields.ts [zoos] */
import { act } from '../src/core/frontback/actions.ts'
import { SW, spotAt } from '../src/core/frontback/pieces.ts'
import { KIND, xOf, yOf, sideOf, squareCells, type FbPark } from '../src/core/frontback/park.ts'
import { penOptions } from '../src/core/frontback/players.ts'
import { reading } from '../src/core/frontback/hand.ts'
import { STAR_ROUND } from '../src/core/frontback/rules.ts'
import { cutBy } from '../src/core/view/cutSays.ts'
import { goodSpot } from '../src/core/view/goodSpot.ts'
import { playRunning } from '../src/core/running/play.ts'
import { createRng } from '../src/core/rng.ts'

void SW
const n = { kinds: 0, gold: 0, fed: 0, cuts: 0, freeFed: 0, freeAmong40: 0, ms: 0 }
for (let seed = 101; seed < 101 + Number(process.argv[2] ?? 12); seed++) {
  let park: FbPark = { ...playRunning(seed, 'follower', { days: 7, gardens: 'none' }).run.park, cashM: 900 }
  const rng = createRng(seed).fork('fields'), free = [...park.kind.keys()].filter((c) => park.kind[c] === KIND.free && park.terrain[c] === 'open')
  // Three fields of three by four squares, each a square of trees and a square of flowers turn about.
  for (let k = 0; k < 3; k++) {
    const at = free[rng.int(free.length)]!
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) {
      const c = at + x + y * 30
      if (!free.includes(c)) continue
      const out = act(park, { type: 'decor', put: [{ kind: x % 2 ? 'trees' : 'flowers', spot: spotAt(xOf(c) * 4 + 1, yOf(c) * 4 + 1), turn: 'south', look: 0, ink: 1 }], take: [] })
      if (out.ok) park = out.park
    }
  }
  for (const species of ['triceratops', 'stegosaurus', 'gallimimus', 'diplodocus'] as const) {
    n.kinds++
    const t = performance.now(), g = goodSpot(park, species)
    n.ms += performance.now() - t
    if (!g) continue
    n.gold++
    const fed = (o: Extract<ReturnType<typeof act>, { ok: true }>): boolean => park.round < STAR_ROUND.kept || reading(o.park).pens.find((p) => p.pen.id === park.nextId)!.kept
    const out = act(park, { type: 'pen', species, corner: g.corner, turn: g.turn, fence: 'wire' } as never)
    if (out.ok && cutBy(park, out.park, out.laid)) n.cuts++
    if (g.fed) n.fed++
    const any = (limit: number): boolean => penOptions(park, [species], () => 'wire', limit, false, false).some((a) => { const o = act(park, a); return o.ok && !cutBy(park, o.park, o.laid) && fed(o) })
    if (any(40)) n.freeAmong40++
    if (any(4000)) n.freeFed++
  }
}
console.log(JSON.stringify(n))
void sideOf; void squareCells
