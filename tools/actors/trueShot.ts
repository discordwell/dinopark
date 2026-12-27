// Does a round from the raised gun meet what the picture shows under its middle, and nothing else? Every kind that comes for you, in each pose it is
// drawn in on the one night, from ahead, the side and behind, from level ground, from above and from below:
//
//   node tools/actors/true-shot.ts [--kinds=velociraptor,...] [--poses=stands,...] [--metres=2,5,9,20] [--each]
//
// The drawn body is the screen's own (drawnBody.ts); the rules' answer is asked for a round flown at every cell of a grid of CELL metres laid over it
// (src/core/breach/nightBody.ts roundMeets, as fireRay asks it). Of the drawn cells, `missed` are those no round meets and that lie more than a HAND
// from one that does; `air`, as a share of the drawn body too, those a round meets more than a HAND outside the drawn body; `far` how far out the
// farthest is, metres. A row is the worst of its places; --each prints them all. (At 10 m to the
// millimetre one that waits turns to you or does not: NOTICE. Past the fog, 26 m and its own length, nothing of it is drawn.)
import type { Actor, ActorAttention, BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Does, Knows, PairMind } from '../../src/contract/prowl.ts'
import { bodyOf, roundMeets, type Seen } from '../../src/core/breach/nightBody.ts'
import { drawnActor, drawnBigOne } from '../../src/core/view/firstPersonView.ts'
import { bigOneBody } from '../../src/core/breach/animals/spawn.ts'
import { FODDER } from '../../src/core/data/animals.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { forward, type Spot, type Vec2 } from '../../src/core/geom/vec2.ts'
import { yourEye } from '../../src/core/ground/sight.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { HOSTILE } from '../../src/testing/attention.ts'
import { drawnNight, outlineOf, type DrawnNight } from './drawnBody.ts'

export const CELL = 0.04
/** The last hand's width. */
export const HAND = 0.1
const MARGIN = 1.6
/** Nearer to the eye than this it is at your own coat, and its outline is all round you. */
const AT_YOU = 0.6

type Kind = Actor['kind']
/** How a pose is made of the rules' own state: its mode and clock, what its pair knows and it does, and the pace it goes at, metres a second. */
interface Pose { readonly mode: Actor['mode']; readonly timer?: number; readonly does?: Does; readonly knows?: Knows; readonly pace?: number; readonly notices?: true; readonly penned?: NonNullable<Actor['penned']>; readonly phase?: BreachState['headline']['phase'] }

const PAIR: Readonly<Record<string, Pose>> = {
  stands: { mode: 'prowl', does: 'listens' },
  looks: { mode: 'prowl', does: 'looks', knows: 'curious' },
  walks: { mode: 'prowl', does: 'walks', pace: 1.7 },
  tracks: { mode: 'prowl', does: 'goes', knows: 'searching', pace: 2.2 },
  sniffs: { mode: 'prowl', does: 'sniffs', knows: 'searching' },
  calls: { mode: 'prowl', does: 'calls', knows: 'givingUp' },
  eats: { mode: 'prowl', does: 'eats' },
  sleeps: { mode: 'prowl', does: 'sleeps' },
  guards: { mode: 'prowl', does: 'guards', knows: 'guarding' },
  barks: { mode: 'alert', knows: 'coming' },
  comes: { mode: 'stalk', knows: 'coming', pace: 4.4 },
  waits: { mode: 'stalk', knows: 'coming' },
  growls: { mode: 'crouch', timer: 0.6, knows: 'coming' },
  coils: { mode: 'crouch', timer: 0.15, knows: 'coming' },
  leaps: { mode: 'leap', timer: 0.3, knows: 'coming', pace: FODDER.leapSpeed },
  screams: { mode: 'prowl', does: 'screams' },
}
const LARGE: Readonly<Record<string, Pose>> = {
  stands: { mode: 'rest', penned: 'listens' },
  walks: { mode: 'wander', pace: 1.5 },
  eats: { mode: 'feeding' },
  warns: { mode: 'rest', notices: true },
  charges: { mode: 'charge', timer: 0.6, pace: 7 },
  sleeps: { mode: 'rest', penned: 'lies' },
}
const BIG: Readonly<Record<string, Pose>> = {
  stands: { mode: 'wander', phase: 'called' },
  comes: { mode: 'charge', phase: 'striking', pace: 6.5 },
}
export const POSES: Readonly<Record<string, Readonly<Record<string, Pose>>>> = {
  velociraptor: PAIR, dilophosaurus: PAIR, compy: { eats: { mode: 'feeding' }, comes: { mode: 'stalk', pace: 3.5 }, leaps: { mode: 'leap', timer: 0.3, pace: FODDER.leapSpeed } },
  tyrannosaurus: BIG, triceratops: LARGE, stegosaurus: LARGE, diplodocus: LARGE,
}

