// Usage: node tools/look/way-gaps.ts [--parks compact,sprawling,exposed] [--seed 0] [--minutes 14] [--over 1] [--json <file>]
// Look round twenty-eight, step 1 (the coordinator: "a walker that goes only by what is in the frame ... reports every
// stretch in which nothing in the frame says where to go, and how long it lasts"; R157 (4): the arrow stays, second to
// the world). From the map taken at the door, the lit-way walker of tools/look/way-seen.ts walks each test park job to
// job and on to the shelter's stair, facing the way it walks (the frame: level, NIGHT_PRINT.fovDegrees high at 16:9).
// Five times a second it asks what in that frame, drawn in the world, says where to go:
//   lamp   a lamp of the lit way burning (FirstPersonView.lamps, `way`), its head within --lamp-reach metres (default
//          NIGHT_PRINT.far, 34: nearer, its post and its pool on the ground are drawn and it is told from the rest; past
//          it, out to FAR_LIGHTS.reach, it is a white point like every lit station's lamp, which says nothing of the way)
//   light  the next job's light (JOB_LIGHT.height up) or the way out's (WAY_LIGHT.height), at any distance
//   sign   the next job's own sign on its mast, in plain sight within JOB_LIGHT.nearMetres (its light is off then)
// each inside the frame and not hidden: what the frame draws (scenery within NIGHT_PRINT.drawMetres of the eye, each
// piece as its asset's box, wire bays and the ground left out) must not stand across the line from the eye to it.
// A stretch is a run of samples with none of these: the arrow on the glass is then all there is. Each stretch of
// `--over` seconds or more is printed with where it began, how long it lasted and what hid the way's next lamp and the
// light (out of the frame left or right, behind, past reach, or the piece across the line). Prints per park and leg
// (map->job, job->job, job->stair) the seconds walked, the stretches, the longest, and the seconds over ten.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as T from 'three'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import type { EntityView } from '../../src/contract/view.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { leadOf, litWayOf } from '../../src/core/breach/lead.ts'
import { clearLine } from '../../src/core/breach/way.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { FAR_LIGHTS, JOB_LIGHT, LEAD_ONE, NIGHT_PRINT, WAY_LIGHT } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { keycapsOf } from '../../src/core/view/keycaps.ts'
import { breachScenery, breachView } from '../../src/core/view/firstPersonView.ts'
import { levelNav } from '../../src/level/geometry.ts'
import { AHEAD, solidAhead } from '../night-blind.ts'
import { doorNight } from '../night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const minutes = Number(flag('--minutes', '14'))
const seed = Number(flag('--seed', '0'))
const over = Number(flag('--over', '1'))
const jsonOut = args.includes('--json') ? flag('--json', 'way-gaps.json') : null
// --save <dir>: the night (animals off) at the middle of each stretch of five seconds or more, `<park>-<leg>-<from>.json`, for handover-frames.ts --turn 0.
const saveDir = args.includes('--save') ? flag('--save', '.audit/way-gaps') : null
if (saveDir !== null) mkdirSync(saveDir, { recursive: true })
const SIGHT = 40
/** --way: the lit-way walker of way-seen.ts (it knows the rules' way); without it the walker goes only by the frame. */
const byWay = args.includes('--way')
const PASSED = 5
const lampReach = Number(flag('--lamp-reach', String(NIGHT_PRINT.far)))
const SAMPLE = TICK_HZ / 5
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const yawOf = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

/** A piece of what the frame draws, as its asset's box: middle, half sizes along its own x and z, top, turn. */
interface Piece {
  readonly name: string
  readonly x: number
  readonly z: number
  readonly hx: number
  readonly hz: number
  readonly top: number
  readonly cos: number
  readonly sin: number
  readonly reach: number
}

/**
 * Pieces that do not stand across a line of sight: the ground, wire bays one sees through, lamp posts (thin), the guests' low
 * rail, and plants (their box is the crown's reach; the frames of the first run, .audit/r28/gf-before, show the lamps and
 * job lights through palms the box hid them behind).
 */
