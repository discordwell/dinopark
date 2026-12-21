// Usage: node tools/look/map-night-states.ts [--parks compact,sprawling,exposed] [--calm]
// The map's night's picture, round thirty-two (rulings R194 to R199): saved states for tools/proof/hand.ts in step mode to
// open with `op=goto&u=?state=look-states/<name>.json` on a built dist/ served by `vite preview`, so each moment the round
// changed is seen on the real screen: out of the tunnel (the paper's names and the margin's mark), at the airfield's sign
// and at the town's gate from 30, 20 and 10 m, on open ground in sight of it (both faces of the airfield's sign), on the apron facing the wrecks (a wreck
// seen, the radio calling by itself, the rings and the character's line), at the radio within reach, and facing the
// nearest deep water from its bank. The player is set there by hand, as the rules would have them stand; everything after
// is played in the page. `--calm`: every animal dead, as src/core/breach/signs.test.ts has them, so a long moment is not cut
// short by a fight. Writes dist/look-states/map-night-<park>-<moment>.json and prints each name with where it stands.
// The map's night's fix round (rulings R200 and R201): the town's gate side-on 41 m out, where the cold check saw it
// found (`gate-side`); the apron after the gate's moment was told there (`gate-told-apron`); 3 m before the airfield's
// sign looking at the radio, where its printed name stood over the fan (`sign-near`).
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { LOCKDOWN, MAP_LIE, PLACE_SIGNS } from '../../src/core/data/mapNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { advanceGame } from '../../src/core/game.ts'
import { lineOfSight, raycast } from '../../src/core/geom/ray.ts'
import { cellOfWorld } from '../../src/core/ids.ts'
import { levelColliders } from '../../src/level/geometry.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { wayViewOf } from '../../src/core/view/wayView.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const parks = (opt('--parks') ?? 'compact,sprawling,exposed').split(',')
const calm = args.includes('--calm')

type V = { readonly x: number; readonly z: number }
/** PlayerState.yaw from `from` looking at `to` (0 faces -z). */
const yawTo = (from: V, to: V): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
/** `d` metres from `at` the way `yaw` looks. */
const out = (at: V, yaw: number, d: number): V => ({ x: at.x - Math.sin(yaw) * d, z: at.z - Math.cos(yaw) * d })

/**
 * `d` metres from `at` the way `yaw` looks, or as near that way as is open ground in sight of `at` (turned by 5 degrees
 * at a time, either side, up to 60): not in a building's or a station's cell, nothing that stops sight between.
 */
function clearOut(act: BreachAct, at: V, yaw: number, d: number): V {
  const { level } = act
  for (let k = 0; k <= 12; k++) {
    for (const side of k === 0 ? [0] : [-1, 1]) {
      const p = out(at, yaw + (side * k * 5 * Math.PI) / 180, d)
      const cell = cellOfWorld(p, level.cellWorldMetres)
      if (cell === null || ['station', 'strongpoint', 'bunker', 'blocked'].includes(level.grid[cell]!)) continue
      if (lineOfSight(levelColliders(level), p, at)) return p
    }
  }
  return out(at, yaw, d)
}

