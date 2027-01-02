// Usage: node tools/look/glance.ts [compact|sprawling|exposed]... [--every 1] [--minutes 12] [--hands .audit/r22/hands.json] [--animals] [--dead 10]
// Look round twenty-two (three players at full speed, notes/play/night-local-5 to -7: "It kept switching sides. When I
// turned toward it, it moved away."; "The floor arrow sitting right under the rifle and the flare, so 'straight on'
// looked like 'no arrow'."). From just outside the door with the map taken (follow.ts start), a walker that sees only
// the lead's mark as the frame draws it (marks.ts createLeadMark, on the print's 320 x 180 grid) and, every `--every`
// seconds, turns at once to what it reads there and walks straight on until the next glance: an arrow read by the way
// it points, the V over a place by where it stands in the frame. Holds E or walks in once something happens where it
// stands. Per park it counts, while there is a lead and nothing happens where you stand:
//   swaps5  the times the mark changed sides (left of straight on to right, or back; past DEAD_DEGREES) within 5 s of
//           its last change
//   none    seconds with no mark in the frame
//   under   seconds with half or more of the mark on the held pieces (--hands, tools/look/hands-mask.ts)
// and the jobs done, whether the night ended, and when. Animals are off unless --animals: this is about place.
import * as T from 'three'
import { readFileSync } from 'node:fs'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { createLead } from '../../src/game/scene/lead.ts'
import { createLeadMark, type LeadMark } from '../../src/game/scene/marks.ts'
import { start } from './follow.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const every = Number(flag('--every') ?? 1)
const minutes = Number(flag('--minutes') ?? 12)
const animals = args.includes('--animals')
const handsFile = flag('--hands') ?? '.audit/r22/hands.json'
const [W, H] = [320, 180]
const DEAD_DEGREES = Number(flag('--dead') ?? 10)

const hands: { rows: string[] } = JSON.parse(readFileSync(handsFile, 'utf8'))
const covered = (x: number, y: number): boolean => hands.rows[H - 1 - y]?.[x] === '#'

/** The mark's print pixels in the frame. */
function pixelsOf(mark: LeadMark): [number, number][] {
  const out: [number, number][] = []
  for (const r of mark.rects) for (let y = r.bottom; y < r.bottom + r.h; y++) for (let x = r.left; x < r.left + r.w; x++) if (x >= 0 && y >= 0 && x < W && y < H) out.push([x, y])
  return out
}

/** Radians from straight ahead, positive to the right, that a person reads from the mark. */
function readOf(mark: LeadMark): number {
  if (mark.form === 'v') {
    const half = Math.atan(Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360) * (W / H))
    return Math.atan(((2 * mark.x) / W - 1) * Math.tan(half))
  }
  return Math.atan2(mark.ux, mark.uy)
}

export interface Glanced {
  readonly name: string
  readonly swaps5: number
  readonly swaps: number
  readonly none: number
  readonly under: number
  readonly led: number
  readonly jobsAt: readonly number[]
  readonly ended: boolean
  readonly seconds: number
  readonly forms: Readonly<Record<string, number>>
}