const SEE_THROUGH = /^(ground\.|tile\.|plant\.|fence\.wire|fence\.light|prop\.lamp|prop\.spoor|prop\.debris|decal\.|marker\.)/

export function piecesOf(scenery: readonly EntityView[]): Piece[] {
  return scenery.flatMap((e) => {
    if (SEE_THROUGH.test(e.asset)) return []
    const spec = assetSpec(e.asset)
    if (spec.pivot === 'tile' || spec.pivot === 'eye' || spec.pivot === 'centre') return []
    const [w, h, d] = spec.size
    const hx = ((e.length ?? w * e.scale) as number) / 2
    const hz = (d * e.scale) / 2
    const top = e.at.y + h * e.scale
    if (top <= PLAYER.eyeHeight) return []
    return [{ name: e.asset, x: e.at.x, z: e.at.z, hx, hz, top, cos: Math.cos(e.facing), sin: Math.sin(e.facing), reach: Math.hypot(hx, hz) }]
  })
}

/** The first piece within `drawn` metres of the eye that the line from the eye to `p` passes through, or null. */
export function hiddenBy(pieces: readonly Piece[], eye: { x: number; y: number; z: number }, p: { x: number; y: number; z: number }, drawn = NIGHT_PRINT.drawMetres): Piece | null {
  const length = Math.hypot(p.x - eye.x, p.z - eye.z)
  // The line is cut where the frame stops drawing, and a little short of the point itself (its own glass).
  const end = Math.min(length - 1, drawn)
  if (end <= 0) return null
  const [dx, dz, dy] = [(p.x - eye.x) / length, (p.z - eye.z) / length, (p.y - eye.y) / length]
  for (const q of pieces) {
    if (Math.hypot(q.x - eye.x, q.z - eye.z) > drawn + q.reach) continue
    // Into the piece's own axes: its x is (cos, -sin), its z (sin, cos) on the ground (three.js's turn about +Y).
    const ox = (eye.x - q.x) * q.cos - (eye.z - q.z) * q.sin
    const oz = (eye.x - q.x) * q.sin + (eye.z - q.z) * q.cos
    const vx = dx * q.cos - dz * q.sin
    const vz = dx * q.sin + dz * q.cos
    let t0 = 0
    let t1 = end
    const slab = (o: number, v: number, half: number): boolean => {
      if (Math.abs(v) < 1e-9) return Math.abs(o) <= half
      let a = (-half - o) / v
      let b = (half - o) / v
      if (a > b) [a, b] = [b, a]
      t0 = Math.max(t0, a)
      t1 = Math.min(t1, b)
      return t0 <= t1
    }
    if (!slab(ox, vx, q.hx) || !slab(oz, vz, q.hz)) continue
    // The line's height where it enters the box is its lowest there when it climbs: below the top, it is hidden.
    if (eye.y + dy * t0 <= q.top) return q
  }
  return null
}

const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 16 / 9, NIGHT_PRINT.near, 1e5)
camera.rotation.order = 'YXZ'
const projected = new T.Vector3()
/** Where `p` falls against the frame: in it, out left or right, or behind. */
function against(eye: { x: number; z: number }, yaw: number, p: { x: number; y: number; z: number }): 'in' | 'left' | 'right' | 'behind' {
  camera.position.set(eye.x, PLAYER.eyeHeight, eye.z)
  camera.rotation.set(0, yaw, 0)
  camera.updateMatrixWorld()
  projected.set(p.x, p.y, p.z).project(camera)
  const off = wrap(yawOf(eye, p) - yaw)
  if (Math.abs(off) > Math.PI / 2) return 'behind'
  if (projected.z < 1 && Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1) return 'in'
  return off > 0 ? 'left' : 'right'
}

