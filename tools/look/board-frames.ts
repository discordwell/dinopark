// Usage: node tools/look/board-frames.ts <out dir> <state> [--metres 10,20,40] [--sides 0,1,2,3] [--size 1280x800]
// Look round twenty-three, step 2 (c): the way-out board over the shelter seen from --metres in front of each face
// (window.__fpEye; the rules' player stays where the state has him), looking at the board. Saves
// <out>/board-<side>-<metres>.png.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [outArg, stateArg] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg || !stateArg) throw new Error('usage: node tools/look/board-frames.ts <out dir> <state>')
const metres = flag('--metres', '10,20,40').split(',').map(Number)
const sides = flag('--sides', '0,1,2,3').split(',').map(Number)
const [w, h] = flag('--size', '1280x800').split('x').map(Number) as [number, number]
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

interface Ent { asset: string; at: { x: number; y: number; z: number }; facing: number }
await driveBuild(3600, async (page, url) => {
  await page.setViewportSize({ width: w, height: h })
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  await writeFile(join(served, 'board.json'), await readFile(isAbsolute(stateArg) ? stateArg : join(root, stateArg), 'utf8'))
  await page.goto(url('index.html?headless=1&seed=1&state=look-states/board.json'))
  await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
  await page.evaluate(() => window.__dino!.step(1 / 30))
  const shelter = await page.evaluate(() => {
    const v = window.__dino!.view() as unknown as { view: { entities: Ent[] } }
    return v.view.entities.find((e) => e.asset === 'building.strongpoint')!
  })
  // The board's middle stands about 6 m up on a face 10 m out from the shelter's middle (building.strongpoint.ts).
  for (const side of sides) {
    for (const d of metres) {
      // A face's outward direction: +z turned by the shelter's facing and a quarter turn a side (three's rotation about Y).
      const a = shelter.facing + (side * Math.PI) / 2
      const [ox, oz] = [Math.sin(a), Math.cos(a)]
      const eye = { x: shelter.at.x + ox * (10 + d), z: shelter.at.z + oz * (10 + d), y: 1.65 }
      const probe = { ...eye, yaw: Math.atan2(ox, oz), pitch: Math.atan2(6 - 1.65, d) }
      await page.evaluate((p) => {
        ;(window as unknown as { __fpEye?: unknown }).__fpEye = p
        window.__dino!.step(0)
      }, probe)
      const file = join(out, `board-${side}-${d}.png`)
      await page.screenshot({ path: file })
      console.log(`side ${side} at ${d} m: ${file}`)
    }
  }
})
