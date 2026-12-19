// Usage: node tools/actors/stuck.ts [--parks compact,sprawling,exposed] [--players skilled,firstTimer] [--all]
// Lane/actors round nine, step 1 (stranger K, exposed 252 to 285 s: "a pair of purple eyes stays at eye height in
// front of me wherever I walk"): does any animal's pair keep one place in the frame while you walk? Plays each
// reference park's night with the scripted night players and every 0.1 s of game clock reads the first-person view as
// the screen gets it. For every animal whose eyes the screen draws (eyes.ts eyeTone: facing you within
// EYES.facingDegrees, within EYES.showMetres, not dressing, not dead), it projects its head onto the 320 x 180 print.
// A stretch is stuck when the pair stays drawn, in the frame, within STUCK_PX of where it began, while the eye has
// walked at least STUCK_METRES and the animal kept its distance from you within KEPT_METRES (walking at a thing straight
// ahead keeps it in place on the screen too, but it comes nearer). Prints the longest stuck stretches with what the rules had the animal doing.
// --all counts every animal facing you within the show range, eyes or not (compies and gallimimus too), which is
// what the screen drew before round seven, when a compy facing you showed a lilac pair (EYES.feed).
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { EntityView, FirstPersonView } from '../../src/contract/view.ts'
import { EYES, NIGHT_PRINT } from '../../src/core/data/look.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { eyeTone, facesYou } from '../../src/game/fp/eyes.ts'

// The measure's own thresholds (a tool's, not the game's).
const W = 320
const H = 180
/** A pair that stays within this many print pixels of where the stretch began has not moved on the screen. */
const STUCK_PX = 12
/** While the eye walked this far. */
const STUCK_METRES = 6
/** And the animal kept its distance from you within this many metres: walking at it, you did not close on it. */
const KEPT_METRES = 3
const SAMPLE_TICKS = 3
const NIGHT_SECONDS_MAX = 60 * 60

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['skilled', 'firstTimer']) as BreachProfile[]
const all = args.includes('--all')

type Species = keyof typeof EYES.assets
const isAnimal = (e: EntityView): boolean => e.asset in EYES.assets && !e.key.startsWith('opening:')

/** A world point on the print (pixels, y down), or null behind the eye. Three's camera: yaw about +Y, looking down -Z at yaw 0. */
function project(view: FirstPersonView, x: number, y: number, z: number): { u: number; v: number } | null {
  const c = view.camera
  const f = H / 2 / Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)
  const dx = x - c.at.x
  const dy = y - c.at.y
  const dz = z - c.at.z
  const cy = Math.cos(c.yaw)
  const sy = Math.sin(c.yaw)
  const rx = cy * dx - sy * dz
  const rz0 = sy * dx + cy * dz
  const cp = Math.cos(c.pitch)
  const sp = Math.sin(c.pitch)
  const ry = cp * dy + sp * rz0
  const rz = -sp * dy + cp * rz0
  const ahead = -rz
  if (ahead < 0.05) return null
  const u = W / 2 + (f * rx) / ahead
  const v = H / 2 - (f * ry) / ahead
  return u < 0 || u >= W || v < 0 || v >= H ? null : { u, v }
}

/** Where its pair is drawn, or null when the screen draws none (or, with --all, when it does not face you in range). */
function pairOn(view: FirstPersonView, e: EntityView): { u: number; v: number } | null {
  if (!isAnimal(e)) return null
  const gap = Math.hypot(view.camera.at.x - e.at.x, view.camera.at.z - e.at.z)
  const facing = facesYou(e, view.camera.at)
  const kind = view.glints.find((g) => g.key === e.key)?.kind
  const drawn = all ? facing && gap <= EYES.showMetres && e.clip !== 'death' : eyeTone(e, kind, facing, gap) !== null
  if (!drawn) return null
  const [, y, z] = EYES.assets[e.asset as Species].warn
  const at = { x: e.at.x + Math.sin(e.facing) * z * e.scale, y: e.at.y + y * e.scale, z: e.at.z + Math.cos(e.facing) * z * e.scale }
  return project(view, at.x, at.y, at.z)
}

