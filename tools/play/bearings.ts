// How the held map's circle and fan behave for a scripted first-timer on the map's night, measured through the native
// night tool (createNightPlay, as batch.ts plays a scripted player) with no browser:
//
//   node tools/play/bearings.ts [--places=compact,sprawling,exposed] [--seeds=1-6] [--policy=firstTimer]
//
// At every raise of the map the policy makes, it reads the circle and the fan as the paper draws them (the frame's
// `hud.map`, the picture's own data) and prints two things:
//  - the jump: how far the circle's middle and the fan's middle line moved against the truth between the last frame
//    of the raise before and the first frame of this one (the error carried, or drawn afresh), by the metres walked
//    with the map down between the two;
//  - the reading: from this raise, the night forked and the map held up standing for 30 s: how far the circle's middle
//    is from the true place after 3, 10 and 30 s of looking, and the circle's radius then. A fork cut short (a hurt that
//    drops the map, or the night's end) counts only the times it reached.
//  - walking with it up (the coordinating session's ruling L, 2026-12-21): from each raise two more forks, the map held up
//    and walking straight on: `goes`, walking at once for WALK_UP seconds, how far the circle's middle went along your
//    walk for each metre you walked (1 goes with you, 0 stands still); `set off`, standing SET_OFF_STAND seconds first
//    (the circle closes) then walking WALK_UP seconds, the most the middle moved in one tick beyond your own step.
// Added 2026-12-20 for the coordinating session's ruling E (notes/design/03-rulings-from-the-owner.md).
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { BREACH_PROFILES, type BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { wrapAngle } from '../../src/core/breach/player.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { nightAtTheDoor } from './night.ts'
import { actionsOf, createNightPlay } from './nightPlay.ts'

/** The circle's middle less the true place (world metres), the fan's middle line less the true facing (radians), the radius (metres); null with the map down. */
interface Drawn { readonly dx: number; readonly dz: number; readonly turn: number; readonly radius: number }

function drawnOf(state: GameState): Drawn | null {
  if (state.act !== 'breach') return null
  const map = breachView(state, []).hud.map
  if (map?.circle == null || map.way === undefined) return null
  const m = state.level.cellWorldMetres
  const p = state.breach.player
  return { dx: map.circle.x * m - p.at.x, dz: map.circle.y * m - p.at.z, turn: wrapAngle(map.way.fan.yaw - p.yaw), radius: map.circle.radius * m }
}

const READ_AT = [3, 10, 30] as const

/** From `from`, the map held up standing for the longest of READ_AT: the circle's middle's distance from the truth and its radius at each. */
function reading(from: GameState): ({ readonly off: number; readonly radius: number } | null)[] {
  const out: ({ off: number; radius: number } | null)[] = READ_AT.map(() => null)
  let s = from
  const last = READ_AT[READ_AT.length - 1]! * TICK_HZ
  for (let i = 1; i <= last; i++) {
    const next = advanceGame(s, { act: 'breach', input: { ...IDLE_INPUT, map: true } })
    if (!next.ok || next.state.act !== 'breach') break
    s = next.state
    const k = READ_AT.findIndex((t) => t * TICK_HZ === i)
    if (k < 0) continue
    const d = drawnOf(s)
    if (d === null) break
    out[k] = { off: Math.hypot(d.dx, d.dz), radius: d.radius }
  }
  return out
}

const WALK_UP = 2
const SET_OFF_STAND = 3

/** From `from`, the map held up: standing `stand` seconds, then walking straight on for WALK_UP seconds. */
function walkingUp(from: GameState, stand: number): { readonly goes: number | null; readonly setOff: number | null } {
  let s = from
  const go = (walk: boolean): GameState | null => {
    const next = advanceGame(s, { act: 'breach', input: { ...IDLE_INPUT, map: true, ...(walk ? { moveZ: 1 } : {}) } })
    return next.ok && next.state.act === 'breach' && drawnOf(next.state) !== null ? next.state : null
  }
  for (let i = 0; i < stand * TICK_HZ; i++) {
    const next = go(false)
    if (next === null) return { goes: null, setOff: null }
    s = next
  }
  if (s.act !== 'breach') return { goes: null, setOff: null }
  const at0 = s.breach.player.at
  const mid = (g: GameState): { x: number; z: number } => {
    const d = drawnOf(g)!
    const p = (g as BreachAct).breach.player.at
    return { x: p.x + d.dx, z: p.z + d.dz }
  }
  const m0 = mid(s)
  let setOff = 0
  for (let i = 0; i < WALK_UP * TICK_HZ; i++) {
    const was = s
    const next = go(true)
    if (next === null) break
    s = next
    const step = Math.hypot((s as BreachAct).breach.player.at.x - (was as BreachAct).breach.player.at.x, (s as BreachAct).breach.player.at.z - (was as BreachAct).breach.player.at.z)
    const a = mid(was), b = mid(s)
    setOff = Math.max(setOff, Math.hypot(b.x - a.x, b.z - a.z) - step)
  }
  const at1 = (s as BreachAct).breach.player.at
  const walked = Math.hypot(at1.x - at0.x, at1.z - at0.z)
  if (walked < 1) return { goes: null, setOff: null }
  const m1 = mid(s)
  const along = ((m1.x - m0.x) * (at1.x - at0.x) + (m1.z - m0.z) * (at1.z - at0.z)) / walked
  return { goes: along / walked, setOff }
}

interface Raise { readonly walked: number; readonly jump: number | null; readonly fanJump: number | null; readonly read: ReturnType<typeof reading>; readonly goes: number | null; readonly setOff: number | null }

function raisesOf(place: string, seed: number, policy: BreachProfile, minutes: number): Raise[] {
  const door = nightAtTheDoor(place, seed, { way: 'map' })
  const night = createNightPlay({ start: door.act, park: place, seed, reactionMs: 0, out: null })
  const out: Raise[] = []
  let mind: BotMind = FRESH_MIND
  let wasUp = false
  let lastUp: Drawn | null = null
  let downFrom = 0
  while (!night.over && night.tick < minutes * 60 * TICK_HZ) {
    const step = nextBreachStep(night.state as BreachAct, NIGHT_PLAYERS[policy], 'escape', policy, mind)
    mind = step.mind
    night.act(actionsOf(step.input), 1)
    const s = night.state
    if (s.act !== 'breach' || s.breach.mapNight?.armedAt === undefined) continue
    const d = drawnOf(s)
    if (d !== null && !wasUp) {
      const walked = s.breach.player.walkedMetres - downFrom
      const jump = lastUp === null ? null : Math.hypot(d.dx - lastUp.dx, d.dz - lastUp.dz)
      const fanJump = lastUp === null ? null : (Math.abs(wrapAngle(d.turn - lastUp.turn)) * 180) / Math.PI
      out.push({ walked, jump, fanJump, read: reading(s), goes: walkingUp(s, 0).goes, setOff: walkingUp(s, SET_OFF_STAND).setOff })
    }
    if (d === null && wasUp) downFrom = s.breach.player.walkedMetres
    if (d !== null) lastUp = d
    wasUp = d !== null
  }
  return out
}

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const places = flag('places', 'compact,sprawling,exposed').split(',')
const [from, to] = flag('seeds', '1-6').split('-').map(Number) as [number, number | undefined]
const seeds = Array.from({ length: (to ?? from) - from + 1 }, (_, i) => from + i)
const policy = flag('policy', 'firstTimer') as BreachProfile
if (!(policy in BREACH_PROFILES)) throw new Error(`no scripted player ${policy}`)
const minutes = Number(flag('minutes', '45'))

const q = (xs: readonly number[], p: number): string => {
  if (xs.length === 0) return '-'
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))]!.toFixed(1)
}
const all: Raise[] = []
console.log(`policy ${policy}, the map's night; jumps and readings in metres (fan in degrees): median / 90th / max`)
for (const place of places) {
  const mine: Raise[] = []
  for (const seed of seeds) mine.push(...raisesOf(place, seed, policy, minutes))
  all.push(...mine)
  report(place, mine)
}
report('all', all)

