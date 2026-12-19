// Usage: node tools/actors/strikes.ts [--parks compact,sprawling,exposed] [--players skilled,firstTimer] [--held 05]
// Lane/actors round nine, step 3 (05 rule 2; stranger K: "whatever kills the player is on screen for at least a second
// first"): for every hit the rules land on you or on a man of the detail, how long the striker was in the frame, and how
// long its tell (its pair of eyes as the screen draws them, eyes.ts eyeTone) was, before the hit. Plays each reference
// park's night with the scripted night players; samples the 10 s before each hit every tick of game clock.
//   frame  its head projects inside the 320 x 180 print, nearer than the night eye's far plane, nothing solid between
//   tell   as frame, and the screen draws its pair
//   run    the unbroken stretch of `frame or tell` that ends at the hit (what a player turning late has)
//   could  nothing solid between it and you within your sight's reach, wherever you looked (had you turned to it)
// Each hit is put in one of round thirteen's ways by what set the striker on you when its attack began: `held` (its
// own sight: a pack that rose, stood on its ground and pounced), `horn` (a job's horn, 'relay'), `break` (a truce
// break, 'companion'), `noise` (a shot or a sprint), `large` (a large animal's charge), `headline`.
// Also, for look (23:06Z): the most a crouching or leaping striker's heading is off the line to you, and how far from
// you each striker stood when its attack began.
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Held05 } from '../../src/contract/level.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { ALL_05, HELD_05 } from '../../src/core/data/held.ts'
import { holding05 } from '../../src/core/breach/held.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { lookAt, median } from './frame.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'

// The measure's own thresholds (a tool's, not the game's).
const LOOKBACK_SECONDS = 10
const NIGHT_SECONDS_MAX = 60 * 60
/** A gap shorter than this in the stretch before the hit does not break it (a draw or two behind a post). */
const RUN_GAP_SECONDS = 0.25
/** The last of the stretch may be out of the frame: at contact the striker's head is over the eye. */
const RUN_END_SECONDS = 0.5

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['skilled', 'firstTimer']) as BreachProfile[]
const held: Held05 = flag('--held') === '05' ? ALL_05 : HELD_05

const ATTACKING = new Set(['stalk', 'crouch', 'leap', 'charge', 'swing'])

interface Strike { park: string; profile: string; t: number; kind: string; way: string; on: string; frame: number; tell: number; run: number; could: number; startMetres: number; offDegrees: number }
const strikes: Strike[] = []

function wayOf(state: BreachAct, by: number | 'headline', from: string | null): string {
  if (by === 'headline') return 'headline'
  const a = state.breach.actors[by]
  if (a && (a.mode === 'charge' || a.mode === 'swing') && a.kind !== 'velociraptor' && a.kind !== 'dilophosaurus') return 'large'
  if (from === 'sight') return 'held'
  if (from === 'relay') return 'horn'
  if (from === 'companion') return 'break'
  if (from === 'shot' || from === 'sprint' || from === 'flare') return 'noise'
  return from ?? 'none'
}

