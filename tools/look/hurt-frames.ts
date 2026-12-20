// Usage: node tools/look/hurt-frames.ts <out dir> [--parks compact] [--today]
// Look round twenty-nine, step 5 (R181 (1), art/blood "Bloodshot"): frames of the screen hurt, the blood in from the four
// edges, from the built game: in the dark (out of the door, the map down), in a lit room (inside a staffed station),
// with the map up, and at a shot's muzzle flash; each just hit (0.3 s) and, `-mend`, mending (YOU_HURT's quiet half
// gone by). Under the map's night unless --today. The hurt is set by hand (`BreachState.hurt`, as the rules write it).
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { stationLit } from '../../src/core/view/firstPersonView.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const today = args.includes('--today')
const parks = (opt('--parks') ?? 'compact').split(',')
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/hurt-frames.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

function step(act: BreachAct): BreachAct {
  const next = advanceGame(act, { act: 'breach', input: IDLE_INPUT })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return next.state
}

/** Out of the door, the opening and its held map over. */
function outside(name: string): BreachAct {
  let state: GameState = atTheDoor(cutAt(buildReferencePark(name as never)).act)
  if (!today) state = withWay(state as BreachAct, 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  let act = state as BreachAct
  for (let i = 0; i < 12 * TICK_HZ; i++) act = step(act)
  return { ...act, breach: { ...act.breach, armed: true, rounds: 7 } }
}

const hurt = (act: BreachAct, ago: number): BreachAct => ({ ...act, breach: { ...act.breach, hurt: { at: (act.breach.tick - Math.round(ago * TICK_HZ)) as Tick, by: 'headline' } } })

const states: [string, BreachAct, 'down' | 'up' | 'fire'][] = []
for (const park of parks) {
  const dark = outside(park)
  const lit = dark.level.stations.find((s) => !s.dark && stationLit(dark.level, dark.breach, s.cell))
  states.push([`${park}-dark`, hurt(dark, 0), 'down'], [`${park}-up`, hurt(dark, 0), 'up'], [`${park}-fire`, hurt(dark, 0), 'fire'])
  if (lit) {
    const at = cellCentreWorld(lit.cell, dark.level.cellWorldMetres)
    const room = { ...dark, breach: { ...dark.breach, player: { ...dark.breach.player, at: { ...dark.breach.player.at, x: at.x, z: at.z }, inside: lit.cell } } }
    states.push([`${park}-room`, hurt(room, 0), 'down'])
  }
}

const lines: string[] = []
await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state, how] of states) {
    await writeFile(join(served, `hurt-frames-${name}.json`), JSON.stringify(state))
    for (const [label, seconds] of [['hit', 0.3], ['mend', 6]] as const) {
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/hurt-frames-${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      if (how === 'up') await page.evaluate(() => window.__dino!.act({ hold: { map: true } }))
      const steps = Math.round(seconds / 0.1)
      for (let i = 0; i < steps; i++) {
        if (how === 'fire' && i === steps - 2) await page.evaluate(() => window.__dino!.act({ hold: { fire: true } }))
        await page.evaluate(() => window.__dino!.step(0.1))
      }
      if (how === 'fire') {
        await page.evaluate(() => window.__dino!.act({ hold: {} }))
        await page.evaluate(() => window.__dino!.step(1 / 30))
      }
      await writeFile(join(out, `${name}-${label}.png`), await page.screenshot())
      lines.push(`${name}-${label}: ${how}, ${seconds} s after the hit`)
      console.log(name, label)
    }
  }
})
await writeFile(join(out, 'frames.txt'), lines.join('\n') + '\n')
