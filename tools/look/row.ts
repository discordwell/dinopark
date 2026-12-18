// Usage: node tools/look/row.ts <state> <out dir>      (DRIVE_NO_BUILD=1 serves the dist/ already built)
// Round thirteen (R129 (6), "the row of faces starts whole"): the opening played on the built page from a saved state
// at the cut (.audit/look-states), as the scripted runner plays it (nextOpeningInput), a tick at a time. Each time the
// row's label changes (YOUR DETAIL n/m ALIVE), and BREACH_HUD.detailSeconds / 4 after, the frame is saved as
// <out>/row-<seconds since the cut>.png; prints each change with the beat it came in.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { BREACH_HUD } from '../../src/core/data/look.ts'
import { driveBuild, root } from '../drive.ts'

const [state, outArg] = process.argv.slice(2)
if (!state || !outArg) throw new Error('usage: node tools/look/row.ts <state> <out dir>')
const out = join(root, outArg)
await mkdir(out, { recursive: true })

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, 'row.json'), await readFile(join(root, '.audit', 'look-states', state), 'utf8'))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/row.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  const row = () => page.evaluate(() => {
    const members = document.querySelector('.fp-hud .members')
    return { label: (members?.querySelector('b')?.textContent ?? '').replace(/\s+/g, ' '), shown: members?.classList.contains('shown') ?? false }
  })
  let last = (await row()).label
  let after: number | null = null
  console.log(`at the cut: ${last}`)
  for (let tick = 0; tick < 30 * 120; tick++) {
    const act = (await page.evaluate(() => window.__dino!.state().game)) as BreachAct
    if (act.act !== 'breach' || act.breach.opening === null) break
    const o = act.breach.opening
    if (tick === 0) await page.screenshot({ path: join(out, 'row-00.0-cut.png') })
    await page.evaluate((input) => {
      window.__dino!.act({ hold: input })
      window.__dino!.step(1 / 30)
    }, nextOpeningInput(act))
    const now = await row()
    const at = o.sinceCut.toFixed(1).padStart(4, '0')
    if (now.label !== last) {
      console.log(`${o.sinceCut.toFixed(2)} s, ${o.beat} ${o.beatSeconds.toFixed(2)} s: ${now.label} (shown ${now.shown})`)
      await page.screenshot({ path: join(out, `row-${at}-${o.beat}.png`) })
      last = now.label
      after = o.sinceCut + BREACH_HUD.detailSeconds / 4
    } else if (after !== null && o.sinceCut >= after) {
      await page.screenshot({ path: join(out, `row-${at}-${o.beat}-after.png`) })
      after = null
    }
  }
  console.log(`at the map: ${last}`)
})