export interface Stage { readonly act: BreachAct; readonly at: Vec2 }

/** The one night of a test park, and an open level place on it to stand an animal at. */
export function openStage(park: Parameters<typeof oneNight>[0] = 'exposed'): Stage {
  const laid = oneNight(park)
  // Whatever this park's big one is, the table's is the tyrannosaur.
  const level = { ...laid.level, bigOne: { ...laid.level.bigOne!, species: 'tyrannosaurus' as const }, headline: { ...laid.level.headline, species: 'tyrannosaurus' as const } }
  const act: BreachAct = { ...laid, level }
  const m = level.cellWorldMetres
  let best: { at: Vec2; rough: number } | null = null
  for (let x = 60; x < 900; x += 12)
    for (let z = 60; z < 900; z += 12) {
      const at = { x, z }
      const h = groundAt(level, at)
      let rough = 0
      for (let k = 0; k < 16; k++) for (const r of [2, 5, 8]) rough = Math.max(rough, Math.abs(groundAt(level, { x: x + r * Math.cos((k / 8) * Math.PI), z: z + r * Math.sin((k / 8) * Math.PI) }) - h))
      if (level.geometry.colliders.some((c) => c.blocksMove && c.shape.kind === 'box' && x > c.shape.min.x - 9 && x < c.shape.max.x + 9 && z > c.shape.min.z - 9 && z < c.shape.max.z + 9)) continue
      if (best === null || rough < best.rough) best = { at, rough }
    }
  if (best === null || best.rough > 0.1) throw new Error(`no level place (${best?.rough}) with cells of ${m} m`)
  return { act, at: best.at }
}

export interface Row { readonly kind: string; readonly pose: string; readonly from: string; readonly metres: number; readonly above: number; readonly drawn: number; readonly missed: number; readonly air: number; readonly far: number }

const FROM = { ahead: 0, quarter: 45, side: 90, behind: 180 } as const
const IGNORES: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 } as unknown as ActorAttention

/** The staged animal `seconds` before the frame that is measured, and the act round it. */
function staged(stage: Stage, kind: Kind, p: Pose, facing: number, seconds: number, tick: number, player: BreachState['player']): { readonly act: BreachAct; readonly body: Actor } {
  const { act, at } = stage
  const b = act.breach
  const way = forward(facing)
  const gone = (p.pace ?? 0) * seconds
  const here = { x: at.x - way.x * gone, z: at.z - way.z * gone }
  const now = tick as BreachState['tick']
  const since = (tick - 60) as BreachState['tick']
  if (p.phase !== undefined) {
    const headline = { ...b.headline, phase: p.phase, at: here, facing, feet: groundAt(act.level, here), hunt: undefined, stunned: undefined, damaged: undefined, turnedAt: undefined, until: undefined, goal: { x: here.x + way.x * 40, z: here.z + way.z * 40 } } as unknown as BreachState['headline']
    return { act: { ...act, breach: { ...b, phase: 'crossing', tick: now, opening: null, player, actors: [], attention: [], headline } }, body: bigOneBody(act.level.bigOne!, headline) }
  }
  const pack = kind === 'velociraptor' || kind === 'dilophosaurus' ? act.level.packs[0]!.id : null
  const body = {
    id: 0, kind, at: here, feet: groundAt(act.level, at), facing, mode: p.mode, timer: (p.timer ?? 1) + (p.mode === 'leap' || p.mode === 'crouch' ? seconds : 0), rounds: 1, pack, pen: null, cause: null,
    ...(p.does === undefined ? {} : { prowl: { does: p.does, since } }), ...(p.penned === undefined ? {} : { penned: p.penned }),
    ...(p.mode === 'crouch' ? { toldAt: (tick - 30) as BreachState['tick'] } : {}),
  } as unknown as Actor
  const mind = pack === null ? [] : [{ pack, knows: p.knows ?? 'unaware', since, sure: 0, along: 0 } as PairMind]
  const attention = p.knows === 'coming' ? HOSTILE : p.notices ? ({ state: 'warning', seconds: 1e6, by: 'sight', noticed: 4 } as unknown as ActorAttention) : IGNORES
  const before = { ...body, at: { x: here.x - (way.x * (p.pace ?? 0)) / TICK_HZ, z: here.z - (way.z * (p.pace ?? 0)) / TICK_HZ } }
  return { act: { ...act, breach: { ...b, phase: 'crossing', tick: now, opening: null, player, actors: [body], shotTrail: [[before]], attention: [attention], prowl: mind } }, body }
}

