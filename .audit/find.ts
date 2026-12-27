// A scripted zoo in which a raptor's pen fits where nobody feeds it, a yard would, and land is for sale; and one whose keepers' letter lies unopened.
import { FB_SPECIES } from '../src/core/data/frontBack.ts'
import { act } from '../src/core/frontback/actions.ts'
import { stepsWithFood } from '../src/core/frontback/facing.ts'
import { H, TURNS, W, cellOf, endsOf, plotOnOffer } from '../src/core/frontback/park.ts'
import { STAR_ROUND } from '../src/core/frontback/rules.ts'
import { playRunning } from '../src/core/running/play.ts'
import { richOf } from '../src/core/view/bestTurn.ts'
import { landSays } from '../src/core/view/landSays.ts'
import { yardFor } from '../src/core/view/yardSpot.ts'

const { side, reach } = FB_SPECIES.velociraptor
for (const seed of [1, 2, 3, 4, 5, 6]) for (const days of [1, 2, 3, 7, 9]) {
  const { run } = playRunning(seed, 'careful', { days }), park = richOf(run.park), walk = stepsWithFood(park), out: string[] = []
  if (run.sealed?.round === STAR_ROUND.kept) console.log('sealed', seed, days)
  if (run.park.round < FB_SPECIES.velociraptor.round || !plotOnOffer(run.park)) continue
  for (let c = 0; c < W * H && out.length < 4; c++) for (const turn of TURNS) {
    const corner = cellOf(c % W, Math.floor(c / W)), n = walk[endsOf(corner, side, turn).back] ?? -1
    if ((n >= 0 && n <= reach) || (c % W) + side > W || !act(park, { type: 'pen', species: 'velociraptor', corner, turn, fence: 'wire' }).ok) continue
    const y = yardFor(run.park, { kind: 'part', part: { type: 'pen', species: 'velociraptor', fence: 'wire' } }, corner, turn)
    if (y) out.push(`${corner}${turn[0]} yard ${y.corner} ${y.priceM.toFixed(1)}`)
  }
  console.log('raptor', seed, days, out.join('; '), '|', landSays(run.park))
}
