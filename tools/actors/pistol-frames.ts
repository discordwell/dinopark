// Usage: node tools/actors/pistol-frames.ts <out dir> [--parks compact]
// Actors round twenty (R179 (1), way's 23:02Z: "the hands held the rifle model with seven rounds from the start"): the
// gun in the hands under the map's night (`&way=map`) from the built game, after the checkpoint's scene: walking, a shot
// (the press and 0.2 s on), dry (every round spent, then a press: the slide held back), a dry press with the rifle
// holstered (R179 (1): it draws the other), and the rifle once a rack has given it. Writes <park>-<moment>.png and a
// line per frame of the rules' gun, rounds and holstered.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { advanceGame } from '../../src/core/game.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/actors/pistol-frames.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
const parks = (opt('--parks') ?? 'compact').split(',')
await mkdir(out, { recursive: true })

function outOfTheTunnel(name: string): BreachAct {
  let state: GameState = withWay(atTheDoor(cutAt(buildReferencePark(name as never)).act) as BreachAct, 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 4000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  // Past the paper the view holds up after the scene (SET.mapRaisedSeconds), so the hands are the gun's.
  for (let i = 0; i < 3.5 * 30; i++) {
    const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error(`${name}: the night ended standing`)
    state = next.state
  }
  return state
}

type Moment = { name: string; state: BreachAct; hold: Record<string, boolean | number>; seconds: number }
const moments: Moment[] = []
for (const park of parks) {
  const door = outOfTheTunnel(park)
  const night = door.breach.mapNight!
  const dry: BreachAct = { ...door, breach: { ...door.breach, rounds: 0 } }
  const holstered: BreachAct = { ...door, breach: { ...door.breach, rounds: 0, mapNight: { ...night, gun: 'pistol', holstered: { gun: 'rifle', rounds: 9 } } } }
  const rifle: BreachAct = { ...door, breach: { ...door.breach, rounds: 9, mapNight: { ...night, gun: 'rifle', holstered: { gun: 'pistol', rounds: 4 } } } }
  moments.push(
    { name: `${park}-walking`, state: door, hold: { moveZ: 1 }, seconds: 1.3 },
    { name: `${park}-firing`, state: door, hold: { fire: true }, seconds: 0.1 },
    { name: `${park}-fired`, state: door, hold: { fire: true }, seconds: 0.3 },
    { name: `${park}-dry`, state: dry, hold: { fire: true }, seconds: 0.4 },
    { name: `${park}-dryDraws`, state: holstered, hold: { fire: true }, seconds: 0.4 },
    { name: `${park}-rifle`, state: rifle, hold: {}, seconds: 2 },
  )
}

const lines: string[] = []
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const m of moments) {
    await writeFile(join(served, `pistol-${m.name}.json`), JSON.stringify(m.state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/pistol-${m.name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate((h) => window.__dino!.act({ hold: h }), m.hold)
    for (let i = 0; i < Math.round(m.seconds / 0.1); i++) await page.evaluate(() => window.__dino!.step(0.1))
    await writeFile(join(out, `${m.name}.png`), await page.screenshot())
    const now = await page.evaluate(() => {
      const g = window.__dino!.state().game
      return g.act === 'breach' ? { rounds: g.breach.rounds, night: g.breach.mapNight } : null
    })
    lines.push(`${m.name}: gun ${now?.night?.gun} rounds ${now?.rounds} holstered ${JSON.stringify(now?.night?.holstered ?? null)}`)
    console.log(lines.at(-1))
  }
})
await writeFile(join(out, 'frames.txt'), lines.join('\n') + '\n')
