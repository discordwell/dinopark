/**
 * How a path lies that is pulled over the land by hand, counted over many zoos and islands: random pulls along his staff paths and anywhere, as the mouse draws them (game/builder/isoPointer.ts drawTo), laid by the plan of the hand itself.
 *   node tools/areas/pulls.ts [--islands=1-12] [--pulls=40] [--player=squares]
 * A row for either kind of pull: how many there were and were laid, and how many had nothing to lay; the squares laid; of those, on a staff path and along it, so that it comes out from under the walk on no side ("along"), and on one at all ("over"), and those of them that are a
 * bridge to look at (frontback/meadow.ts bridgesOf); pulls with more than one square on a staff path; squares in the water; what a pull cost.
 */
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { KIND, N, W, cellOf, inParcel, isLane, isPath, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import * as meadow from '../../src/core/frontback/meadow.ts'
import { createRng } from '../../src/core/rng.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { layPlan } from '../../src/core/view/layWay.ts'
import { drawTo } from '../../src/game/builder/isoPointer.ts'

const asked = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? or
const [from, to] = asked('islands', '1-12').split('-').map(Number) as [number, number], many = Number(asked('pulls', '40'))
const row = () => ({ pulls: 0, laid: 0, nothing: 0, squares: 0, along: 0, over: 0, bridges: 0, twice: 0, water: 0, costM: 0 })
const rows = { 'along a staff path': row(), anywhere: row() }

function pull(park: FbPark, points: readonly number[], into: ReturnType<typeof row>): void {
  let line: { readonly i: number; readonly j: number }[] = []
  for (const c of points) line = drawTo(line, { i: xOf(c), j: yOf(c) })
  into.pulls++
  const plan = layPlan({ ...park, cashM: 1e4 }, 'path', line.map(({ i, j }) => cellOf(i, j)))
  if (!plan) into.nothing++
  if (!plan?.out.ok) return
  const after = plan.out.park, masks = meadow.pathMasks(after), over = plan.cells.filter((c) => isLane(park.kind[c]!)), bridges = 'bridgesOf' in meadow ? meadow.bridgesOf(after) : new Map<number, never>()
  const along = over.filter((c) => (meadow.joinMask(c, (n) => isLane(after.kind[n]!)) & ~masks.get(c)!) === 0)
  into.laid++; into.squares += plan.cells.length; into.along += along.length; into.over += over.length; into.bridges += over.filter((c) => bridges.has(c)).length
  if (along.length > 0 && process.argv.includes('--list')) console.log(`${points.map((c) => `${xOf(c)},${yOf(c)}`).join(' ')} | ${plan.cells.map((c) => `${xOf(c)},${yOf(c)}${over.includes(c) ? (bridges.has(c) ? 'B' : '!') : ''}`).join(' ')}`)
  into.twice += over.length > 1 ? 1 : 0; into.water += plan.cells.filter((c) => park.terrain[c] === 'water').length; into.costM += plan.out.priceM
}
let grounds = 0
function pullsOn(park: FbPark, seed: string): void {
  const rng = createRng(1).fork(seed), pick = <T>(of: readonly T[]): T => of[Math.floor(rng.next() * of.length)]!, all = Array.from({ length: N }, (_, c) => c)
  const lanes = all.filter((c) => park.kind[c] === KIND.lane), open = all.filter((c) => inParcel(park, c) && (park.kind[c] === KIND.free || isPath(park.kind[c]!)) && park.terrain[c] !== 'ridge')
  if (!open.length) return
  grounds++
  for (let n = 0; n < many; n++) {
    pull(park, [pick(open), pick(open)], rows.anywhere)
    if (!lanes.length) continue
    // He follows the road with a hand that is not steady: from beside it, over places on it, to beside it on either side.
    const run = [pick(lanes)]
    for (let k = 0; k < 7; k++) { const next = [1, -1, W, -W].map((d) => run.at(-1)! + d).filter((c) => lanes.includes(c) && !run.includes(c)); if (!next.length) break; run.push(pick(next)) }
    const beside = (c: number): number => pick([c, c + 1, c - 1, c + W, c - W].filter((q) => open.includes(q)).concat(c))
    pull(park, [beside(run[0]!), ...run.filter((_, k) => k > 0 && k < run.length - 1 && rng.next() < 0.7), beside(run.at(-1)!)], rows['along a staff path'])
  }
}
for (let s = from; s <= to; s++) {
  pullsOn(playRunning(s, 'follower', { leaves: true }).run.park, `zoo:${s}`)
  for (const area of playIsle(s, landingZoo(s), asked('player', 'squares') as IslePlayer, 11, { keepers: s % 2 ? 'back' : 'tunnel' }).isle.areas) pullsOn(area.site, `${s}:${area.id}`)
}
console.log(`${grounds} grounds of the zoos and islands ${from} to ${to}`)
for (const [name, r] of Object.entries(rows)) console.log(`${name.padEnd(18)} ${Object.entries(r).map(([k, v]) => `${k} ${k === 'costM' ? (v / r.laid).toFixed(2) : v}`).join(', ')}`)
