// Usage: node tools/look/knot.ts <out dir> [state...]   (default: outside-compact/exposed/sprawling.json)
// Round twelve (round eleven's report: "the map round the player is a knot"): opens the built game at each saved
// state (.audit/look-states), holds the map up until its circle has grown, and writes what the map draws within the
// circle's radius of you on the paper (mapFace.ts knotOf, window.__fpMapKnot), nearest first, with the face as drawn
// (<out>/<state>-face.png) and the frame (<out>/<state>-frame.png). DRIVE_NO_BUILD=1 serves the dist/ already built.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const [outArg, ...states] = process.argv.slice(2)
if (!outArg) throw new Error('usage: node tools/look/knot.ts <out dir> [state...]')
const out = join(root, outArg)
await mkdir(out, { recursive: true })
const names = states.length ? states : ['outside-compact.json', 'outside-exposed.json', 'outside-sprawling.json']

await driveBuild(3600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const name of names) {
    await writeFile(join(served, 'knot.json'), await readFile(join(root, '.audit', 'look-states', name), 'utf8'))
    await page.goto(url('index.html?headless=1&seed=1&state=look-states/knot.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.evaluate(() => window.__dino!.step(0))
    await page.keyboard.down('KeyM')
    for (let t = 0; t < 3; t += 0.2) await page.evaluate(() => window.__dino!.step(0.2))
    const knot = await page.evaluate(() => (window as unknown as { __fpMapKnot?: () => { what: string; pixels: number }[] }).__fpMapKnot?.() ?? [])
    const face = await page.evaluate(() => (window as unknown as { __fpMapFace?: () => string }).__fpMapFace?.() ?? '')
    const base = name.replace(/\.json$/, '').replace(/\//g, '-')
    if (face) await writeFile(join(out, `${base}-face.png`), Buffer.from(face.split(',')[1]!, 'base64'))
    await page.screenshot({ path: join(out, `${base}-frame.png`) })
    await page.keyboard.up('KeyM')
    console.log(`${name}: ${knot.length} within the circle's radius: ${knot.map((k) => `${k.what} ${k.pixels}`).join(', ')}`)
  }
})