function aimOf(level: BreachLevel, b: BreachAct['breach'], eye: { x: number; z: number }): { x: number; z: number } {
  const lead = leadOf(level, b)
  if (lead === null) return eye
  const near = 0.5 * level.cellWorldMetres
  const next = litWayOf(level, b).find((p) => Math.hypot(p.x - eye.x, p.z - eye.z) > near) ?? null
  if (Math.hypot(lead.at.x - eye.x, lead.at.z - eye.z) <= SIGHT && clearLine(levelNav(level), eye, lead.at)) return lead.at
  return next !== null && Math.hypot(next.x - eye.x, next.z - eye.z) <= SIGHT ? next : lead.at
}

export interface Gap {
  readonly leg: string
  readonly from: number
  readonly seconds: number
  readonly at: { x: number; z: number }
  readonly lamp: string
  readonly light: string
}
export interface Leg {
  readonly leg: string
  readonly seconds: number
  readonly seen: number
}

type Sample = { cue: string | null; lamp: string; light: string; target: { key: string; x: number; z: number } | null; all?: Record<string, string> }

function sampleOf(act: BreachAct, pieces: readonly Piece[], every = false, passed: ReadonlySet<string> = new Set()): Sample {
  const b = act.breach
  const eye = { x: b.player.at.x, y: PLAYER.eyeHeight, z: b.player.at.z }
  const view = breachView(act, [])
  const top = assetSpec('prop.lamp').size[1]
  const say = (p: { x: number; y: number; z: number }, reach: number): string => {
    const metres = Math.hypot(p.x - eye.x, p.z - eye.z)
    if (metres > reach) return `past ${Math.round(metres)} m`
    const where = against(eye, b.player.yaw, p)
    if (where !== 'in') return `${where} ${Math.round(metres)} m`
    const piece = hiddenBy(pieces, eye, p)
    return piece === null ? 'seen' : `${piece.name} ${Math.round(metres)} m`
  }
  // The way's lamps from here, nearest first (Lead.lamps' order is the view's: each lamp's key is lamp:<cell>).
  const lamps = view.lamps.filter((l) => l.way === true && l.on).map((l) => ({ key: l.key, x: l.at.x, y: top, z: l.at.z }))
  lamps.sort((p, q) => Math.hypot(p.x - eye.x, p.z - eye.z) - Math.hypot(q.x - eye.x, q.z - eye.z))
  const lampSays = lamps.map((p) => say(p, lampReach))
  const lights = (view.jobLights ?? []).filter((j) => j.state === 'next' || j.state === 'way')
  const lightSays = lights.map((j) => (j.near === true ? 'near' : say({ x: j.at.x, y: j.state === 'way' ? WAY_LIGHT.height : JOB_LIGHT.height, z: j.at.z }, Infinity)))
  // In plain sight near, the job's sign on its mast (marker.relay) is its mark: its sign stands about two thirds up.
  const signSays = lights.filter((j) => j.near === true).map((j) => say({ x: j.at.x, y: assetSpec('marker.relay').size[1] * 0.66, z: j.at.z }, JOB_LIGHT.nearMetres))
  const cue = lampSays.includes('seen') ? 'lamp' : lightSays.includes('seen') ? 'light' : signSays.includes('seen') ? 'sign' : null
  // What a person who goes by the frame walks to: the nearest lamp of the way seen and not yet walked past, else the light
  // seen (its foot), else the sign seen; none, and the arrow is all there is.
  const lamp = lamps.find((p, i) => lampSays[i] === 'seen' && !passed.has(p.key))
  const near = lights.filter((j) => j.near === true)
  const light = lights.find((_, i) => lightSays[i] === 'seen')
  const sign = near.find((_, i) => signSays[i] === 'seen')
  const target = lamp ?? (light ? { key: 'light', ...light.at } : sign ? { key: 'sign', ...sign.at } : null)
  // The way's next lamp: the lamp at the walker's next lit point of the way (litWayOf's order), past half a cell.
  const next = litWayOf(act.level, b).find((p) => Math.hypot(p.x - eye.x, p.z - eye.z) > 0.5 * act.level.cellWorldMetres)
  const at = next === undefined ? -1 : lamps.reduce((best, p, i) => (best < 0 || Math.hypot(p.x - next.x, p.z - next.z) < Math.hypot(lamps[best]!.x - next.x, lamps[best]!.z - next.z) ? i : best), -1)
  const all = every ? Object.fromEntries([...view.lamps.filter((l) => l.on).map((l) => [`${l.key}${l.way ? ' way' : ''} (${Math.round(l.at.x)}, ${Math.round(l.at.z)})`, say({ x: l.at.x, y: top, z: l.at.z }, FAR_LIGHTS.reach)]), ...lights.map((j, i) => [`light ${j.state} (${Math.round(j.at.x)}, ${Math.round(j.at.z)})`, lightSays[i]!])]) : undefined
  return { cue, lamp: at < 0 ? 'none on the way' : lampSays[at]!, light: lightSays[0] ?? 'none', target: target === null ? null : { key: target.key, x: target.x, z: target.z }, ...(all ? { all } : {}) }
}