/** The animal as the rules say the picture has it. */
export const seenBy = (act: BreachAct, body: Actor): Seen => (body.id < 0 ? drawnBigOne(act.level, act.breach)! : drawnActor(act.level, act.breach, body))

/** How far each cell lies from the nearest marked one, in cells (a chamfer, good to a twentieth). */
function farFrom(cells: Uint8Array, wide: number, high: number): Float32Array {
  const d = Float32Array.from(cells, (c) => (c === 0 ? 1e6 : 0))
  const pass = (at: number, i: number, j: number, steps: readonly (readonly [number, number, number])[]): void => {
    for (const [x, y, by] of steps) if (i + x >= 0 && i + x < wide && j + y >= 0 && j + y < high) d[at] = Math.min(d[at]!, d[at + y * wide + x]! + by)
  }
  const [R, X] = [Math.SQRT2, 2.236]
  const before = [[-1, 0, 1], [0, -1, 1], [-1, -1, R], [1, -1, R], [-2, -1, X], [2, -1, X], [-1, -2, X], [1, -2, X]] as const
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) pass(j * wide + i, i, j, before)
  for (let j = high - 1; j >= 0; j--) for (let i = wide - 1; i >= 0; i--) pass(j * wide + i, i, j, before.map(([x, y, by]) => [-x, -y, by] as const))
  return d
}

export interface Told { readonly drawn: number; readonly missed: number; readonly air: number; readonly far: number; readonly picture: () => string }

/** The drawn body of the last frame against the rules', cell by cell; null where nothing of it is drawn. */
export function told(night: DrawnNight, act: BreachAct, body: Actor, cell = CELL): Told | null {
  const skin = night.skin()
  if (skin === null) return null
  const eye = yourEye(act.level, act.breach.player)
  const o = outlineOf(skin, eye, cell, MARGIN)
  const seen = seenBy(act, body)
  const hit = new Uint8Array(o.drawn.length)
  const met = new Float32Array(o.drawn.length)
  for (let j = 0; j < o.high; j++)
    for (let i = 0; i < o.wide; i++) {
      const w = o.way(i, j), l = Math.hypot(w.x, w.y, w.z)
      const s = roundMeets(seen, eye, { x: w.x / l, y: w.y / l, z: w.z / l }, 60)
      if (s !== null) [hit[j * o.wide + i], met[j * o.wide + i]] = [1, (s.metres * o.metres) / l]
    }
  const [toHit, toDrawn] = [farFrom(hit, o.wide, o.high), farFrom(o.drawn, o.wide, o.high)]
  let [drawn, missed, air, far] = [0, 0, 0, 0]
  for (let k = 0; k < hit.length; k++) {
    // A hand is a hand at the place itself: what is near the eye covers more cells.
    if (o.drawn[k]) {
      drawn++
      if ((toHit[k]! * cell * o.deep[k]!) / o.metres > HAND) missed++
    } else if (hit[k] && met[k]! > AT_YOU) {
      const off = (toDrawn[k]! * cell * met[k]!) / o.metres
      if (off > HAND) air++
      far = Math.max(far, off)
    }
  }
  const picture = (): string => Array.from({ length: Math.ceil(o.high / 2) }, (_, row) => Array.from({ length: o.wide }, (_, i) => {
    const k = Math.min(o.high - 1, o.high - 1 - row * 2) * o.wide + i
    return o.drawn[k] ? (hit[k] ? '#' : 'o') : hit[k] ? '-' : ' '
  }).join('').trimEnd()).join('\n')
  return { drawn, missed: missed / drawn, air: air / drawn, far, picture }
}

