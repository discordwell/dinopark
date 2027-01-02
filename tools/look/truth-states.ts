// Usage: node tools/look/truth-states.ts [name part ...]
// Rulings R225 to R227 (2026-12-22, the coordinating session's): saved states for tools/proof/hand.ts in step mode
// (`op=goto&u=?state=look-states/<name>.json` on a built dist/ served by `vite preview`), each where a player of
// notes/play/night-step-51 and -52, or the cold check before them, misread what stood there:
// - `truth-<park>-line`: at the town's gate, the character's line about the sensors just begun (press M: the map comes up
//   under it); `-door`: out of the checkpoint, the map not raised since (press M: the lesson on the raised map).
// - `truth-stn-<full|empty>-<metres>[-slant]`: sprawling's stations 310 (a rack with rounds) and 308 (none) from the walk;
//   `-hurt`: the same, hurt; `truth-stn-51`: where night-step-51 stood before compact's (343.jpg).
// - `truth-post-51`: the broken pen's post taken for a sensor (243.jpg); `truth-last-52`: sprawling's last sensor behind a
//   lamp's banner (635.jpg), `-24`: 24 m from its sign; `truth-far-52`: the building by the airfield 95 m off (480.jpg), `truth-shelter-<metres>`: nearer; `truth-far-<park>-live`: out on
//   the grass, the animals as they are.
// - `truth-deck-<park>-<job>`: 26 m from a sensor behind a feeding deck; `truth-pen-exposed`: behind an enclosure's fence.
// - `truth-moat`: pressed against a moat pen's concrete wall. (Pressed against the water's rail: fence-states.ts.)
// Every animal is dead but in `-live`. Words on the command line keep the names that contain one of them.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { LOCKDOWN } from '../../src/core/data/mapNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { root } from '../drive.ts'

type V = { readonly x: number; readonly z: number }
/** Out of the checkpoint, not yet raised; at the gate a second into the character's line; the line read out. */
type Phase = 'door' | 'line' | 'told'
interface Place {
  readonly name: string
  readonly park: string
  readonly at?: V
  /** What it faces: a point, a yaw (0 looks down -z), or a sensor's sign by its job. */
  readonly look?: V | number | { readonly sensor: number }
  readonly pitch?: number
  readonly phase?: Phase
  readonly live?: boolean
  readonly hurt?: boolean
}

const run = (state: GameState, ticks: number, map = false): BreachAct => {
  for (let i = 0; i < ticks; i++) {
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, map } })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night ended while staged')
    state = next.state
  }
  return state as BreachAct
}

const made = new Map<string, BreachAct>()
function phaseOf(park: string, phase: Phase): BreachAct {
  const key = `${park}:${phase}`
  const kept = made.get(key)
  if (kept) return kept
  let state: GameState
  if (phase === 'door') {
    state = withWay(atTheDoor(cutAt(buildReferencePark(park as never)).act), 'map')
    while (state.act === 'breach' && state.breach.opening !== null) {
      const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
      if (!next.ok) throw new Error(`${park}: ${JSON.stringify(next.refusal)}`)
      state = next.state
    }
  } else {
    // The lesson's raise is behind him.
    const door = run(run(phaseOf(park, 'door'), 2 * TICK_HZ, true), TICK_HZ)
    state = run({ ...door, breach: { ...door.breach, player: { ...door.breach.player, at: door.level.way!.town.at, inside: null, underground: null } } }, phase === 'line' ? TICK_HZ : (LOCKDOWN.lineSeconds + 1) * TICK_HZ)
  }
  made.set(key, state as BreachAct)
  return state as BreachAct
}

function staged(p: Place): BreachAct {
  const act = phaseOf(p.park, p.phase ?? 'told')
  const b = act.breach
  const at = p.at ?? b.player.at
  const look = p.look
  const to = typeof look === 'object' && 'sensor' in look ? act.level.way!.signs!.find((s) => s.job === look.sensor)!.at : look
  const yaw = to === undefined ? b.player.yaw : typeof to === 'number' ? to : Math.atan2(-(to.x - at.x), -(to.z - at.z))
  return {
    ...act,
    breach: {
      ...b,
      actors: p.live === true ? b.actors : b.actors.map((a) => ({ ...a, mode: 'dead' as const })),
      player: { ...b.player, at: { x: at.x, z: at.z }, yaw, pitch: p.pitch ?? 0, inside: null, underground: null, },
      ...(p.hurt === true ? { hurt: { at: b.tick as Tick, by: 'headline' as const } } : {}),
      map: b.map && { ...b.map, raisedSeconds: 0 },
    },
  }
}