function walk(park: ReferenceParkName): { legs: Leg[]; gaps: Gap[]; end: string } {
  let s: GameState = atTheDoor(doorNight(park, seed))
  for (let i = 0; s.act === 'breach' && s.breach.opening !== null; i++) {
    if (i > 600) throw new Error('the map was not taken')
    const n = advanceGame(s, { act: 'breach', input: nextOpeningInput(s) })
    if (!n.ok) throw new Error(JSON.stringify(n.refusal))
    s = n.state
  }
  if (s.act !== 'breach') throw new Error('the night ended at the door')
  const level = s.level
  const pieces = piecesOf(breachScenery(level, s.park).entities)
  const legs: Leg[] = []
  const gaps: Gap[] = []
  let legNo = 1
  let leg = '1 map->job'
  let legFrom = s.breach.tick
  let legSeen = 0
  let open: { from: number; at: { x: number; z: number }; lamp: string; light: string } | null = null
  // The nights inside the open stretch, a second apart, to save its middle.
  let within: BreachAct[] = []
  let hand = 0
  let read: number | null = null
  let walked = 0
  // The frame's walker: what it walks to, and the lamps it has walked past.
  let target: Sample['target'] = null
  const passed = new Set<string>()
  const close = (tick: number): void => {
    if (open !== null && (tick - open.from) / TICK_HZ >= over) {
      const from = Math.round(open.from / TICK_HZ - legFrom / TICK_HZ)
      gaps.push({ leg, from, seconds: (tick - open.from) / TICK_HZ, at: open.at, lamp: open.lamp, light: open.light })
      const middle = within[Math.floor(within.length / 2)]
      if (saveDir !== null && (tick - open.from) / TICK_HZ >= 5 && middle !== undefined) writeFileSync(join(saveDir, `${park}-${leg.replace(/[ >-]+/g, '-')}-${from}.json`), JSON.stringify(middle))
    }
    open = null
    within = []
  }
  for (let t = 0; t < minutes * 60 * TICK_HZ && s.act === 'breach' && s.breach.phase === 'crossing'; t++) {
    const act: BreachAct = { ...s, breach: { ...s.breach, actors: [] } }
    const b = act.breach
    const e = keycapsOf(act).some((c) => c.keys.includes('E'))
    let input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch }
    if (e) input = { ...input, use: true }
    else {
      const eye = b.player.at
      if (walked++ % SAMPLE === 0) {
        const seen = sampleOf(act, pieces, false, passed)
        target = seen.target
        if (seen.cue !== null) {
          legSeen += SAMPLE
          close(b.tick)
        } else {
          if (open === null) open = { from: b.tick, at: { x: Math.round(eye.x), z: Math.round(eye.z) }, lamp: seen.lamp, light: seen.light }
          if ((b.tick - open.from) % TICK_HZ === 0) within.push(act)
        }
      }
      // A lamp is walked past once you stand within PASSED metres of its foot.
      if (target !== null && target.key.startsWith('lamp:') && Math.hypot(target.x - eye.x, target.z - eye.z) < PASSED) {
        passed.add(target.key)
        target = null
      }
      const aim = byWay ? aimOf(level, b, eye) : (target ?? leadOf(level, b)?.toward ?? eye)
      const most = (LEAD_ONE.swingDegrees * Math.PI) / 180 / TICK_HZ
      const shown = yawOf(eye, aim)
      read = read === null ? shown : read + Math.max(-most, Math.min(most, wrap(shown - read)))
      let heading = read
      const solid = solidAhead(level, eye, heading, AHEAD)
      if (solid === null) hand = 0
      else {
        if (hand === 0) hand = wrap(read - solid.into) >= 0 ? 1 : -1
        for (let k = 1; k <= 12; k++) {
          const h = heading + hand * k * (Math.PI / 12)
          if (solidAhead(level, eye, h, AHEAD) === null) {
            heading = h
            break
          }
          if (k === 12) heading = heading + Math.PI
        }
      }
      input = { ...input, yawDelta: wrap(heading - b.player.yaw), moveZ: 1 }
    }
    const n = advanceGame(act, { act: 'breach', input })
    if (!n.ok) break
    const after = n.state
    if (after.act === 'breach' && after.breach.relaysOn.some((on, id) => on && !b.relaysOn[id])) {
      close(after.breach.tick)
      legs.push({ leg, seconds: (after.breach.tick - legFrom) / TICK_HZ, seen: legSeen / TICK_HZ })
      const lead = leadOf(after.level, after.breach)
      leg = `${++legNo} ${lead?.kind === 'home' ? 'job->stair' : 'job->job'}`
      legFrom = after.breach.tick
      legSeen = 0
      // (the read is kept across the pull, as way-seen.ts)
    }
    s = after
  }
  if (s.act === 'breach') close(s.breach.tick)
  legs.push({ leg, seconds: ((s.act === 'breach' ? s.breach.tick : legFrom) - legFrom) / TICK_HZ, seen: legSeen / TICK_HZ })
  return { legs, gaps, end: s.act === 'breach' ? s.breach.phase : s.act }
}

