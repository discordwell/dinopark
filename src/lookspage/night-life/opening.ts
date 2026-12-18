// Advance the same seed, inputs and camera as the opening test without rendering intermediate ticks.
import { buildPark, THRILL_SEEKER as plan, riskOf } from '../../testing/parks.ts'
import { startBreach } from '../../core/breach/start.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { openingScenery } from '../../core/view/opening.ts'
import { seedOf } from '../../core/ids.ts'
import { OPENING } from '../../core/data/opening.ts'

const park = buildPark(plan),
  risk = riskOf(plan),
  seed = seedOf(1)
const level = generateBreachLevel(park, risk, seed)
export function opening(outside: boolean, t: number) {
  let act: BreachAct = {
    version: 1,
    act: 'breach',
    park,
    risk,
    seed,
    level,
    breach: startBreach(park, risk, level),
  }
  while (act.breach.opening) {
    const o = act.breach.opening
    const clock = outside
      ? o.beat === 'map'
        ? o.beatSeconds + OPENING.viewTurnSeconds
        : o.beat === 'outside'
          ? o.beatSeconds
          : -1
      : o.sinceCut
    if (clock >= t - 1e-6) {
      const v = breachView(act, [])
      return {
        level,
        camera: v.camera,
        lamps: v.lamps.filter((l) => l.key.startsWith('lamp:opening:')),
        set: [
          ...openingScenery(level),
          ...v.entities.filter((e) => e.key.startsWith('opening:') || e.asset === 'fp.hands'),
        ],
      }
    }
    const next = advanceBreach(act, o.sinceCut < 2.21 || o.beat === 'map' ? IDLE_INPUT : nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach' || o.sinceCut > 40) break
    act = next.state
  }
  throw Error('Opening beat missed')
}
