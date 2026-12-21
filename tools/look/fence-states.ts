// Usage: node tools/look/fence-states.ts [--calm]
// Rulings R213 and R214 (2026-12-21, the coordinating session's): saved states for tools/proof/hand.ts in step mode
// (`op=goto&u=?state=look-states/<name>.json` on a built dist/ served by `vite preview`), each a moment of the map's night
// where night-step-41 and -43 stood held, or at the town's gate:
// - `fences-compact-held`, `fences-exposed-held`: where each player stood against a ground's fence (the record of the
//   night, docs/play/night-step-41 and -43), facing the sensor they walked for; `-back`: 10 m back from there, facing it;
//   `-down`: there, looking down at what stops them; `-gate`: 10 m inside from the gate R214 built in that fence, facing it.
// - `fences-<park>-town-<side>-<state>`: the town's gate from its front 30, 20 and 10 m out, 20 m off each end and from its
//   back, `locked` (the lockdown told) and `open` (every sensor done, the gate open these MAP_LIE.gateOpenSeconds);
//   `-press`: right against its leaves, locked.
// - `fences-line-<kind>-<park>` (penFence by its tier, penGate, glass, siteEdge, water): pressed against the first such line
//   on the parks with open ground before it, looking square at it as a walk is stopped there; `-10`: 10 m back.
// - `fences-<park>-rail-<3|0>`: 3 m from a guest rail by the walk, and at it, facing it.
// - `fences-<park>-town-edge-open`: 1 m before the open gate's gap, 4.6 m off its middle, facing through it.
// `--calm`: every animal dead. Writes dist/look-states/<name>.json and prints each name with where it stands.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { MAP_LIE, LOCKDOWN, WAY_BODIES } from '../../src/core/data/mapNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { doorRelaysOf } from '../../src/core/breach/power.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { blockerKindOf, levelNav } from '../../src/level/geometry.ts'
import { cellOf } from '../../src/core/geom/grid.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { root } from '../drive.ts'

const calm = process.argv.includes('--calm')
type V = { readonly x: number; readonly z: number }
const yawTo = (from: V, to: V): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const out = (at: V, yaw: number, d: number): V => ({ x: at.x - Math.sin(yaw) * d, z: at.z - Math.cos(yaw) * d })

