// Which careful zoo has ground where a raptor's pen fits, nobody feeds it and a yard would: node .audit/find-yard.ts
import { FB_SPECIES } from '../src/core/data/frontBack.ts'
import { act } from '../src/core/frontback/actions.ts'
import { stepsWithFood } from '../src/core/frontback/facing.ts'
import { H, TURNS, W, cellOf, endsOf } from '../src/core/frontback/park.ts'
import { playRunning } from '../src/core/running/play.ts'
import { heldAction, type Held } from '../src/core/view/fbView.ts'
import { richOf } from '../src/core/view/bestTurn.ts'
import { yardFor } from '../src/core/view/yardSpot.ts'

const RAPTOR: Held = { kind: 'part', part: { type: 'pen', species: 'velociraptor', fence: 'wire' } }, { side, reach } = FB_SPECIES.velociraptor
for (const seed of [1, 2, 3, 4, 5, 6]) for (const days of [7, 9]) {
  const { run } = playRunning(seed, 'careful', { days }), park = richOf(run.park), walk = stepsWithFood(park), found: string[] = []
  if (run.park.round < FB_SPECIES.velociraptor.round) continue
  for (let x = 0; x + side <= W; x++) for (let y = 0; y + side <= H; y++) {
    const corner = cellOf(x, y), fits = TURNS.filter((t) => act(park, heldAction(RAPTOR, corner, t)).ok)
    if (fits.length && fits.every((t) => { const n = walk[endsOf(corner, side, t).back] ?? -1; return n < 0 || n > reach })) { const s = yardFor(run.park, RAPTOR, corner, fits[0]!); found.push(`${corner}${s ? `:yard ${s.corner} $${s.priceM}` : ''}`) }
  }
  console.log(seed, days, found.length, found.filter((f) => f.includes('yard')).slice(0, 6).join('  '))
}
