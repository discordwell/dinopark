// Usage: node tools/look/follow.ts [compact|exposed|sprawling|cut]... [--minutes 25] [--animals] [--glance 5 [--sprint]]
// Round twelve, R126 (a): "follow only the chevron with the view level", as stranger H did. From just outside the
// door with the map taken (tools/look/outside.ts; `cut` is the new-rules night, follower seed 1 at the builder's
// cut), a walker that sees only what the frame shows of the lead (the V over a place in the frame, or the edge
// arrow's bearing on the border) turns toward it and walks, and holds E or walks in once something happens where
// it stands. It counts:
//   under   times it stood under the V (within 1.5 m of where it hangs, or stopped by something while walking at
//           it) with no prompt and no door: the place promised and nothing happened. The target is zero.
//   stuck   times its walk stopped (under 0.3 m in 2 s) while following the edge arrow
//   flips   ticks on which the lead's arrow (marks.ts createLeadMark) jumped across straight on by more than 45 degrees
//   far     the largest distance from the V's place to where something happened there, metres
//   near    round fourteen (stranger J at compact's relay 2: "it went left, right, left as I worked round the
//           barriers"): while the walker is within NEAR_METRES of the place, the times the lead (the V or the edge
//           arrow) changed sides of the frame's middle, counting a side only past NEAR_DEAD_DEGREES off it; `near10`
//           is the most of those inside any ten seconds; `swings` the ticks on which, there, the point the lead aims at
//           (the place, or the way's next point) jumped more than SWING_DEGREES round you, whatever the walker did. With --round the walker, inside NEAR_METRES, walks the rules'
//           own path round whatever stands between (core/geom/nav findPath over levelNav), facing where it walks, as
//           a person who has seen the place works round the barriers; the lead is only watched there, not followed
// and prints each place it reached with the clock. Animals are taken off the night unless --animals: this is
// about place, not pace.
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { advanceGame } from '../../src/core/game.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { createLead } from '../../src/game/scene/lead.ts'
import { createLeadMark } from '../../src/game/scene/marks.ts'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import * as T from 'three'
import { nightOf } from '../../src/core/frontback/night.ts'
import { parkAtRound } from '../../src/core/frontback/play.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { outside } from './outside.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { assetSpec } from '../../src/contract/asset-names.ts'
import { findPath } from '../../src/core/geom/nav.ts'
import { levelNav } from '../../src/level/geometry.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const minutes = Number(flag('--minutes') ?? 25)
const animals = args.includes('--animals')
const round = args.includes('--round')
// Look round twenty (stranger O at ten frames a second: "the white pointer swings from ahead to behind after every run, so
// I circle"): --glance <s> walks as O did: at each glance the walker turns at once to what the frame shows (the V or the
// edge arrow) and then runs (--sprint: sprinting) straight for <s> seconds without looking; `behind` counts the glances
// at which the lead pointed more than 90 degrees off the way just run, and `lost` the seconds spent before the end beyond
// the walk's own length at a walk's pace.
const glance = Number(flag('--glance') ?? 0)
const sprinting = args.includes('--sprint')
// --states dir: the night as it stands the first time each place shows its V and its edge arrow, for tools/look/walk.ts.
const statesDir = flag('--states')

/**
 * The night just outside the door with the map taken; `cut` is the new-rules night (follower seed 1 at the builder's cut),
 * `cut<n>` the same with follower seed n (look round twenty-six: a second park the scripted first-timer builds).
 */
export async function start(name: string): Promise<BreachAct> {
  if (!/^cut\d*$/.test(name)) return outside(name)
  const seed = Number(name.slice(3) || 1)
  let s: GameState = atTheDoor(nightOf(parkAtRound(seed, 'follower', 2), seed as Seed).act)
  for (let i = 0; s.act === 'breach' && s.breach.opening !== null && i < 600; i++) {
    const next = advanceGame(s, { act: 'breach', input: nextOpeningInput(s) })
    if (!next.ok) throw new Error('cut: opening refused')
    s = next.state
  }
  return s as BreachAct
}

