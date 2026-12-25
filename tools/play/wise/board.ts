/** The boards of islands whose player breeds toward an animal he has drawn, a line a morning: node tools/play/wise/board.ts [seeds=8] [days=12]. For finding one to look at: `?areas=1&seed=N&days=N&breeds=goal`. */
import { landingZoo } from '../../../src/core/areas/zoo.ts'
import { forHis } from '../../../src/core/areas/orders.ts'
import { playIsle } from '../../../src/core/areas/play.ts'

const [, , seeds = '8', days = '12'] = process.argv
for (let seed = 1; seed <= Number(seeds); seed++) {
  const zoo = landingZoo(seed)
  for (let d = 5; d <= Number(days); d++) {
    const { isle } = playIsle(seed, zoo, 'sensible', d, { breeds: 'goal' }), { orders, want, got, filled } = isle.bred
    console.log(`seed ${seed} day ${d}: ${orders.length} on the board, ${orders.filter((o) => forHis(isle, o)).length} for ${want ? Object.keys(want.genes).join('+') : 'nothing drawn'}; filled ${filled}, got ${got.length}; given ${(isle.given ?? []).filter((g) => g.came).map((g) => g.kind).join() || 'none'}`)
  }
}