interface Run { key: string; asset: string; from: number; u: number; v: number; walked: number; last: { x: number; z: number }; modes: Set<string>; att: Set<string>; gaps: number[]; turned: number; yaw: number }
interface Stuck { park: string; profile: string; key: string; asset: string; from: number; seconds: number; walked: number; turned: number; modes: string; att: string; metres: string }

const found: Stuck[] = []

function play(start: BreachAct, profile: BreachProfile, park: string): void {
  let state: GameState = start
  let mind: BotMind = FRESH_MIND
  const runs = new Map<string, Run>()
  const close = (r: Run, t: number): void => {
    if (r.walked >= STUCK_METRES && Math.max(...r.gaps) - Math.min(...r.gaps) <= KEPT_METRES)
      found.push({ park, profile, key: r.key, asset: r.asset, from: r.from, seconds: t - r.from, walked: r.walked, turned: (r.turned * 180) / Math.PI, modes: [...r.modes].join('/'), att: [...r.att].join('/'), metres: `${Math.min(...r.gaps).toFixed(0)}-${Math.max(...r.gaps).toFixed(0)}` })
  }
  for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ; tick++) {
    if (tick % SAMPLE_TICKS === 0 && state.breach.opening === null) {
      const t = tick / TICK_HZ
      const view = breachView(state, [])
      const here = { x: view.camera.at.x, z: view.camera.at.z }
      const seen = new Set<string>()
      for (const e of view.entities) {
        const p = pairOn(view, e)
        if (!p) continue
        seen.add(e.key)
        const id = Number(e.key.slice(e.key.lastIndexOf(':') + 1))
        const actor = state.breach.actors[id]
        const att = state.breach.attention[id]
        const gap = Math.hypot(here.x - e.at.x, here.z - e.at.z)
        let r = runs.get(e.key)
        if (r && (Math.abs(p.u - r.u) > STUCK_PX || Math.abs(p.v - r.v) > STUCK_PX)) {
          close(r, t)
          r = undefined
        }
        if (!r) {
          r = { key: e.key, asset: e.asset, from: t, u: p.u, v: p.v, walked: 0, last: here, modes: new Set(), att: new Set(), gaps: [], turned: 0, yaw: view.camera.yaw }
          runs.set(e.key, r)
        }
        r.walked += Math.hypot(here.x - r.last.x, here.z - r.last.z)
        r.turned += Math.abs(Math.atan2(Math.sin(view.camera.yaw - r.yaw), Math.cos(view.camera.yaw - r.yaw)))
        r.yaw = view.camera.yaw
        r.last = here
        if (actor) r.modes.add(actor.mode)
        if (att) r.att.add(`${att.state}${att.by ? `:${att.by}` : ''}`)
        r.gaps.push(gap)
      }
      for (const [key, r] of runs) if (!seen.has(key)) (close(r, t), runs.delete(key))
    }
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
  }
  const end = state.act === 'breach' ? state.breach.tick / TICK_HZ : Infinity
  for (const r of runs.values()) close(r, end)
}

for (const park of parks) {
  const act = cutAt(buildReferencePark(park)).act
  for (const profile of players) play(act, profile, park)
}
found.sort((a, b) => b.seconds - a.seconds)
console.log(`stuck stretches (a pair within ${STUCK_PX} px of one spot on the ${W} x ${H} print while the eye walked ${STUCK_METRES} m or more and it kept its distance within ${KEPT_METRES} m)${all ? ', every animal facing you' : ''}: ${found.length}`)
for (const s of found.slice(0, 20))
  console.log(`  ${s.park} ${s.profile} ${s.from.toFixed(1)} s ${s.asset} ${s.key}: ${s.seconds.toFixed(1)} s, walked ${s.walked.toFixed(1)} m, turned ${s.turned.toFixed(0)} deg, ${s.metres} m off; modes ${s.modes}; attention ${s.att}`)
const longest = found[0]
console.log(`longest ${longest ? `${longest.seconds.toFixed(1)} s` : 'none'}; over 5 s: ${found.filter((s) => s.seconds >= 5).length}`)
