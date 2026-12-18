// Usage: node tools/feel/snag.ts [compact|sprawling|exposed|all] [--near 120] [--each 6]
// The feel lane, round one, step 7 ("nothing small snags a runner": the strangers lost "about 1 more minute" to
// "snagging on a lamp post, a palm trunk, a pillar and rope posts"). For each kind of small thing that stops you in
// the rules (a forest trunk, a viewing platform's leg, a relay's case, a pen fence's or gate's end, a crate, a jeep)
// within `near` metres of where the night starts (the plaza and the first walk), `each` of them, it sprints the
// player straight at it from 6 m off, from eight sides, aimed a little off its middle (a glancing run: 15, 30 and 50%
// of the way from its middle to its edge plus the player's radius), the mouse still, as a person holding Shift and W
// would, and times the run to 6 m past it against the same run with that one thing taken away (each thing alone on
// its ground: its own shape, not its neighbours'). Prints per kind the
// time lost: median and worst. The quarter second is the step's bar. It also counts the drawn lamps, which stop
// nothing in the rules.
import type { PlayerState } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { movePlayer } from '../../src/core/breach/player.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { TICK_SECONDS } from '../../src/core/data/scale.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { afterTheMap } from './night.ts'

const args = process.argv.slice(2)
const flag = (name: string, fallback: number): number => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback)
const which = args.find((a) => /^[a-z]+$/.test(a)) ?? 'all'
const parks: readonly ReferenceParkName[] = which === 'all' ? REFERENCE_PARK_NAMES : [which as ReferenceParkName]
const near = flag('--near', 120)
const each = flag('--each', 6)
const BAR = 0.25
const APPROACH = 6
const OFFSETS = [0.15, 0.3, 0.5]

type Collider = BreachLevel['geometry']['colliders'][number]
/** The kind of a collider by its id, for the small things; null for the rest (site walls, buildings, water). */
function kindOf(c: Collider): string | null {
  const id = c.id
  if (id.startsWith('trunk:')) return 'forest trunk'
  if (id.startsWith('view:') && id.includes(':leg:')) return 'platform leg (pillar)'
  if (id.startsWith('view:') && id.includes(':stairs:')) return 'platform stairs'
  if (id.startsWith('relay:case')) return 'relay case'
  if (id.startsWith('gate:') && id.includes(':pier')) return 'gate pier'
  if (id.startsWith('fence')) return 'fence end'
  if (id.startsWith('prop:crate')) return 'crate'
  if (id.startsWith('prop:jeep')) return 'jeep'
  return null
}
/** The point a run aims at, and the half-size it aims off by: a circle's centre and radius, a wall's end, a box's corner. */
function aimOf(c: Collider): { at: { x: number; z: number }; half: number } {
  const s = c.shape
  if (s.kind === 'circle') return { at: s.center, half: s.radius }
  if (s.kind === 'wall') return { at: s.a, half: s.thickness / 2 }
  if (s.kind === 'box') return { at: s.min, half: 0 }
  throw new Error(`no aim for ${c.id}`)
}

/** Whether the straight run from `from` along `dir` comes within reach of a wall's body past its first end. */
function facesWall(w: { a: { x: number; z: number }; b: { x: number; z: number }; thickness: number }, from: { x: number; z: number }, dir: { x: number; z: number }): boolean {
  const len = Math.hypot(w.b.x - w.a.x, w.b.z - w.a.z)
  const u = { x: (w.b.x - w.a.x) / len, z: (w.b.z - w.a.z) / len }
  const reach = w.thickness / 2 + PLAYER.radius
  for (let m = 0; m <= 2 * APPROACH; m += 0.05) {
    const q = { x: from.x + dir.x * m - w.a.x, z: from.z + dir.z * m - w.a.z }
    const t = q.x * u.x + q.z * u.z
    if (t > 0.05 && t <= len && Math.abs(q.x * u.z - q.z * u.x) < reach) return true
  }
  return false
}

type Wall = { a: { x: number; z: number }; b: { x: number; z: number }; thickness: number }
const keyOf = (p: { x: number; z: number }) => `${Math.round(p.x * 1000)},${Math.round(p.z * 1000)}`
const ends = new WeakMap<BreachLevel, Map<string, Wall[]>>()
/** The wall with every span that goes on from either end in the same line joined to it. */
function spanOf(level: BreachLevel, w: Wall): Wall {
  let byEnd = ends.get(level)
  if (!byEnd) {
    byEnd = new Map()
    for (const { shape: o } of level.geometry.colliders) if (o.kind === 'wall') for (const p of [o.a, o.b]) byEnd.set(keyOf(p), [...(byEnd.get(keyOf(p)) ?? []), o])
    ends.set(level, byEnd)
  }
  const line = (o: Wall) => Math.abs((w.b.x - w.a.x) * (o.b.z - o.a.z) - (w.b.z - w.a.z) * (o.b.x - o.a.x)) < 1e-6
  const grow = (from: { x: number; z: number }, away: { x: number; z: number }) => {
    let at = from
    for (let guard = 0; guard < 1000; guard++) {
      const next = (byEnd.get(keyOf(at)) ?? []).find((o) => line(o) && keyOf(o.a) !== keyOf(o.b) && ![o.a, o.b].some((p) => keyOf(p) === keyOf(away)))
      if (!next) return at
      const far = keyOf(next.a) === keyOf(at) ? next.b : next.a
      away = at
      at = far
    }
    return at
  }
  return { a: grow(w.a, w.b), b: grow(w.b, w.a), thickness: w.thickness }
}

