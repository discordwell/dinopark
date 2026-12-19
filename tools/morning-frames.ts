// Usage: node tools/morning-frames.ts <outDir> [width] [height]
// The morning after each reference park's night (the test door's ?park=<name>&morning=1), as the camera opens
// on it, one frame each at 1280x800 unless told otherwise: does a broken pen read from where the view opens?
// DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { REFERENCE_PARK_NAMES } from '../src/core/testing/referenceParks.ts'
import { driveBuild } from './drive.ts'

const out = process.argv[2] ?? 'out/morning-frames'
const width = Number(process.argv[3] ?? 1280)
const height = Number(process.argv[4] ?? 800)
mkdirSync(out, { recursive: true })
await driveBuild(1200, async (page, url) => {
  await page.setViewportSize({ width, height })
  for (const name of REFERENCE_PARK_NAMES) {
    await page.goto(url(`index.html?park=${name}&morning=1`))
    await page.waitForFunction(() => window.__fb !== undefined, undefined, { timeout: 0, polling: 500 })
    // A few frames and the glide beside the palette (PLAN_LOOK.reframeSeconds), so the view has settled and every sign is drawn.
    const settle = () => page.evaluate(() => new Promise((done) => { let k = 12; const f = () => (--k <= 0 ? done(0) : requestAnimationFrame(f)); requestAnimationFrame(f) }))
    await settle()
    await page.waitForTimeout(1500)
    await settle()
    const { broken, pens } = await page.evaluate(() => ({ broken: window.__fb!.park().broken.length, pens: window.__fb!.park().pens.length }))
    const file = join(out, `${name}.png`)
    await page.screenshot({ path: file })
    console.log(`${name}: ${broken} of ${pens} pens broken, ${file}`)
  }
})
