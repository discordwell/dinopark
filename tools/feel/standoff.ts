// Usage: node tools/feel/standoff.ts [compact|sprawling|exposed] [--metres 20] [--seconds 20]
// The feel lane, round one, step 4, the strangers' case ("two frilled creatures with orange eyes by a fence at ~20 m:
// they sidestep between my looks, and three bursts went where they had been"): for each raptor and dilophosaurus pack
// of a reference park's night, the player stands `metres` from it facing it, armed, and fires one shot over it (a shot
// rouses a pack, R54) then stands still and keeps the mark on the nearest of the pack, as a person waiting to shoot
// would. For `seconds` it prints how the pack moves across the line of sight, how far one moves in a person's press
// (0.25 s from seeing to pressing, and the tick it takes the press), and whether one ever stands 1.5 s (05 rule 2's
// dark) or 3 s (lit) while 15 to 25 m off. Reads the animals' rules; changes nothing in them.
import type { Actor } from '../../src/contract/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { SHOT_RADIUS } from '../../src/core/data/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { wrapAngle } from '../../src/core/breach/player.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { armedNight } from './night.ts'

const args = process.argv.slice(2)
const flag = (name: string, fallback: number): number => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback)
const park = (args.find((a) => /^[a-z]+$/.test(a)) ?? 'compact') as ReferenceParkName
const metres = flag('--metres', 20)
const seconds = flag('--seconds', 20)
const STILL = 0.3
const REACTION = 0.25

const pct = (xs: readonly number[], p: number): number => (xs.length === 0 ? NaN : [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))]!)
const yawTo = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

const base = armedNight(park, 24)
const packs = [...new Set(base.breach.actors.filter((a) => (a.kind === 'velociraptor' || a.kind === 'dilophosaurus') && a.mode !== 'dead' && a.pack !== null).map((a) => a.pack))]
console.log(`${park}: ${packs.length} raptor and dilophosaurus packs; the player ${metres} m off each, one shot over it, then still for ${seconds} s`)
for (const pack of packs) {
  const members = base.breach.actors.filter((a) => a.pack === pack)
  const kind = members[0]!.kind
  const mid = { x: members.reduce((s, a) => s + a.at.x, 0) / members.length, z: members.reduce((s, a) => s + a.at.z, 0) / members.length }
  // Stand `metres` off along whichever of eight bearings is clear ground the rules let you stand on (first that works).
  let state: GameState | null = null
  for (let k = 0; k < 8 && state === null; k++) {
    const bearing = (k * Math.PI) / 4
    const at = { x: mid.x + metres * Math.cos(bearing), z: mid.z + metres * Math.sin(bearing) }
    const act: BreachAct = { ...base, breach: { ...base.breach, player: { ...base.breach.player, at, yaw: yawTo(at, mid), pitch: 0.05 } } }
    const fired = advanceGame(act, { act: 'breach', input: { ...IDLE_INPUT, fire: true } })
    if (fired.ok && fired.state.act === 'breach' && Math.hypot(fired.state.breach.player.at.x - at.x, fired.state.breach.player.at.z - at.z) < 0.01) state = fired.state
  }
  if (state === null) continue
  const across: number[] = []
  const stills: number[] = []
  const run = new Map<number, number>()
  let near = 0
  let died: string | null = null
  const last = new Map<number, { x: number; z: number }>()
  for (let i = 0; i < seconds * TICK_HZ && state.act === 'breach'; i++) {
    const b = state.breach
    const p = b.player.at
    const living = b.actors.filter((a) => a.pack === pack && a.mode !== 'dead')
    const nearest = living.sort((x, y) => Math.hypot(x.at.x - p.x, x.at.z - p.z) - Math.hypot(y.at.x - p.x, y.at.z - p.z))[0]
    // The mark kept on the nearest: a person waiting to shoot turns with it.
    const yawDelta = nearest ? wrapAngle(yawTo(p, nearest.at) - b.player.yaw) : 0
    const next = advanceGame(state, { act: 'breach', input: { ...IDLE_INPUT, yawDelta } })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    // Gameplay twelve: no death of the player's own short of the last; the first hit that lands (on a man or on you) ends the stand.
    if (next.state.act === 'breach' && next.state.breach.hits.length > b.hits.length) died = `${(i / TICK_HZ).toFixed(1)} s`
    state = next.state
    if (state.act !== 'breach' || died) break
    const nb = state.breach
    nb.actors.forEach((a: Actor, id) => {
      if (a.pack !== pack || a.mode === 'dead') return
      const d = Math.hypot(a.at.x - nb.player.at.x, a.at.z - nb.player.at.z)
      const was = last.get(id)
      last.set(id, a.at)
      if (!was || d < 15 || d > 25) {
        if ((run.get(id) ?? 0) > 0) stills.push(run.get(id)! / TICK_HZ)
        run.set(id, 0)
        return
      }
      near++
      const ux = (a.at.x - nb.player.at.x) / d
      const uz = (a.at.z - nb.player.at.z) / d
      const vx = (a.at.x - was.x) * TICK_HZ
      const vz = (a.at.z - was.z) * TICK_HZ
      across.push(Math.abs(vx * uz - vz * ux))
      if (Math.hypot(vx, vz) < STILL) run.set(id, (run.get(id) ?? 0) + 1)
      else {
        if ((run.get(id) ?? 0) > 0) stills.push(run.get(id)! / TICK_HZ)
        run.set(id, 0)
      }
    })
  }
  for (const n of run.values()) if (n > 0) stills.push(n / TICK_HZ)
  const moving = across.filter((s) => s >= STILL)
  const half = SHOT_RADIUS[kind]
  const lead = (v: number) => v * (REACTION + 1 / TICK_HZ)
  console.log(
    `  ${kind} pack ${pack} (${members.length}): ${(near / TICK_HZ).toFixed(1)} animal-seconds 15-25 m off${died ? `; you died at ${died}` : ''}; ` +
      `across the line ${moving.length === 0 ? 'never moving' : `moving ${((100 * moving.length) / Math.max(1, across.length)).toFixed(0)}% of the time at median ${pct(moving, 0.5).toFixed(1)} m/s, p90 ${pct(moving, 0.9).toFixed(1)} m/s`}; ` +
      `in a press (${REACTION} s + a tick) it moves ${lead(pct(moving, 0.5) || 0).toFixed(2)} m median, ${lead(pct(moving, 0.9) || 0).toFixed(2)} m p90 against ${half} m either side of its middle: ` +
      `lead by ${((Math.atan2(lead(pct(moving, 0.9) || 0), metres) * 180) / Math.PI).toFixed(1)} deg at p90; ` +
      `stood still ${stills.length} times, longest ${Math.max(0, ...stills).toFixed(1)} s, ${stills.filter((s) => s >= 1.5).length} of 1.5 s or more, ${stills.filter((s) => s >= 3).length} of 3 s or more`,
  )
}
