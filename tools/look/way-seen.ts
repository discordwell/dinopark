// Usage: node tools/look/way-seen.ts [--parks compact,sprawling,exposed] [--minutes 12] [--seed 0]
// Look round twenty-four, step 2 (R157 (2)): how much of a walk by the lit way has its next lamp on the screen. The
// walker is the rules lane's blind world walker (tools/night-blind.ts --world, without animals): it reads no arrow; it
// walks to the next lamp burning on the lead's way past the one it stands by (litWayOf, seen within 40 m), or to the
// job's place once that is a straight walk within 40 m, else at the job's light; it turns along anything solid 2 m ahead
// and holds E where a keycap shows E. Each tick it walks with a lead and no E, this asks of the frame it faces (level,
// NIGHT_PRINT.fovDegrees high at 16:9): is the next lit point of the way (the next path lamp's lantern, NIGHT_PRINT.lampHeight
// up, or a mark's) inside it, within the walk lamp's far point's 120 m; is the next job's light (JOB_LIGHT.height up) inside
// it. Prints per park the seconds walked, both shares, and the seconds at which each job was pulled. And, sampled three
// times a second from the view itself (FirstPersonView.litAhead, R157 (4)): the share of the walk in which the arrow
// stands up, nothing lit in view within LEAD_ONE.litInset of the frame's edges.
import * as T from 'three'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { leadOf, litWayOf } from '../../src/core/breach/lead.ts'
import { clearLine } from '../../src/core/breach/way.ts'
import { JOB_LIGHT, LEAD_ONE, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { jobLightsOf } from '../../src/core/view/jobs.ts'
import { keycapsOf } from '../../src/core/view/keycaps.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { levelNav } from '../../src/level/geometry.ts'
import { AHEAD, solidAhead } from '../night-blind.ts'
import { doorNight } from '../night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const minutes = Number(flag('--minutes', '12'))
const seed = Number(flag('--seed', '0'))
const SIGHT = 40
const FAR_POINT = 120
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const yawOf = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 16 / 9, NIGHT_PRINT.near, 1e5)
camera.rotation.order = 'YXZ'
function inFrame(eye: { x: number; z: number }, yaw: number, at: { x: number; z: number }, y: number, inset = 0): boolean {
  camera.position.set(eye.x, 1.65, eye.z)
  camera.rotation.set(0, yaw, 0)
  camera.updateMatrixWorld()
  const p = new T.Vector3(at.x, y, at.z).project(camera)
  return p.z < 1 && Math.abs(p.x) <= 1 - inset && Math.abs(p.y) <= 1 - inset
}

function aimOf(level: BreachLevel, b: BreachAct['breach'], eye: { x: number; z: number }): { aim: { x: number; z: number }; next: { x: number; z: number } | null } {
  const lead = leadOf(level, b)
  if (lead === null) return { aim: eye, next: null }
  const near = 0.5 * level.cellWorldMetres
  const next = litWayOf(level, b).find((p) => Math.hypot(p.x - eye.x, p.z - eye.z) > near) ?? null
  if (Math.hypot(lead.at.x - eye.x, lead.at.z - eye.z) <= SIGHT && clearLine(levelNav(level), eye, lead.at)) return { aim: lead.at, next }
  return { aim: next !== null && Math.hypot(next.x - eye.x, next.z - eye.z) <= SIGHT ? next : lead.at, next }
}

for (const park of parks) {
  let s: GameState = atTheDoor(doorNight(park, seed))
  for (let i = 0; s.act === 'breach' && s.breach.opening !== null; i++) {
    if (i > 600) throw new Error('the map was not taken')
    const n = advanceGame(s, { act: 'breach', input: nextOpeningInput(s) })
    if (!n.ok) throw new Error(JSON.stringify(n.refusal))
    s = n.state
  }
  if (s.act !== 'breach') throw new Error('the night ended at the door')
  const level = s.level
  const t0 = s.breach.tick
  let hand = 0
  let read: number | null = null
  let walked = 0
  let lampSeen = 0
  let lampNone = 0
  let lightSeen = 0
  let sampled = 0
  let arrowUp = 0
  const jobs: number[] = []
  for (let t = 0; t < minutes * 60 * TICK_HZ && s.act === 'breach' && s.breach.phase === 'crossing'; t++) {
    const act: BreachAct = { ...s, breach: { ...s.breach, actors: [] } }
    const b = act.breach
    const e = keycapsOf(act).some((c) => c.keys.includes('E'))
    let input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch }
    if (e) input = { ...input, use: true }
    else {
      const eye = b.player.at
      const { aim, next } = aimOf(level, b, eye)
      walked++
      if (next === null) lampNone++
      else if (Math.hypot(next.x - eye.x, next.z - eye.z) <= FAR_POINT && inFrame(eye, b.player.yaw, next, NIGHT_PRINT.lampHeight)) lampSeen++
      const light = jobLightsOf(act).find((l) => l.state === 'next')
      if (light && inFrame(eye, b.player.yaw, light.at, JOB_LIGHT.height)) lightSeen++
      if (walked % (TICK_HZ / 3) === 0) {
        sampled++
        const lit = breachView(act, []).litAhead ?? []
        if (!lit.some((p) => inFrame(eye, b.player.yaw, p, p.y, LEAD_ONE.litInset))) arrowUp++
      }
      // As the rules lane's walker: the way read turns at most LEAD_ONE.swingDegrees a second.
      const most = (LEAD_ONE.swingDegrees * Math.PI) / 180 / TICK_HZ
      const shown = yawOf(eye, aim)
      read = read === null ? shown : read + Math.max(-most, Math.min(most, wrap(shown - read)))
      const wanted = read
      let heading = wanted
      const solid = solidAhead(level, eye, heading, AHEAD)
      if (solid === null) hand = 0
      else {
        if (hand === 0) hand = wrap(wanted - solid.into) >= 0 ? 1 : -1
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
    if (process.env.TRACE && t % (10 * TICK_HZ) === 0) console.log(t / TICK_HZ, b.player.at.x.toFixed(0), b.player.at.z.toFixed(0), JSON.stringify(aimOf(level, b, b.player.at)), e)
    const n = advanceGame(act, { act: 'breach', input })
    if (!n.ok) break
    if (n.state.act === 'breach') n.state.breach.relaysOn.forEach((on, id) => on && !b.relaysOn[id] && jobs.push(Math.round((n.state.act === 'breach' ? n.state.breach.tick - t0 : 0) / TICK_HZ)))
    s = n.state
  }
  const pct = (n: number) => `${Math.round((100 * n) / Math.max(1, walked))}%`
  console.log(`${park}: walked ${(walked / TICK_HZ).toFixed(0)} s; next lit lamp in the frame ${pct(lampSeen)} (no lamp on the way ${pct(lampNone)}); next job's light in the frame ${pct(lightSeen)}; arrow up on trial (LEAD_ONE.downWhileLit) ${Math.round((100 * arrowUp) / Math.max(1, sampled))}% of ${sampled} samples; jobs at ${jobs.join(', ')} s; ${s.act === 'breach' ? s.breach.phase : s.act}`)
}
