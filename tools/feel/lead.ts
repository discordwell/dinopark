// Usage: node tools/feel/lead.ts [compact|sprawling|exposed|all] [profile] [--minutes 20] [--near 15] [--far 25]
// The feel lane, round one, step 4 ("leading a raptor at 20 m"): plays each reference park's night with a scripted
// night player and watches every raptor and dilophosaurus that stands `near` to `far` metres from the player while its
// attention is on the player (warning or hostile), tick by tick: how fast it moves across the line of sight (what a
// person must lead by) and how long it stands still there (under STILL m/s), against 05 rule 2's time to shoot in
// (3 s lit, 1.5 s dark). Changes nothing in the animals' rules; it only reads them.
import type { GameState } from '../../src/contract/game.ts'
import { BREACH_PROFILES, type BreachProfile } from '../../src/core/data/bot.ts'
import { SHOT_RADIUS } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { starts } from '../night-starts.ts'

const args = process.argv.slice(2)
const flag = (name: string, fallback: number): number => {
  const i = args.indexOf(name)
  return i >= 0 ? Number(args[i + 1]) : fallback
}
const values = new Set(['--minutes', '--near', '--far'].filter((f) => args.includes(f)).map((f) => args[args.indexOf(f) + 1]))
const words = args.filter((a) => !a.startsWith('--') && !values.has(a))
const profile = (words.find((a) => a in BREACH_PROFILES) ?? 'skilled') as BreachProfile
const spec = words.find((a) => !(a in BREACH_PROFILES)) ?? 'all'
const minutes = flag('--minutes', 20)
const near = flag('--near', 15)
const far = flag('--far', 25)
/** Under this, metres a second, it stands. */
const STILL = 0.3
const KINDS = new Set(['velociraptor', 'dilophosaurus'])
/** A person's press to the shot: the rules take the press at the next tick, the page shows a tick late at worst. */
const PRESS_TO_SHOT = 2 / TICK_HZ

const pct = (xs: readonly number[], p: number): number => {
  if (xs.length === 0) return NaN
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))]!
}

for (const { name, start } of starts(spec)) {
  let state: GameState = start()
  let mind: BotMind = FRESH_MIND
  const across: number[] = []
  const stills: number[] = []
  const modes = new Map<string, number>()
  /** Per actor: where it stood last tick and how many ticks it has stood still in the band. */
  const last = new Map<number, { x: number; z: number; still: number }>()
  for (let i = 0; i < minutes * 60 * TICK_HZ && state.act === 'breach'; i++) {
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
    if (state.act !== 'breach' || state.breach.opening !== null) continue
    const b = state.breach
    const p = b.player.at
    const seen = new Set<number>()
    b.actors.forEach((a, id) => {
      const watching = b.attention[id]?.state === 'warning' || b.attention[id]?.state === 'hostile'
      const d = Math.hypot(a.at.x - p.x, a.at.z - p.z)
      if (!KINDS.has(a.kind) || a.mode === 'dead' || !watching || d < near || d > far) return
      seen.add(id)
      const was = last.get(id)
      if (was) {
        // Across the line from the player, metres a second.
        const ux = (a.at.x - p.x) / d
        const uz = (a.at.z - p.z) / d
        const vx = (a.at.x - was.x) * TICK_HZ
        const vz = (a.at.z - was.z) * TICK_HZ
        const side = Math.abs(vx * uz - vz * ux)
        across.push(side)
        modes.set(a.mode, (modes.get(a.mode) ?? 0) + 1)
        const still = Math.hypot(vx, vz) < STILL ? was.still + 1 : 0
        if (still === 0 && was.still > 0) stills.push(was.still / TICK_HZ)
        last.set(id, { x: a.at.x, z: a.at.z, still })
      } else last.set(id, { x: a.at.x, z: a.at.z, still: 0 })
    })
    for (const [id, was] of last) {
      if (seen.has(id)) continue
      if (was.still > 0) stills.push(was.still / TICK_HZ)
      last.delete(id)
    }
  }
  const moving = across.filter((s) => s >= STILL)
  const ticks = across.length
  const radius = SHOT_RADIUS.velociraptor
  console.log(`${name} (${profile}, ${minutes} min): ${(ticks / TICK_HZ).toFixed(0)} s of raptors and dilophosaurs ${near}-${far} m off with their eyes on you; modes ${[...modes].map(([m, n]) => `${m} ${((100 * n) / ticks).toFixed(0)}%`).join(', ')}`)
  if (ticks === 0) continue
  console.log(
    `  across the line of sight: moving ${((100 * moving.length) / ticks).toFixed(0)}% of the time, median ${pct(moving, 0.5).toFixed(1)} m/s, p90 ${pct(moving, 0.9).toFixed(1)} m/s;` +
      ` from a press to the shot (${(PRESS_TO_SHOT * 1000).toFixed(0)} ms) it moves ${(pct(moving, 0.5) * PRESS_TO_SHOT).toFixed(2)} m (median), against a target ${2 * radius} m wide` +
      `; in a person's 0.25 s from seeing to pressing it moves ${(pct(moving, 0.5) * 0.25).toFixed(2)} m (median), ${(pct(moving, 0.9) * 0.25).toFixed(2)} m (p90): ` +
      `the lead, at 20 m, ${((Math.atan2(pct(moving, 0.5) * 0.25, 20) * 180) / Math.PI).toFixed(1)} deg`,
  )
  console.log(
    `  standing still there: ${stills.length} times, median ${pct(stills, 0.5).toFixed(1)} s, longest ${Math.max(0, ...stills).toFixed(1)} s; ` +
      `${stills.filter((s) => s >= 1.5).length} stood 1.5 s or more (05's dark), ${stills.filter((s) => s >= 3).length} stood 3 s or more (05's lit)`,
  )
}
