// Usage: node tools/look/hitch.ts. Round thirteen (step 6): the view's cost a frame at a time from the cut to ten seconds after the map, a view a tick as the screen draws them, on the three reference parks.
import type { BreachAct } from '../../src/contract/game.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { buildReferencePark } from '../test-door/parks.ts'
for (const name of ['compact', 'exposed', 'sprawling'] as const) {
  let act = cutAt(buildReferencePark(name)).act as BreachAct
  const opening: number[] = []
  const after: number[] = []
  for (let i = 0; i < 30 * 120; i++) {
    const t = performance.now()
    breachView(act, [])
    ;(act.breach.opening !== null ? opening : after).push(performance.now() - t)
    if (act.breach.opening === null && after.length > 30 * 10) break
    const next = advanceBreach(act, act.breach.opening !== null ? nextOpeningInput(act) : { ...IDLE_INPUT, moveZ: 1 })
    if (!next.ok || next.state.act !== 'breach') throw new Error('went wrong')
    act = next.state
  }
  const top = (xs: number[]) => [...xs].sort((a, b) => b - a).slice(0, 3).map((x) => x.toFixed(0)).join('/')
  const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!.toFixed(1)
  console.log(`${name}: opening ${opening.length} views, worst ${top(opening)} ms, median ${med(opening)}; after the map: first ${after[0]!.toFixed(0)} ms, worst ${top(after)}, median ${med(after)}`)
}
