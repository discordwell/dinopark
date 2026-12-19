// Usage: node tools/look/claw-frames.ts <out dir> [--park sprawling] [--at 0.5,1.6,2.3,2.6,3.2] [--size 1280x800]
// Look round twenty-eight, step 3 (actors' 17:25Z, stranger W f256 in sprawling's claw room: "nothing draws you round
// to the EXIT behind you"): the opening played by the scripted runner (as tools/look/opening-states.ts plays it) up to
// the first tick of its 'dome' beat, that state opened on the built page, and the frame saved at each --at second of the
// page's own clock from there (the EXIT's red from behind, NIGHT_LIGHTS.exitSpill, comes on at GRAB_AT + after).
// Saves <out>/claw-<park>-<seconds>.png.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const outArg = args[0]
if (!outArg || outArg.startsWith('--')) throw new Error('usage: node tools/look/claw-frames.ts <out dir>')
const park = flag('--park', 'sprawling') as ReferenceParkName
const at = flag('--at', '0.5,1.6,2.3,2.6,3.2').split(',').map(Number)
const [w, h] = flag('--size', '1280x800').split('x').map(Number) as [number, number]
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

const cut = cutAt(buildReferencePark(park)).act
if (cut.act !== 'breach') throw new Error(`${park}: no night at the cut`)
let act: BreachAct = cut
for (let t = 0; t < 120 * 30 && act.breach.opening !== null && act.breach.opening.beat !== 'dome'; t++) {
  const next = advanceBreach(act, nextOpeningInput(act))
  if (next.state.act !== 'breach') throw new Error(`${park}: the night ended before the dome`)
  act = next.state
}
if (act.breach.opening?.beat !== 'dome') throw new Error(`${park}: no dome beat`)
const served = join(root, 'dist', 'look-states')

await driveBuild(3600, async (page, url) => {
  // Written after driveBuild's build, which empties dist/.
  await mkdir(served, { recursive: true })
  await writeFile(join(served, 'claw.json'), JSON.stringify(act))
  await page.setViewportSize({ width: w, height: h })
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/claw.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  let now = 0
  for (const s of at) {
    while (now < s - 1e-6) {
      const dt = Math.min(1 / 30, s - now)
      await page.evaluate((d) => window.__dino!.step(d), dt)
      now += dt
    }
    const file = join(out, `claw-${park}-${s.toFixed(1)}.png`)
    await page.screenshot({ path: file })
    const beat = await page.evaluate(() => (window.__dino!.view() as unknown as { view: { opening?: { beat?: string } } }).view.opening?.beat ?? 'none')
    console.log(`${park} ${s.toFixed(1)} s into the dome (beat ${beat}): ${file}`)
  }
})
