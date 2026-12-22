// Usage: node tools/look/big-one-states.ts [--parks compact,sprawling,exposed] [--seed <n>] [--who firstTimer] [--calm]
// The night's big one on the real screen (rulings R219 to R221): saved states for tools/proof/hand.ts in step mode to open
// with `op=goto&u=?state=look-states/<name>.json` on a built dist/ served by `vite preview`. A scripted player plays the
// map's night on each park and the state is kept at each moment the big one's rules make: control just back (`door`), a
// second before each sensor is done (`sensor-1`...), as it begins to cross the way ahead (`crosses`), as it comes down the
// way after the last sensor (`comes`), and as it charges (`charge`). What comes after is played in the page.
// `--calm`: and each again as `big-<park>-<moment>-calm`, every pack dead, so the big one is played alone.
// Writes dist/look-states/big-<park>-<moment>.json and prints each with where you and it stand.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { IGNORING } from '../../src/core/breach/animals/step.ts'
import { socketsDone } from '../../src/core/breach/power.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const parks = (opt('--parks') ?? 'compact,sprawling,exposed').split(',')
const seed = opt('--seed') === undefined ? undefined : Number(opt('--seed'))
const who = (opt('--who') ?? 'firstTimer') as BreachProfile

const served = join(root, 'dist', 'look-states')
await mkdir(served, { recursive: true })
for (const park of parks) {
  const kept = new Map<string, BreachAct>()
  const keep = (name: string, act: BreachAct): void => void (kept.has(name) || kept.set(name, act))
  /** The last few seconds of the night, so a moment can be kept from before it. */
  const past: BreachAct[] = []
  let act: BreachAct = nightAtTheDoor(park, seed, { way: 'map' }).act
  let mind = FRESH_MIND
  for (let i = 0; i < 45 * 60 * TICK_HZ; i++) {
    const step = nextBreachStep(act, NIGHT_PLAYERS[who], 'escape', who, mind)
    mind = step.mind
    const next = advanceGame(act, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`${park}: ${JSON.stringify(next.refusal)}`)
    if (next.state.act !== 'breach') break
    const was = act
    act = next.state
    past.push(act)
    if (past.length > 4 * TICK_HZ) past.shift()
    const { level, breach: b } = act
    if (was.breach.opening !== null && b.opening === null) keep('door', act)
    const done = socketsDone(level, b.relaysOn)
    if (done > socketsDone(level, was.breach.relaysOn)) keep(`sensor-${done}`, past[Math.max(0, past.length - TICK_HZ)]!)
    const leg = b.headline.hunt?.leg
    if (leg !== was.breach.headline.hunt?.leg && (leg === 'crosses' || leg === 'comes')) keep(leg, act)
    if (b.headline.phase === 'striking' && was.breach.headline.phase !== 'striking') keep('charge', act)
  }
  for (const [name, state] of kept) {
    // Looking level, and not hurt, so the picture is of the big one.
    const { hurt: _hurt, ...b } = state.breach
    const shown: BreachAct = { ...state, breach: { ...b, player: { ...b.player, pitch: 0 } } }
    await writeFile(join(served, `big-${park}-${name}.json`), JSON.stringify(shown))
    if (args.includes('--calm')) {
      const actors = shown.breach.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const }))
      const attention = shown.breach.attention.map((x, i) => (actors[i]?.mode === 'dead' ? IGNORING : x))
      await writeFile(join(served, `big-${park}-${name}-calm.json`), JSON.stringify({ ...shown, breach: { ...shown.breach, actors, attention } }))
    }
    const { player, headline: h, tick } = state.breach
    console.log(`big-${park}-${name}: night ${(tick / TICK_HZ).toFixed(1)}, you (${player.at.x.toFixed(1)}, ${player.at.z.toFixed(1)}) yaw ${player.yaw.toFixed(2)}, it (${h.at.x.toFixed(1)}, ${h.at.z.toFixed(1)}) ${distance(h.at, player.at).toFixed(0)} m off, ${h.phase} ${h.hunt?.leg ?? ''}`)
  }
}
