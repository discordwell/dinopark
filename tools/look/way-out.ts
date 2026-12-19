// Usage: node tools/look/way-out.ts [--parks compact,sprawling,exposed] [--save <dir>] [--seconds 600] [--trace] [--no-arrows]
// Look round twenty-seven, step 1 (stranger W: "391 s circling the shelter while the pointer swung round me ... until I
// saw a staircase"). From the night as it stands the tick the last job the shelter's door needs is pulled (the lead's
// walker, tools/look/follow.ts, animals off), a walker told only "go where the helicopter is" walks to the shelter's
// stair: it reads no arrow and no map. Farther than SIGHT metres from the shelter's walls it walks the shortest way
// toward the stair (how a person comes near is the lead's and the lamps' measure, not this one); nearer, it walks straight at what it can see of the way out and, against anything solid
// `AHEAD` metres in front of it, turns along it the way its aim leans and keeps that hand until the straight way is open
// (tools/night-blind.ts's walker). Within ARROWS_METRES of the shelter its hand is the way round the arrows on the
// shelter's walls show (round twenty-five: one way round, to the front).
//
// What it can see of the way out, per --see:
//   stair   the stair's foot, inside the open door, once the eye stands before the shelter's front with a straight walk to it
//           within SIGHT metres (a person in front of the open door sees the lit flight); else the helicopter's pad.
//   light   as `stair`, and anywhere the way out's light (WAY_LIGHT, over the doorway) stands clear of the shelter's roof and
//           cab as drawn (a straight line from the eye to it misses their boxes): then the stair's foot.
// Prints, per park and --see, the seconds from the pull to stepping in at the door (the rules' atStrongpoint), the metres
// walked, and the shortest walk there by the nav (for the pace a person could make). --save <dir> also writes the night
// at the pull (`<park>-pulled.json`) and eight nights standing 40 m from the shelter's middle round it, facing it
// (`<park>-ring-<degrees from the front>.json`), and eight 22 m off (`<park>-near-<degrees>.json`), for tools/look/handover-frames.ts --turn 0.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { doorOpen } from '../../src/core/breach/power.ts'
import { clearLine } from '../../src/core/breach/way.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { WAY_LIGHT } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { findPath } from '../../src/core/geom/nav.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { levelColliders, levelNav } from '../../src/level/geometry.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { AHEAD, solidAhead } from '../night-blind.ts'
import { follow } from './follow.ts'
import { root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const parks = flag('--parks', 'compact,sprawling,exposed').split(',')
const cap = Number(flag('--seconds', '600'))
const statesDir = args.includes('--save') ? join(root, flag('--save', '.audit/way-out')) : null
const trace = args.includes('--trace')
// --no-arrows: the walker does not read the shelter's wall arrows (stranger W never named them).
const arrows = !args.includes('--no-arrows')
const SIGHT = 40
const ARROWS_METRES = 25
const RING = [0, 45, 90, 135, 180, 225, 270, 315]
/** The shelter as drawn (building.strongpoint.ts): the deck's parapet and the cab on its back corner, local metres. */
const ROOF = 8.7
const CAB = { x: -6.56, z: -6.56, half: 2.16, top: 12.7 }

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const yawOf = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

interface Shelter {
  centre: { x: number; z: number }
  /** Unit step out of the door. */
  out: { x: number; z: number }
  half: number
  foot: { x: number; z: number }
  light: { x: number; y: number; z: number }
  facing: number
}

function shelterOf(act: BreachAct): Shelter {
  const { level } = act
  const m = level.cellWorldMetres
  const centre = cellCentreWorld(level.strongpoint, m)
  const step = cellCentreWorld(level.strongpointStep, m)
  const out = { x: Math.sign(step.x - centre.x), z: Math.sign(step.z - centre.z) }
  const half = (assetSpec('building.strongpoint').size[0] as number) / 2
  const facing = breachView(act, []).entities.find((e) => e.asset === 'building.strongpoint')?.facing ?? 0
  return {
    centre, out, half, facing,
    foot: { x: centre.x + out.x * (half - 3), z: centre.z + out.z * (half - 3) },
    light: { x: centre.x + out.x * (half + WAY_LIGHT.out), y: WAY_LIGHT.height, z: centre.z + out.z * (half + WAY_LIGHT.out) },
  }
}

/** Whether the segment from `a` to `b` passes through the box min..max (3D slabs). */
function throughBox(a: readonly number[], b: readonly number[], min: readonly number[], max: readonly number[]): boolean {
  let [t0, t1] = [0, 1]
  for (let i = 0; i < 3; i++) {
    const d = b[i]! - a[i]!
    if (Math.abs(d) < 1e-9) {
      if (a[i]! < min[i]! || a[i]! > max[i]!) return false
      continue
    }
    let [u, v] = [(min[i]! - a[i]!) / d, (max[i]! - a[i]!) / d]
    if (u > v) [u, v] = [v, u]
    t0 = Math.max(t0, u)
    t1 = Math.min(t1, v)
    if (t0 > t1) return false
  }
  return true
}

/** The way out's light stands clear of the shelter's roof and cab from `eye`. */
function lightClear(s: Shelter, eye: { x: number; z: number }): boolean {
  const a = [eye.x, PLAYER.eyeHeight, eye.z]
  const b = [s.light.x, s.light.y, s.light.z]
  const roof = throughBox(a, b, [s.centre.x - s.half, 0, s.centre.z - s.half], [s.centre.x + s.half, ROOF, s.centre.z + s.half])
  // The cab, turned with the building as three turns an object about Y.
  const [c, n] = [Math.cos(s.facing), Math.sin(s.facing)]
  const cab = { x: s.centre.x + CAB.x * c + CAB.z * n, z: s.centre.z - CAB.x * n + CAB.z * c }
  const hidden = throughBox(a, b, [cab.x - CAB.half, 0, cab.z - CAB.half], [cab.x + CAB.half, CAB.top, cab.z + CAB.half])
  return !roof && !hidden
}

function stairSeen(act: BreachAct, s: Shelter, eye: { x: number; z: number }): boolean {
  const before = (eye.x - s.centre.x) * s.out.x + (eye.z - s.centre.z) * s.out.z > s.half + 0.5
  const door = { x: s.centre.x + s.out.x * (s.half + 1.5), z: s.centre.z + s.out.z * (s.half + 1.5) }
  return before && Math.hypot(eye.x - s.foot.x, eye.z - s.foot.z) <= SIGHT && clearLine(levelNav(act.level), eye, door)
}

/** The night at the pull of the last job the door needs, from the lead's walker. */
async function pulled(park: string): Promise<BreachAct> {
  let at: BreachAct | null = null
  const stop = new Error('pulled')
  try {
    await follow(park, {
      onTick: (act) => {
        if (doorOpen(act.level, act.breach.relaysOn)) {
          at = act
          throw stop
        }
      },
    })
  } catch (e) {
    if (e !== stop) throw e
  }
  if (at === null) throw new Error(`${park}: the door never opened`)
  return at
}

interface Walked { seconds: number; metres: number; in: boolean; known: number; near: number }

function walk(start: BreachAct, see: 'stair' | 'light'): Walked {
  let s: GameState = start
  const sh = shelterOf(start)
  let hand = 0
  let metres = 0
  let known = 0
  let path: { x: number; z: number }[] | null = null
  let reached: number | null = null
  const t0 = start.breach.tick
  for (let t = 0; t < cap * TICK_HZ; t++) {
    if (s.act !== 'breach') return { seconds: t / TICK_HZ, metres, in: true, known, near: (t - (reached ?? 0)) / TICK_HZ }
    const act: BreachAct = { ...s, breach: { ...s.breach, actors: [] } }
    const b = act.breach
    if (b.phase !== 'crossing') return { seconds: (b.tick - t0) / TICK_HZ, metres, in: b.phase === 'atStrongpoint' || b.phase === 'ended', known, near: (t - (reached ?? 0)) / TICK_HZ }
    const eye = b.player.at
    const near = Math.hypot(eye.x - sh.centre.x, eye.z - sh.centre.z) <= sh.half + SIGHT
    const knows = stairSeen(act, sh, eye) || (see === 'light' && lightClear(sh, eye))
    if (knows) known++
    // Far off, the shortest walk toward the shelter (how a person comes near, by the arrow or the lamps, is not this measure).
    if (!near && (path === null || t % TICK_HZ === 0)) path = findPath(levelNav(act.level), eye, sh.foot)
    while (path && path.length > 1 && Math.hypot(path[0]!.x - eye.x, path[0]!.z - eye.z) < 0.6) path.shift()
    const lamp = near ? undefined : path?.[0]
    if (near && reached === null) reached = t
    const aim = lamp ?? (knows ? sh.foot : sh.centre)
    const wanted = yawOf(eye, aim)
    let heading = wanted
    const solid = solidAhead(act.level, eye, heading, AHEAD)
    if (solid === null) hand = 0
    else {
      if (hand === 0) {
        // The shelter's arrows: round the shorter way to its front.
        const near = arrows && Math.hypot(eye.x - sh.centre.x, eye.z - sh.centre.z) <= sh.half + ARROWS_METRES && solid.what === 'strongpoint'
        if (near) {
          const r = { x: eye.x - sh.centre.x, z: eye.z - sh.centre.z }
          const cross = r.x * sh.out.z - r.z * sh.out.x
          // Facing into the wall, the front lies to the hand that turns the eye's offset toward `out`.
          const toward = { x: -r.z * Math.sign(cross || 1), z: r.x * Math.sign(cross || 1) }
          hand = wrap(yawOf({ x: 0, z: 0 }, toward) - heading) >= 0 ? 1 : -1
        } else hand = wrap(wanted - solid.into) >= 0 ? 1 : -1
      }
      for (let k = 1; k <= 12; k++) {
        const h = heading + hand * k * (Math.PI / 12)
        if (solidAhead(act.level, eye, h, AHEAD) === null) {
          heading = h
          break
        }
        if (k === 12) heading += Math.PI
      }
    }
    const input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch, yawDelta: wrap(heading - b.player.yaw), moveZ: 1 }
    const next = advanceGame(act, { act: 'breach', input })
    if (!next.ok) break
    if (next.state.act === 'breach') metres += Math.hypot(next.state.breach.player.at.x - eye.x, next.state.breach.player.at.z - eye.z)
    if (trace && t % TICK_HZ === 0) console.log(`   ${see} t=${t / TICK_HZ} at ${eye.x.toFixed(0)},${eye.z.toFixed(0)} aim ${aim.x.toFixed(0)},${aim.z.toFixed(0)} ${lamp ? 'lamp' : knows ? 'stair' : 'pad'} ${solid?.what ?? ''} yaw ${b.player.yaw.toFixed(2)} head ${heading.toFixed(2)}`)
    s = next.state
  }
  return { seconds: cap, metres, in: false, known, near: cap - (reached ?? 0) / TICK_HZ }
}

