// Usage: node tools/look/handover.ts [compact|exposed|sprawling]... [--minutes 25] [--handover <metres>]
// Look round twenty-five, step 1 (stranger T: "near a target the sky arrow swings about 90 degrees per few metres; in
// compact I circled a relay 95 s and never found its sign"). From just outside the door with the map taken, a walker
// that follows what the frame shows of the lead (marks.ts createLeadMark: the arrow's way, the V's place, an edge mark's
// side) walks the night's jobs and the shelter, animals off. For each approach to a place it measures:
//   swing   the degrees the arrow's aim (the place once clear, else the way's next point) turns round the eye per metre
//           walked, sampled each metre, by the distance to the place in 2 m bins: median and 90th percentile over every
//           approach of the parks walked.
//   last20  over the last 20 m walked to each place: the share of metres in which the place is in the frame (its V's
//           point, LEAD_POINTER.height up, inside the 320 x 180 frame at NIGHT_PRINT.fovDegrees), in the frame and in
//           sight (a straight walk there by the rules' nav, as near as node can say what stands between), and the share
//           in which the lead marks it: the V over it, or a mark at the frame's edge on its side; and the same over the
//           metres walked within the hand-over distance of it.
//   ring    the same swing measured where a person loses it, circling: from the night as it stands when the walk first
//           comes within 26 m of a place, a walker goes straight at the place to each radius in RINGS and walks once
//           round it there each way (the rules' collisions; a ring given up after 2 s stopped), facing the way it walks.
// --handover passes createLeadMark's hand-over distance (0: none, as before round twenty-five). --glance <s>: the walker
// looks as a person at a low frame rate does (stranger O), turning at once to what the frame shows every <s> seconds and
// walking straight between. --states <dir>: the night as it stands the first time the walk comes within each of STATE_AT
// metres of each place, for tools/look/handover-frames.ts; --at 40,20 gives other distances, and --face saves each one
// turned to face the place (to judge what the place reads as from there).
import * as T from 'three'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { LEAD_HANDOVER, LEAD_ONE, LEAD_POINTER, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { createLead } from '../../src/game/scene/lead.ts'
import { createLeadMark } from '../../src/game/scene/marks.ts'
import { start } from './follow.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
const minutes = Number(flag('--minutes') ?? 25)
const handover = Number(flag('--handover') ?? LEAD_HANDOVER.metres)
const [W, H] = [320, 180]
const BIN = 2
const LAST = 20
const glance = Number(flag('--glance') ?? 0)
const statesDir = flag('--states')
const STATE_AT = (flag('--at') ?? '20,10,5').split(',').map(Number)
const RINGS = [3, 4, 5, 6, 7, 8, 10, 12, 16, 20, 24]
const RING_FROM = 26
/** The most the arrow may turn a metre at the walk's pace: LEAD_ONE.swingDegrees a second over the walk's metres a second. */
const FOLLOW = LEAD_ONE.swingDegrees / PLAYER.walk
/** Ring samples: the radius walked and the aim's turn in degrees over each metre walked. */
const ringSwing = new Map<number, number[]>()
/** Ring metres walked, and those with the place in the frame and in sight, and those the lead marked it (the V or the edge). */
const ringShown = new Map<number, { m: number; seen: number; marked: number }>()

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const deg = (r: number): number => (r * 180) / Math.PI

interface Sample { readonly walked: number; readonly dist: number; readonly aim: number; readonly inFrame: boolean; readonly seen: boolean; readonly shown: boolean }
interface Approach { readonly park: string; readonly place: string; readonly samples: Sample[]; reached: boolean }

async function walk(name: string): Promise<Approach[]> {
  let s: GameState = await start(name)
  const lead = createLead((s as BreachAct).level.cellWorldMetres)
  const markOf = createLeadMark(LEAD_ONE.downWhileLit, handover)
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  const p = new T.Vector3()
  let events: readonly GameEvent[] = []
  const approaches: Approach[] = []
  let current = null as Approach | null
  let walked = 0
  let last: { x: number; z: number } | null = null
  let history: { x: number; z: number }[] = []
  let aside = 0
  let nextGlance = 0
  let heading = 0
  const ringed = new Set<string>()
  for (let t = 0; t < minutes * 60 * TICK_HZ; t++) {
    if (s.act !== 'breach') break
    const act = { ...s, breach: { ...s.breach, actors: [] } } as BreachAct
    const b = act.breach
    if (b.phase === 'ended') break
    const eye = b.player.at
    if (last) walked += Math.hypot(eye.x - last.x, eye.z - last.z)
    last = { x: eye.x, z: eye.z }
    const view = breachView(act, events)
    const l = lead(view)
    let input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch }
    camera.position.set(view.camera.at.x, view.camera.at.y, view.camera.at.z)
    camera.rotation.set(view.camera.pitch, view.camera.yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    const mark = l ? markOf(l, camera, t / TICK_HZ, W, H) : null
    if (b.phase === 'atStrongpoint') input = { ...input, choose: 'escape' }
    else if (l) {
      const place = `${l.kind}@${l.x.toFixed(0)},${l.z.toFixed(0)}`
      if (current?.place !== place) {
        current = { park: name, place, samples: [], reached: false }
        nextGlance = t
        approaches.push(current)
        history = []
      }
      // Camera-relative bearing to the place: positive to the right. forward(yaw) = (-sin, -cos), right = (cos, -sin).
      const [dx, dz] = [l.x - eye.x, l.z - eye.z]
      const bearing = Math.atan2(Math.cos(b.player.yaw) * dx - Math.sin(b.player.yaw) * dz, -Math.sin(b.player.yaw) * dx - Math.cos(b.player.yaw) * dz)
      if (args.includes('--ring') && !ringed.has(place) && Math.hypot(dx, dz) <= RING_FROM) {
        ringed.add(place)
        for (const r of RINGS) for (const way of [1, -1] as const) ringSwing.set(r, [...(ringSwing.get(r) ?? []), ...ring(act, events, r, way)])
      }
      for (const m of STATE_AT) {
        const key = `${place}:${m}`
        if (statesDir && Math.hypot(dx, dz) <= m && !ringed.has(key)) {
          ringed.add(key)
          // forward(yaw) is (-sin, -cos): facing the place is yaw atan2(-dx, -dz).
          const saved = args.includes('--face') ? { ...s, breach: { ...act.breach, actors: (s as BreachAct).breach.actors, player: { ...b.player, yaw: Math.atan2(-dx, -dz), pitch: 0 } } } : s
          writeFileSync(join(statesDir, `${name}-${approaches.length}-${l.kind}-${m}.json`), JSON.stringify(saved))
        }
      }
      if (l.here) {
        current.reached = true
        input = l.kind === 'staffed' || l.kind === 'rescue' ? { ...input, moveZ: 1, use: l.kind === 'rescue', yawDelta: Math.max(-0.12, Math.min(0.12, -bearing * 0.5)) } : { ...input, use: true }
      } else {
        const aimAt = l.clear ? l : l.toward
        const aim = Math.atan2(aimAt.x - eye.x, aimAt.z - eye.z)
        p.set(l.x, LEAD_POINTER.height, l.z).applyMatrix4(camera.matrixWorldInverse)
        const ahead = p.z < 0
        p.applyMatrix4(camera.projectionMatrix)
        const inFrame = ahead && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1
        const shown = mark !== null && (mark.form === 'v' || (mark.form === 'edge' && Math.sign(mark.ux) === Math.sign(bearing)))
        const seen = inFrame && l.clear
        if (process.env.DEBUG && Math.hypot(dx, dz) < LEAD_HANDOVER.metres && !shown) console.log(`  t=${(t / TICK_HZ).toFixed(1)} ${place} ${Math.hypot(dx, dz).toFixed(1)} m ${mark?.form} bearing ${deg(bearing).toFixed(0)} ux ${mark?.ux.toFixed(2)} inFrame ${inFrame} p ${p.x.toFixed(2)},${p.y.toFixed(2)} at ${mark?.x.toFixed(0)},${mark?.y.toFixed(0)}`)
        current.samples.push({ walked, dist: Math.hypot(eye.x - l.x, eye.z - l.z), aim, inFrame, seen, shown })
        // Turn to what the frame shows: the V's place or the edge mark's side, else the way the arrow points.
        const go = mark === null ? 0 : mark.form === 'arrow' ? Math.atan2(mark.ux, mark.uy) : bearing
        input = { ...input, yawDelta: Math.max(-0.12, Math.min(0.12, -go * 0.5)), moveZ: Math.abs(go) < 0.6 ? 1 : 0.2 }
        if (glance > 0) {
          // A glance: turned at once to what the frame shows; between glances, straight on the way it faced.
          if (t >= nextGlance) {
            nextGlance = t + glance * TICK_HZ
            heading = b.player.yaw - go
          }
          input = { ...input, yawDelta: Math.atan2(Math.sin(heading - b.player.yaw), Math.cos(heading - b.player.yaw)), moveZ: 1 }
        }
        history.push({ x: eye.x, z: eye.z })
        if (history.length > 2 * TICK_HZ) history.shift()
        const moved = history.length === 2 * TICK_HZ ? Math.hypot(eye.x - history[0]!.x, eye.z - history[0]!.z) : Infinity
        if (moved < 0.3) aside = TICK_HZ
        // Stopped: a person backs off and tries round, a step aside.
        if (aside > 0) {
          aside--
          input = { ...input, moveX: 1, moveZ: -0.5 }
          if (aside === 0) history = []
        }
      }
    }
    const next = advanceGame(act, { act: 'breach', input })
    if (!next.ok) break
    s = next.state
    events = next.events
  }
  return approaches
}

/** From `from`, straight at the lead's place to `r` metres, then once round it there: the aim's turn per metre walked. */
function ring(from: BreachAct, events: readonly GameEvent[], r: number, way: 1 | -1): number[] {
  let s: GameState = from
  const lead = createLead(from.level.cellWorldMetres)
  const out: number[] = []
  let [round, walked, sampleAt, sampleAim] = [false, 0, 0, null as number | null]
  let last = from.breach.player.at
  let still = 0
  let place: { x: number; z: number } | null = null
  const markOf = createLeadMark(LEAD_ONE.downWhileLit, handover)
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  const p = new T.Vector3()
  const shares = ringShown.get(r) ?? { m: 0, seen: 0, marked: 0 }
  ringShown.set(r, shares)
  for (let t = 0; t < (60 + (2 * Math.PI * r) / 3) * TICK_HZ; t++) {
    if (s.act !== 'breach' || s.breach.phase !== 'crossing') break
    const act = { ...s, breach: { ...s.breach, actors: [] } } as BreachAct
    const b = act.breach
    const view = breachView(act, t === 0 ? events : [])
    const l = lead(view)
    if (!l || l.here) break
    camera.position.set(view.camera.at.x, view.camera.at.y, view.camera.at.z)
    camera.rotation.set(view.camera.pitch, view.camera.yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    const mark = markOf(l, camera, t / TICK_HZ, W, H)
    place ??= { x: l.x, z: l.z }
    if (Math.abs(l.x - place.x) > 1e-6 || Math.abs(l.z - place.z) > 1e-6) break
    const eye = b.player.at
    const step = Math.hypot(eye.x - last.x, eye.z - last.z)
    last = eye
    still = step < 0.3 / TICK_HZ ? still + 1 : 0
    if (still > 2 * TICK_HZ) break
    const [dx, dz] = [l.x - eye.x, l.z - eye.z]
    const d = Math.hypot(dx, dz)
    const aimAt = l.clear ? l : l.toward
    const aim = Math.atan2(aimAt.x - eye.x, aimAt.z - eye.z)
    if (!round && d <= r) round = true
    let want: number
    if (!round) want = Math.atan2(dx, dz)
    else {
      walked += step
      if (Math.abs(d - r) < 2) {
        p.set(l.x, LEAD_POINTER.height, l.z).applyMatrix4(camera.matrixWorldInverse)
        const ahead = p.z < 0
        p.applyMatrix4(camera.projectionMatrix)
        const bearing = Math.atan2(Math.cos(b.player.yaw) * dx - Math.sin(b.player.yaw) * dz, -Math.sin(b.player.yaw) * dx - Math.cos(b.player.yaw) * dz)
        shares.m += step
        if (ahead && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && l.clear) shares.seen += step
        if (mark !== null && (mark.form === 'v' || (mark.form === 'edge' && Math.sign(mark.ux) === Math.sign(bearing)))) shares.marked += step
        if (sampleAim === null) [sampleAt, sampleAim] = [walked, aim]
        else if (walked - sampleAt >= 1) {
          out.push(deg(Math.abs(wrap(aim - sampleAim))) / (walked - sampleAt))
          ;[sampleAt, sampleAim] = [walked, aim]
        }
      } else sampleAim = null
      if (walked >= 2 * Math.PI * r) break
      // Round it, the place on one side (`way`), steered back to the radius.
      want = Math.atan2(dx, dz) + way * (Math.PI / 2 - Math.max(-0.6, Math.min(0.6, (d - r) * 0.4)))
    }
    // The way faced is the way walked: yaw faces (-sin, -cos), so the world direction (sin a, cos a) is yaw a + pi.
    const yaw = want + Math.PI
    const input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch, yawDelta: Math.max(-0.2, Math.min(0.2, wrap(yaw - b.player.yaw))), moveZ: 1 }
    const next = advanceGame(act, { act: 'breach', input })
    if (!next.ok) break
    s = next.state
  }
  return out
}

if (statesDir) mkdirSync(statesDir, { recursive: true })
const all: Approach[] = []
for (const name of names.length ? names : ['compact', 'exposed', 'sprawling']) {
  const a = await walk(name)
  all.push(...a)
  console.log(`${name}: ${a.filter((x) => x.reached).length} places reached of ${a.length} led to`)
}
// Swing: the aim's turn per metre walked, sampled each metre walked, by the distance to the place.
const bins = new Map<number, number[]>()
for (const a of all) {
  let at: Sample | null = null
  for (const x of a.samples) {
    if (at === null) at = x
    else if (x.walked - at.walked >= 1) {
      const k = Math.floor(x.dist / BIN)
      bins.set(k, [...(bins.get(k) ?? []), deg(Math.abs(wrap(x.aim - at.aim))) / (x.walked - at.walked)])
      at = x
    }
  }
}
const q = (xs: number[], f: number): number => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(f * xs.length))]!
const share = (x: { m: number; seen: number; marked: number }, k: 'seen' | 'marked') => `${((100 * x[k]) / Math.max(x.m, 1e-9)).toFixed(0)}%`
if (ringSwing.size > 0) {
  console.log(`circling: the aim's turn, degrees per metre walked, by the ring's radius:`)
  for (const [r, xs] of [...ringSwing].sort((a, b) => a[0] - b[0])) if (xs.length > 0) console.log(`  r ${String(r).padStart(2)} m: median ${q(xs, 0.5).toFixed(1)}, p90 ${q(xs, 0.9).toFixed(1)}, max ${Math.max(...xs).toFixed(0)} over ${FOLLOW} ${((100 * xs.filter((x) => x > FOLLOW).length) / xs.length).toFixed(0)}% (n ${xs.length}; 57.3/r = ${(57.3 / r).toFixed(1)}); in sight ${share(ringShown.get(r)!, 'seen')}, marked ${share(ringShown.get(r)!, 'marked')}`)
}
console.log(`swing, degrees per metre walked, by metres to the place (handover ${handover} m):`)
for (const k of [...bins.keys()].sort((a, b) => a - b).filter((k) => k * BIN < 30)) {
  const xs = bins.get(k)!
  console.log(`  ${String(k * BIN).padStart(2)}-${String((k + 1) * BIN).padEnd(2)} m: median ${q(xs, 0.5).toFixed(1)}, p90 ${q(xs, 0.9).toFixed(1)}, max ${Math.max(...xs).toFixed(0)} (n ${xs.length})`)
}
// The last 20 m walked to each place reached, and the metres walked within the hand-over distance of it.
for (const last of [LAST, 0]) {
  const sum = { m: 0, f: 0, s: 0, k: 0, e: 0 }
  for (const a of all.filter((x) => x.reached && x.samples.length > 1)) {
    const end = a.samples[a.samples.length - 1]!.walked
    const one = { m: 0, f: 0, s: 0, k: 0, e: 0 }
    for (let i = 1; i < a.samples.length; i++) {
      const [x, y] = [a.samples[i - 1]!, a.samples[i]!]
      if (last > 0 ? y.walked < end - last : y.dist > LEAD_HANDOVER.metres) continue
      const step = y.walked - x.walked
      one.m += step
      if (y.inFrame) one.f += step
      if (y.seen) one.s += step
      if (y.shown) one.k += step
      if (y.seen || y.shown) one.e += step
    }
    for (const k of ['m', 'f', 's', 'k', 'e'] as const) sum[k] += one[k]
    const pc = (x: number) => `${((100 * x) / Math.max(one.m, 1e-9)).toFixed(0)}%`
    if (last === LAST) console.log(`  ${a.park} ${a.place}: last ${one.m.toFixed(0)} m, in frame ${pc(one.f)}, in sight ${pc(one.s)}, marked ${pc(one.k)}, in sight or marked ${pc(one.e)}`)
  }
  const pc = (x: number) => `${((100 * x) / sum.m).toFixed(0)}%`
  console.log(`${last > 0 ? `last ${last} m` : `within ${LEAD_HANDOVER.metres} m`}, all places (${sum.m.toFixed(0)} m): in frame ${pc(sum.f)}, in frame and in sight ${pc(sum.s)}, marked (the V or the edge) ${pc(sum.k)}, in sight or marked ${pc(sum.e)}`)
}
