// Does a round from the raised gun meet what the picture shows under its middle, and nothing else? Every kind that comes for you, in each pose it is
// drawn in on the one night, from ahead, the side and behind, from level ground, from above and from below:
//
//   node tools/actors/true-shot.ts [--kinds=velociraptor,...] [--poses=stands,...] [--metres=2,5,10,20] [--each]
//
// The drawn body is the screen's own (drawnBody.ts); the rules' answer is asked for a round flown at every cell of a grid of CELL metres laid over it
// (src/core/breach/shot.ts bodyMeets, as fireRay asks it). Of the drawn cells, `missed` are those no round meets and that lie more than a HAND
// from one that does; `air`, as a share of the drawn body too, those a round meets more than a HAND outside the drawn body; `far` how far out the
// farthest is, metres. A row is the worst of its places; --each prints them all.
import type { Actor, ActorAttention, BreachState } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Does, Knows, PairMind } from '../../src/contract/prowl.ts'
import { bodyMeets } from '../../src/core/breach/shot.ts'
import { bigOneBody } from '../../src/core/breach/animals/spawn.ts'
import { FODDER } from '../../src/core/data/animals.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { forward, type Vec2 } from '../../src/core/geom/vec2.ts'
import { yourEye } from '../../src/core/ground/sight.ts'
import { feetOf, groundAt } from '../../src/core/ground/world.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { drawnNight, outlineOf, type DrawnNight } from './drawnBody.ts'

export const CELL = 0.04
/** The last hand's width. */
export const HAND = 0.1
const MARGIN = 1.6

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
  walks: { mode: 'wander', phase: 'called', pace: 2 },
  comes: { mode: 'charge', phase: 'striking', pace: 6.5 },
}
export const POSES: Readonly<Record<string, Readonly<Record<string, Pose>>>> = {
  velociraptor: PAIR, dilophosaurus: PAIR, compy: { eats: { mode: 'feeding' }, comes: { mode: 'stalk', pace: 3.5 }, leaps: { mode: 'leap', timer: 0.3, pace: FODDER.leapSpeed } },
  tyrannosaurus: BIG, triceratops: LARGE, stegosaurus: LARGE, diplodocus: LARGE,
}

export interface Stage { readonly act: BreachAct; readonly at: Vec2 }

/** The one night of a test park, and an open level place on it to stand an animal at. */
export function openStage(park: Parameters<typeof oneNight>[0] = 'exposed'): Stage {
  const act = oneNight(park)
  const { level } = act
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
    return { act: { ...act, breach: { ...b, tick: now, opening: null, player, actors: [], attention: [], headline } }, body: bigOneBody(act.level.bigOne!, headline) }
  }
  const pack = kind === 'velociraptor' || kind === 'dilophosaurus' ? act.level.packs[0]!.id : null
  const body = {
    id: 0, kind, at: here, feet: groundAt(act.level, at), facing, mode: p.mode, timer: (p.timer ?? 1) + (p.mode === 'leap' || p.mode === 'crouch' ? seconds : 0), rounds: 1, pack, pen: null, cause: null,
    ...(p.does === undefined ? {} : { prowl: { does: p.does, since } }), ...(p.penned === undefined ? {} : { penned: p.penned }),
    ...(p.mode === 'crouch' ? { toldAt: (tick - 30) as BreachState['tick'] } : {}),
  } as unknown as Actor
  const mind = pack === null ? [] : [{ pack, knows: p.knows ?? 'unaware', since, sure: 0, along: 0 } as PairMind]
  const attention = p.notices ? ({ state: 'warning', seconds: 1e6, by: 'sight', noticed: 4 } as unknown as ActorAttention) : IGNORES
  return { act: { ...act, breach: { ...b, tick: now, opening: null, player, actors: [body], attention: [attention], prowl: mind } }, body }
}

/** Whether a round along `way` from `player`'s eye meets `body` as fireRay asks it, the land and the walls left out. */
export function meets(act: BreachAct, body: Actor, way: { readonly x: number; readonly y: number; readonly z: number }): boolean {
  const { player } = act.breach
  const flat = Math.hypot(way.x, way.z)
  const line = { ...player, yaw: Math.atan2(-way.x, -way.z), pitch: Math.atan2(way.y, flat) }
  return bodyMeets(line, body, body.at, 60, feetOf(act.level, body) - feetOf(act.level, player)) !== null
}

/** Every cell within `r` cells of a marked one. */
function grown(cells: Uint8Array, wide: number, high: number, r: number): Uint8Array {
  const out = new Uint8Array(cells.length)
  const near: [number, number][] = []
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 0.5) near.push([x, y])
  for (let j = 0; j < high; j++)
    for (let i = 0; i < wide; i++) {
      if (cells[j * wide + i] === 0) continue
      for (const [x, y] of near) if (i + x >= 0 && i + x < wide && j + y >= 0 && j + y < high) out[(j + y) * wide + i + x] = 1
    }
  return out
}

export interface Told { readonly drawn: number; readonly missed: number; readonly air: number; readonly far: number; readonly picture: () => string }

/** The drawn body of the last frame against the rules', cell by cell; null where nothing of it is drawn. */
export function told(night: DrawnNight, act: BreachAct, body: Actor, cell = CELL): Told | null {
  const skin = night.skin()
  if (skin === null) return null
  const o = outlineOf(skin, yourEye(act.level, act.breach.player), cell, MARGIN)
  const hit = new Uint8Array(o.drawn.length)
  for (let j = 0; j < o.high; j++) for (let i = 0; i < o.wide; i++) if (meets(act, body, o.way(i, j))) hit[j * o.wide + i] = 1
  const r = Math.round(HAND / cell)
  const [nearHit, nearDrawn] = [grown(hit, o.wide, o.high, r), grown(o.drawn, o.wide, o.high, r)]
  let [drawn, missed, air, far] = [0, 0, 0, 0]
  for (let k = 0; k < hit.length; k++) {
    if (o.drawn[k]) drawn++
    if (o.drawn[k] && !nearHit[k]) missed++
    if (hit[k] && !nearDrawn[k]) air++
  }
  for (let out = nearDrawn, k = r; air > 0 && hit.some((h, i) => h === 1 && out[i] === 0); k += 1) [out, far] = [grown(out, o.wide, o.high, 1), (k + 1) * cell]
  const picture = (): string => Array.from({ length: Math.ceil(o.high / 2) }, (_, row) => Array.from({ length: o.wide }, (_, i) => {
    const k = Math.min(o.high - 1, o.high - 1 - row * 2) * o.wide + i
    return o.drawn[k] ? (hit[k] ? '#' : 'o') : hit[k] ? '-' : ' '
  }).join('').trimEnd()).join('\n')
  return { drawn, missed: missed / drawn, air: air / drawn, far, picture }
}

/** One place: the animal in `pose` facing the stage's own way, you `metres` off round `from`, your feet `above` its own; drawn for `seconds` first. */
export function place(night: DrawnNight, stage: Stage, clock: { seconds: number }, kind: Kind, pose: string, from: number, metres: number, above: number, seconds = 1.2): { act: BreachAct; body: Actor } {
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

/** The table, printed (true-shot.ts). */
export function table(args: readonly string[]): void {
  const flag = (name: string): string[] | null => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]?.split(',') ?? null
  const each = args.includes('--each')
  const picture = args.includes('--picture')
  const stage = openStage()
  const metres = (flag('metres') ?? ['2', '5', '10', '20']).map(Number)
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