/** One place: the animal in `pose` facing the stage's own way, you `metres` off round `from`, your feet `above` its own; drawn for `seconds` first. */
export function place(night: DrawnNight, stage: Stage, clock: { seconds: number }, kind: Kind, pose: string, from: number, metres: number, above: number, seconds = pose === 'waits' ? 3 : 1.2): { act: BreachAct; body: Actor } {
  const p = POSES[kind]![pose]!
  const facing = 0
  const yaw = facing + (from * Math.PI) / 180
  const out = forward(yaw)
  const you = { x: stage.at.x + out.x * metres, z: stage.at.z + out.z * metres }
  const feet = groundAt(stage.act.level, stage.at) + above
  const player = { ...stage.act.breach.player, at: you, feet, yaw: yaw + Math.PI, pitch: 0, underground: null, inside: null, stance: 'walk' as const, stoop: 0 } as unknown as BreachState['player']
  const look = { ...player, pitch: Math.atan2(-above - 0.4, metres) }
  // The screen's clock jumps, so that it is stood afresh.
  clock.seconds += 5
  const ticks = Math.round(seconds * TICK_HZ)
  let last: { act: BreachAct; body: Actor } | null = null
  for (let k = ticks; k >= 0; k--) {
    last = staged(stage, kind, p, facing, k / TICK_HZ, 9000 + ticks - k, look)
    clock.seconds += 1 / TICK_HZ
    night.frame(last.act, p.phase === undefined ? 'actor:0' : 'headline', clock.seconds)
  }
  return last!
}

/**
 * The drawn skin in the frame the rules lay a body in, sliced every `step` metres of its length, for LARGE_BODIES and ASLEEP: ahead, the middle's
 * height, half the width and the height, and how far off the middle line; then its feet, a row for each quarter.
 */
function shape(night: DrawnNight, act: BreachAct, body: Actor, step: number): string {
  const { at, yaw, scale } = bodyOf(seenBy(act, body), yourEye(act.level, act.breach.player))
  const out: string[] = []
  const slabs = new Map<number, [x0: number, x1: number, y0: number, y1: number]>()
  const feet: (readonly [number, number, number])[] = []
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)]
  for (const { leg, corners } of night.parts())
    for (let i = 0; i < corners.length; i += 9) {
      const three = [0, 3, 6].map((j) => {
        const [dx, dy, dz] = [corners[i + j]! - at.x, corners[i + j + 1]! - at.y, corners[i + j + 2]! - at.z]
        return [(dx * cos - dz * sin) / scale, dy / scale, (dx * sin + dz * cos) / scale] as const
      })
      if (leg) {
        feet.push(...three)
        continue
      }
      // Where the plane across its length at every `step` cuts the triangle.
      for (const [p, q] of [[three[0]!, three[1]!], [three[1]!, three[2]!], [three[2]!, three[0]!]] as const) {
        const [lo, hi] = p[2] <= q[2] ? [p, q] : [q, p]
        for (let n = Math.ceil(lo[2] / step); n * step <= hi[2]; n++) {
          const t = hi[2] - lo[2] < 1e-9 ? 0 : (n * step - lo[2]) / (hi[2] - lo[2])
          const [x, y] = [lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t]
          const c = slabs.get(n) ?? [Infinity, -Infinity, Infinity, -Infinity]
          slabs.set(n, [Math.min(c[0], x), Math.max(c[1], x), Math.min(c[2], y), Math.max(c[3], y)])
        }
      }
    }
  const r = (v: number): string => String(Math.round(v * 100) / 100)
  const rows = [...slabs].sort((a, b) => a[0] - b[0])
  out.push(`rings: [${rows.map(([n, [x0, x1, y0, y1]]) => `[${r(n * step)}, ${r((y0 + y1) / 2)}, ${r((x1 - x0) / 2)}, ${r((y1 - y0) / 2)}]`).join(', ')}]`)
  out.push(`across: [${rows.map(([, [x0, x1]]) => r((x0 + x1) / 2)).join(', ')}]`)
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const zs = feet.map((f) => f[2]).sort((a, b) => a - b), half = zs.length === 0 ? 0 : (zs[0]! + zs[zs.length - 1]!) / 2
    const its = feet.filter(([x, , z]) => x * sx > 0 && (z - half) * sz > 0)
    if (its.length === 0) continue
    const of = (k: 0 | 1 | 2): readonly [number, number] => [Math.min(...its.map((f) => f[k])), Math.max(...its.map((f) => f[k]))]
    const [x, y, z] = [of(0), of(1), of(2)]
    out.push(`leg: x ${r(x[0])} to ${r(x[1])}, up to ${r(y[1])}, z ${r(z[0])} to ${r(z[1])}`)
  }
  return out.join('\n')
}