/** Seconds a sprint takes from `from` along `yaw` to `metres` along it, 6 s at most. */
function run(level: BreachLevel, start: PlayerState, metres: number): number {
  let p = { ...start, sprintLeft: 1e6 }
  const dir = { x: -Math.sin(start.yaw), z: -Math.cos(start.yaw) }
  for (let t = 0; t < 6 / TICK_SECONDS; t++) {
    p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1, sprint: true }, TICK_SECONDS).player
    if ((p.at.x - start.at.x) * dir.x + (p.at.z - start.at.z) * dir.z >= metres) return (t + 1) * TICK_SECONDS
  }
  return 6
}

for (const park of parks) {
  const act = afterTheMap(park)
  const level = act.level
  const home = act.breach.player.at
  const byKind = new Map<string, Collider[]>()
  for (const c of level.geometry.colliders) {
    const k = kindOf(c)
    if (!k || !c.blocksMove) continue
    const { at } = aimOf(c)
    if (Math.hypot(at.x - home.x, at.z - home.z) > near) continue
    byKind.set(k, [...(byKind.get(k) ?? []), c])
  }
  console.log(`${park}: from where the night starts, within ${near} m; a sprint at ${PLAYER.sprint} m/s, the player's radius ${PLAYER.radius} m`)
  for (const [kind, all] of byKind) {
    const chosen = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / each)) === 0).slice(0, each)
    const losses: number[] = []
    const lonely: number[] = []
    let skipped = 0
    for (const c of chosen) {
      // In place, against the same run with that one thing taken away; and alone on its ground, its own shape only.
      const without: BreachLevel = { ...level, geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((x) => x !== c) } }
      const alone: BreachLevel = { ...level, geometry: { ...level.geometry, colliders: [c] } }
      const bare: BreachLevel = { ...level, geometry: { ...level.geometry, colliders: [] } }
      const { at, half } = aimOf(c)
      for (let k = 0; k < 8; k++) {
        const yaw = (k * Math.PI) / 4
        const dir = { x: -Math.sin(yaw), z: -Math.cos(yaw) }
        const side = { x: Math.cos(yaw), z: -Math.sin(yaw) }
        for (const share of OFFSETS) {
          const off = share * (half + PLAYER.radius)
          const from = { x: at.x - dir.x * APPROACH + side.x * off, z: at.z - dir.z * APPROACH + side.z * off }
          // A wall is passed at its end, not run into along its face: a run whose straight line meets the wall
          // short of its end is a wall doing its work, not a snag.
          // Round two: a fence's spans that meet end to end in one line are one wall (a run into their joint is a run into a wall).
          if (c.shape.kind === 'wall' && facesWall(spanOf(level, c.shape), from, dir)) continue
          const start: PlayerState = { ...act.breach.player, at: from, yaw, pitch: 0 }
          // A start the rules would not let you stand on, or a run something else stops: not this thing's loss.
          // Round two: both axes (round one read x only, so a start inside a fence pushed out to its far side counted).
          const stood = movePlayer(without, start, IDLE_INPUT, TICK_SECONDS).player.at
          if (stood.x !== from.x || stood.z !== from.z) { skipped++; continue }
          const free = run(without, start, 2 * APPROACH)
          const open = run(bare, start, 2 * APPROACH)
          lonely.push(run(alone, start, 2 * APPROACH) - open)
          if (free > open + 0.01) { skipped++; continue }
          const lost = run(level, start, 2 * APPROACH) - free
          losses.push(lost)
          if (lost >= 1 && process.env.SNAG_WHY) console.log(`    stuck: ${c.id} from (${from.x.toFixed(2)}, ${from.z.toFixed(2)}) yaw ${yaw.toFixed(2)}; near: ${level.geometry.colliders.filter((x) => { const a = aimOf(x).at; return Math.hypot(a.x - at.x, a.z - at.z) < 4 }).map((x) => x.id).join(', ')}`)
        }
      }
    }
    losses.sort((a, b) => a - b)
    lonely.sort((a, b) => a - b)
    const over = losses.filter((l) => l >= BAR).length
    console.log(
      `  ${kind.padEnd(22)} ${chosen.length} of ${all.length}; in place ${losses.length} runs (${skipped} met something else first): lost median ${(losses[Math.floor(losses.length / 2)] ?? 0).toFixed(2)} s, worst ${(losses.at(-1) ?? 0).toFixed(2)} s, ${over} of ${BAR} s or more;` +
        ` alone ${lonely.length} runs: median ${(lonely[Math.floor(lonely.length / 2)] ?? 0).toFixed(2)} s, worst ${(lonely.at(-1) ?? 0).toFixed(2)} s`,
    )
  }
}