export interface Followed {
  readonly name: string
  readonly reached: readonly string[]
  readonly under: number
  readonly stuck: number
  readonly flips: number
  readonly near: number
  readonly near10: number
  readonly swings: number
  readonly far: number
  readonly ended: boolean
  readonly seconds: number
  /** Round twelve: each save (the door's, and each station's as you step in), with where in the frame you would wake facing the thing you woke at. */
  readonly wakes: readonly string[]
  /** --glance: the glances at which the lead pointed more than 90 degrees off the way just run. */
  readonly behind: number
}

/**
 * Look round twenty-six (tools/look/rails.ts): `onTick` sees the night before each tick's input; with `straight` the walker
 * walks at the place itself whatever stands between, as a person who sees its light over the rails does.
 */
export async function follow(name: string, { onTick, straight = false }: { onTick?: (act: BreachAct) => void; straight?: boolean } = {}): Promise<Followed> {
  let s: GameState = await start(name)
  const m = (s as BreachAct).level.cellWorldMetres
  const lead = createLead(m)
  let events: readonly GameEvent[] = []
  const reached: string[] = []
  let under = 0
  let stuck = 0
  let flips = 0
  let far = 0
  let lastX: number | null = null
  const markOf = createLeadMark()
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 320 / 180, NIGHT_PRINT.near, NIGHT_PRINT.far)
  let lastPlace = ''
  let path: { x: number; z: number }[] | null = null
  // Round fourteen: the lead's side while within NEAR_METRES of its place, and the ticks it changed sides.
  let nearSide = 0
  let swings = 0
  let lastAim: number | null = null
  const nearFlips: number[] = []
  let history: { x: number; z: number }[] = []
  let blockedSince = 0
  const saved = new Set<string>()
  const wakes: string[] = [wakeOf(s as BreachAct)]
  let tick = 0
  let behind = 0
  let nextGlance = 0
  const clock = () => (tick / TICK_HZ).toFixed(0)
  for (let t = 0; t < minutes * 60 * TICK_HZ; t++) {
    if (s.act !== 'breach') break
    const act = animals ? s : ({ ...s, breach: { ...s.breach, actors: [] } } as BreachAct)
    const b = act.breach
    if (b.phase === 'ended') break
    onTick?.(act)
    const view = breachView(act, events)
    const l = lead(view)
    let input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch }
    if (b.phase === 'atStrongpoint') input = { ...input, choose: 'escape' }
    else if (l) {
      const place = `${l.kind}@${l.x.toFixed(0)},${l.z.toFixed(0)}`
      if (place !== lastPlace) {
        lastPlace = place
        lastX = null
        history = []
        nearSide = 0
        lastAim = null
      }
      const eye = b.player.at
      if (l.here) {
        far = Math.max(far, Math.hypot(eye.x - l.x, eye.z - l.z) - (l.kind === 'fault' ? 3 : l.kind === 'staffed' ? 5 : 3))
        // E where it is asked; a station takes you in by walking.
        input = l.kind === 'staffed' ? { ...input, moveZ: 1, yawDelta: turnTo(b.player.yaw, eye, l) } : { ...input, use: true, moveZ: l.kind === 'rescue' ? 1 : 0, yawDelta: l.kind === 'rescue' ? turnTo(b.player.yaw, eye, l) : 0 }
      } else {
        // What the frame shows: the V when the place is a straight walk away and in the frame, else the arrow on the border.
        const aim = l.clear || straight ? l : l.toward
        const bearing = bearingOf(b.player.yaw, eye, aim)
        const fov = (view.camera.fovDegrees * Math.PI) / 180
        const half = Math.atan(Math.tan(fov / 2) * (16 / 9))
        const v = l.clear && Math.abs(bearing) < half
        const world = Math.atan2(aim.x - eye.x, aim.z - eye.z)
        if (Math.hypot(eye.x - l.x, eye.z - l.z) < NEAR_METRES) {
          if (lastAim !== null && Math.abs(Math.atan2(Math.sin(world - lastAim), Math.cos(world - lastAim))) > (SWING_DEGREES * Math.PI) / 180) {
            swings++
            if (process.env.FLIPS) console.log(`  swing t=${clock()} ${((lastAim * 180) / Math.PI).toFixed(0)} -> ${((world * 180) / Math.PI).toFixed(0)} toward ${aim.x.toFixed(0)},${aim.z.toFixed(0)} ${place}`)
          }
          lastAim = world
        } else lastAim = null
        if (Math.hypot(eye.x - l.x, eye.z - l.z) < NEAR_METRES && Math.abs(bearing) > (NEAR_DEAD_DEGREES * Math.PI) / 180) {
          const now = Math.sign(bearing)
          if (nearSide !== 0 && now !== nearSide) {
            nearFlips.push(t)
            if (process.env.FLIPS) console.log(`  near flip t=${clock()} bearing ${((bearing * 180) / Math.PI).toFixed(0)} ${v ? 'V' : 'arrow'} toward ${aim.x.toFixed(0)},${aim.z.toFixed(0)} at ${eye.x.toFixed(0)},${eye.z.toFixed(0)} ${place} ${Math.hypot(eye.x - l.x, eye.z - l.z).toFixed(1)} m`)
          }
          nearSide = now
        }
        const shown = `${place}:${v ? 'v' : 'arrow'}`
        if (statesDir && !saved.has(shown) && t > TICK_HZ) {
          saved.add(shown)
          writeFileSync(join(statesDir, `${name}-${String(saved.size).padStart(2, '0')}-${v ? 'v' : 'arrow'}-${l.kind}.json`), JSON.stringify(s))
        }
        // Look round twenty-two: the arrow as the frame draws it (marks.ts createLeadMark), the way it points.
        camera.position.set(view.camera.at.x, view.camera.at.y, view.camera.at.z)
        camera.rotation.set(view.camera.pitch, view.camera.yaw, 0, 'YXZ')
        const mark = markOf(l, camera, t / TICK_HZ, 320, 180)
        if (mark && mark.form === 'arrow') {
          const x = Math.atan2(mark.ux, mark.uy)
          if (lastX !== null && Math.sign(x) !== Math.sign(lastX) && Math.abs(x - lastX) > Math.PI / 4 && Math.abs(x) < Math.PI - 0.2) {
            flips++
            if (process.env.FLIPS) console.log(`  flip t=${clock()} ${((lastX * 180) / Math.PI).toFixed(0)} -> ${((x * 180) / Math.PI).toFixed(0)} degrees, bearing ${((bearing * 180) / Math.PI).toFixed(0)} toward ${aim.x.toFixed(0)},${aim.z.toFixed(0)} at ${eye.x.toFixed(0)},${eye.z.toFixed(0)} ${place}`)
          }
          lastX = x
        } else lastX = null
        input = { ...input, yawDelta: Math.max(-0.12, Math.min(0.12, -bearing * 0.5)), moveZ: Math.abs(bearing) < 0.6 ? 1 : 0.2 }
        if (glance > 0) {
          if (t >= nextGlance) {
            if (Math.abs(bearing) > Math.PI / 2) behind++
            nextGlance = t + glance * TICK_HZ
            input = { ...input, yawDelta: -bearing, moveZ: 0 }
          } else input = { ...input, yawDelta: 0, moveZ: 1, sprint: sprinting }
        }
        if (round && Math.hypot(eye.x - l.x, eye.z - l.z) < NEAR_METRES) {
          if (path === null || t % TICK_HZ === 0) path = findPath(levelNav(act.level), eye, { x: l.x, z: l.z })
          while (path && path.length > 1 && Math.hypot(path[0]!.x - eye.x, path[0]!.z - eye.z) < 0.6) path.shift()
          const next = path?.[0] ?? l
          const go = bearingOf(b.player.yaw, eye, next)
          input = { ...input, yawDelta: Math.max(-0.2, Math.min(0.2, -go)), moveZ: Math.abs(go) < 0.5 ? 1 : 0.3 }
        } else path = null
        history.push({ x: eye.x, z: eye.z })
        if (history.length > 2 * TICK_HZ) history.shift()
        const moved = history.length === 2 * TICK_HZ ? Math.hypot(eye.x - history[0]!.x, eye.z - history[0]!.z) : Infinity
        const dist = Math.hypot(eye.x - l.x, eye.z - l.z)
        if ((v && dist < 1.5) || moved < 0.3) {
          if (t - blockedSince > 3 * TICK_HZ) {
            if (v || l.clear) under++
            else stuck++
            console.log(`  t=${clock()} ${v || l.clear ? 'UNDER the V, nothing' : 'stopped on the way'} at ${eye.x.toFixed(1)},${eye.z.toFixed(1)} lead ${place} ${dist.toFixed(1)} m off`)
          }
          blockedSince = t
          // A person backs off and tries round: a step aside.
          input = { ...input, moveX: 1, moveZ: -0.5 }
        }
      }
    }
    const next = advanceGame(act, { act: 'breach', input })
    if (!next.ok) break
    const before = act.breach
    tick = before.tick
    s = next.state
    events = next.events
    if (s.act !== 'breach') {
      reached.push(`ended t=${clock()}`)
      break
    }
    const after = s.breach
    after.relaysOn.forEach((on, i) => {
      if (on && !before.relaysOn[i]) reached.push(`relay ${i} t=${clock()}`)
    })
    if (after.player.inside !== null && after.player.inside !== before.player.inside) reached.push(`in ${after.player.inside} t=${clock()}`)
    if (after.reloads > before.reloads) reached.push(`died t=${clock()}`)
    if (after.save.at !== before.save.at) wakes.push(wakeOf(s))
  }
  const ended = s.act !== 'breach' || s.breach.phase === 'ended'
  const near10 = nearFlips.reduce((most, t0, i) => Math.max(most, nearFlips.slice(i).filter((t1) => t1 - t0 < 10 * TICK_HZ).length), 0)
  return { name, reached, under, stuck, flips, near: nearFlips.length, near10, swings, far: Math.round(far * 10) / 10, ended, seconds: tick / TICK_HZ, wakes, behind }
}

