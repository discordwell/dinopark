// Usage: node tools/look/way-places.ts <out dir> [--parks compact,sprawling,exposed] [--metres 8,20,30]
// Look round twenty-nine, step 4: frames of the map's night's own places (art/checkpoint's booth, wrecks and the town's
// gate, drawn where WayView puts them) from the built game, at each of `--metres` from the place on the side you come
// from, facing it: the booth from its counter's side (+Z), the wrecks from the apron's +Z (the pair's middle; the
// apron's yaw is the mean of the two noses'), the gate from the park's side (+Z). The player is set there by hand (no
// walk), the map down, half a second on. Saves <park>-<place>-<metres>.png and frames.txt.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { wayViewOf } from '../../src/core/view/wayView.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const parks = (opt('--parks') ?? 'compact,sprawling,exposed').split(',')
const metres = (opt('--metres') ?? '8,20,30').split(',').map(Number)
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/way-places.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

function outOfTheTunnel(name: string): BreachAct {
  let state: GameState = withWay(atTheDoor(cutAt(buildReferencePark(name as never)).act), 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  // Past the opening's tail (the map held up out of the door), standing.
  let act: BreachAct = state
  for (let i = 0; i < 12 * TICK_HZ; i++) {
    const next = advanceGame(act, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${name}: the night ended standing`)
    act = next.state
  }
  return act
}

/** The act with the player `d` metres out along `yaw`'s forward from `at`, facing back at it. */
function standing(act: BreachAct, at: { x: number; z: number }, yaw: number, d: number): BreachAct {
  const player = { ...act.breach.player, at: { ...act.breach.player.at, x: at.x - Math.sin(yaw) * d, z: at.z - Math.cos(yaw) * d }, yaw: yaw + Math.PI, pitch: 0, inside: null }
  return { ...act, breach: { ...act.breach, player } }
}

const states: [string, BreachAct][] = []
for (const park of parks) {
  const door = outOfTheTunnel(park)
  const way = wayViewOf(door)!
  const [w0, w1] = way.wrecks
  const pair = { x: (w0!.at.x + w1!.at.x) / 2, z: (w0!.at.z + w1!.at.z) / 2 }
  const places: [string, { x: number; z: number }, number][] = [
    ['booth', way.checkpoint.at, way.checkpoint.facing],
    ['wrecks', pair, Math.atan2(Math.sin(w0!.facing) + Math.sin(w1!.facing), Math.cos(w0!.facing) + Math.cos(w1!.facing))],
    ['gate', way.gate.at, way.gate.facing],
  ]
  for (const [place, at, yaw] of places) for (const d of metres) states.push([`${park}-${place}-${d}`, standing(door, at, yaw, d)])
}

const lines: string[] = []
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state] of states) {
    await writeFile(join(served, `way-places-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/way-places-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    for (let i = 0; i < 5; i++) await page.evaluate(() => window.__dino!.step(0.1))
    await writeFile(join(out, `${name}.png`), await page.screenshot())
    const { at, yaw } = state.breach.player
    lines.push(`${name}: eye (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) yaw ${yaw.toFixed(2)}`)
    console.log(name)
  }
})
await writeFile(join(out, 'frames.txt'), lines.join('\n') + '\n')
