// Usage: node tools/look/map-night.ts <out dir> [--today] [--parks compact,sprawling,exposed] [--only down,up,held10]
// Look round twenty-nine, step 2 (08 sections 2.2 to 2.5): frames of the map's night (`&way=map`) on the test parks from
// the built game: at the checkpoint (the opening just over, the map in hand), and after 100 m walked by the bot with
// the map down; at each, the world with the map down (`down`), the first frame raised (`up`), and ten seconds held
// (`held10`). With --today the same moments of today's night (no switch), for the before-and-after of step 1 (today's
// night draws exactly as it did: compare with tools/look/png-diff.ts). Saves <park>-<moment>-<frame>.png and a line
// per frame of where the truth and the rules' circle were.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextBreachInput, nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

/**
 * The act as the bot decides from it: today's bot, which walks knowing where it is (the way lane's map reader stands
 * and reads with the map up); one level object per level, as the bot keeps its fields per level object.
 */
const plain = new WeakMap<BreachAct['level'], BreachAct['level']>()
function knowing(act: BreachAct): BreachAct {
  const level = plain.get(act.level) ?? { ...act.level, way: undefined }
  plain.set(act.level, level)
  return { ...act, level, breach: { ...act.breach, mapNight: undefined } }
}

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const today = args.includes('--today')
const parks = (opt('--parks') ?? 'compact,sprawling,exposed').split(',')
const only = (opt('--only') ?? 'down,up,held10').split(',')
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/map-night.ts <out dir> [--today]')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

/** The night just outside the door with the opening over, under the map's night unless --today. */
async function outOfTheTunnel(name: string): Promise<BreachAct> {
  let state: GameState = atTheDoor(cutAt(buildReferencePark(name as never)).act)
  if (!today) {
    // The switch is the test door's; loaded lazily so --today runs on a tree without it.
    const { withWay } = await import('../../src/core/breach/mapNight.ts')
    state = withWay(state as BreachAct, 'map')
  }
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  return state
}

/** The bot's walk on from `act` with the map down until it has walked `metres`. */
function walked(act: BreachAct, metres: number): BreachAct {
  const from = act.breach.player.walkedMetres
  for (let t = 0; act.breach.player.walkedMetres - from < metres; t++) {
    if (t > 300 * 30) throw new Error('walked too long')
    const next = advanceGame(act, { act: 'breach', input: { ...nextBreachInput(knowing(act), 1), map: false } })
    if (!next.ok || next.state.act !== 'breach') throw new Error('the night ended on the walk')
    act = next.state
  }
  // Stand a tick, so the frame is not mid-stride with a held key.
  const next = advanceGame(act, { act: 'breach', input: IDLE_INPUT })
  return next.ok && next.state.act === 'breach' ? next.state : act
}

const states: [string, BreachAct][] = []
for (const park of parks) {
  const door = await outOfTheTunnel(park)
  states.push([`${park}-door`, door], [`${park}-walked100`, walked(door, 100)])
}

const lines: string[] = []
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state] of states) {
    await writeFile(join(served, `map-night-${name}.json`), JSON.stringify(state))
    for (const frame of only) {
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/map-night-${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      if (frame !== 'down') await page.evaluate(() => window.__dino!.act({ hold: { map: true } }))
      const seconds = frame === 'down' ? 0.5 : frame === 'up' ? 0.6 : 10
      for (let i = 0; i < Math.round(seconds / 0.1); i++) await page.evaluate(() => window.__dino!.step(0.1))
      await writeFile(join(out, `${name}-${frame}.png`), await page.screenshot())
      const { at, yaw } = state.breach.player
      lines.push(`${name}-${frame}: truth (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) yaw ${yaw.toFixed(2)}${state.breach.mapNight ? ` bearings ${state.breach.mapNight.bearings.circleMetres.toFixed(1)} m ${state.breach.mapNight.bearings.fanDegrees.toFixed(0)} deg at the frame's start` : ''}`)
      console.log(name, frame)
    }
  }
})
await writeFile(join(out, 'frames.txt'), lines.join('\n') + '\n')