/**
 * Where a reload of this save puts you, and where in the frame what you woke at stands: a station's lit window (the
 * kit's staffed light on its front, station.security +z) and the regulation sign beside it, or the bunker's door.
 * Bearings in degrees from straight ahead, positive to the right; the frame shows about ±53°.
 */
function wakeOf(act: BreachAct): string {
  const { breach: b, level } = act
  const m = level.cellWorldMetres
  const eye = b.save.snapshot.player.at
  const yaw = b.save.snapshot.player.yaw
  const deg = (to: { x: number; z: number }) => Math.round((bearingOf(yaw, eye, to) * 180) / Math.PI)
  if (b.save.at === 'door') {
    return `door: ${deg(level.opening.door)}°`
  }
  const c = { x: (cellX(b.save.at) + 0.5) * m, z: (cellY(b.save.at) + 0.5) * m }
  const [w, , l] = assetSpec('station.security').size
  return `${b.save.at === level.strongpoint ? 'strongpoint' : `station ${b.save.at}`}: window ${deg({ x: c.x + 0.85, z: c.z + l / 2 })}°, sign ${deg({ x: c.x + w, z: c.z + w / 2 })}°, ${eye.z > c.z ? 'front' : 'back'} side, ${Math.hypot(eye.x - c.x, eye.z - c.z).toFixed(1)} m out`
}