/** The table, printed (true-shot.ts). */
export function table(args: readonly string[]): void {
  const flag = (name: string): string[] | null => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]?.split(',') ?? null
  const each = args.includes('--each')
  const picture = args.includes('--picture')
  const stage = openStage()
  const metres = (flag('metres') ?? ['2', '5', '9', '20']).map(Number)
  const clock = { seconds: 0 }
  console.log('kind          pose    missed   air   far | worst missed at           | worst air at')
  for (const kind of (flag('kinds') ?? Object.keys(POSES)) as Kind[])
    for (const pose of flag('poses') ?? Object.keys(POSES[kind]!)) {
      if (POSES[kind]![pose] === undefined) continue
      const night = drawnNight(stage.act)
      const rows: Row[] = []
      for (const [from, degrees] of Object.entries(FROM)) {
        if (flag('from') !== null && !flag('from')!.includes(from)) continue
        for (const m of metres)
          for (const above of flag('above')?.map(Number) ?? (m >= 5 ? [0, 0.25 * m, -0.15 * m] : [0])) {
            const { act, body } = place(night, stage, clock, kind, pose, degrees, m, above)
            if (flag('shape') !== null) {
              console.log(`${kind} ${pose} ${from}\n${shape(night, act, body, Number(flag('shape')![0]))}`)
              continue
            }
            const t = told(night, act, body)
            if (t === null) {
              console.log(`${kind} ${pose} ${from} ${m} m: nothing drawn`)
              continue
            }
            rows.push({ kind, pose, from, metres: m, above, ...t })
            if (each) console.log(`${kind} ${pose} ${from} ${m} m ${above > 0 ? 'from above' : above < 0 ? 'from below' : 'level'}: missed ${(100 * t.missed).toFixed(1)}% air ${(100 * t.air).toFixed(1)}% far ${t.far.toFixed(2)}`)
            if (picture) console.log(t.picture())
          }
      }
      if (rows.length > 0) {
        const [missed, air] = [rows.reduce((a, b) => (b.missed > a.missed ? b : a)), rows.reduce((a, b) => (b.air > a.air ? b : a))]
        const at = (r: Row): string => `${r.from} ${r.metres} m ${r.above > 0 ? 'above' : r.above < 0 ? 'below' : 'level'}`
        console.log(`${kind.padEnd(13)} ${pose.padEnd(7)} ${(100 * missed.missed).toFixed(0).padStart(5)}% ${(100 * air.air).toFixed(0).padStart(4)}% ${Math.max(...rows.map((r) => r.far)).toFixed(2)} | ${at(missed).padEnd(25)} | ${at(air)}`)
      }
      night.dispose()
    }
}
