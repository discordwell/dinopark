// Usage: node tools/look/map-knocked.ts <out dir> [--park exposed]
// Look round twenty-four, step 5 (stranger S, notes/play/breach-s frame 171: "held M, and my hands came up empty, with no
// map in them"): the map held up, and held while a warning has knocked it down (R81, the rules' MapState.knocked), from
// the built game at the park's door with the map taken and put down; saves raised.png and knocked.png.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { advanceGame } from '../../src/core/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { SET } from '../../src/core/view/opening.ts'
import { driveBuild, root } from '../drive.ts'
import { outside } from './outside.ts'

const args = process.argv.slice(2)
const park = args.includes('--park') ? args[args.indexOf('--park') + 1]! : 'exposed'
const outArg = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--park')
if (!outArg) throw new Error('usage: node tools/look/map-knocked.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })
let act = await outside(park)
for (let t = 0; t < (SET.mapRaisedSeconds + 0.5) * TICK_HZ; t++) {
  const next = advanceGame(act, { act: 'breach', input: IDLE_INPUT })
  if (!next.ok || next.state.act !== 'breach') throw new Error('the night ended')
  act = next.state
}
const knocked = { ...act, breach: { ...act.breach, map: { ...act.breach.map!, raisedSeconds: 0, knocked: true as const } } }
await driveBuild(1800, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const [name, state] of [['raised', act], ['knocked', knocked]] as const) {
    await writeFile(join(served, `map-${name}.json`), JSON.stringify(state))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/map-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => window.__dino!.act({ hold: { map: true } }))
    for (let i = 0; i < 10; i++) await page.evaluate(() => window.__dino!.step(0.1))
    await writeFile(join(out, `${name}.png`), await page.screenshot())
    console.log(name)
  }
})
