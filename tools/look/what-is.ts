// Usage: node tools/look/what-is.ts <state.json> <out.png> x,y [x,y ...]
// Look round twenty-six, step 6 (actors' 13:58Z: "a large dark prop filled the frame ... What is it (asset name)?"): opens
// the built game at a saved breach state (any path), saves the frame as the page shows it at 960x540, and names the
// nearest drawn thing under each page point (window.__fpRay from the rules' eye through that pixel), with its distance.
import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { basename, isAbsolute, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { NIGHT_PRINT } from '../../src/core/data/look.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import { driveBuild, root } from '../drive.ts'

const [stateArg, outArg, ...points] = process.argv.slice(2)
if (!stateArg || !outArg || points.length === 0) throw new Error('usage: node tools/look/what-is.ts <state.json> <out.png> x,y ...')
const abs = (p: string) => (isAbsolute(p) ? p : join(root, p))
const act = JSON.parse(readFileSync(abs(stateArg), 'utf8')) as BreachAct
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
  const { at, yaw, pitch } = act.breach.player
  const eye = [at.x, PLAYER.eyeHeight, at.z] as const
  const tanY = Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)
  const rays = points.map((p) => {
    const [px, py] = p.split(',').map(Number) as [number, number]
    // The direction in the eye's frame (x right, y up, -z ahead), then turned by pitch about x and yaw about y (three's YXZ).
    const [cx, cy] = [((2 * px) / W - 1) * tanY * (W / H), (1 - (2 * py) / H) * tanY]
    const [y1, z1] = [cy * Math.cos(pitch) + Math.sin(pitch), cy * Math.sin(pitch) - Math.cos(pitch)]
    const [x2, z2] = [cx * Math.cos(yaw) + z1 * Math.sin(yaw), -cx * Math.sin(yaw) + z1 * Math.cos(yaw)]
    return [eye[0], eye[1], eye[2], x2, y1, z2] as const
  })
  const hits = await page.evaluate((r) => (window as unknown as { __fpRay: (r: unknown, far: number) => unknown }).__fpRay(r, 80), rays)
  points.forEach((p, i) => console.log(`${p}: ${JSON.stringify((hits as unknown[])[i])}`))
})