const doors = new Map<string, BreachAct>()
function outOfTheTunnel(name: string): BreachAct {
  let state: GameState = withWay(atTheDoor(cutAt(buildReferencePark(name as never)).act), 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  // Map night round three (R205, R206): the door's own tick, the map not yet raised, for the key's line and the lesson.
  doors.set(name, state)
  // As out of the door: the first raise (the lesson's), held two seconds, then lowered, two seconds on.
  for (let i = 0; i < 4 * TICK_HZ; i++) {
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, map: i < 2 * TICK_HZ } })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${name}: the night ended out of the door`)
    state = next.state
  }
  return calm ? { ...state, breach: { ...state.breach, actors: state.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } } : state
}

/** The act with the player at `at` looking at `look`, a little down, the map lowered. */
function standing(act: BreachAct, at: V, look: V, pitch = -0.05): BreachAct {
  const player = { ...act.breach.player, at: { x: at.x, z: at.z }, yaw: yawTo(at, look), pitch, inside: null, underground: null }
  return { ...act, breach: { ...act.breach, player, map: act.breach.map && { ...act.breach.map, raisedSeconds: 0 } } }
}

/**
 * R200: 41 m from the gate's middle side-on (within 25 degrees of its line, either side), on open ground, with an end of
 * its body within the fog's reach (MAP_LIE.seen) and nothing that stops sight between: where the cold check stood when
 * the gate counted as seen before R200. Null when no such place.
 */
function gateSide(act: BreachAct, gate: { readonly at: V; readonly facing: number }): V | null {
  const { level } = act
  const along = gate.facing + Math.PI / 2
  const ends = [-1, 1].map((s) => out(gate.at, along, s * 11.61))
  for (let k = 0; k <= 10; k++) {
    for (const side of [1, -1]) for (const turn of k === 0 ? [0] : [-1, 1]) {
      const p = out(gate.at, along + (side < 0 ? Math.PI : 0) + (turn * k * 2.5 * Math.PI) / 180, 41)
      const cell = cellOfWorld(p, level.cellWorldMetres)
      if (cell === null || !['open', 'path', 'forest'].includes(level.grid[cell]!)) continue
      const seen = ends.find((e) => {
        const d = Math.hypot(e.x - p.x, e.z - p.z)
        return d <= (MAP_LIE.seen?.metres ?? 30) && raycast(levelColliders(level), p, { x: e.x - p.x, z: e.z - p.z }, d, (c) => c.blocksSight && !c.id.startsWith('way:gate:')) === null
      })
      if (seen) return p
    }
  }
  return null
}

/** The act after the town's gate's moment: the player at where you stand at it for a tick, then the character's line read out. */
function gateTold(act: BreachAct): BreachAct {
  let state: GameState = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: act.level.way!.town.at, inside: null, underground: null } } }
  for (let i = 0; i < (LOCKDOWN.lineSeconds + 1) * TICK_HZ; i++) {
    const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night ended at the gate')
    state = next.state
  }
  if (state.act !== 'breach' || state.breach.mapNight?.lockdown?.at !== 'town') throw new Error('the gate told no lockdown')
  return state
}

/** The nearest point of deep water's edge (a blocking water box) to `from`, and a point on the bank 2 m back from it. */
function bank(act: BreachAct, from: V): { edge: V; at: V } | null {
  let best: { edge: V; at: V; d: number } | null = null
  for (const c of act.level.geometry.colliders) {
    if (!c.blocksMove || !c.id.startsWith('water:') || c.shape.kind !== 'box') continue
    const s = c.shape
    const edge = { x: Math.min(s.max.x, Math.max(s.min.x, from.x)), z: Math.min(s.max.z, Math.max(s.min.z, from.z)) }
    const d = Math.hypot(edge.x - from.x, edge.z - from.z)
    if (d < 1 || (best && best.d <= d)) continue
    const at = { x: edge.x + ((from.x - edge.x) / d) * 2, z: edge.z + ((from.z - edge.z) / d) * 2 }
    best = { edge, at, d }
  }
  return best && { edge: best.edge, at: best.at }
}

const states: [string, BreachAct][] = []
for (const park of parks) {
  const door = outOfTheTunnel(park)
  const way = wayViewOf(door)!
  states.push([`${park}-out`, door])
  states.push([`${park}-door`, doors.get(park)!])
  const sign = way.signs.find((s) => s.place === 'airfield')
  const gate = way.signs.find((s) => s.place === 'town')
  for (const d of [30, 20, 10]) {
    if (sign) {
      states.push([`${park}-sign-${d}`, standing(door, clearOut(door, sign.at, sign.facing, d), sign.at)])
      states.push([`${park}-sign-back-${d}`, standing(door, clearOut(door, sign.at, sign.facing + Math.PI, d), sign.at)])
    }
    if (gate) states.push([`${park}-gate-${d}`, standing(door, clearOut(door, gate.at, gate.facing, d), gate.at)])
  }
  if (gate) {
    const side = gateSide(door, gate)
    if (side) states.push([`${park}-gate-side`, standing(door, side, gate.at, 0)])
  }
  if (sign) {
    // On the apron's line 20 m out, facing the wrecks: a wreck comes into view and the night's first turn plays from there.
    const [w0, w1] = way.wrecks
    const pair = { x: (w0!.at.x + w1!.at.x) / 2, z: (w0!.at.z + w1!.at.z) / 2 }
    states.push([`${park}-apron`, standing(door, out(sign.at, sign.facing, 20), pair)])
    states.push([`${park}-gate-told-apron`, standing(gateTold(door), out(sign.at, sign.facing, 20), pair)])
    states.push([`${park}-sign-near`, standing(door, out(sign.at, sign.facing, 3), way.radio)])
  }
  // Map night round three (R202, R203): after the gate's moment, each sensor's sign from the edge of its ring as the paper
  // draws it (PLACE_SIGNS.ringMetres, 2 m inside) and from 10 m, on open ground in sight of it where there is some, looking
  // at it; and the first one 10 m out before the lockdown, its board dark.
  const told = gateTold(door)
  const ringMetres = (PLACE_SIGNS.ringMetres ?? 30) - 2
  for (const s of wayViewOf(told)!.signs.filter((x) => x.place === 'sensor')) {
    states.push([`${park}-sensor-${s.job}-edge`, standing(told, clearOut(told, s.at, s.facing, ringMetres), s.at, 0)])
    states.push([`${park}-sensor-${s.job}-10`, standing(told, clearOut(told, s.at, s.facing, 10), s.at, 0)])
  }
  const dark = way.signs.find((x) => x.place === 'sensor')
  if (dark) states.push([`${park}-sensor-${dark.job}-dark-10`, standing(door, clearOut(door, dark.at, dark.facing, 10), dark.at, 0)])
  // At the radio, within reach, looking at it.
  const from = way.signs.find((s) => s.place === 'airfield')?.at ?? way.checkpoint.at
  const d = Math.hypot(from.x - way.radio.x, from.z - way.radio.z) || 1
  states.push([`${park}-radio`, standing(door, { x: way.radio.x + ((from.x - way.radio.x) / d) * 1.4, z: way.radio.z + ((from.z - way.radio.z) / d) * 1.4 }, way.radio, -0.3)])
  const water = bank(door, door.breach.player.at)
  if (water) {
    states.push([`${park}-water`, standing(door, water.at, water.edge, -0.25)])
    // A metre out and as close as a walk is stopped (PLAYER.radius), looking at the water as a walker does and down at it.
    const toward = (d: number): V => {
      const n = Math.hypot(water.at.x - water.edge.x, water.at.z - water.edge.z) || 1
      return { x: water.edge.x + ((water.at.x - water.edge.x) / n) * d, z: water.edge.z + ((water.at.z - water.edge.z) / n) * d }
    }
    states.push([`${park}-water-1`, standing(door, toward(1), water.edge, 0)])
    states.push([`${park}-water-stopped`, standing(door, toward(PLAYER.radius + 0.01), water.edge, 0)])
    states.push([`${park}-water-stopped-down`, standing(door, toward(PLAYER.radius + 0.01), water.edge, -0.6)])
  }
}

const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
for (const [name, state] of states) {
  await writeFile(join(served, `map-night-${name}.json`), JSON.stringify(state))
  const { at, yaw } = state.breach.player
  console.log(`map-night-${name}: eye (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) yaw ${yaw.toFixed(2)}`)
}