function ring(act: BreachAct, sh: Shelter, degrees: number, metres = 40): BreachAct {
  const set = levelColliders(act.level)
  const base = Math.atan2(sh.out.x, sh.out.z)
  for (const r of [0, -2, 2, -4, 4, -6, 6, -8, 8].map((d) => metres + d)) {
    const a = base + (degrees * Math.PI) / 180
    const at = { x: sh.centre.x + Math.sin(a) * r, z: sh.centre.z + Math.cos(a) * r }
    const near = collidersIn(set, { min: { x: at.x - 0.6, z: at.z - 0.6 }, max: { x: at.x + 0.6, z: at.z + 0.6 } }, (c) => c.blocksMove)
    if (near.some((c) => signedDistance(c.shape, at).distance < PLAYER.radius + 0.1)) continue
    return { ...act, breach: { ...act.breach, actors: [], player: { ...act.breach.player, at, yaw: yawOf(at, sh.centre), pitch: 0.12 } } }
  }
  throw new Error(`no stand at ${degrees}`)
}

for (const park of parks) {
  const at = await pulled(park)
  const sh = shelterOf(at)
  const shortest = findPath(levelNav(at.level), at.breach.player.at, sh.foot)
  let walkable = 0
  for (let i = 1; i < (shortest?.length ?? 0); i++) walkable += Math.hypot(shortest![i]!.x - shortest![i - 1]!.x, shortest![i]!.z - shortest![i - 1]!.z)
  console.log(`${park}: pulled at ${at.breach.player.at.x.toFixed(0)},${at.breach.player.at.z.toFixed(0)}, ${Math.hypot(at.breach.player.at.x - sh.foot.x, at.breach.player.at.z - sh.foot.z).toFixed(0)} m straight and ${walkable.toFixed(0)} m by the nav to the stair (${(walkable / PLAYER.walk).toFixed(0)} s at a walk)`)
  for (const see of ['stair', 'light'] as const) {
    const w = walk(at, see)
    console.log(`  ${see.padEnd(5)} ${w.in ? 'in' : 'NOT IN'} after ${w.seconds.toFixed(1)} s (${w.near.toFixed(1)} s of it within ${SIGHT} m), ${w.metres.toFixed(0)} m walked, the stair known ${(w.known / TICK_HZ).toFixed(0)} s`)
  }
  // From eight stands 40 m round the shelter's middle.
  const rows: Record<string, number[]> = { stair: [], light: [] }
  for (const d of RING) {
    const from = ring(at, sh, d)
    for (const see of ['stair', 'light'] as const) rows[see]!.push(walk(from, see).seconds)
  }
  for (const see of ['stair', 'light'] as const) {
    const r = rows[see]!
    console.log(`  ring ${see.padEnd(5)} ${r.map((x, i) => `${RING[i]}:${x.toFixed(0)}`).join(' ')}  mean ${(r.reduce((a, x) => a + x, 0) / r.length).toFixed(1)} s, worst ${Math.max(...r).toFixed(0)} s`)
  }
  if (statesDir) {
    mkdirSync(statesDir, { recursive: true })
    writeFileSync(join(statesDir, `${park}-pulled.json`), JSON.stringify(at))
    for (const d of RING) writeFileSync(join(statesDir, `${park}-ring-${String(d).padStart(3, '0')}.json`), JSON.stringify(ring(at, sh, d)))
    for (const d of RING) writeFileSync(join(statesDir, `${park}-near-${String(d).padStart(3, '0')}.json`), JSON.stringify(ring(at, sh, d, 22)))
  }
}