/** `d` metres from the station in `cell` (30 cells a row, 24 m each), `slant` degrees off its front (+z). */
const before = (cell: number, d: number, slant = 0): { at: V; look: V } => {
  const look = { x: (cell % 30) * 24 + 12, z: Math.floor(cell / 30) * 24 + 12 }
  const a = (slant * Math.PI) / 180
  return { at: { x: look.x + Math.sin(a) * d, z: look.z + Math.cos(a) * d }, look }
}

const places: Place[] = [
  ...['compact', 'sprawling'].flatMap((park): Place[] => [{ name: `${park}-line`, park, phase: 'line' }, { name: `${park}-door`, park, phase: 'door' }]),
  ...[15, 24, 28, 45, 70].flatMap((d): Place[] => [
    { name: `stn-full-${d}`, park: 'sprawling', ...before(310, d) },
    { name: `stn-empty-${d}`, park: 'sprawling', ...before(308, d) },
  ]),
  { name: 'stn-empty-20-slant', park: 'sprawling', ...before(308, 20, 50) },
  { name: 'stn-empty-32-slant', park: 'sprawling', ...before(308, 32, 50) },
  { name: 'stn-empty-28-hurt', park: 'sprawling', ...before(308, 28), hurt: true },
  { name: 'stn-empty-15-hurt', park: 'sprawling', ...before(308, 15), hurt: true },
  // The shelter by the airfield from step-52's side, nearer and nearer; night-step-51's far station and an animal past it.
  ...[24, 34, 44, 60].map((d): Place => ({ name: `shelter-${d}`, park: 'sprawling', at: { x: 492 + 0.773 * d, z: 228 - 0.634 * d }, look: { x: 492, z: 228 } })),
  { name: 'stn-51', park: 'compact', at: { x: 157.97, z: 377.53 }, look: 3.02 },
  { name: 'post-51', park: 'compact', at: { x: 105.25, z: 224.56 }, look: 1.5745 },
  { name: 'last-52', park: 'sprawling', at: { x: 360.14, z: 349.77 }, look: -2.3845 },
  { name: 'last-52-24', park: 'sprawling', at: { x: 365.5, z: 360 }, look: { sensor: 0 }, pitch: 0.05 },
  { name: 'far-52', park: 'sprawling', at: { x: 565.09, z: 168.18 }, look: 2.2554 },
  { name: 'far-compact-live', park: 'compact', at: { x: 159.47, z: 364.71 }, look: 3.02, live: true },
  { name: 'far-sprawling-live', park: 'sprawling', at: { x: 388.66, z: 229.95 }, look: 2.68, live: true },
  { name: 'deck-compact-3', park: 'compact', at: { x: 22.4, z: 430.4 }, look: { sensor: 3 }, pitch: 0.05 },
  { name: 'deck-compact-4', park: 'compact', at: { x: 190.4, z: 238.4 }, look: { sensor: 4 }, pitch: 0.05 },
  { name: 'deck-sprawling-4', park: 'sprawling', at: { x: 577.6, z: 121.6 }, look: { sensor: 4 }, pitch: 0.05 },
  { name: 'pen-exposed', park: 'exposed', at: { x: 402.1, z: 436.1 }, look: { sensor: 4 }, pitch: 0.05 },
  { name: 'moat', park: 'sprawling', at: { x: 360.51, z: 416.4 }, look: Math.PI / 2 },
]

const wanted = process.argv.slice(2)
const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
for (const p of places) {
  const name = `truth-${p.name}`
  if (wanted.length > 0 && !wanted.some((w) => name.includes(w))) continue
  const state = staged(p)
  await writeFile(join(served, `${name}.json`), JSON.stringify(state))
  const { at, yaw } = state.breach.player
  console.log(`${name}: eye (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) yaw ${yaw.toFixed(2)}`)
}
