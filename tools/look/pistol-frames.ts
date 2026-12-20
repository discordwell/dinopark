// Usage: node tools/look/pistol-frames.ts <out dir> [--parks compact] [--size 1280x800]
// Look round thirty, step 5 ("the pistol in the frame: bright silver filling the lower right quarter in the dark"): the map's
// night's pistol in hand from the built game at the night's print size, out of the door in the dark: standing with the
// sight on the dark (`aim`), walking (`walk`, 1.2 s held forward), the shot (`fire`, 0.1 s after), dry with its slide back
// (`dry`), and hurt (`blood`, 0.3 s after a hit, BreachState.hurt as the rules write it).
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const parks = (opt('--parks') ?? 'compact').split(',')
const [w, h] = (opt('--size') ?? '1280x800').split('x').map(Number) as [number, number]
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/pistol-frames.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

function outside(name: string): BreachAct {
  let state: GameState = withWay(cutAt(buildReferencePark(name as never)).act as BreachAct, 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 6000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: left the breach`)
  // Five seconds on: the paper the opening hands up (mapRaisedFor) is down by then.
  for (let i = 0; i < 5 * TICK_HZ; i++) {
    const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    state = next.state
  }
  return state
}

/** [name, state, input held in the page, seconds stepped]. */
const shots: [string, BreachAct, Partial<FirstPersonInput>, number][] = []
for (const park of parks) {
  const base = outside(park)
  // The paper down (the opening hands it up): the pistol alone in the hands.
  // Look round thirty-one: control now comes back facing the booth's back wall (actors' CHECKPOINT.back), so the player is
  // turned about to face the dark the pistol was judged against.
  const armed = { ...base, breach: { ...base.breach, armed: true, rounds: 7, map: base.breach.map && { ...base.breach.map, raisedSeconds: 0 }, player: { ...base.breach.player, pitch: 0, yaw: base.breach.player.yaw + Math.PI } } }
  shots.push([`${park}-aim`, armed, {}, 0.5])
  shots.push([`${park}-walk`, armed, { moveZ: 1 }, 1.2])
  shots.push([`${park}-fire`, armed, { fire: true }, 0.1])
  shots.push([`${park}-dry`, { ...armed, breach: { ...armed.breach, rounds: 0 } }, {}, 0.5])
  shots.push([`${park}-blood`, { ...armed, breach: { ...armed.breach, hurt: { at: armed.breach.tick, by: 0 } } as never }, {}, 0.3])
}

const lines: string[] = []
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: w, height: h })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state, hold, seconds] of shots) {
    await writeFile(join(served, `pistol-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/pistol-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    if (Object.keys(hold).length) await page.evaluate((h) => window.__dino!.act({ hold: h }), hold)
    for (let i = 0; i < Math.round(seconds / 0.1); i++) await page.evaluate(() => window.__dino!.step(0.1))
    await writeFile(join(out, `${name}.png`), await page.screenshot())
    // Look round thirty-one, step 6: the same frame without the held pieces (window.__fpNoHeld), so tools/look/luma.ts
    // --diff counts the pistol and the hand alone.
    await page.evaluate(() => {
      ;(globalThis as { __fpNoHeld?: boolean }).__fpNoHeld = true
      window.__dino!.step(0)
    })
    await writeFile(join(out, `${name}-noheld.png`), await page.screenshot())
    await page.evaluate(() => {
      ;(globalThis as { __fpNoHeld?: boolean }).__fpNoHeld = false
    })
    lines.push(`${name}: ${JSON.stringify(hold)} for ${seconds} s`)
    console.log(lines.at(-1))
  }
})
await writeFile(join(out, 'frames.txt'), lines.join('\n') + '\n')