export async function glance(name: string): Promise<Glanced> {
  let s: GameState = await start(name)
  const lead = createLead((s as BreachAct).level.cellWorldMetres)
  const markOf = createLeadMark()
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  let events: readonly GameEvent[] = []
  let side = 0
  const swapTimes: number[] = []
  let none = 0
  let under = 0
  let led = 0
  const jobsAt: number[] = []
  let nextGlance = 0
  let history: { x: number; z: number }[] = []
  const forms: Record<string, number> = {}
  for (let t = 0; t < minutes * 60 * TICK_HZ; t++) {
    if (s.act !== 'breach') break
    const act = animals ? s : ({ ...s, breach: { ...s.breach, actors: [] } } as BreachAct)
    const b = act.breach
    if (b.phase === 'ended') break
    const view = breachView(act, events)
    const l = lead(view)
    const eye = view.camera
    camera.position.set(eye.at.x, eye.at.y, eye.at.z)
    camera.rotation.set(eye.pitch, eye.yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    const mark = l ? markOf(l, camera, t / TICK_HZ, W, H) : null
    let input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch }
    if (b.phase === 'atStrongpoint') input = { ...input, choose: 'escape' }
    else if (l?.here) {
      const go = bearingOf(b.player.yaw, b.player.at, l)
      input = l.kind === 'staffed' || l.kind === 'rescue' ? { ...input, moveZ: 1, use: l.kind === 'rescue', yawDelta: Math.max(-0.12, Math.min(0.12, -go * 0.5)) } : { ...input, use: true }
      nextGlance = t
    } else if (l) {
      led++
      const pixels = mark ? pixelsOf(mark) : []
      if (pixels.length === 0) none++
      else {
        forms[mark!.form] = (forms[mark!.form] ?? 0) + 1
        if (pixels.filter(([x, y]) => covered(x, y)).length * 2 >= pixels.length) under++
        const read = readOf(mark!)
        if (Math.abs(read) > (DEAD_DEGREES * Math.PI) / 180) {
          const now = Math.sign(read)
          if (side !== 0 && now !== side) {
            swapTimes.push(t)
            if (process.env.SWAPS) console.log(`  swap t=${(t / TICK_HZ).toFixed(1)} ${mark!.form} at ${mark!.x.toFixed(0)},${mark!.y.toFixed(0)} reads ${((read * 180) / Math.PI).toFixed(0)} place ${l.kind}@${l.x.toFixed(0)},${l.z.toFixed(0)} clear ${l.clear}`)
          }
          side = now
        }
        if (t >= nextGlance) {
          nextGlance = t + Math.round(every * TICK_HZ)
          input = { ...input, yawDelta: -read }
        } else input = { ...input, moveZ: 1 }
      }
      history.push({ x: b.player.at.x, z: b.player.at.z })
      if (history.length > 2 * TICK_HZ) history.shift()
      if (history.length === 2 * TICK_HZ && Math.hypot(b.player.at.x - history[0]!.x, b.player.at.z - history[0]!.z) < 0.3) {
        // A person backs off and tries round: a step aside.
        input = { ...input, moveX: 1, moveZ: -0.5 }
        history = []
      }
    }
    const next = advanceGame(act, { act: 'breach', input })
    if (!next.ok) break
    const before = act.breach
    s = next.state
    events = next.events
    if (s.act !== 'breach') break
    for (let i = 0; i < s.breach.relaysOn.length; i++) if (s.breach.relaysOn[i] && !before.relaysOn[i]) jobsAt.push(Math.round(s.breach.tick / TICK_HZ))
  }
  const swaps5 = swapTimes.filter((t, i) => i > 0 && t - swapTimes[i - 1]! < 5 * TICK_HZ).length
  const ended = s.act !== 'breach' || s.breach.phase === 'ended'
  const tick = s.act === 'breach' ? s.breach.tick : minutes * 60 * TICK_HZ
  return { name, swaps5, swaps: swapTimes.length, none: none / TICK_HZ, under: under / TICK_HZ, led: led / TICK_HZ, jobsAt, ended, seconds: tick / TICK_HZ, forms }
}

const bearingOf = (yaw: number, eye: { x: number; z: number }, to: { x: number; z: number }): number => {
  const [dx, dz] = [to.x - eye.x, to.z - eye.z]
  return Math.atan2(Math.cos(yaw) * dx - Math.sin(yaw) * dz, -Math.sin(yaw) * dx - Math.cos(yaw) * dz)
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const name of names.length ? names : ['compact', 'sprawling', 'exposed']) {
    const g = await glance(name)
    const forms = Object.entries(g.forms).map(([f, n]) => `${f} ${(n / TICK_HZ).toFixed(0)} s`).join(', ')
    console.log(`${g.name} every ${every} s, sides past ${DEAD_DEGREES} degrees: swaps within 5 s ${g.swaps5} (of ${g.swaps}), no mark ${g.none.toFixed(1)} s, under the hands ${g.under.toFixed(1)} s, of ${g.led.toFixed(0)} s led; jobs at ${g.jobsAt.join(', ')} s, ${g.ended ? 'ended' : 'not ended'} at ${g.seconds.toFixed(0)} s; ${forms}`)
  }
}
