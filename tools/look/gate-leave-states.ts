// Usage: node tools/look/gate-leave-states.ts [--parks compact,sprawling,exposed]
// Ruling R222 (2026-12-22, the coordinating session's): saved states for tools/proof/hand.ts in step mode
// (`op=goto&u=?state=look-states/<name>.json` on a built dist/ served by `vite preview`), the map's night a second or two
// before you pass the town's gate, every sensor done and the gate open, facing it 6 m out: hold W and it closes behind you.
// - `leave-<park>-quiet`: every animal dead: nothing after you.
// - `leave-<park>-pack`: a pair awake to you 7 m behind.
// - `leave-<park>-big`: the big one charging 14 m behind (a park that has one).
// - `leave-<park>-side`, `-back`: quiet, coming at the gate along its line and backing out through it.
// - `leave-<park>-winded` and `-running`: on open ground 40 m from the gate, out of breath, and a second before it (R224).
// Writes dist/look-states/<name>.json and prints each name with where it stands.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type Actor, type ActorAttention } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { MAP_LIE } from '../../src/core/data/mapNight.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { mapNightOn, withWay } from '../../src/core/breach/mapNight.ts'
import { fromGateFrame } from '../../src/core/breach/gateLeave.ts'
import { doorRelaysOf } from '../../src/core/breach/power.ts'
import { huntsBySight } from '../../src/core/breach/sight.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { root } from '../drive.ts'

const args = process.argv.slice(2)
const parks = (args.includes('--parks') ? args[args.indexOf('--parks') + 1]! : 'compact,sprawling,exposed').split(',')

/** Out of the tunnel, the first raise done, every sensor done and the gate open. */
function openGate(name: string): BreachAct {
  let state: GameState = withWay(atTheDoor(cutAt(buildReferencePark(name as never)).act), 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  for (let i = 0; i < 4 * TICK_HZ; i++) {
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, map: i < 2 * TICK_HZ } })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${name}: the night ended out of the door`)
    state = next.state
  }
  const act = state as BreachAct
  const relaysOn = [...act.breach.relaysOn]
  for (const job of doorRelaysOf(act.level)) relaysOn[job] = true
  const night = act.breach.mapNight!
  const at = act.breach.tick
  const gateOpens = (at - (MAP_LIE.gateOpenSeconds + 1) * TICK_HZ) as Tick
  return { ...act, breach: { ...act.breach, relaysOn, mapNight: { ...night, gateOpens, wrecksFound: at, gateFound: at, lockdown: { tick: (at - 60 * TICK_HZ) as Tick, at: 'town' }, radioAt: (at - 60 * TICK_HZ) as Tick, readAt: at, rings: night.rings.map((r) => ({ ...r, crossed: r.kind !== 'town' })) } } }
}

const states: [string, BreachAct][] = []
for (const park of parks) {
  const act = openGate(park)
  const { level } = act
  if (!mapNightOn(level)) throw new Error(`${park}: not the map's night`)
  const way = level.way
  const into = way.town.gate.yaw + Math.PI
  const stood = (across: number, out: number, yaw: number, more: object = {}): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: fromGateFrame(way, across, out), yaw, pitch: 0, inside: null, underground: null, sprintLeft: PLAYER.sprintSeconds, ...more } } })
  const calm = (s: BreachAct): BreachAct => ({ ...s, breach: { ...s.breach, actors: s.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } })
  states.push([`leave-${park}-quiet`, calm(stood(1, 6, into))])
  states.push([`leave-${park}-side`, calm(stood(4.2, 6, into - 0.7))])
  states.push([`leave-${park}-back`, calm(stood(-1, 6, into + Math.PI))])
  const hunters = act.breach.actors.filter((a) => a.pack !== null && a.mode !== 'dead' && huntsBySight(a.kind))
  const pack = hunters.filter((a) => a.pack === hunters[0]?.pack).slice(0, 2)
  const near = stood(0.5, 6, into)
  const awake = (a: ActorAttention): ActorAttention => ({ ...a, state: 'hostile', seconds: 30, by: 'sight', noticed: 5 })
  const placed = (a: Actor): Actor => {
    const i = pack.findIndex((p) => p.id === a.id)
    return i < 0 ? { ...a, mode: 'dead' } : { ...a, at: fromGateFrame(way, -1 + 2.5 * i, 13 + i), facing: into }
  }
  states.push([`leave-${park}-pack`, { ...near, breach: { ...near.breach, actors: near.breach.actors.map(placed), attention: near.breach.attention.map((a, id) => (pack.some((p) => p.id === id) ? awake(a) : a)) } }])
  if (level.bigOne !== undefined) {
    const quiet = calm(near)
    states.push([`leave-${park}-big`, { ...quiet, breach: { ...quiet.breach, headline: { ...quiet.breach.headline, phase: 'striking', at: fromGateFrame(way, 1, 20), facing: into, unseenFor: 0 } } }])
  }
  states.push([`leave-${park}-winded`, calm(stood(0, 40, into, { sprintLeft: 0 }))])
  states.push([`leave-${park}-running`, calm(stood(0, 44, into, { sprintLeft: 3 }))])
}

const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
for (const [name, state] of states) {
  await writeFile(join(served, `${name}.json`), JSON.stringify(state))
  const { at, yaw } = state.breach.player
  console.log(`${name}: eye (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) yaw ${yaw.toFixed(2)}`)
}