function play(start: BreachAct, profile: BreachProfile, park: string): void {
  let state: GameState = start
  let mind: BotMind = FRESH_MIND
  const ring: BreachAct[] = []
  /** Per striker, this attack: what set it on you and how far from you it began; the most its heading was off you crouched or leaping. */
  const attack = new Map<number, { by: string | null; metres: number; off: number }>()
  for (let tick = 0; state.act === 'breach' && tick < NIGHT_SECONDS_MAX * TICK_HZ; tick++) {
    const b = state.breach
    ring.push(state)
    if (ring.length > LOOKBACK_SECONDS * TICK_HZ) ring.shift()
    for (const a of b.actors) {
      if (!ATTACKING.has(a.mode)) {
        attack.delete(a.id)
        continue
      }
      let at = attack.get(a.id)
      if (!at) attack.set(a.id, (at = { by: b.attention[a.id]?.by ?? null, metres: Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z), off: 0 }))
      if (a.mode === 'crouch' || a.mode === 'leap') {
        // The rules' heading is a yaw (step.ts yawTo: atan2 of -x, -z), as the player's.
        const toYou = Math.atan2(-(b.player.at.x - a.at.x), -(b.player.at.z - a.at.z))
        const off = Math.abs(Math.atan2(Math.sin(toYou - a.facing), Math.cos(toYou - a.facing)))
        at.off = Math.max(at.off, (off * 180) / Math.PI)
      }
    }
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    for (const ev of next.events) {
      if (ev.kind !== 'hit' || ev.hit.by === undefined || b.opening !== null) continue
      const by = ev.hit.by
      const key = by === 'headline' ? 'headline' : `actor:${by}`
      const at = typeof by === 'number' ? attack.get(by) : undefined
      const looks = ring.map((r) => lookAt(r, key))
      const dt = 1 / TICK_HZ
      // The stretch before the hit: its last RUN_END_SECONDS may be out of the frame (at contact the head is over the eye).
      let end = looks.length - 1
      while (end >= 0 && !(looks[end]!.frame || looks[end]!.tell) && (looks.length - 1 - end) * dt < RUN_END_SECONDS) end--
      let run = 0
      let gap = 0
      for (let i = end; i >= 0; i--) {
        const l = looks[i]!
        if (l.frame || l.tell) {
          run += dt + gap
          gap = 0
        } else if ((gap += dt) > RUN_GAP_SECONDS) break
      }
      if (run > 0) run += (looks.length - 1 - end) * dt
      // Where it stood from you 8, 4, 2, 1 and 0.5 s before: metres and degrees off your look.
      const trace = [8, 4, 2, 1, 0.5].map((sec) => {
        const r = ring[ring.length - Math.round(sec * TICK_HZ)]
        const v = r && breachView(r, []).entities.find((x) => x.key === key)
        if (!r || !v) return `-${sec} -`
        const p = r.breach.player
        const bearing = Math.atan2(-(v.at.x - p.at.x), -(v.at.z - p.at.z))
        const off = (Math.atan2(Math.sin(bearing - p.yaw), Math.cos(bearing - p.yaw)) * 180) / Math.PI
        return `-${sec} ${Math.hypot(v.at.x - p.at.x, v.at.z - p.at.z).toFixed(0)}m/${off.toFixed(0)}`
      })
      strikes.push({
        park,
        profile,
        t: b.tick / TICK_HZ,
        kind: by === 'headline' ? 'headline' : (b.actors[by]?.kind ?? '?'),
        way: wayOf(state, by, at?.by ?? null),
        on: ev.hit.takenBy === 'player' ? 'you' : 'man',
        frame: looks.filter((l) => l.frame).length * dt,
        tell: looks.filter((l) => l.tell).length * dt,
        run,
        could: looks.filter((l) => l.could).length * dt,
        startMetres: at?.metres ?? NaN,
        offDegrees: at?.off ?? NaN,
      })
      const s = strikes[strikes.length - 1]!
      console.log(`  ${park} ${profile} ${s.t.toFixed(1)} s ${s.kind} ${key} (${s.way}) on ${s.on}: frame ${s.frame.toFixed(2)} s, tell ${s.tell.toFixed(2)} s, run to the hit ${s.run.toFixed(2)} s, could ${s.could.toFixed(2)} s of ${LOOKBACK_SECONDS}; began ${s.startMetres.toFixed(1)} m off, heading off you crouched or leaping at most ${s.offDegrees.toFixed(0)} deg; ${trace.join(' ')}`)
    }
    state = next.state
  }
}

for (const park of parks) {
  const act = holding05(cutAt(buildReferencePark(park)).act, held)
  for (const profile of players) play(act, profile, park)
}

console.log(`strikes ${strikes.length}`)
for (const way of [...new Set(strikes.map((s) => s.way))].sort()) {
  const of = strikes.filter((s) => s.way === way)
  const under = of.filter((s) => s.run < 1).length
  console.log(
    `${way.padEnd(9)} ${String(of.length).padStart(3)} hits (${of.filter((s) => s.on === 'you').length} on you): median frame ${median(of.map((s) => s.frame)).toFixed(2)} s, tell ${median(of.map((s) => s.tell)).toFixed(2)} s, run to the hit ${median(of.map((s) => s.run)).toFixed(2)} s (under 1 s: ${under}), could ${median(of.map((s) => s.could)).toFixed(2)} s; began at most ${Math.max(...of.map((s) => s.startMetres).filter(Number.isFinite), 0).toFixed(1)} m off; heading off at most ${Math.max(...of.map((s) => s.offDegrees).filter(Number.isFinite), 0).toFixed(0)} deg`,
  )
}
