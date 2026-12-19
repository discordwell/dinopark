// Usage: node tools/look/what-is.ts <state.json> <out.png> x,y [x,y ...]
// Look round twenty-six, step 6 (actors' 13:58Z: "a large dark prop filled the frame ... What is it (asset name)?"): opens
// the built game at a saved breach state (any path), saves the frame as the page shows it at 960x540, and names the
// nearest drawn thing under each page point (window.__fpRay through that pixel of the drawn camera, animals included), with its distance.
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const [stateArg, outArg, ...points] = process.argv.slice(2)
if (!stateArg || !outArg || points.length === 0) throw new Error('usage: node tools/look/what-is.ts <state.json> <out.png> x,y ...')
const abs = (p: string) => (isAbsolute(p) ? p : join(root, p))
const [W, H] = [960, 540]
await driveBuild(600, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  const name = `what-${basename(stateArg)}`
  await copyFile(abs(stateArg), join(served, name))
  await page.goto(url(`index.html?headless=1&seed=1&state=look-states/${name}`))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  for (let k = 0; k < 4; k++) await page.evaluate(() => window.__dino!.step(0.1))
  await writeFile(abs(outArg), await page.screenshot())
  // Each page point through the camera as drawn, animals counted.
  const rays = points.map((p) => {
    const [px, py] = p.split(',').map(Number) as [number, number]
    return [(2 * px) / W - 1, 1 - (2 * py) / H] as const
  })
  const hits = await page.evaluate((r) => (window as unknown as { __fpRay: (r: unknown, far: number, animals: boolean) => unknown }).__fpRay(r, 80, true), rays)
  points.forEach((p, i) => console.log(`${p}: ${JSON.stringify((hits as unknown[])[i])}`))
})