// --at <night.json>: what the frame of one saved night shows of the way, each lamp and light with what hides it.
const atFile = args.includes('--at') ? flag('--at', '') : null
if (atFile !== null) {
  const act = JSON.parse(readFileSync(atFile, 'utf8')) as BreachAct
  const pieces = piecesOf(breachScenery(act.level, act.park).entities)
  console.log(JSON.stringify(sampleOf(act, pieces, true), null, 1))
  process.exit(0)
}
const all: Record<string, ReturnType<typeof walk>> = {}
for (const park of parks) {
  const run = walk(park)
  all[park] = run
  console.log(`${park}: ${run.end}`)
  run.legs.forEach((l) => {
    console.log(`  leg ${l.leg}: ${l.seconds.toFixed(0)} s walked, ${Math.round((100 * l.seen) / Math.max(1, l.seconds))}% with the way in the frame`)
  })
  for (const g of run.gaps) console.log(`  ${g.seconds >= 10 ? '!!' : '  '} ${g.leg} +${g.from} s: ${g.seconds.toFixed(1)} s at (${g.at.x}, ${g.at.z}); next lamp ${g.lamp}; light ${g.light}`)
  const longest = Math.max(0, ...run.gaps.map((g) => g.seconds))
  const tenPlus = run.gaps.filter((g) => g.seconds > 10)
  console.log(`  ${park}: ${run.gaps.length} stretches of ${over} s or more, longest ${longest.toFixed(1)} s, ${tenPlus.length} over 10 s (${tenPlus.reduce((a, g) => a + g.seconds, 0).toFixed(0)} s)`)
}
if (jsonOut !== null) writeFileSync(jsonOut, JSON.stringify(all, null, 1))
