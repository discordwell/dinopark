// A hash of every tick of scripted nights on parks with no coaster: run at two commits, the lines must be the same.
import { createHash } from 'node:crypto'
import { nightAtTheDoor } from '../../tools/play/night.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { FRESH_SNEAK, nextSneakStep } from '../../src/core/scripted/sneakBot.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import type { BreachAct } from '../../src/contract/game.ts'
const own = (seed: number): BreachAct => withOneNight(atTheDoor(nightOf(playRunning(seed, 'careful', { days: 9, leaves: true, lines: 'good' }).run.park, seed as never).act))
for (const [place, seed] of [['compact', 1], ['sprawling', 1], ['exposed', 3], ['zoo', 5], ['zoo', 3]] as const) {
  let act = place === 'zoo' ? own(seed) : nightAtTheDoor(place, seed, { way: 'map', night: 'one' })!.act, mind = FRESH_SNEAK, n = 0
  const h = createHash('sha256')
  h.update(JSON.stringify([act.level.geometry.colliders, act.level.land, act.level.own ?? null, act.level.packs, act.level.prowl]))
  for (; n < 30 * 60 * 7; n++) {
    const step = nextSneakStep(act, 0.3, mind); mind = step.mind
    const r = advanceBreach(act, step.input)
    if (!r.ok || r.state.act !== 'breach') break
    act = r.state
    h.update(JSON.stringify([act.breach.player, act.breach.actors.map((a) => [a.at, a.mode, a.facing]), act.breach.prowl, act.breach.headline, act.breach.cables ?? null, r.events]))
  }
  console.log(place, seed, n, h.digest('hex').slice(0, 24))
}