function outOfTheTunnel(name: string): BreachAct {
  let state: GameState = withWay(atTheDoor(cutAt(buildReferencePark(name as never)).act), 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  for (let i = 0; i < 4 * TICK_HZ; i++) {
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, map: i < 2 * TICK_HZ } })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${name}: the night ended out of the door`)
    state = next.state
  }
  return calm ? { ...state, breach: { ...state.breach, actors: state.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } } : state
}

function standing(act: BreachAct, at: V, look: V, pitch = 0): BreachAct {
  const player = { ...act.breach.player, at: { x: at.x, z: at.z }, yaw: yawTo(at, look), pitch, inside: null, underground: null }
  return { ...act, breach: { ...act.breach, player, map: act.breach.map && { ...act.breach.map, raisedSeconds: 0 } } }
}

/** The lockdown told at the gate: the player at where you stand at it until the character's line is read out. */
function told(act: BreachAct): BreachAct {
  let state: GameState = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: act.level.way!.town.at, inside: null, underground: null } } }
  for (let i = 0; i < (LOCKDOWN.lineSeconds + 1) * TICK_HZ; i++) {
    const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night ended at the gate')
    state = next.state
  }
  return state as BreachAct
}

/** Every sensor done and the gate open for MAP_LIE.gateOpenSeconds and a second. */
function opened(act: BreachAct): BreachAct {
  const relaysOn = [...act.breach.relaysOn]
  for (const job of doorRelaysOf(act.level)) relaysOn[job] = true
  const night = act.breach.mapNight!
  const gateOpens = (act.breach.tick - (MAP_LIE.gateOpenSeconds + 1) * TICK_HZ) as Tick
  return { ...act, breach: { ...act.breach, relaysOn, mapNight: { ...night, gateOpens, rings: night.rings.map((r) => (r.kind === 'job' ? { ...r, crossed: true } : r)) } } }
}

/** Where night-step-41 and -43 stood held (their records, docs/play/night-step-41 and -43), the sensor they walked for, and R214's gate in that fence. */
const HELD: Readonly<Record<string, { at: V; to: V; back: V; gate: string }>> = {
  compact: { at: { x: 8.1, z: 335.5 }, to: { x: 4.5, z: 412.5 }, back: { x: 8.1, z: 325.5 }, gate: 'groundFence:24:gate:420:' },
  exposed: { at: { x: 216.5, z: 442.5 }, to: { x: 187.5, z: 412.5 }, back: { x: 226.5, z: 442.5 }, gate: 'groundFence:27:gate:548:' },
}

/** Pressed against the first line of each kind that stops a walk, `lines` the kinds already found. */
function pressed(park: string, door: BreachAct, lines: Set<string>): [string, BreachAct][] {
  const { level } = door
  const nav = levelNav(level)
  const open = (p: V): boolean => {
    const { i, j } = cellOf(nav, p)
    return i >= 0 && j >= 0 && i < nav.cols && j < nav.rows && nav.blocked[j * nav.cols + i] === 0
  }
  const out_: [string, BreachAct][] = []
  for (const c of level.geometry.colliders) {
    const kind = blockerKindOf(c)?.kind
    if (kind === undefined || !['penFence', 'penGate', 'glass', 'siteEdge', 'water'].includes(kind)) continue
    const tier = kind === 'penFence' ? door.park.pens.find((p) => p.id === Number(c.id.split(':')[1]))?.tier : undefined
    const name = `${kind}${tier ?? ''}`
    if (lines.has(name)) continue
    const s = c.shape
    if (s.kind === 'circle') continue
    const [a, b, half] = s.kind === 'wall' ? [s.a, s.b, s.thickness / 2] : [s.min, { x: s.max.x, z: s.min.z }, 0]
    const long = Math.hypot(b.x - a.x, b.z - a.z)
    const n = { x: -(b.z - a.z) / long, z: (b.x - a.x) / long }
    for (const side of s.kind === 'wall' ? [1, -1] : [-1]) {
      const at = (d: number, t = 0.35): V => ({ x: a.x + (b.x - a.x) * t + n.x * side * d, z: a.z + (b.z - a.z) * t + n.z * side * d })
      if (lines.has(name) || ![1.5, 4, 7, 10].every((d) => open(at(d)))) continue
      lines.add(name)
      out_.push([`fences-line-${name}-${park}`, standing(door, at(half + PLAYER.radius + 0.01), at(-5))])
      out_.push([`fences-line-${name}-${park}-10`, standing(door, at(10), at(-5))])
    }
  }
  return out_
}

const lines = new Set<string>()
const states: [string, BreachAct][] = []
for (const park of ['compact', 'sprawling', 'exposed']) {
  const door = outOfTheTunnel(park)
  const held = HELD[park]
  if (held !== undefined) {
    states.push([`fences-${park}-held`, standing(door, held.at, held.to)])
    states.push([`fences-${park}-held-down`, standing(door, held.at, held.to, -0.6)])
    states.push([`fences-${park}-held-back`, standing(door, held.back, { x: held.back.x + (held.at.x - held.back.x) * 2, z: held.back.z + (held.at.z - held.back.z) * 2 })])
    const leaves = door.level.geometry.colliders.filter((c) => c.id.startsWith(held.gate) && c.shape.kind === 'wall')
    if (leaves.length === 2) {
      const [a, b] = leaves.map((c) => c.shape as { a: V; b: V })
      const mid = { x: (a!.b.x + b!.a.x) / 2, z: (a!.b.z + b!.a.z) / 2 }
      states.push([`fences-${park}-gate`, standing(door, out(mid, yawTo(held.to, held.at), 10), mid)])
    }
  }
  states.push(...pressed(park, door, lines))
  const rail = breachScenery(door.level, door.park).entities.find((e) => e.key.startsWith('rail:') && e.key.split(':').length === 3 && Math.hypot(e.at.x - door.breach.player.at.x, e.at.z - door.breach.player.at.z) > 20)
  if (rail) for (const d of [3, 0.4]) states.push([`fences-${park}-rail-${d === 3 ? 3 : 0}`, standing(door, { x: rail.at.x - Math.sin(rail.facing) * d, z: rail.at.z - Math.cos(rail.facing) * d }, { x: rail.at.x + Math.sin(rail.facing) * 9, z: rail.at.z + Math.cos(rail.facing) * 9 })])
  const locked = told(door)
  const open = opened(locked)
  const gate = door.level.way!.town.gate
  for (const [state, act] of [['locked', locked], ['open', open]] as const) {
    for (const d of [30, 20, 10]) states.push([`fences-${park}-town-front-${d}-${state}`, standing(act, out(gate.at, gate.yaw, d), gate.at, 0.05)])
    for (const s of [-1, 1]) states.push([`fences-${park}-town-end${s < 0 ? 'a' : 'b'}-${state}`, standing(act, out(gate.at, gate.yaw + (s * Math.PI) / 2, 20), gate.at, 0.05)])
    states.push([`fences-${park}-town-back-${state}`, standing(act, out(gate.at, gate.yaw + Math.PI, 20), gate.at, 0.05)])
  }
  const edge = { x: out(gate.at, gate.yaw, 1.6).x + Math.cos(gate.yaw) * 4.6, z: out(gate.at, gate.yaw, 1.6).z - Math.sin(gate.yaw) * 4.6 }
  states.push([`fences-${park}-town-edge-open`, standing(open, edge, out(edge, gate.yaw + Math.PI, 9))])
  // Against the shut leaves, locked: where the leaves' face stops a walk (their half thickness and PLAYER.radius).
  const front = WAY_BODIES.gate[0]!.thickness / 2 + PLAYER.radius + 0.01
  states.push([`fences-${park}-town-press`, standing(locked, out(gate.at, gate.yaw, front), out(gate.at, gate.yaw + Math.PI, 5), 0)])
}

const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
for (const [name, state] of states) {
  await writeFile(join(served, `${name}.json`), JSON.stringify(state))
  const { at, yaw } = state.breach.player
  console.log(`${name}: eye (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) yaw ${yaw.toFixed(2)}`)
}
