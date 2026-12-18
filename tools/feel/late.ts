// Usage: node tools/feel/late.ts [--n 100] [--trail 0,0.2,0.25,0.3] [--aim 0.86] [--late 0.25]
// The feel lane, round two, R135 (2) ("a person's quarter second is allowed for"): a scripted hand that puts the sight
// on a raptor and presses a quarter second late. For each raptor (standing; coming straight on; crossing the line at
// 1, 3 and 4.4 m/s) at 10, 20 and 30 m, `n` tries on the corridor level through the whole core (advanceBreach): the
// raptor is moved along its line by hand each tick (its own rules do not move it), and is hunting you, so 05 rule 2's
// sure first shot does not apply. At the moment the hand puts the sight on it, the sight goes to where it stands, to
// its middle, off by up to `aim` degrees across and up and down (uniform; 0.86 is half the scripted player's widest
// error, BOT.aimErrorRadians); the press comes `late` seconds after, plus up to one tick (a press lands on the next
// tick). Prints the hits of `n` for each trailing time (AMMO.trailSeconds; 0 is before R135 (2)).
import { IDLE_INPUT, type Actor, type ActorAttention, type BreachState } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { AMMO, PLAYER } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { spawnActors } from '../../src/core/breach/animals/spawn.ts'
import { spineOf } from '../../src/core/breach/shot.ts'
import { seedOf } from '../../src/core/ids.ts'
import { createRng } from '../../src/core/rng.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../src/testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../src/testing/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string, fallback: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? fallback) : fallback
}
const n = Number(flag('--n', '100'))
const trails = flag('--trail', '0,0.2,0.25,0.3').split(',').map(Number)
const aimDegrees = Number(flag('--aim', '0.86'))
const late = Number(flag('--late', '0.25'))

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)
const base = corridorLevel()
const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const you = corridorPoint(9, 10)
const EAST = -Math.PI / 2
/** Hunting you, its warning not yet turned: it does not leap at you, and no sure shot applies. */
const WATCHING: ActorAttention = { state: 'warning', seconds: 1e6, by: 'shot', noticed: 0 }
/** Seconds the raptor walks its line before the hand puts the sight on it, so the trail is full. */
const LEAD_IN = 1

interface Move {
  readonly name: string
  /** Metres a second toward you and across the line (north). */
  readonly toward: number
  readonly across: number
}
const MOVES: readonly Move[] = [
  { name: 'standing', toward: 0, across: 0 },
  { name: 'straight on 4.4 m/s', toward: 4.4, across: 0 },
  { name: 'crossing 1 m/s', toward: 0, across: 1 },
  { name: 'crossing 3 m/s', toward: 0, across: 3 },
  { name: 'crossing 4.4 m/s', toward: 0, across: 4.4 },
]

function tryOnce(metres: number, move: Move, seed: number): boolean {
  const rng = createRng(seed)
  const s = corridorBreachState(level)
  const template: Actor = { ...spawnActors(level)[0]!, mode: 'stalk', timer: 0 }
  // At the hand's moment (t = 0) it stands `metres` east of you on your line.
  const at = (t: number) => ({ x: you.x + metres - move.toward * t, z: you.z - move.across * t })
  const startTicks = Math.round(LEAD_IN * TICK_HZ)
  const pressTicks = Math.ceil((late + rng.next() / TICK_HZ) * TICK_HZ)
  const errYaw = ((rng.next() * 2 - 1) * aimDegrees * Math.PI) / 180
  const errPitch = ((rng.next() * 2 - 1) * aimDegrees * Math.PI) / 180
  let state: GameState = {
    version: 1,
    seed: seedOf(7),
    act: 'breach',
    park,
    risk,
    level,
    breach: { ...s, armed: true, rounds: 10, withYou: [], player: { ...s.player, at: you, yaw: EAST, pitch: 0 }, actors: [], attention: [] } satisfies BreachState,
  }
  for (let tick = -startTicks; tick <= pressTicks; tick++) {
    if (state.act !== 'breach') throw new Error('left the breach')
    const t = tick / TICK_HZ
    const raptor = { ...template, at: at(t) }
    let player = state.breach.player
    if (tick === 0) {
      // The hand puts the sight on it where it stands now, and holds it there.
      const there = raptor.at
      const d = Math.hypot(there.x - you.x, there.z - you.z)
      const spine = spineOf(raptor)
      const yaw = Math.atan2(-(there.x - you.x), -(there.z - you.z))
      player = { ...player, yaw: yaw + errYaw, pitch: Math.atan2((spine.low + spine.high) / 2 - PLAYER.eyeHeight, d) + errPitch }
    }
    const act: BreachAct = { ...(state as BreachAct), breach: { ...state.breach, player, actors: [raptor], attention: [WATCHING], tick: state.breach.tick } }
    const next = advanceBreach(act, { ...IDLE_INPUT, fire: tick === pressTicks })
    if (!next.ok) throw new Error('refused')
    if (tick === pressTicks) {
      const shot = next.events.find((e) => e.kind === 'shot')
      if (shot?.kind !== 'shot') throw new Error('no shot')
      return shot.hit !== null
    }
    state = next.state
  }
  throw new Error('no press')
}

const mutable = AMMO as { trailSeconds: number }
const published = mutable.trailSeconds
console.log(`${n} tries each; the press ${late} s after the sight is put on it (+ up to a tick); aim off by up to ${aimDegrees} deg; AMMO.trailSeconds as published ${published}`)
console.log(`raptor${' '.repeat(18)}m   ${trails.map((t) => `trail ${t.toFixed(2)}`).join('  ')}`)
for (const move of MOVES) {
  for (const metres of [10, 20, 30]) {
    const row = trails.map((trail) => {
      mutable.trailSeconds = trail
      let hits = 0
      for (let i = 0; i < n; i++) if (tryOnce(metres, move, 1000 * metres + i)) hits++
      return `${String(hits).padStart(10)}`
    })
    console.log(`${move.name.padEnd(22)} ${String(metres).padStart(3)} ${row.join(' ')}`)
  }
}
mutable.trailSeconds = published