/** Round fourteen: the last metres to a place, and how far off the frame's middle the lead must stand to be on a side. */
const NEAR_METRES = 20
const NEAR_DEAD_DEGREES = 10
const SWING_DEGREES = 20

const bearingOf = (yaw: number, eye: { x: number; z: number }, to: { x: number; z: number }): number => {
  // forward(yaw) = (-sin yaw, -cos yaw); right = (cos yaw, -sin yaw).
  const [dx, dz] = [to.x - eye.x, to.z - eye.z]
  const ahead = -Math.sin(yaw) * dx - Math.cos(yaw) * dz
  const right = Math.cos(yaw) * dx - Math.sin(yaw) * dz
  return Math.atan2(right, ahead)
}
const turnTo = (yaw: number, eye: { x: number; z: number }, to: { x: number; z: number }): number => Math.max(-0.12, Math.min(0.12, -bearingOf(yaw, eye, to) * 0.5))

if (import.meta.url === `file://${process.argv[1]}`) {
  if (statesDir) mkdirSync(statesDir, { recursive: true })
  for (const name of names.length ? names : ['compact', 'exposed', 'sprawling', 'cut']) {
    const f = await follow(name)
    console.log(`${f.name}: ${glance > 0 ? `behind ${f.behind}, ` : ''}under ${f.under}, stuck ${f.stuck}, flips ${f.flips}, near flips ${f.near} (most in 10 s ${f.near10}), swings ${f.swings}, far ${f.far} m, ${f.ended ? 'ended' : 'not ended'} at ${f.seconds.toFixed(0)} s; ${f.reached.join(', ')}`)
    console.log(`  wakes: ${f.wakes.join('; ')}`)
  }
}
