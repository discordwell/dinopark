/**
 * A scripted builder's zoo cut to its night at once (R287), from the test page only: `?day=run&seed=5&played=careful&days=9&lines=good&cut=door`,
 * with `&gardens=full` for one who furnishes all of it (core/testing/ownZoo.ts). `cut=room` begins in the control room, `cut=door`
 * at the guard's post, `cut=200,310,90` where one stands at those metres, looking that many degrees round from north, and
 * `cut=51,411,135,5.2` that many metres up: on a deck of his gondola. Saved nowhere.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { withoutRides } from '../../core/frontback/rides.ts'
import { nightOf } from '../../core/frontback/night.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { playRunning, type Builder } from '../../core/running/play.ts'
import { FRESH_MIND, nextBreachStep } from '../../core/scripted/breachBot.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { furnished } from '../../core/testing/ownZoo.ts'
import { advanceGame } from '../../core/game.ts'
import type { Stage } from '../../gfx/stage.ts'
import { layOneNight, whileItIsLaid } from '../app/cutNight.ts'
import { createApp } from '../app/hooks.ts'

/** The zoo an address asks for, on the morning after its days. */
export function ownZooOf(q: URLSearchParams): { readonly park: FbPark; readonly seed: number } {
  const seed = Number(q.get('seed') ?? 5), lines = q.get('lines')
  const { run } = playRunning(seed, (q.get('played') ?? 'careful') as Builder, { days: Number(q.get('days') ?? 9), leaves: true, ...(lines === 'good' || lines === 'careless' ? { lines } : {}), ...(q.get('gardens') === 'none' ? { gardens: 'none' as const } : {}) })
  return { park: q.get('gardens') === 'full' ? furnished(run.park) : run.park, seed }
}

/** The night with its opening played through, and one standing at `at`. */
function stood(night: BreachAct, [x, z, degrees, up]: readonly number[]): BreachAct {
  let act = night, mind = FRESH_MIND
  for (let i = 0; act.breach.opening !== null && i < 3600; i++) {
    const step = nextBreachStep(act, 0.3, 'escape', 'screen', mind)
    mind = step.mind
    const next = advanceGame(act, { act: 'breach', input: step.input })
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
  }
  const { feet: _f, fell: _g, ...player } = act.breach.player
  return { ...act, breach: { ...act.breach, doorSince: null, player: { ...player, at: { x: x!, z: z! }, yaw: (-(degrees ?? 0) * Math.PI) / 180, pitch: 0, inside: null, ...(up === undefined ? {} : { feet: up }) } } }
}

export async function openOwnNight(stage: Stage, q: URLSearchParams, headless: boolean): Promise<void> {
  const { park, seed } = ownZooOf(q), from = q.get('cut') ?? 'door'
  const cut = nightOf(park, seed as Seed).act
  const start = (night: BreachAct): void => {
    const at = from.split(',').map(Number)
    const app = createApp(stage, { headless, start: at.length > 1 ? stood(night, at) : night, saving: undefined, cutByClick: false })
    window.__dino = app.hooks
    app.hooks.step(0)
    app.hooks.ready = true
  }
  whileItIsLaid(layOneNight(from === 'room' ? cut : atTheDoor(cut), withoutRides(park)), start)
}
