/**
 * A scripted builder's zoo cut to its night at once (R287), from the test page only: `?day=run&seed=5&played=careful&days=9&lines=good&cut=door`,
 * with `&gardens=full` for one who furnishes all of it (core/testing/ownZoo.ts), and `&folk=all` for one of each of what he builds for the ten (data/folk.ts). `cut=room` begins in the control room, `cut=door`
 * at the guard's post, `cut=200,310,90` where one stands at those metres, looking that many degrees round from north, and
 * `cut=51,411,135,5.2` that many metres up: on a deck of his gondola. Saved nowhere. `&coasters=good` has him lay a coaster too, its front car with the head of
 * one that answers it, and `&walks=all` every pen dressed with the walk to it, `&moments=all` a statue of each time one was out: `cut=stair` begins at the foot of its station, `cut=brake` before its brake, `cut=climb` at the head of its climb; and with `&out=12` its train has been out twelve seconds then.
 * With `&tunnel=2` one through his third pen in glass (`line2`: a gondola), where `cut=glass` begins before its gateway and `cut=glass:9` nine metres in.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { withoutRides } from '../../core/frontback/rides.ts'
import { nightOf } from '../../core/frontback/night.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { tickOf } from '../../core/ids.ts'
import { TUNNELS } from '../../core/data/frontBack.ts'
import { playRunning, type Builder } from '../../core/running/play.ts'
import { FRESH_MIND, nextBreachStep } from '../../core/scripted/breachBot.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { cornered, furnished, headed, toldOf, withFolkThings } from '../../core/testing/ownZoo.ts'
import { advanceGame } from '../../core/game.ts'
import type { Stage } from '../../gfx/stage.ts'
import { layOneNight, whileItIsLaid } from '../app/cutNight.ts'
import { createApp } from '../app/hooks.ts'
import { act as doneIn } from '../../core/frontback/actions.ts'
import { createRng } from '../../core/rng.ts'
import { tunnelCoaster, tunnelLine } from '../../core/running/tunnelBuilders.ts'

/** The zoo an address asks for, on the morning after its days. */
export function ownZooOf(q: URLSearchParams): { readonly park: FbPark; readonly seed: number } {
  const seed = Number(q.get('seed') ?? 5), lines = q.get('lines'), coasters = q.get('coasters')
  const { run } = playRunning(seed, (q.get('played') ?? 'careful') as Builder, { keepers: TUNNELS.offered ? 'tunnel' : 'back', days: Number(q.get('days') ?? 9), leaves: true, ...(lines === 'good' || lines === 'careless' ? { lines } : {}), ...(coasters === 'good' || coasters === 'careless' ? { coasters } : {}), ...(q.get('gardens') === 'none' ? { gardens: 'none' as const } : {}) })
  const full = q.get('gardens') === 'full' ? furnished(run.park) : run.park, own = headed(q.get('folk') === 'all' ? withFolkThings(full) : full)
  const told = q.get('moments') === 'all' ? toldOf(own) : own
  const dressed = q.get('walks') === 'all' ? cornered(told) : told
  return { park: q.has('tunnel') ? withGlass(dressed, seed, q.get('tunnel')!) : dressed, seed }
}

/** With a tunnel through the pen of that place in the list, as the day's test pages lay one (testDays.ts). */
function withGlass(park: FbPark, seed: number, which: string): FbPark {
  const rich = { ...park, cashM: 900 }, pen = park.pens[Number(/\d+$/.exec(which)?.[0] ?? 0)]!.id, rng = createRng(seed).fork('tunnel')
  const lay = which.startsWith('line') ? tunnelLine(rich, rng, 90, pen) : tunnelCoaster(rich, rng, 90, pen), out = lay ? doneIn(rich, lay) : null
  return out?.ok ? { ...out.park, cashM: park.cashM } : park
}

/** Where before one of its gateways a night begins that is cut there, looking in: `glass`, or `glass:9` nine metres in. */
function atGlass(level: BreachLevel, from: string): readonly number[] | null {
  const g = level.own?.glass?.[0], m = /^glass(?::(-?[\d.]+))?$/.exec(from)
  if (g === undefined || m === null) return null
  const into = Number(m[1] ?? -4), r = g.ribs.reduce((a, b) => (Math.abs(b.m - into) < Math.abs(a.m - into) ? b : a)), off = into - r.m
  // Beside its rails.
  return [r.at.x + r.ahead.x * off + r.right.x * 1.9, r.at.z + r.ahead.z * off + r.right.z * 1.9, (Math.atan2(r.ahead.x, -r.ahead.z) * 180) / Math.PI]
}
/** Where on his coaster a night begins that is cut there: metres, degrees round from north, metres up. */
function onCoasterAt(level: BreachLevel, from: string): readonly number[] | null {
  const c = level.own?.coasters?.[0]
  if (c === undefined || !['stair', 'brake', 'climb'].includes(from)) return null
  const s = c.station, turn = (x: number, z: number): number => (Math.atan2(x, -z) * 180) / Math.PI
  if (from === 'stair') return [s.stair.foot.x + s.front.x * 3, s.stair.foot.z + s.front.z * 3, turn(-s.front.x, -s.front.z)]
  if (from === 'brake') return [s.brake.at.x + s.front.x * 1.05, s.brake.at.z + s.front.z * 1.05, turn(-s.front.x, -s.front.z), s.deck]
  return [c.top.at.x, c.top.at.z, turn(c.top.b.x - c.top.a.x, c.top.b.z - c.top.a.z), c.top.at.y]
}

/** The night with its opening played through, and one standing at `at`. */
function stood(night: BreachAct, [x, z, degrees, up]: readonly number[], out: number | null): BreachAct {
  let act = night, mind = FRESH_MIND
  for (let i = 0; act.breach.opening !== null && i < 3600; i++) {
    const step = nextBreachStep(act, 0.3, 'escape', 'screen', mind)
    mind = step.mind
    const next = advanceGame(act, { act: 'breach', input: step.input })
    if (!next.ok || next.state.act !== 'breach') break
    act = next.state
  }
  const { feet: _f, fell: _g, ...player } = act.breach.player
  const { tick, coasters } = act.breach, off = coasters === undefined || out === null ? {} : { coasters: coasters.map((c) => ({ ...c, phase: 'runs' as const, since: tickOf((tick as number) - Math.round(out * TICK_HZ)), runs: 1 })) }
  return { ...act, breach: { ...act.breach, ...off, doorSince: null, player: { ...player, at: { x: x!, z: z! }, yaw: (-(degrees ?? 0) * Math.PI) / 180, pitch: 0, inside: null, ...(up === undefined ? {} : { feet: up }) } } }
}

export async function openOwnNight(stage: Stage, q: URLSearchParams, headless: boolean): Promise<void> {
  const { park, seed } = ownZooOf(q), from = q.get('cut') ?? 'door'
  const cut = nightOf(park, seed as Seed, true).act
  const start = (night: BreachAct, due: Promise<void>): Promise<void> => {
    const at = atGlass(night.level, from) ?? onCoasterAt(night.level, from) ?? from.split(',').map(Number)
    const app = createApp(stage, { headless, start: at.length > 1 ? stood(night, at, q.has('out') ? Number(q.get('out')) : null) : night, saving: undefined, cutByClick: false, behind: due })
    window.__dino = app.hooks
    if (headless) app.hooks.step(0)
    return app.settled.then(() => { app.hooks.ready = true })
  }
  whileItIsLaid(layOneNight(from === 'room' ? cut : atTheDoor(cut), withoutRides(park)), start, false, headless ? 0 : undefined)
}