function report(name: string, rs: readonly Raise[]): void {
  const jumps = (lo: number, hi: number): string => {
    const these = rs.filter((r) => r.jump !== null && r.walked >= lo && r.walked < hi)
    return `${these.length} raises: circle ${q(these.map((r) => r.jump!), 0.5)} / ${q(these.map((r) => r.jump!), 0.9)} / ${q(these.map((r) => r.jump!), 1)}, fan ${q(these.map((r) => r.fanJump!), 0.5)} / ${q(these.map((r) => r.fanJump!), 0.9)} / ${q(these.map((r) => r.fanJump!), 1)}`
  }
  console.log(`${name}: ${rs.length} raises`)
  console.log(`  jump, walked under 1 m between: ${jumps(0, 1)}`)
  console.log(`  jump, walked 1 to 20 m:        ${jumps(1, 20)}`)
  console.log(`  jump, walked 20 m or more:     ${jumps(20, Infinity)}`)
  const goes = rs.map((r) => r.goes).filter((x): x is number => x !== null)
  const setOff = rs.map((r) => r.setOff).filter((x): x is number => x !== null)
  const low = (xs: readonly number[], p: number): string => (xs.length === 0 ? '-' : [...xs].sort((a, b) => a - b)[Math.floor(p * xs.length)]!.toFixed(2))
  console.log(`  walking ${WALK_UP} s with it up at once (${goes.length}): the middle went with you ${low(goes, 0.5)} of your metres (median) / ${low(goes, 0.1)} (10th) / ${low(goes, 0)} (least)`)
  console.log(`  setting off after ${SET_OFF_STAND} s standing with it up (${setOff.length}): the middle's most in a tick past your step ${q(setOff, 0.5)} / ${q(setOff, 0.9)} / ${q(setOff, 1)} m`)
  READ_AT.forEach((t, k) => {
    const got = rs.map((r) => r.read[k]).filter((x) => x !== null)
    console.log(`  after ${String(t).padStart(2)} s looking (${got.length}): middle off the truth ${q(got.map((x) => x!.off), 0.5)} / ${q(got.map((x) => x!.off), 0.9)} / ${q(got.map((x) => x!.off), 1)}, radius ${q(got.map((x) => x!.radius), 0.5)} / ${q(got.map((x) => x!.radius), 0.9)} / ${q(got.map((x) => x!.radius), 1)}`)
  })
}
